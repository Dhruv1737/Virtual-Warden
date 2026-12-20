import { db } from "@/lib/db.js";
import { COMMENTS_PER_MINUTE } from "@/lib/constants.js";
import { requireUser } from "@/lib/auth/guards.js";
import { isSameOrigin } from "@/lib/origin.js";
import { isBlocked, recordHit } from "@/lib/rateLimit.js";
import { complaintScope } from "@/lib/complaintAccess.js";
import { commentSchema } from "@/lib/validation.js";

const WINDOW_MS = 60 * 1000;

export async function POST(request, { params }) {
  if (!isSameOrigin(request)) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  const { user, error } = await requireUser();
  if (error) return error;

  const key = `comment:user:${user.id}`;
  if (await isBlocked(key, COMMENTS_PER_MINUTE, WINDOW_MS)) {
    return Response.json(
      { error: `You can post at most ${COMMENTS_PER_MINUTE} messages per minute.` },
      { status: 429 }
    );
  }
  await recordHit(key, WINDOW_MS);

  const { id } = await params;

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }
  const parsed = commentSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Write a message of 1 to 1000 characters." }, { status: 400 });
  }
  const { body: text, isInternal } = parsed.data;

  // The visibility rules run inside the query. Not visible means 404.
  const scope = await complaintScope(user);
  const complaint = await db.complaint.findFirst({
    where: { AND: [{ id }, scope] },
    select: { id: true, status: true, reporterId: true },
  });
  if (!complaint) {
    return Response.json({ error: "Not found." }, { status: 404 });
  }

  const isStudent = user.role === "STUDENT";

  // A student who only follows a complaint can read it but not write on it.
  if (isStudent && complaint.reporterId !== user.id) {
    return Response.json({ error: "Not found." }, { status: 404 });
  }
  if (isStudent && isInternal) {
    return Response.json({ error: "Students cannot write internal notes." }, { status: 400 });
  }
  if (complaint.status === "CLOSED") {
    return Response.json({ error: "This complaint is closed." }, { status: 409 });
  }

  await db.comment.create({
    data: { complaintId: complaint.id, authorId: user.id, body: text, isInternal },
  });

  return Response.json({ ok: true }, { status: 201 });
}