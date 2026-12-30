import assert from "node:assert/strict";
import { createServer } from "node:http";
import { after, test } from "node:test";
import { isAddressBlocked, safeHttpRequest, SafeHttpRequestError } from "./safe-http.ts";

const servers = [];

after(async () => {
  await Promise.all(servers.map((server) => new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
  })));
});

test("blocks private, loopback, link-local, metadata, and reserved IPv4 addresses", () => {
  const blocked = [
    "0.0.0.0",
    "10.1.2.3",
    "100.100.100.200",
    "127.0.0.1",
    "169.254.169.254",
    "172.16.0.1",
    "192.168.1.1",
    "224.0.0.1",
  ];
  for (const address of blocked) assert.equal(isAddressBlocked(address), true, address);

  assert.equal(isAddressBlocked("8.8.8.8"), false);
  assert.equal(isAddressBlocked("127.0.0.1", true), false);
  assert.equal(isAddressBlocked("10.1.2.3", true), false);
  assert.equal(isAddressBlocked("169.254.169.254", true), true);
});

test("blocks private, loopback, link-local, and metadata IPv6 addresses", () => {
  const blocked = [
    "::",
    "::1",
    "::ffff:127.0.0.1",
    "fc00::1",
    "fe80::1",
    "fd00:ec2::254",
    "2001:db8::1",
  ];
  for (const address of blocked) assert.equal(isAddressBlocked(address), true, address);

  assert.equal(isAddressBlocked("2001:4860:4860::8888"), false);
  assert.equal(isAddressBlocked("::1", true), false);
  assert.equal(isAddressBlocked("fc00::1", true), false);
  assert.equal(isAddressBlocked("fe80::1", true), true);
  assert.equal(isAddressBlocked("fd00:ec2::254", true), true);
});

test("rejects non-HTTP schemes before making a request", async () => {
  await assert.rejects(
    safeHttpRequest({ url: "file:///etc/passwd", method: "GET" }),
    (error) => error instanceof SafeHttpRequestError
      && error.message === "Only HTTP and HTTPS URLs are allowed.",
  );
});

test("resolves DNS and blocks loopback destinations", async () => {
  await assert.rejects(
    safeHttpRequest({ url: "http://localhost/", method: "GET" }),
    (error) => error instanceof SafeHttpRequestError
      && error.message.includes("private, link-local, or reserved"),
  );
});

async function startLocalServer(handler) {
  const server = createServer(handler);
  servers.push(server);
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  return address.port;
}

test("validates redirect destinations before connecting", async () => {
  const port = await startLocalServer((_request, response) => {
    response.writeHead(302, { location: "http://169.254.169.254/latest/meta-data/" });
    response.end();
  });

  await assert.rejects(
    safeHttpRequest({
      url: `http://127.0.0.1:${port}`,
      method: "GET",
    }, true),
    (error) => error instanceof SafeHttpRequestError
      && error.message.includes("private, link-local, or reserved"),
  );
});

test("blocks additional reserved, NAT64, 6to4, and IPv4-mapped metadata addresses", () => {
  const alwaysBlocked = [
    "255.255.255.255",
    "::ffff:169.254.169.254",
    "::127.0.0.1",
    "64:ff9b::169.254.169.254",
    "2002:a9fe:a9fe::",
    "not-an-ip",
  ];
  for (const address of alwaysBlocked) {
    assert.equal(isAddressBlocked(address, false), true, `${address} (default)`);
    assert.equal(isAddressBlocked(address, true), true, `${address} (allowPrivateNetwork)`);
  }

  assert.equal(isAddressBlocked("::ffff:10.0.0.1", false), true);
  assert.equal(isAddressBlocked("::ffff:10.0.0.1", true), false);
});

test("blocks loopback literal by default and metadata even when ALLOW_PRIVATE_NETWORK is true", async () => {
  const port = await startLocalServer((_request, response) => {
    response.writeHead(200, { "content-type": "text/plain" });
    response.end("ok");
  });

  await assert.rejects(
    safeHttpRequest({ url: `http://127.0.0.1:${port}`, method: "GET" }),
    (error) => error instanceof SafeHttpRequestError
      && error.message.includes("private, link-local, or reserved"),
  );

  await assert.rejects(
    safeHttpRequest({ url: "http://169.254.169.254/latest/meta-data/", method: "GET" }, true),
    (error) => error instanceof SafeHttpRequestError
      && error.message.includes("private, link-local, or reserved"),
  );
});

test("rejects credentials in URLs and redirects to disallowed schemes", async () => {
  await assert.rejects(
    safeHttpRequest({ url: "http://user:pass@example.com/", method: "GET" }),
    (error) => error instanceof SafeHttpRequestError
      && error.message === "Credentials in request URLs are not allowed.",
  );

  await assert.rejects(
    safeHttpRequest({ url: "ftp://example.com/resource", method: "GET" }),
    (error) => error instanceof SafeHttpRequestError
      && error.message === "Only HTTP and HTTPS URLs are allowed.",
  );

  const port = await startLocalServer((_request, response) => {
    response.writeHead(302, { location: "file:///etc/passwd" });
    response.end();
  });

  await assert.rejects(
    safeHttpRequest({ url: `http://127.0.0.1:${port}`, method: "GET" }, true),
    (error) => error instanceof SafeHttpRequestError
      && error.message === "Only HTTP and HTTPS URLs are allowed.",
  );
});

test("blocks requests exceeding the redirect limit", async () => {
  let hits = 0;
  const port = await startLocalServer((_request, response) => {
    hits += 1;
    response.writeHead(302, { location: `/hop-${hits}` });
    response.end();
  });

  await assert.rejects(
    safeHttpRequest({ url: `http://127.0.0.1:${port}/start`, method: "GET" }, true),
    (error) => error instanceof SafeHttpRequestError
      && error.message === "The request exceeded the redirect limit.",
  );
  assert.equal(hits, 6);
});

test("blocks responses exceeding the size limit", async () => {
  const oversized = Buffer.alloc(5 * 1024 * 1024 + 1, "a");

  const headerPort = await startLocalServer((_request, response) => {
    response.writeHead(200, { "content-length": String(oversized.length) });
    response.end(oversized);
  });

  await assert.rejects(
    safeHttpRequest({ url: `http://127.0.0.1:${headerPort}`, method: "GET" }, true),
    (error) => error instanceof SafeHttpRequestError
      && error.message === "The response exceeded the size limit.",
  );

  const streamedPort = await startLocalServer((_request, response) => {
    response.writeHead(200, { "content-type": "text/plain" });
    response.end(oversized);
  });

  await assert.rejects(
    safeHttpRequest({ url: `http://127.0.0.1:${streamedPort}`, method: "GET" }, true),
    (error) => error instanceof SafeHttpRequestError
      && error.message === "The response exceeded the size limit.",
  );
});
