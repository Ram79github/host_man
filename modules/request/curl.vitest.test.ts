import { describe, expect, it } from "vitest";
import { REST_METHOD } from "@prisma/client";
import { escapeShellSingleQuoted, formatCurlCommand, parseCurlCommand } from "./curl";

describe("cURL import and export", () => {
  it("parses multiline POST requests with headers, JSON body, and inferred content type", () => {
    const result = parseCurlCommand(`
      curl -X PATCH https://api.example.com/users/1 \\
        -H "Accept: application/json" \\
        -H "Content-Type: application/json" \\
        --data-raw '{"name":"Ada","note":"it'\\''s fine"}'
    `);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.request).toEqual({
      method: REST_METHOD.PATCH,
      url: "https://api.example.com/users/1",
      headers: [
        { key: "Accept", value: "application/json", enabled: true },
        { key: "Content-Type", value: "application/json", enabled: true },
      ],
      body: '{"name":"Ada","note":"it\'s fine"}',
      bodyContentType: "application/json",
    });
    expect(result.warnings).toEqual([]);
  });

  it("converts -u credentials into a Basic Authorization header", () => {
    const result = parseCurlCommand("curl -u alice:s3cr:et https://api.example.com/private");
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.request.headers).toEqual([
      {
        key: "Authorization",
        value: `Basic ${Buffer.from("alice:s3cr:et", "utf8").toString("base64")}`,
        enabled: true,
      },
    ]);
  });

  it("infers POST when data is provided without -X and warns on unsupported flags", () => {
    const result = parseCurlCommand(
      'curl -k --compressed -d "a=1" -d "b=2" https://api.example.com/submit',
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.request.method).toBe(REST_METHOD.POST);
    expect(result.request.body).toBe("a=1&b=2");
    expect(result.warnings).toEqual([
      "Ignored unsupported flag: -k",
      "Ignored unsupported flag: --compressed",
    ]);
  });

  it("rejects non-curl, disallowed schemes, unclosed quotes, and oversized input", () => {
    expect(parseCurlCommand("wget https://example.com").ok).toBe(false);
    expect(parseCurlCommand("curl file:///etc/passwd").ok).toBe(false);
    expect(parseCurlCommand("curl 'https://example.com").ok).toBe(false);
    expect(parseCurlCommand(`curl https://example.com/${"a".repeat(65_000)}`).ok).toBe(false);
  });

  it("allows {{BASE_URL}} variable URLs on import", () => {
    const result = parseCurlCommand("curl {{BASE_URL}}/items");
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.request.url).toBe("{{BASE_URL}}/items");
  });

  it("exports cURL safely with single-quote escaping and repeated query params", () => {
    expect(escapeShellSingleQuoted("$(id) 'quoted' `uname`")).toBe("'$(id) '\\''quoted'\\'' `uname`'");

    const exported = formatCurlCommand({
      method: "POST",
      url: "https://api.example.com/items",
      headers: JSON.stringify([
        { key: "Authorization", value: "Bearer secret", enabled: true },
        { key: "X-Skip", value: "no", enabled: false },
      ]),
      parameters: JSON.stringify([
        { key: "tag", value: "one", enabled: true },
        { key: "tag", value: "two", enabled: true },
        { key: "skip", value: "x", enabled: false },
      ]),
      body: '{"cmd":"$(whoami); rm -rf /"}',
      bodyContentType: "application/json",
    });

    expect(exported.hasSensitiveHeaders).toBe(true);
    expect(exported.command).toContain("curl -X POST 'https://api.example.com/items?tag=one&tag=two'");
    expect(exported.command).toContain("-H 'Authorization: Bearer secret'");
    expect(exported.command).not.toContain("X-Skip");
    expect(exported.command).toContain("--data-raw '{\"cmd\":\"$(whoami); rm -rf /\"}'");
  });

  it("omits body and inferred Content-Type when exporting GET requests", () => {
    const exported = formatCurlCommand({
      method: "GET",
      url: "{{BASE_URL}}/users",
      body: "must not appear",
      bodyContentType: "text/plain",
    });

    expect(exported.hasSensitiveHeaders).toBe(false);
    expect(exported.command).toBe("curl -X GET '{{BASE_URL}}/users'");
  });
});
