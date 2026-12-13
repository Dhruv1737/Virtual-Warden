import { db } from "@/lib/db.js";
import { getConfig } from "@/lib/config.js";
import { VERIFY_TOKEN_HOURS } from "@/lib/constants.js";
import { emailOnlySchema } from "@/lib/validation.js";
import { randomToken, hashToken } from "@/lib/auth/tokens.js";
import { isSameOrigin, getIp } from "@/lib/origin.js";
import { isBlocked, recordHit } from "@/lib/rateLimit.js";
import { sendEmail } from "@/lib/email/send.js";
import { verifyEmail } from "@/lib/email/templates.js";

const WINDOW_MS = 60 * 60 * 1000;
const MAX_PER_EMAIL = 3;
const MAX_PER_IP = 10;

const SAME_REPLY = {
  message: "If this account needs verifying, we have sent a new link.",
};

export async function POST(request) {
  if (!isSameOrigin(request)) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  const ipKey = `resend:ip:${getIp(request)}`;
  if (await isBlocked(ipKey, MAX_PER_IP, WINDOW_MS)) {
    return Response.json({ error: "Too many attempts. Try again later." }, { status: 429 });
  }
  await recordHit(ipKey, WINDOW_MS);

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }

  const parsed = emailOnlySchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Enter a valid email." }, { status: 400 });
  }
  const { email } = parsed.data;

  // Over the per-email limit: answer the same way, but do nothing.
  const emailKey = `resend:email:${email}`;
  if (await isBlocked(emailKey, MAX_PER_EMAIL, WINDOW_MS)) {
    return Response.json(SAME_REPLY);
  }
  await recordHit(emailKey, WINDOW_MS);

  const user = await db.user.findUnique({ where: { email } });
  if (!user || user.emailVerifiedAt || !user.active) {
    return Response.json(SAME_REPLY);
  }

  const token = randomToken();
  await db.$transaction([
    db.emailToken.deleteMany({
      where: { userId: user.id, type: "VERIFY_EMAIL", usedAt: null },
    }),
    db.emailToken.create({
      data: {
        userId: user.id,
        type: "VERIFY_EMAIL",
        tokenHash: hashToken(token),
        expiresAt: new Date(Date.now() + VERIFY_TOKEN_HOURS * 60 * 60 * 1000),
      },
    }),
  ]);

  try {
    await sendEmail({
      to: email,
      ...verifyEmail(`${getConfig().APP_URL}/verify-email?token=${token}`),
    });
  } catch (error) {
    console.error("Email failed:", error.message);
  }

  return Response.json(SAME_REPLY);
}