import { z } from "zod";

export const TIMEZONE = "Asia/Kolkata";

const envSchema = z.object({
  DATABASE_URL: z.string().min(1),
  APP_URL: z.string().min(1).default("http://localhost:3000"),
  SMTP_HOST: z.string().default(""),
  SMTP_PORT: z.string().default("587"),
  SMTP_USER: z.string().default(""),
  SMTP_PASS: z.string().default(""),
  EMAIL_FROM: z.string().min(1).default("Virtual Warden <no-reply@example.com>"),
  JOB_SECRET: z.string().min(16),
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
});

let cached;

export function getConfig() {
  if (!cached) {
    const parsed = envSchema.safeParse(process.env);
    if (!parsed.success) {
      const problems = parsed.error.issues
        .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
        .join("; ");
      throw new Error(`Invalid environment configuration: ${problems}`);
    }
    cached = parsed.data;
  }
  return cached;
}