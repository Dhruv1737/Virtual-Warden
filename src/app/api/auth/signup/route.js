import { db } from "@/lib/db.js";
import { getConfig } from "@/lib/config.js";
import { VERIFY_TOKEN_HOURS } from "@/lib/constants.js";
import { signupSchema } from "@/lib/validation.js";
import { hashPassword } from "@/lib/auth/password.js";
import { randomToken, hashToken } from "@/lib/auth/tokens.js";
import { isSameOrigin, getIp } from "@/lib/origin.js";
import { isBlocked, recordHit } from "@/lib/rateLimit.js";
import { sendEmail } from "@/lib/email/send.js";
import { verifyEmail, accountExistsEmail } from "@/lib/email/templates.js";

const WINDOW_MS = 60 * 60 * 1000;
const MAX_SIGNUPS_PER_IP = 10;

// Same reply whether the email is rostered, unknown or already registered.
const SAME_REPLY = {
  message: "If this email is on the hostel roster, we have sent a link to verify it.",
};

async function safeSend(to, mail) {
  try {
    await sendEmail({ to, ...mail });
  } catch (error) {
    console.error("Email failed:", error.message);
  }
}

export async function POST(request) {
  if (!isSameOrigin(request)) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  const ipKey = `signup:ip:${getIp(request)}`;
  if (await isBlocked(ipKey, MAX_SIGNUPS_PER_IP, WINDOW_MS)) {
    return Response.json({ error: "Too many attempts. Try again later." }, { status: 429 });
  }
  await recordHit(ipKey, WINDOW_MS);

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }

  const parsed = signupSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: "Enter a valid email and a password of 8 to 72 characters." },
      { status: 400 }
    );
  }
  const { email, password } = parsed.data;
  const appUrl = getConfig().APP_URL;

  // Hash first, so every case takes about the same time.
  const passwordHash = await hashPassword(password);

  const existing = await db.user.findUnique({ where: { email }, select: { id: true } });
  if (existing) {
    await safeSend(email, accountExistsEmail(`${appUrl}/login`));
    return Response.json(SAME_REPLY);
  }

  const rostered = await db.rosterEntry.findUnique({ where: { email } });
  if (!rostered) {
    return Response.json(SAME_REPLY);
  }

  const token = randomToken();

  try {
    await db.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: { email, passwordHash, name: rostered.name, role: "STUDENT" },
      });
      await tx.residence.create({
        data: { userId: user.id, hostelId: rostered.hostelId, room: rostered.room },
      });
      await tx.emailToken.create({
        data: {
          userId: user.id,
          type: "VERIFY_EMAIL",
          tokenHash: hashToken(token),
          expiresAt: new Date(Date.now() + VERIFY_TOKEN_HOURS * 60 * 60 * 1000),
        },
      });
    });
  } catch (error) {
    // Two signups for the same email at once: the second hits the unique index.
    if (error.code === "P2002") return Response.json(SAME_REPLY);
    throw error;
  }

  await safeSend(email, verifyEmail(`${appUrl}/verify-email?token=${token}`));
  return Response.json(SAME_REPLY);
}