import { getCurrentUser } from "./getCurrentUser.js";

// Returns { user } or { error } where error is a ready-to-return Response.
export async function requireUser({ allowUnverified = false } = {}) {
  const user = await getCurrentUser();
  if (!user) {
    return { error: Response.json({ error: "Not logged in." }, { status: 401 }) };
  }
  if (!allowUnverified && !user.emailVerifiedAt) {
    return { error: Response.json({ error: "Verify your email first." }, { status: 403 }) };
  }
  return { user };
}

export async function requireRole(...roles) {
  const result = await requireUser();
  if (result.error) return result;
  if (!roles.includes(result.user.role)) {
    return { error: Response.json({ error: "Not allowed." }, { status: 403 }) };
  }
  return result;
}