export type AuthConfig =
  | { type: "none" }
  | { type: "bearer"; token: string }
  | { type: "basic"; username: string; password: string };

type HeaderRow = { key: string; value: string; enabled: boolean };

export function encodeBase64Utf8(value: string): string {
  const bytes = new TextEncoder().encode(value);
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary);
}

export function decodeBase64Utf8(value: string): string | null {
  try {
    const binary = atob(value.trim());
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return null;
  }
}

function parseHeaderRows(headers?: string): HeaderRow[] {
  if (!headers) return [];
  try {
    const stored: unknown = JSON.parse(headers);
    if (Array.isArray(stored)) {
      return stored
        .filter((row): row is Record<string, unknown> => typeof row === "object" && row !== null)
        .map((row) => ({
          key: typeof row.key === "string" ? row.key : "",
          value: typeof row.value === "string" ? row.value : String(row.value ?? ""),
          enabled: row.enabled !== false,
        }));
    }
    if (typeof stored === "object" && stored !== null) {
      return Object.entries(stored).flatMap(([key, rawValue]) =>
        (Array.isArray(rawValue) ? rawValue : [rawValue]).map((value) => ({
          key,
          value: typeof value === "string" ? value : String(value ?? ""),
          enabled: true,
        })),
      );
    }
    return [];
  } catch {
    return [];
  }
}

export function parseAuthFromHeaders(headers?: string): AuthConfig {
  const rows = parseHeaderRows(headers);
  let authValue: string | null = null;
  for (const row of rows) {
    if (row.enabled && row.key.trim().toLowerCase() === "authorization") {
      authValue = row.value;
    }
  }
  if (authValue === null) return { type: "none" };

  if (/^bearer /i.test(authValue)) {
    return { type: "bearer", token: authValue.slice(7) };
  }

  if (/^basic /i.test(authValue)) {
    const encoded = authValue.slice(6);
    if (!encoded.trim()) return { type: "basic", username: "", password: "" };
    const decoded = decodeBase64Utf8(encoded);
    if (decoded === null) return { type: "none" };
    const separator = decoded.indexOf(":");
    if (separator === -1) return { type: "none" };
    return {
      type: "basic",
      username: decoded.slice(0, separator),
      password: decoded.slice(separator + 1),
    };
  }

  return { type: "none" };
}

export function applyAuthToHeaders(headers: string | undefined, auth: AuthConfig): string {
  const nextRows = parseHeaderRows(headers).filter(
    (row) => row.key.trim().toLowerCase() !== "authorization",
  );

  if (auth.type === "bearer") {
    nextRows.push({
      key: "Authorization",
      value: `Bearer ${auth.token}`,
      enabled: true,
    });
  } else if (auth.type === "basic") {
    nextRows.push({
      key: "Authorization",
      value: `Basic ${encodeBase64Utf8(`${auth.username}:${auth.password}`)}`,
      enabled: true,
    });
  }

  return JSON.stringify(nextRows);
}
