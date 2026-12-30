import { describe, expect, it } from "vitest";
import { buildRequestConfig } from "./request-config";

describe("buildRequestConfig", () => {
  it("skips disabled or empty rows and keeps repeated query parameters", () => {
    const config = buildRequestConfig({
      method: "POST",
      headers: [
        { key: "X-Keep", value: "yes", enabled: true },
        { key: "X-Skip", value: "no", enabled: false },
        { key: "X-Empty", value: "", enabled: true },
      ],
      parameters: [
        { key: "tag", value: "first", enabled: true },
        { key: "tag", value: "second", enabled: true },
        { key: "skip", value: "no", enabled: false },
        { key: "empty", value: "", enabled: true },
      ],
      body: "payload",
      bodyContentType: "text/plain",
    });

    expect(config.headers).toEqual({
      "X-Keep": "yes",
      "Content-Type": "text/plain",
    });
    expect(config.params).toEqual({ tag: ["first", "second"] });
    expect(config.data).toBe("payload");
  });

  it("supports saved object data and preserves an explicit content type", () => {
    const config = buildRequestConfig({
      method: "PATCH",
      headers: { authorization: "Bearer token", "Content-Type": "application/xml" },
      parameters: { tag: ["one", "two"], empty: "" },
      body: "<payload />",
      bodyContentType: "text/plain",
    });

    expect(config.headers).toEqual({
      authorization: "Bearer token",
      "Content-Type": "application/xml",
    });
    expect(config.params).toEqual({ tag: ["one", "two"] });
    expect(config.bodyContentType).toBe("application/xml");
  });

  it("does not include a body or inferred content type for GET", () => {
    const config = buildRequestConfig({
      method: "GET",
      headers: [],
      body: "must not be sent",
      bodyContentType: "text/plain",
    });

    expect(config).not.toHaveProperty("data");
    expect(config.headers).not.toHaveProperty("Content-Type");
  });
});
