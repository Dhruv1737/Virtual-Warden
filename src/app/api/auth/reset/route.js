import { db } from "@/lib/db.js";
import { resetSchema } from "@/lib/validation.js";
import { hashPassword } from "@/lib/auth/password.js";
import { hashToken } from "@/lib/auth/tokens.js";
import { isSameOrigin, getIp } from "@/lib/origin.js";
import { isBlocked, recordHit } from "@/lib/rateLimit.js";

const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 10;

const INVALID = { error: "This link is invalid or has expired." };

export async function POST(request) {
  if (!isSameOrigin(request)) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  const ipKey = `reset:ip:${getIp(request)}`;
  if (await isBlocked(ipKey, MAX_ATTEMPTS, WINDOW_MS)) {
    return Response.json({ error: "Too many attempts. Try again later." }, { status: 429 });
  }
  await recordHit(ipKey, WINDOW_MS);

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json(INVALID, { status: 400 });
  }

  const parsed = resetSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: "Enter a new password of 8 to 72 characters, or request a new link." },
      { status: 400 }
    );
  }
  const { token, password } = parsed.data;

  const record = await db.emailToken.findUnique({
    where: { tokenHash: hashToken(token) },
  });

  if (
    !record ||
    record.type !== "RESET_PASSWORD" ||
    record.usedAt ||
    record.expiresAt < new Date()
  ) {
    return Response.json(INVALID, { status: 400 });
  }

  const passwordHash = await hashPassword(password);

  const done = await db.$transaction(async (tx) => {
    // Claim the token so it works only once.
    const claimed = await tx.emailToken.updateMany({
      where: { id: record.id, usedAt: null },
      data: { usedAt: new Date() },
    });
    if (claimed.count === 0) return false;

    await tx.user.update({
      where: { id: record.userId },
      data: { passwordHash },
    });
    // Opening the link proved the person owns this email.
    await tx.user.updateMany({
      where: { id: record.userId, emailVerifiedAt: null },
      data: { emailVerifiedAt: new Date() },
    });
    // Log the account out everywhere and cancel any other reset links.
    await tx.session.deleteMany({ where: { userId: record.userId } });
    await tx.emailToken.deleteMany({
      where: { userId: record.userId, type: "RESET_PASSWORD", usedAt: null },
    });
    return true;
  });

  if (!done) return Response.json(INVALID, { status: 400 });
  return Response.json({ ok: true });
}