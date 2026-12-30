import assert from "node:assert/strict";
import { test } from "node:test";
import { getInternalReturnPath } from "./auth-redirect.ts";

test("keeps local invite paths and their query strings", () => {
  assert.equal(
    getInternalReturnPath("/invite/token-123?source=email"),
    "/invite/token-123?source=email",
  );
});

test("rejects external callback URLs", () => {
  assert.equal(getInternalReturnPath("https://example.com/steal"), "/");
  assert.equal(getInternalReturnPath("//example.com/steal"), "/");
  assert.equal(getInternalReturnPath("/\\\\example.com/steal"), "/");
});
