import { db } from "@/lib/db.js";
import { requireRole } from "@/lib/auth/guards.js";
import { isSameOrigin } from "@/lib/origin.js";
import { systemClock } from "@/lib/clock.js";

const DAY_MS = 24 * 60 * 60 * 1000;

export async function POST(request, { params }) {
  if (!isSameOrigin(request)) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  const { user, error } = await requireRole("STUDENT");
  if (error) return error;

  const { id } = await params;

  // Only the student who filed it can see or withdraw it. Anything else is a 404.
  const mine = await db.complaint.findFirst({
    where: { id, reporterId: user.id },
    select: { id: true },
  });
  if (!mine) {
    return Response.json({ error: "Not found." }, { status: 404 });
  }

  const now = systemClock.now();
  const since = new Date(now.getTime() - DAY_MS);

  // One conditional update: still OPEN, or ACKNOWLEDGED within 24 hours of filing.
  // If someone else changed it a moment ago, no row matches and nothing happens.
  const withdrawn = await db.$transaction(async (tx) => {
    const changed = await tx.complaint.updateMany({
      where: {
        id,
        reporterId: user.id,
        OR: [{ status: "OPEN" }, { status: "ACKNOWLEDGED", createdAt: { gte: since } }],
      },
      data: {
        status: "CLOSED",
        closeReason: "WITHDRAWN",
        closedAt: now,
        nextEscalationAt: null,
        warnAt: null,
        pausedAt: null,
      },
    });
    if (changed.count === 0) return false;

    await tx.auditLog.create({
      data: { actorId: user.id, action: "COMPLAINT_WITHDRAWN", complaintId: id },
    });
    return true;
  });

  if (!withdrawn) {
    const current = await db.complaint.findUnique({ where: { id }, select: { status: true } });
    return Response.json(
      { error: "This complaint can no longer be withdrawn.", status: current?.status },
      { status: 409 }
    );
  }

  return Response.json({ ok: true });
}