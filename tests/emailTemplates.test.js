import { describe, expect, it } from "vitest";
import { accountExistsEmail, resetEmail, verifyEmail } from "@/lib/email/templates.js";

describe("email templates", () => {
  it("includes the link in each email", () => {
    expect(verifyEmail("https://app.test/verify-email?token=abc").text).toContain("token=abc");
    expect(resetEmail("https://app.test/reset-password?token=xyz").text).toContain("token=xyz");
    expect(accountExistsEmail("https://app.test/login").text).toContain("https://app.test/login");
  });

  it("gives every email a subject", () => {
    for (const mail of [verifyEmail("u"), resetEmail("u"), accountExistsEmail("u")]) {
      expect(mail.subject.length).toBeGreaterThan(0);
    }
  });
});