import { describe, expect, it } from "vitest";
import { applyAuthToHeaders, parseAuthFromHeaders } from "./auth";

describe("request auth helpers", () => {
  it("round-trips Bearer token auth including environment placeholders", () => {
    const headers = applyAuthToHeaders(
      JSON.stringify([{ key: "Accept", value: "application/json", enabled: true }]),
      { type: "bearer", token: "{{API_TOKEN}}" },
    );

    expect(JSON.parse(headers)).toEqual([
      { key: "Accept", value: "application/json", enabled: true },
      { key: "Authorization", value: "Bearer {{API_TOKEN}}", enabled: true },
    ]);
    expect(parseAuthFromHeaders(headers)).toEqual({
      type: "bearer",
      token: "{{API_TOKEN}}",
    });
  });

  it("round-trips Basic auth with colons in password and UTF-8 characters", () => {
    const headers = applyAuthToHeaders(undefined, {
      type: "basic",
      username: "user@example.com",
      password: "p@ss:wörd:🔐",
    });

    expect(parseAuthFromHeaders(headers)).toEqual({
      type: "basic",
      username: "user@example.com",
      password: "p@ss:wörd:🔐",
    });
  });

  it("replaces case-insensitive authorization headers and clears on none", () => {
    const existing = JSON.stringify({
      authorization: "Bearer old-token",
      "X-Trace": "1",
    });

    const updated = applyAuthToHeaders(existing, { type: "bearer", token: "new-token" });
    expect(JSON.parse(updated)).toEqual([
      { key: "X-Trace", value: "1", enabled: true },
      { key: "Authorization", value: "Bearer new-token", enabled: true },
    ]);

    const cleared = applyAuthToHeaders(updated, { type: "none" });
    expect(JSON.parse(cleared)).toEqual([
      { key: "X-Trace", value: "1", enabled: true },
    ]);
    expect(parseAuthFromHeaders(cleared)).toEqual({ type: "none" });
  });

  it("returns none for disabled or malformed Authorization headers", () => {
    expect(
      parseAuthFromHeaders(
        JSON.stringify([{ key: "Authorization", value: "Bearer secret", enabled: false }]),
      ),
    ).toEqual({ type: "none" });

    expect(
      parseAuthFromHeaders(JSON.stringify({ Authorization: "Basic !!!invalid!!!" })),
    ).toEqual({ type: "none" });

    expect(
      parseAuthFromHeaders(JSON.stringify({ Authorization: "Digest realm=test" })),
    ).toEqual({ type: "none" });
  });

  it("preserves bearer and basic mode with empty inputs while editing", () => {
    const bearer = applyAuthToHeaders(undefined, { type: "bearer", token: "" });
    expect(parseAuthFromHeaders(bearer)).toEqual({ type: "bearer", token: "" });

    const basic = applyAuthToHeaders(undefined, { type: "basic", username: "", password: "" });
    expect(parseAuthFromHeaders(basic)).toEqual({ type: "basic", username: "", password: "" });
  });
});
