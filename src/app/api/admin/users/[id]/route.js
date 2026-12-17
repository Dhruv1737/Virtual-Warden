import { db } from "@/lib/db.js";
import { requireRole } from "@/lib/auth/guards.js";
import { isSameOrigin } from "@/lib/origin.js";
import { setActiveSchema } from "@/lib/validation.js";

const MANAGED_ROLES = ["STAFF", "WARDEN", "CHIEF_WARDEN"];

export async function PATCH(request, { params }) {
  if (!isSameOrigin(request)) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  const { user: admin, error } = await requireRole("ADMIN");
  if (error) return error;

  const { id } = await params;

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }
  const parsed = setActiveSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }
  const { active } = parsed.data;

  if (id === admin.id) {
    return Response.json({ error: "You cannot change your own account here." }, { status: 400 });
  }

  const target = await db.user.findUnique({ where: { id }, select: { id: true, role: true } });
  if (!target || !MANAGED_ROLES.includes(target.role)) {
    return Response.json({ error: "Not found." }, { status: 404 });
  }

  const steps = [
    db.user.update({ where: { id }, data: { active } }),
    db.auditLog.create({
      data: {
        actorId: admin.id,
        action: active ? "USER_REACTIVATED" : "USER_DEACTIVATED",
        detail: { userId: id },
      },
    }),
  ];
  if (!active) steps.push(db.session.deleteMany({ where: { userId: id } }));

  await db.$transaction(steps);
  return Response.json({ ok: true });
}