import { lookup } from "node:dns/promises";
import { request as httpRequest } from "node:http";
import type { IncomingHttpHeaders, IncomingMessage, RequestOptions } from "node:http";
import { request as httpsRequest } from "node:https";
import type { RequestOptions as HttpsRequestOptions } from "node:https";
import { isIP } from "node:net";
import { createBrotliDecompress, createGunzip, createInflate } from "node:zlib";

const REQUEST_TIMEOUT_MS = 15_000;
const MAX_REDIRECTS = 5;
const MAX_RESPONSE_BYTES = 5 * 1024 * 1024;

const ALWAYS_BLOCKED_IPV4 = [
  ["0.0.0.0", 8],
  ["100.64.0.0", 10],
  ["169.254.0.0", 16],
  ["169.254.169.254", 32],
  ["192.0.0.0", 24],
  ["192.0.2.0", 24],
  ["192.88.99.0", 24],
  ["198.18.0.0", 15],
  ["198.51.100.0", 24],
  ["203.0.113.0", 24],
  ["224.0.0.0", 4],
  ["240.0.0.0", 4],
] as const;

const PRIVATE_IPV4 = [
  ["10.0.0.0", 8],
  ["127.0.0.0", 8],
  ["172.16.0.0", 12],
  ["192.168.0.0", 16],
] as const;

const ALWAYS_BLOCKED_IPV6 = [
  ["::", 128],
  ["2001::", 23],
  ["2001:db8::", 32],
  ["2002::", 16],
  ["3fff::", 20],
  ["fd00:ec2::254", 128],
] as const;

const PRIVATE_IPV6 = [
  ["::1", 128],
  ["fc00::", 7],
] as const;

type ParsedAddress = { family: 4 | 6; value: bigint };
type ResolvedAddress = { address: string; family: 4 | 6 };

export class SafeHttpRequestError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SafeHttpRequestError";
  }
}

function parseAddress(address: string): ParsedAddress | null {
  const family = isIP(address);
  if (family === 4) {
    const value = address.split(".").reduce(
      (result, part) => (result << BigInt(8)) | BigInt(part),
      BigInt(0),
    );
    return { family: 4, value };
  }
  if (family !== 6) return null;

  let normalized = address.toLowerCase();
  if (normalized.includes(".")) {
    const lastColon = normalized.lastIndexOf(":");
    const ipv4 = parseAddress(normalized.slice(lastColon + 1));
    if (!ipv4 || ipv4.family !== 4) return null;
    const high = Number((ipv4.value >> BigInt(16)) & BigInt(0xffff)).toString(16);
    const low = Number(ipv4.value & BigInt(0xffff)).toString(16);
    normalized = `${normalized.slice(0, lastColon + 1)}${high}:${low}`;
  }

  const halves = normalized.split("::");
  if (halves.length > 2) return null;
  const left = halves[0] ? halves[0].split(":") : [];
  const right = halves.length === 2 && halves[1] ? halves[1].split(":") : [];
  const zeroCount = 8 - left.length - right.length;
  if ((halves.length === 1 && zeroCount !== 0) || (halves.length === 2 && zeroCount < 1)) return null;
  const parts = [...left, ...Array(Math.max(0, zeroCount)).fill("0"), ...right];
  if (parts.length !== 8 || parts.some((part) => !/^[\da-f]{1,4}$/.test(part))) return null;
  const value = parts.reduce(
    (result, part) => (result << BigInt(16)) | BigInt(`0x${part}`),
    BigInt(0),
  );

  if ((value >> BigInt(32)) === BigInt(0xffff)) {
    return { family: 4, value: value & BigInt("0xffffffff") };
  }
  return { family: 6, value };
}

function isInSubnet(address: ParsedAddress, subnet: string, prefix: number): boolean {
  const network = parseAddress(subnet);
  if (!network || network.family !== address.family) return false;
  const bits = address.family === 4 ? 32 : 128;
  const shift = BigInt(bits - prefix);
  return (address.value >> shift) === (network.value >> shift);
}

export function isAddressBlocked(address: string, allowPrivateNetwork = false): boolean {
  const parsed = parseAddress(address);
  if (!parsed) return true;

  if (parsed.family === 4) {
    if (ALWAYS_BLOCKED_IPV4.some(([subnet, prefix]) => isInSubnet(parsed, subnet, prefix))) return true;
    return !allowPrivateNetwork && PRIVATE_IPV4.some(([subnet, prefix]) => isInSubnet(parsed, subnet, prefix));
  }

  if (ALWAYS_BLOCKED_IPV6.some(([subnet, prefix]) => isInSubnet(parsed, subnet, prefix))) return true;
  if (PRIVATE_IPV6.some(([subnet, prefix]) => isInSubnet(parsed, subnet, prefix))) return !allowPrivateNetwork;
  return !isInSubnet(parsed, "2000::", 3);
}

function normalizeHost(hostname: string): string {
  return hostname.startsWith("[") && hostname.endsWith("]")
    ? hostname.slice(1, -1)
    : hostname;
}

async function resolveDestination(url: URL, allowPrivateNetwork: boolean): Promise<ResolvedAddress> {
  const hostname = normalizeHost(url.hostname);
  let addresses: ResolvedAddress[];

  const literalFamily = isIP(hostname);
  if (literalFamily) {
    addresses = [{ address: hostname, family: literalFamily as 4 | 6 }];
  } else {
    try {
      const results = await lookup(hostname, { all: true, verbatim: true });
      addresses = results.map(({ address, family }) => {
        if (family !== 4 && family !== 6) {
          throw new SafeHttpRequestError("The request host resolved to an unsupported address.");
        }
        return { address, family };
      });
    } catch {
      throw new SafeHttpRequestError("Could not resolve the request host.");
    }
  }

  if (addresses.length === 0 || addresses.some(({ address }) => isAddressBlocked(address, allowPrivateNetwork))) {
    throw new SafeHttpRequestError("Requests to private, link-local, or reserved network addresses are not allowed.");
  }
  return addresses[0];
}

function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new SafeHttpRequestError("The request timed out.")),
      timeoutMs,
    );
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

function validateUrl(value: string): URL {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new SafeHttpRequestError("The request URL is invalid.");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new SafeHttpRequestError("Only HTTP and HTTPS URLs are allowed.");
  }
  if (url.username || url.password) {
    throw new SafeHttpRequestError("Credentials in request URLs are not allowed.");
  }
  return url;
}

function addressMatches(left: string, right: string): boolean {
  const parsedLeft = parseAddress(left);
  const parsedRight = parseAddress(right);
  return !!parsedLeft
    && !!parsedRight
    && parsedLeft.family === parsedRight.family
    && parsedLeft.value === parsedRight.value;
}

function headersToRecord(headers: IncomingHttpHeaders): Record<string, string> {
  const result: Record<string, string> = {};
  for (const [name, value] of Object.entries(headers)) {
    if (value !== undefined) result[name] = Array.isArray(value) ? value.join(", ") : String(value);
  }
  return result;
}

function getDecoder(encoding: string) {
  switch (encoding.toLowerCase()) {
    case "":
    case "identity":
      return null;
    case "gzip":
    case "x-gzip":
      return createGunzip();
    case "deflate":
      return createInflate();
    case "br":
      return createBrotliDecompress();
    default:
      throw new SafeHttpRequestError("The response uses an unsupported content encoding.");
  }
}

type HopResponse = {
  status: number;
  statusText: string;
  headers: Record<string, string>;
  body: Buffer;
};

function requestOneHop(
  url: URL,
  address: ResolvedAddress,
  method: string,
  headers: Record<string, string>,
  body: string | undefined,
  timeoutMs: number,
): Promise<HopResponse> {
  return new Promise((resolve, reject) => {
    const requestHeaders = { ...headers };
    for (const name of Object.keys(requestHeaders)) {
      if (["host", "content-length", "transfer-encoding"].includes(name.toLowerCase())) {
        delete requestHeaders[name];
      }
    }
    requestHeaders.host = url.host;
    if (!Object.keys(requestHeaders).some((name) => name.toLowerCase() === "accept-encoding")) {
      requestHeaders["accept-encoding"] = "gzip, deflate, br";
    }

    const requestOptions: RequestOptions & HttpsRequestOptions = {
      protocol: url.protocol,
      hostname: address.address,
      family: address.family,
      port: url.port ? Number(url.port) : undefined,
      method,
      path: `${url.pathname}${url.search}`,
      headers: requestHeaders,
      agent: false,
      ...(url.protocol === "https:" && isIP(normalizeHost(url.hostname)) === 0
        ? { servername: normalizeHost(url.hostname) }
        : {}),
    };
    const request = url.protocol === "https:"
      ? httpsRequest(requestOptions, onResponse)
      : httpRequest(requestOptions, onResponse);
    let settled = false;
    const timeout = setTimeout(() => {
      request.destroy(new SafeHttpRequestError("The request timed out."));
    }, timeoutMs);

    const finish = (error?: Error, response?: HopResponse) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      if (error) reject(error);
      else if (response) resolve(response);
      else reject(new SafeHttpRequestError("The request failed."));
    };

    function onResponse(response: IncomingMessage) {
      const contentLength = Number(response.headers["content-length"]);
      if (Number.isFinite(contentLength) && contentLength > MAX_RESPONSE_BYTES) {
        request.destroy(new SafeHttpRequestError("The response exceeded the size limit."));
        return;
      }

      let decoder;
      try {
        decoder = getDecoder(String(response.headers["content-encoding"] ?? ""));
      } catch (error) {
        request.destroy(error instanceof Error ? error : new SafeHttpRequestError("The response could not be decoded."));
        return;
      }

      const output = decoder ?? response;
      const chunks: Buffer[] = [];
      let wireBytes = 0;
      let decodedBytes = 0;
      response.on("data", (chunk: Buffer | string) => {
        wireBytes += Buffer.byteLength(chunk);
        if (wireBytes > MAX_RESPONSE_BYTES) {
          request.destroy(new SafeHttpRequestError("The response exceeded the size limit."));
        }
      });
      if (decoder) response.pipe(decoder);
      output.on("data", (chunk: Buffer | string) => {
        const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
        decodedBytes += buffer.length;
        if (decodedBytes > MAX_RESPONSE_BYTES) {
          request.destroy(new SafeHttpRequestError("The response exceeded the size limit."));
          return;
        }
        chunks.push(buffer);
      });
      output.once("error", (error: Error) => finish(
        error instanceof SafeHttpRequestError ? error : new SafeHttpRequestError("The response could not be decoded."),
      ));
      output.once("end", () => finish(undefined, {
        status: response.statusCode ?? 0,
        statusText: response.statusMessage ?? "",
        headers: headersToRecord(response.headers),
        body: Buffer.concat(chunks),
      }));
    }

    request.once("socket", (socket) => {
      const verifyPeer = () => {
        const remoteAddress = socket.remoteAddress;
        if (!remoteAddress || !addressMatches(remoteAddress, address.address)) {
          request.destroy(new SafeHttpRequestError("The connected address did not match the resolved host."));
        }
      };
      if (socket.connecting) socket.once("connect", verifyPeer);
      else verifyPeer();
    });
    request.once("error", (error: Error) => {
      finish(error instanceof SafeHttpRequestError ? error : new SafeHttpRequestError("The request failed."));
    });
    request.end(body);
  });
}

export async function safeHttpRequest(options: {
  url: string;
  method: string;
  headers?: Record<string, string>;
  params?: Record<string, string | string[]>;
  body?: string;
}, allowPrivateNetwork = false) {
  let url = validateUrl(options.url);
  for (const [key, storedValue] of Object.entries(options.params ?? {})) {
    const values = Array.isArray(storedValue) ? storedValue : [storedValue];
    for (const value of values) url.searchParams.append(key, value);
  }

  let method = options.method.toUpperCase();
  let body = options.body;
  const headers = { ...(options.headers ?? {}) };
  const startedAt = Date.now();
  const deadline = startedAt + REQUEST_TIMEOUT_MS;
  let redirects = 0;

  while (true) {
    const remaining = deadline - Date.now();
    if (remaining <= 0) throw new SafeHttpRequestError("The request timed out.");
    const address = await withTimeout(resolveDestination(url, allowPrivateNetwork), remaining);
    const requestTimeout = deadline - Date.now();
    if (requestTimeout <= 0) throw new SafeHttpRequestError("The request timed out.");
    const response = await requestOneHop(url, address, method, headers, body, requestTimeout);
    const location = response.headers.location;
    const isRedirect = [301, 302, 303, 307, 308].includes(response.status) && location !== undefined;

    if (!isRedirect) {
      const text = response.body.toString("utf8");
      let data: unknown = text;
      try {
        data = JSON.parse(text);
      } catch {
        // Keep non-JSON responses as text.
      }
      return {
        status: response.status,
        statusText: response.statusText,
        headers: response.headers,
        data,
        size: response.body.length,
      };
    }

    if (redirects >= MAX_REDIRECTS) {
      throw new SafeHttpRequestError("The request exceeded the redirect limit.");
    }
    redirects += 1;
    let nextUrl: URL;
    try {
      nextUrl = validateUrl(new URL(location, url).toString());
    } catch (error) {
      if (error instanceof SafeHttpRequestError) throw error;
      throw new SafeHttpRequestError("The redirect URL is invalid.");
    }

    if (url.origin !== nextUrl.origin) {
      for (const name of Object.keys(headers)) {
        if (["authorization", "cookie", "proxy-authorization"].includes(name.toLowerCase())) {
          delete headers[name];
        }
      }
    }
    if ((response.status === 303 && method !== "HEAD")
      || ((response.status === 301 || response.status === 302) && method === "POST")) {
      method = "GET";
      body = undefined;
      for (const name of Object.keys(headers)) {
        if (["content-type", "content-length", "transfer-encoding"].includes(name.toLowerCase())) {
          delete headers[name];
        }
      }
    }
    url = nextUrl;
  }
}
