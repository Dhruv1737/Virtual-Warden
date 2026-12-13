import { describe, expect, it } from "vitest";
import { loginSchema, resetSchema, signupSchema } from "@/lib/validation.js";

describe("signupSchema", () => {
  it("trims and lowercases the email", () => {
    const result = signupSchema.parse({ email: "  Student@Example.COM ", password: "longenough1" });
    expect(result.email).toBe("student@example.com");
  });

  it("rejects short and over-long passwords", () => {
    expect(signupSchema.safeParse({ email: "a@b.co", password: "short" }).success).toBe(false);
    expect(signupSchema.safeParse({ email: "a@b.co", password: "x".repeat(73) }).success).toBe(false);
  });

  it("rejects an invalid email", () => {
    expect(signupSchema.safeParse({ email: "not-an-email", password: "longenough1" }).success).toBe(false);
  });
});

describe("loginSchema", () => {
  it("does not enforce the minimum length on login", () => {
    expect(loginSchema.safeParse({ email: "a@b.co", password: "x" }).success).toBe(true);
  });
});

describe("resetSchema", () => {
  it("needs a token and a valid new password", () => {
    expect(resetSchema.safeParse({ token: "t".repeat(20), password: "longenough1" }).success).toBe(true);
    expect(resetSchema.safeParse({ token: "short", password: "longenough1" }).success).toBe(false);
  });
});