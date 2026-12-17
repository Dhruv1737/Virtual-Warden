import { db } from "@/lib/db.js";
import { requireRole } from "@/lib/auth/guards.js";
import { isSameOrigin } from "@/lib/origin.js";
import { staffAssignSchema } from "@/lib/validation.js";

export async function PUT(request) {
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
  const parsed = staffAssignSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }
  const { hostelId, categoryId, userId, backupUserId } = parsed.data;

  const [hostel, category] = await Promise.all([
    db.hostel.findUnique({ where: { id: hostelId }, select: { id: true } }),
    db.category.findUnique({
      where: { id: categoryId },
      select: { active: true, isConfidential: true },
    }),
  ]);
  if (!hostel || !category || !category.active) {
    return Response.json({ error: "Choose a hostel and a category." }, { status: 400 });
  }
  if (category.isConfidential) {
    return Response.json(
      { error: "Confidential categories are handled by wardens, so they have no staff owner." },
      { status: 400 }
    );
  }

  // No owner chosen: remove the assignment.
  if (userId === null) {
    await db.staffAssignment.deleteMany({ where: { hostelId, categoryId } });
    await db.auditLog.create({
      data: { actorId: admin.id, action: "STAFF_UNASSIGNED", detail: { hostelId, categoryId } },
    });
    return Response.json({ ok: true });
  }

  if (backupUserId === userId) {
    return Response.json({ error: "The backup must be a different person." }, { status: 400 });
  }

  const ids = [userId, backupUserId].filter(Boolean);
  const people = await db.user.findMany({
    where: { id: { in: ids } },
    select: { id: true, role: true, active: true },
  });
  const allValid =
    people.length === ids.length && people.every((p) => p.role === "STAFF" && p.active);
  if (!allValid) {
    return Response.json({ error: "Choose active staff members." }, { status: 400 });
  }

  await db.staffAssignment.upsert({
    where: { hostelId_categoryId: { hostelId, categoryId } },
    create: { hostelId, categoryId, userId, backupUserId },
    update: { userId, backupUserId },
  });
  await db.auditLog.create({
    data: {
      actorId: admin.id,
      action: "STAFF_ASSIGNED",
      detail: { hostelId, categoryId, userId, backupUserId },
    },
  });

  return Response.json({ ok: true });
}