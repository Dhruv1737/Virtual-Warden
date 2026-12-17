import { db } from "@/lib/db.js";
import { getConfig } from "@/lib/config.js";
import { INVITE_TOKEN_DAYS } from "@/lib/constants.js";
import { requireRole } from "@/lib/auth/guards.js";
import { hashPassword } from "@/lib/auth/password.js";
import { randomToken, hashToken } from "@/lib/auth/tokens.js";
import { isSameOrigin } from "@/lib/origin.js";
import { createUserSchema } from "@/lib/validation.js";
import { roleLabel } from "@/lib/roles.js";
import { sendEmail } from "@/lib/email/send.js";
import { inviteEmail } from "@/lib/email/templates.js";

export async function POST(request) {
  if (!isSameOrigin(request)) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  const { user: admin, error } = await requireRole("ADMIN");
  if (error) return error;

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }

  const parsed = createUserSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Enter a name, a valid email and a role." }, { status: 400 });
  }
  const { name, email, role } = parsed.data;

  const [existing, onRoster] = await Promise.all([
    db.user.findUnique({ where: { email }, select: { id: true } }),
    db.rosterEntry.findUnique({ where: { email }, select: { id: true } }),
  ]);
  if (existing) {
    return Response.json({ error: "An account with this email already exists." }, { status: 409 });
  }
  if (onRoster) {
    return Response.json(
      { error: "This email is on the student roster. Use a different email for staff." },
      { status: 409 }
    );
  }

  const token = randomToken();
  // A random password nobody knows. The person sets their own through the invite link.
  const passwordHash = await hashPassword(randomToken());

  try {
    await db.$transaction(async (tx) => {
      const created = await tx.user.create({ data: { email, name, role, passwordHash } });
      await tx.emailToken.create({
        data: {
          userId: created.id,
          type: "RESET_PASSWORD",
          tokenHash: hashToken(token),
          expiresAt: new Date(Date.now() + INVITE_TOKEN_DAYS * 24 * 60 * 60 * 1000),
        },
      });
      await tx.auditLog.create({
        data: { actorId: admin.id, action: "USER_CREATED", detail: { userId: created.id, role } },
      });
    });
  } catch (err) {
    if (err.code === "P2002") {
      return Response.json({ error: "An account with this email already exists." }, { status: 409 });
    }
    throw err;
  }

  let emailSent = true;
  try {
    await sendEmail({
      to: email,
      ...inviteEmail({
        name,
        role: roleLabel(role),
        url: `${getConfig().APP_URL}/reset-password?token=${token}`,
      }),
    });
  } catch (err) {
    console.error("Email failed:", err.message);
    emailSent = false;
  }

  return Response.json({ ok: true, emailSent });
}