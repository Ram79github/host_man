import { REST_METHOD } from "@prisma/client";
import { encodeBase64Utf8 } from "./auth";
import { buildRequestConfig } from "./request-config";

const MAX_CURL_INPUT_LENGTH = 64_000;
const SUPPORTED_METHODS = new Set<string>(Object.values(REST_METHOD));

const SKIPPED_VALUE_FLAGS = new Set([
  "-F",
  "--form",
  "-b",
  "--cookie",
  "-e",
  "--referer",
  "-A",
  "--user-agent",
  "-x",
  "--proxy",
  "--cert",
  "--key",
  "-o",
  "--output",
  "-m",
  "--max-time",
  "--connect-timeout",
  "--resolve",
]);

const SKIPPED_BOOLEAN_FLAGS = new Set([
  "-k",
  "--insecure",
  "-L",
  "--location",
  "--compressed",
  "-s",
  "--silent",
  "-S",
  "--show-error",
  "-i",
  "--include",
  "-v",
  "--verbose",
  "-I",
  "--head",
]);

export type ParsedCurlRequest = {
  method: REST_METHOD;
  url: string;
  headers: Array<{ key: string; value: string; enabled: boolean }>;
  body: string;
  bodyContentType: string;
};

export type ParseCurlResult =
  | { ok: true; request: ParsedCurlRequest; warnings: string[] }
  | { ok: false; error: string };

function tokenizeCurl(input: string): { ok: true; tokens: string[] } | { ok: false; error: string } {
  const tokens: string[] = [];
  let current = "";
  let inToken = false;
  let quote: "'" | '"' | null = null;

  for (let i = 0; i < input.length; i += 1) {
    const ch = input[i];

    if (quote === "'") {
      if (ch === "'") {
        quote = null;
      } else {
        current += ch;
      }
      continue;
    }

    if (quote === '"') {
      if (ch === "\\") {
        const next = input[i + 1];
        if (next === "\r" && input[i + 2] === "\n") {
          i += 2;
          continue;
        }
        if (next === "\n") {
          i += 1;
          continue;
        }
        if (next === '"' || next === "\\" || next === "$" || next === "`") {
          current += next;
          i += 1;
        } else {
          current += ch;
        }
      } else if (ch === '"') {
        quote = null;
      } else {
        current += ch;
      }
      continue;
    }

    if (ch === "\\") {
      const next = input[i + 1];
      if (next === "\r" && input[i + 2] === "\n") {
        i += 2;
        continue;
      }
      if (next === "\n") {
        i += 1;
        continue;
      }
      if (next !== undefined) {
        current += next;
        inToken = true;
        i += 1;
      }
      continue;
    }

    if (ch === "'" || ch === '"') {
      quote = ch;
      inToken = true;
      continue;
    }

    if (/\s/.test(ch)) {
      if (inToken) {
        tokens.push(current);
        current = "";
        inToken = false;
      }
      continue;
    }

    current += ch;
    inToken = true;
  }

  if (quote !== null) {
    return { ok: false, error: "Unclosed quote in cURL command." };
  }
  if (inToken) {
    tokens.push(current);
  }
  return { ok: true, tokens };
}

function readFlagValue(
  tokens: string[],
  index: number,
  flag: string,
): { value: string; nextIndex: number } | null {
  const token = tokens[index];
  if (token.startsWith(`${flag}=`)) {
    return { value: token.slice(flag.length + 1), nextIndex: index };
  }
  if (token === flag) {
    if (index + 1 >= tokens.length) return null;
    return { value: tokens[index + 1], nextIndex: index + 1 };
  }
  if (flag.length === 2 && token.startsWith(flag) && token.length > 2) {
    return { value: token.slice(2), nextIndex: index };
  }
  return null;
}

function isAllowedCurlUrl(url: string): boolean {
  const trimmed = url.trim();
  if (/^\{\{\s*[A-Za-z_][A-Za-z0-9_.-]*\s*\}\}/.test(trimmed)) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function parseCurlCommand(rawInput: string): ParseCurlResult {
  const input = rawInput.trim();
  if (!input) {
    return { ok: false, error: "Paste a cURL command to import." };
  }
  if (input.length > MAX_CURL_INPUT_LENGTH) {
    return { ok: false, error: "cURL command is too large (max 64 KB)." };
  }

  const tokenized = tokenizeCurl(input);
  if (!tokenized.ok) return tokenized;

  const { tokens } = tokenized;
  if (tokens.length === 0 || tokens[0].toLowerCase() !== "curl") {
    return { ok: false, error: 'Command must start with "curl".' };
  }

  let explicitMethod: string | null = null;
  let forceGet = false;
  let url = "";
  const headers: Array<{ key: string; value: string; enabled: boolean }> = [];
  const dataParts: string[] = [];
  const warnings: string[] = [];
  const warnedFlags = new Set<string>();

  const warnSkipped = (flag: string) => {
    if (warnedFlags.has(flag)) return;
    warnedFlags.add(flag);
    warnings.push(`Ignored unsupported flag: ${flag}`);
  };

  for (let i = 1; i < tokens.length; i += 1) {
    const token = tokens[i];

    const methodMatch =
      readFlagValue(tokens, i, "-X") ?? readFlagValue(tokens, i, "--request");
    if (methodMatch) {
      explicitMethod = methodMatch.value.trim().toUpperCase();
      i = methodMatch.nextIndex;
      continue;
    }

    const headerMatch =
      readFlagValue(tokens, i, "-H") ?? readFlagValue(tokens, i, "--header");
    if (headerMatch) {
      const colon = headerMatch.value.indexOf(":");
      if (colon > 0) {
        const key = headerMatch.value.slice(0, colon).trim();
        const value = headerMatch.value.slice(colon + 1).trim();
        if (key) headers.push({ key, value, enabled: true });
      }
      i = headerMatch.nextIndex;
      continue;
    }

    const dataMatch =
      readFlagValue(tokens, i, "-d") ??
      readFlagValue(tokens, i, "--data") ??
      readFlagValue(tokens, i, "--data-raw") ??
      readFlagValue(tokens, i, "--data-binary") ??
      readFlagValue(tokens, i, "--data-urlencode");
    if (dataMatch) {
      dataParts.push(dataMatch.value);
      i = dataMatch.nextIndex;
      continue;
    }

    const userMatch =
      readFlagValue(tokens, i, "-u") ?? readFlagValue(tokens, i, "--user");
    if (userMatch) {
      const credentials = userMatch.value.includes(":")
        ? userMatch.value
        : `${userMatch.value}:`;
      for (let j = headers.length - 1; j >= 0; j -= 1) {
        if (headers[j].key.toLowerCase() === "authorization") {
          headers.splice(j, 1);
        }
      }
      headers.push({
        key: "Authorization",
        value: `Basic ${encodeBase64Utf8(credentials)}`,
        enabled: true,
      });
      i = userMatch.nextIndex;
      continue;
    }

    const urlMatch = readFlagValue(tokens, i, "--url");
    if (urlMatch) {
      url = urlMatch.value.trim();
      i = urlMatch.nextIndex;
      continue;
    }

    if (token === "-G" || token === "--get") {
      forceGet = true;
      continue;
    }

    if (token.includes("=")) {
      const flagName = token.slice(0, token.indexOf("="));
      if (SKIPPED_VALUE_FLAGS.has(flagName)) {
        warnSkipped(flagName);
        continue;
      }
    }

    if (SKIPPED_VALUE_FLAGS.has(token)) {
      warnSkipped(token);
      if (i + 1 < tokens.length) i += 1;
      continue;
    }

    if (SKIPPED_BOOLEAN_FLAGS.has(token)) {
      warnSkipped(token);
      continue;
    }

    if (token.startsWith("-")) {
      warnSkipped(token);
      continue;
    }

    if (!url) {
      url = token.trim();
    }
  }

  if (!url) {
    return { ok: false, error: "Could not find a URL in the cURL command." };
  }
  if (!isAllowedCurlUrl(url)) {
    return { ok: false, error: "Only http://, https://, or {{VARIABLE}} URLs are supported." };
  }

  let methodName = forceGet
    ? "GET"
    : explicitMethod ?? (dataParts.length > 0 ? "POST" : "GET");

  if (!SUPPORTED_METHODS.has(methodName)) {
    return {
      ok: false,
      error: `Unsupported HTTP method: ${methodName}. Supported: ${[...SUPPORTED_METHODS].join(", ")}.`,
    };
  }
  methodName = methodName as REST_METHOD;

  const contentTypeHeader = headers
    .filter((header) => header.key.toLowerCase() === "content-type")
    .at(-1)?.value;

  return {
    ok: true,
    request: {
      method: methodName as REST_METHOD,
      url,
      headers,
      body: methodName === "GET" ? "" : dataParts.join("&"),
      bodyContentType: contentTypeHeader || "application/json",
    },
    warnings,
  };
}

export function escapeShellSingleQuoted(value: string): string {
  return `'${value.replace(/'/g, "'\\''")}'`;
}

function appendQueryParams(baseUrl: string, params: Record<string, string | string[]>): string {
  const entries: string[] = [];
  for (const [key, rawValue] of Object.entries(params)) {
    const values = Array.isArray(rawValue) ? rawValue : [rawValue];
    for (const value of values) {
      entries.push(`${encodeURIComponent(key)}=${encodeURIComponent(value)}`);
    }
  }
  if (entries.length === 0) return baseUrl;

  const hashIndex = baseUrl.indexOf("#");
  const withoutHash = hashIndex === -1 ? baseUrl : baseUrl.slice(0, hashIndex);
  const hash = hashIndex === -1 ? "" : baseUrl.slice(hashIndex);
  const separator = withoutHash.includes("?")
    ? withoutHash.endsWith("?") || withoutHash.endsWith("&") ? "" : "&"
    : "?";
  return `${withoutHash}${separator}${entries.join("&")}${hash}`;
}

export function formatCurlCommand(input: {
  method: string;
  url: string;
  headers?: string;
  parameters?: string;
  body?: string;
  bodyContentType?: string;
}): { command: string; hasSensitiveHeaders: boolean } {
  const config = buildRequestConfig({
    method: input.method,
    headers: input.headers,
    parameters: input.parameters,
    body: input.body,
    bodyContentType: input.bodyContentType,
  });

  const url = appendQueryParams(input.url.trim(), config.params);
  const lines = [`curl -X ${input.method.toUpperCase()} ${escapeShellSingleQuoted(url)}`];

  let hasSensitiveHeaders = false;
  for (const [name, value] of Object.entries(config.headers)) {
    if (["authorization", "cookie", "proxy-authorization"].includes(name.toLowerCase())) {
      hasSensitiveHeaders = true;
    }
    lines.push(`  -H ${escapeShellSingleQuoted(`${name}: ${value}`)}`);
  }

  if (config.data !== undefined) {
    lines.push(`  --data-raw ${escapeShellSingleQuoted(config.data)}`);
  }

  return {
    command: lines.join(" \\\n"),
    hasSensitiveHeaders,
  };
}
