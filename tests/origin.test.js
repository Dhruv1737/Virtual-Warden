import { describe, expect, it } from "vitest";
import { isAllowedOrigin } from "@/lib/origin.js";

const APP = "http://localhost:3000";

describe("isAllowedOrigin", () => {
  it("accepts the app's own origin", () => {
    expect(isAllowedOrigin("http://localhost:3000", APP)).toBe(true);
  });

  it("ignores a trailing path or slash in APP_URL", () => {
    expect(isAllowedOrigin("http://localhost:3000", "http://localhost:3000/")).toBe(true);
  });

  it("rejects a different host", () => {
    expect(isAllowedOrigin("https://evil.example", APP)).toBe(false);
  });

  it("rejects a different port or scheme", () => {
    expect(isAllowedOrigin("http://localhost:3001", APP)).toBe(false);
    expect(isAllowedOrigin("https://localhost:3000", APP)).toBe(false);
  });

  it("rejects a missing or malformed origin", () => {
    expect(isAllowedOrigin(null, APP)).toBe(false);
    expect(isAllowedOrigin("", APP)).toBe(false);
    expect(isAllowedOrigin("not a url", APP)).toBe(false);
  });
});