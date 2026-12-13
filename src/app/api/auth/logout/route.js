import { destroySession } from "@/lib/auth/session.js";
import { isSameOrigin } from "@/lib/origin.js";

export async function POST(request) {
  if (!isSameOrigin(request)) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }
  await destroySession();
  return Response.json({ ok: true });
}