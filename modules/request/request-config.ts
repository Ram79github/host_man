type StoredRows = unknown;
type RequestParams = Record<string, string | string[]>;

type RequestConfigInput = {
  method: string;
  headers?: StoredRows;
  parameters?: StoredRows;
  body?: string;
  bodyContentType?: string;
};

function decodeStoredRows(value: StoredRows): unknown {
  if (typeof value !== "string") return value;
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

function toPairs(value: StoredRows): Array<[string, string]> {
  const decoded = decodeStoredRows(value);
  const pairs: Array<[string, string]> = [];
  const addPair = (key: unknown, rawValue: unknown, enabled = true) => {
    if (!enabled || typeof key !== "string" || !key.trim()) return;
    const values = Array.isArray(rawValue) ? rawValue : [rawValue];
    for (const value of values) {
      if (value === null || value === undefined) continue;
      const stringValue = String(value);
      if (stringValue.trim()) pairs.push([key, stringValue]);
    }
  };

  if (Array.isArray(decoded)) {
    for (const row of decoded) {
      if (typeof row !== "object" || row === null) continue;
      const item = row as Record<string, unknown>;
      addPair(item.key, item.value, item.enabled !== false);
    }
  } else if (typeof decoded === "object" && decoded !== null) {
    for (const [key, value] of Object.entries(decoded)) addPair(key, value);
  }
  return pairs;
}

function toHeaderRecord(value: StoredRows): Record<string, string> {
  const headers: Record<string, string> = {};
  for (const [key, headerValue] of toPairs(value)) {
    const existing = Object.keys(headers).find((name) => name.toLowerCase() === key.toLowerCase());
    headers[existing ?? key] = headerValue;
  }
  return headers;
}

function addContentTypeForSave(value: unknown, contentType: string): unknown {
  if (Array.isArray(value)) {
    return [...value, { key: "Content-Type", value: contentType, enabled: true }];
  }
  if (typeof value === "object" && value !== null) {
    const headers: Record<string, unknown> = Object.fromEntries(Object.entries(value));
    for (const key of Object.keys(headers)) {
      if (key.toLowerCase() === "content-type") delete headers[key];
    }
    return { ...headers, "Content-Type": contentType };
  }
  return [{ key: "Content-Type", value: contentType, enabled: true }];
}

function toParameterRecord(value: StoredRows): RequestParams {
  const params: RequestParams = {};
  for (const [key, parameterValue] of toPairs(value)) {
    const existing = params[key];
    if (existing === undefined) params[key] = parameterValue;
    else if (Array.isArray(existing)) existing.push(parameterValue);
    else params[key] = [existing, parameterValue];
  }
  return params;
}

export function buildRequestConfig(input: RequestConfigInput) {
  const headers = toHeaderRecord(input.headers);
  const params = toParameterRecord(input.parameters);
  const method = input.method.toUpperCase();
  const explicitContentType = Object.entries(headers)
    .find(([name]) => name.toLowerCase() === "content-type")?.[1];
  const bodyContentType = explicitContentType
    || input.bodyContentType?.trim()
    || "application/json";
  const hasBody = method !== "GET" && input.body !== undefined && input.body !== "";
  const storedHeaders = decodeStoredRows(input.headers);

  if (hasBody && !explicitContentType) headers["Content-Type"] = bodyContentType;

  return {
    headers,
    headersForSave: hasBody && !explicitContentType
      ? addContentTypeForSave(storedHeaders, bodyContentType)
      : storedHeaders,
    params,
    paramsSerializer: { indexes: null },
    bodyContentType,
    ...(hasBody ? { data: input.body } : {}),
  };
}
