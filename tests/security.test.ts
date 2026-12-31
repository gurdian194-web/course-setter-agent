import { describe, expect, it } from "vitest";
import { allowRequest, clip, optionalEmail, secretsMatch } from "../src/security";

describe("request security", () => {
  it("rejects invalid emails and clips oversized text", () => {
    expect(() => optionalEmail("not-an-email")).toThrow(/valid email/);
    expect(clip("abcdef", 3)).toBe("abc");
  });

  it("rate-limits a noisy client", () => {
    const key = `test-${Date.now()}`;
    expect(allowRequest(key, 2, 10_000, 1)).toBe(true);
    expect(allowRequest(key, 2, 10_000, 2)).toBe(true);
    expect(allowRequest(key, 2, 10_000, 3)).toBe(false);
  });

  it("compares webhook secrets without leaking length through early exit on content", () => {
    expect(secretsMatch("abc", "abc")).toBe(true);
    expect(secretsMatch("abc", "abd")).toBe(false);
    expect(secretsMatch("abc", "ab")).toBe(false);
  });
});
