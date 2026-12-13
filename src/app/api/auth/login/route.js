import { db } from "@/lib/db.js";
import { loginSchema } from "@/lib/validation.js";
import { verifyPassword, fakeCompare } from "@/lib/auth/password.js";
import { createSession } from "@/lib/auth/session.js";
import { isSameOrigin, getIp } from "@/lib/origin.js";
import { isBlocked, recordHit, clearHits } from "@/lib/rateLimit.js";

const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILURES = 10;

function genericFailure() {
  return Response.json({ error: "Email or password is incorrect." }, { status: 401 });
}

export async function POST(request) {
  if (!isSameOrigin(request)) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return genericFailure();
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) return genericFailure();
  const { email, password } = parsed.data;

  const emailKey = `login:email:${email}`;
  const ipKey = `login:ip:${getIp(request)}`;

  if (
    (await isBlocked(emailKey, MAX_FAILURES, WINDOW_MS)) ||
    (await isBlocked(ipKey, MAX_FAILURES, WINDOW_MS))
  ) {
    return Response.json(
      { error: "Too many attempts. Try again in a few minutes." },
      { status: 429 }
    );
  }

  const user = await db.user.findUnique({ where: { email } });

  if (!user) {
    await fakeCompare(password);
    await recordHit(emailKey, WINDOW_MS);
    await recordHit(ipKey, WINDOW_MS);
    return genericFailure();
  }

  const ok = await verifyPassword(password, user.passwordHash);
  if (!ok || !user.active) {
    await recordHit(emailKey, WINDOW_MS);
    await recordHit(ipKey, WINDOW_MS);
    return genericFailure();
  }

  await clearHits(emailKey);
  await createSession(user.id);
  return Response.json({ ok: true, verified: Boolean(user.emailVerifiedAt) });
}