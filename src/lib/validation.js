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