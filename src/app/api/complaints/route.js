import { db } from "@/lib/db.js";
import { MAX_COMPLAINTS_PER_DAY } from "@/lib/constants.js";
import { requireRole } from "@/lib/auth/guards.js";
import { isSameOrigin, getIp } from "@/lib/origin.js";
import { complaintSchema } from "@/lib/validation.js";
import { raiseSeverity } from "@/lib/severity.js";
import { chooseAssignee } from "@/lib/routing.js";
import { hashIp } from "@/lib/ipHash.js";
import { systemClock } from "@/lib/clock.js";
import { computeDeadlines } from "@/lib/sla/deadlines.js";
import { loadCalendar, loadPolicy } from "@/lib/sla/load.js";

const DAY_MS = 24 * 60 * 60 * 1000;
const IST_OFFSET_MS = 330 * 60 * 1000;

export async function POST(request) {
  if (!isSameOrigin(request)) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  const { user, error } = await requireRole("STUDENT");
  if (error) return error;

  // Hostel and room always come from the account, never from the request.
  if (!user.hostelId || !user.room) {
    return Response.json(
      { error: "Your hostel and room are not set. Please contact the hostel office." },
      { status: 400 }
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }

  const parsed = complaintSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      {
        error:
          "Give a title of 5 to 120 characters and a description of 10 to 2000 characters, and choose a category.",
      },
      { status: 400 }
    );
  }
  const { categoryId, title, description, isUrgentFlag } = parsed.data;

  const category = await db.category.findUnique({
    where: { id: categoryId },
    select: { id: true, active: true, isConfidential: true, defaultSeverity: true },
  });
  if (!category || !category.active) {
    return Response.json({ error: "Choose a category." }, { status: 400 });
  }

  const severity = isUrgentFlag ? raiseSeverity(category.defaultSeverity) : category.defaultSeverity;
  const createdAt = systemClock.now();
  const since = new Date(createdAt.getTime() - DAY_MS);
  const ipHash = hashIp(getIp(request));

  const complaint = await db.$transaction(
    async (tx) => {
      // One filing at a time per student, so the daily limit cannot be beaten by two requests at once.
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${user.id}))`;

      const recent = await tx.complaint.count({
        where: { reporterId: user.id, createdAt: { gte: since } },
      });
      if (recent >= MAX_COMPLAINTS_PER_DAY) return null;

      const { assignedToId, level } = await chooseAssignee(tx, {
        hostelId: user.hostelId,
        category,
        severity,
      });

      const policy = await loadPolicy(tx, severity, category.id);
      const { calendar, holidays } = await loadCalendar(tx);
      const deadlines = computeDeadlines({ createdAt, policy, calendar, holidays });

      const [{ n }] = await tx.$queryRaw`SELECT nextval('complaint_ticket_seq')::int AS n`;
      const year = new Date(createdAt.getTime() + IST_OFFSET_MS).getUTCFullYear();
      const ticketNo = `VW-${year}-${String(n).padStart(5, "0")}`;

      const created = await tx.complaint.create({
        data: {
          ticketNo,
          reporterId: user.id,
          hostelId: user.hostelId,
          room: user.room,
          categoryId: category.id,
          title,
          description,
          severity,
          isUrgentFlag,
          level,
          assignedToId,
          createdAt,
          ackDueAt: deadlines.ackDueAt,
          resolveDueAt: deadlines.resolveDueAt,
          nextEscalationAt: deadlines.nextEscalationAt,
          warnAt: deadlines.warnAt,
          createdFromIpHash: ipHash,
        },
        select: { id: true, ticketNo: true },
      });

      // The complaint text is never written to the audit log.
      await tx.auditLog.create({
        data: {
          actorId: user.id,
          action: "COMPLAINT_CREATED",
          complaintId: created.id,
          detail: { severity, level, assigned: assignedToId !== null },
        },
      });

      return created;
    },
    { timeout: 15000, maxWait: 10000 }
  );

  if (!complaint) {
    return Response.json(
      { error: `You can file at most ${MAX_COMPLAINTS_PER_DAY} complaints in 24 hours.` },
      { status: 429 }
    );
  }

  return Response.json({ ok: true, id: complaint.id, ticketNo: complaint.ticketNo }, { status: 201 });
}