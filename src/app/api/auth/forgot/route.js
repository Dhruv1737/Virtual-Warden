import { db } from "@/lib/db.js";
import { getConfig } from "@/lib/config.js";
import { RESET_TOKEN_MINUTES } from "@/lib/constants.js";
import { emailOnlySchema } from "@/lib/validation.js";
import { randomToken, hashToken } from "@/lib/auth/tokens.js";
import { isSameOrigin, getIp } from "@/lib/origin.js";
import { isBlocked, recordHit } from "@/lib/rateLimit.js";
import { sendEmail } from "@/lib/email/send.js";
import { resetEmail } from "@/lib/email/templates.js";

const WINDOW_MS = 60 * 60 * 1000;
const MAX_PER_EMAIL = 3;
const MAX_PER_IP = 10;

const SAME_REPLY = {
  message: "If an account exists for this email, we have sent a link to reset the password.",
};

export async function POST(request) {
  if (!isSameOrigin(request)) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  const ipKey = `forgot:ip:${getIp(request)}`;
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

  const emailKey = `forgot:email:${email}`;
  if (await isBlocked(emailKey, MAX_PER_EMAIL, WINDOW_MS)) {
    return Response.json(SAME_REPLY);
  }
  await recordHit(emailKey, WINDOW_MS);

  const user = await db.user.findUnique({ where: { email } });
  if (!user || !user.active) {
    return Response.json(SAME_REPLY);
  }

  const token = randomToken();
  await db.$transaction([
    db.emailToken.deleteMany({
      where: { userId: user.id, type: "RESET_PASSWORD", usedAt: null },
    }),
    db.emailToken.create({
      data: {
        userId: user.id,
        type: "RESET_PASSWORD",
        tokenHash: hashToken(token),
        expiresAt: new Date(Date.now() + RESET_TOKEN_MINUTES * 60 * 1000),
      },
    }),
  ]);

  try {
    await sendEmail({
      to: email,
      ...resetEmail(`${getConfig().APP_URL}/reset-password?token=${token}`),
    });
  } catch (error) {
    console.error("Email failed:", error.message);
  }

  return Response.json(SAME_REPLY);
}