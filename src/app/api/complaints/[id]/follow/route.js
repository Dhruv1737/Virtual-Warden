import { db } from "@/lib/db.js";
import { requireRole } from "@/lib/auth/guards.js";
import { isSameOrigin } from "@/lib/origin.js";

const ACTIVE = ["OPEN", "ACKNOWLEDGED", "IN_PROGRESS", "WAITING_ON_STUDENT", "REOPENED"];

export async function POST(request, { params }) {
  if (!isSameOrigin(request)) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  const { user, error } = await requireRole("STUDENT");
  if (error) return error;

  const { id } = await params;

  // Same hostel, not confidential, still open, and not the student's own complaint.
  // Anything else is a 404, so nothing is revealed about complaints the student cannot see.
  const complaint = await db.complaint.findFirst({
    where: {
      id,
      hostelId: user.hostelId ?? "",
      category: { isConfidential: false },
      reporterId: { not: user.id },
      status: { in: ACTIVE },
    },
    select: { id: true },
  });
  if (!complaint) {
    return Response.json({ error: "Not found." }, { status: 404 });
  }

  const existing = await db.complaintFollower.findUnique({
    where: { complaintId_userId: { complaintId: id, userId: user.id } },
  });
  if (existing) return Response.json({ ok: true });

  await db.$transaction([
    db.complaintFollower.create({ data: { complaintId: id, userId: user.id } }),
    db.auditLog.create({
      data: { actorId: user.id, action: "FOLLOWER_ADDED", complaintId: id },
    }),
  ]);

  return Response.json({ ok: true });
}