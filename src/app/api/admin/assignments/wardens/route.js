import { db } from "@/lib/db.js";
import { requireRole } from "@/lib/auth/guards.js";
import { isSameOrigin } from "@/lib/origin.js";
import { wardenAssignSchema } from "@/lib/validation.js";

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
  const parsed = wardenAssignSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }
  const { userId, hostelId, assigned } = parsed.data;

  const [person, hostel] = await Promise.all([
    db.user.findUnique({ where: { id: userId }, select: { role: true, active: true } }),
    db.hostel.findUnique({ where: { id: hostelId }, select: { id: true } }),
  ]);
  if (!person || !hostel || person.role !== "WARDEN") {
    return Response.json({ error: "Choose a warden and a hostel." }, { status: 400 });
  }

  if (assigned) {
    if (!person.active) {
      return Response.json({ error: "This account is inactive." }, { status: 400 });
    }
    await db.wardenAssignment.upsert({
      where: { userId_hostelId: { userId, hostelId } },
      create: { userId, hostelId },
      update: {},
    });
  } else {
    await db.wardenAssignment.deleteMany({ where: { userId, hostelId } });
  }

  await db.auditLog.create({
    data: {
      actorId: admin.id,
      action: assigned ? "WARDEN_ASSIGNED" : "WARDEN_UNASSIGNED",
      detail: { userId, hostelId },
    },
  });

  return Response.json({ ok: true });
}