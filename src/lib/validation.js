import { z } from "zod";
import { MIN_PASSWORD_LENGTH } from "./constants.js";

const email = z.string().trim().toLowerCase().max(254).pipe(z.email());

// bcrypt only uses the first 72 bytes, so cap the length.
const newPassword = z.string().min(MIN_PASSWORD_LENGTH).max(72);

const token = z.string().min(10).max(200);

export const signupSchema = z.object({ email, password: newPassword });
export const loginSchema = z.object({ email, password: z.string().min(1).max(72) });
export const emailOnlySchema = z.object({ email });
export const tokenSchema = z.object({ token });
export const resetSchema = z.object({ token, password: newPassword });

export const createUserSchema = z.object({
  name: z.string().trim().min(1).max(100),
  email,
  role: z.enum(["STAFF", "WARDEN", "CHIEF_WARDEN"]),
});

export const setActiveSchema = z.object({ active: z.boolean() });

const idField = z.string().min(1).max(64);

export const wardenAssignSchema = z.object({
  userId: idField,
  hostelId: idField,
  assigned: z.boolean(),
});

export const staffAssignSchema = z.object({
  hostelId: idField,
  categoryId: idField,
  userId: idField.nullable(),
  backupUserId: idField.nullable(),
});

export const complaintSchema = z.object({
  categoryId: idField,
  title: z.string().trim().min(5).max(120),
  description: z.string().trim().min(10).max(2000),
  isUrgentFlag: z.boolean().default(false),
});

export const commentSchema = z.object({
  body: z.string().trim().min(1).max(1000),
  isInternal: z.boolean().default(false),
});