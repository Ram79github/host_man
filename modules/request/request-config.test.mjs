import assert from "node:assert/strict";
import { createServer } from "node:http";
import { after, test } from "node:test";
import { buildRequestConfig } from "./request-config.ts";
import { safeHttpRequest } from "./actions/safe-http.ts";

const servers = [];

after(async () => {
  await Promise.all(servers.map((server) => new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
  })));
});

test("filters blank and disabled rows while preserving repeated query parameters", () => {
  const config = buildRequestConfig({
    method: "POST",
    headers: JSON.stringify([
      { key: "X-Keep", value: "yes", enabled: true },
      { key: "X-Skip", value: "no", enabled: false },
      { key: "", value: "no-key", enabled: true },
      { key: "No-Value", value: "", enabled: true },
    ]),
    parameters: [
      { key: "tag", value: "first", enabled: true },
      { key: "tag", value: "second", enabled: true },
      { key: "disabled", value: "no", enabled: false },
      { key: "blank", value: " ", enabled: true },
    ],
    body: "payload",
    bodyContentType: "text/plain",
  });

  assert.deepEqual(config.headers, {
    "X-Keep": "yes",
    "Content-Type": "text/plain",
  });
  assert.deepEqual(config.headersForSave, [
    { key: "X-Keep", value: "yes", enabled: true },
    { key: "X-Skip", value: "no", enabled: false },
    { key: "", value: "no-key", enabled: true },
    { key: "No-Value", value: "", enabled: true },
    { key: "Content-Type", value: "text/plain", enabled: true },
  ]);
  assert.deepEqual(config.params, { tag: ["first", "second"] });
  assert.deepEqual(config.paramsSerializer, { indexes: null });
  assert.equal(config.data, "payload");
});

test("uses already-saved object data and respects an explicit content type", () => {
  const config = buildRequestConfig({
    method: "PATCH",
    headers: { authorization: "Bearer token", "Content-Type": "application/xml" },
    parameters: { tag: ["one", "two"], page: "3", empty: "" },
    body: "<payload />",
    bodyContentType: "text/plain",
  });

  assert.deepEqual(config.headers, {
    authorization: "Bearer token",
    "Content-Type": "application/xml",
  });
  assert.deepEqual(config.params, { tag: ["one", "two"], page: "3" });
  assert.equal(config.bodyContentType, "application/xml");
});

test("does not include a body or an inferred content type for GET", () => {
  const config = buildRequestConfig({
    method: "GET",
    body: "must not be sent",
    bodyContentType: "text/plain",
  });

  assert.equal("data" in config, false);
  assert.equal("Content-Type" in config.headers, false);
});

test("uses the selected content type when no header overrides it", () => {
  const config = buildRequestConfig({
    method: "POST",
    headers: [{ key: "content-type", value: "", enabled: true }],
    body: "{}",
    bodyContentType: "application/x-www-form-urlencoded",
  });

  assert.deepEqual(config.headers, {
    "Content-Type": "application/x-www-form-urlencoded",
  });
});

test("sends duplicate parameters as repeated query keys", async () => {
  const server = createServer((request, response) => {
    response.end(request.url);
  });
  servers.push(server);
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  const config = buildRequestConfig({
    method: "GET",
    parameters: [
      { key: "tag", value: "first", enabled: true },
      { key: "tag", value: "second", enabled: true },
    ],
  });
  const response = await safeHttpRequest({
    url: `http://127.0.0.1:${address.port}`,
    method: "GET",
    params: config.params,
  }, true);

  assert.deepEqual(new URL(`http://local${response.data}`).searchParams.getAll("tag"), ["first", "second"]);
});
