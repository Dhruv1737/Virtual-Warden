import { db } from "@/lib/db.js";
import { tokenSchema } from "@/lib/validation.js";
import { hashToken } from "@/lib/auth/tokens.js";
import { isSameOrigin } from "@/lib/origin.js";

const INVALID = { error: "This link is invalid or has expired." };

export async function POST(request) {
  if (!isSameOrigin(request)) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json(INVALID, { status: 400 });
  }

  const parsed = tokenSchema.safeParse(body);
  if (!parsed.success) return Response.json(INVALID, { status: 400 });

  const record = await db.emailToken.findUnique({
    where: { tokenHash: hashToken(parsed.data.token) },
  });

  if (
    !record ||
    record.type !== "VERIFY_EMAIL" ||
    record.usedAt ||
    record.expiresAt < new Date()
  ) {
    return Response.json(INVALID, { status: 400 });
  }

  // Claim the token and verify the user together, so the token works only once.
  const verified = await db.$transaction(async (tx) => {
    const claimed = await tx.emailToken.updateMany({
      where: { id: record.id, usedAt: null },
      data: { usedAt: new Date() },
    });
    if (claimed.count === 0) return false;

    await tx.user.update({
      where: { id: record.userId },
      data: { emailVerifiedAt: new Date() },
    });
    return true;
  });

  if (!verified) return Response.json(INVALID, { status: 400 });
  return Response.json({ ok: true });
}