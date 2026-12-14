import { db } from "./db.js";

// Saves all roster rows in ONE statement (fast, even for 2000 rows).
// `executor` is either `db` or a transaction client.
export async function upsertRoster(executor, entries) {
  if (entries.length === 0) return;

  const emails = entries.map((e) => e.email);
  const names = entries.map((e) => e.name);
  const hostelIds = entries.map((e) => e.hostelId);
  const rooms = entries.map((e) => e.room);

  await executor.$executeRaw`
    INSERT INTO "RosterEntry" ("id", "email", "name", "hostelId", "room", "importedAt")
    SELECT gen_random_uuid()::text, t.e, t.n, t.h, t.r, now()
    FROM unnest(${emails}::text[], ${names}::text[], ${hostelIds}::text[], ${rooms}::text[])
      AS t(e, n, h, r)
    ON CONFLICT ("email") DO UPDATE SET
      "name" = EXCLUDED."name",
      "hostelId" = EXCLUDED."hostelId",
      "room" = EXCLUDED."room",
      "importedAt" = now()
  `;
}

// Works out what a replace would do, without changing anything.
export async function planReplace(entries) {
  const emails = entries.map((e) => e.email);

  const leaving = await db.user.findMany({
    where: { role: "STUDENT", active: true, email: { notIn: emails } },
    select: { id: true },
  });
  const userIds = leaving.map((u) => u.id);

  const openComplaints = userIds.length
    ? await db.complaint.findMany({
        where: { reporterId: { in: userIds }, status: { not: "CLOSED" } },
        select: { id: true, status: true },
      })
    : [];

  const rosterToRemove = await db.rosterEntry.count({
    where: { email: { notIn: emails } },
  });

  return { emails, userIds, openComplaints, rosterToRemove };
}

export async function applyReplace(actorId, entries, plan) {
  const { emails, userIds, openComplaints, rosterToRemove } = plan;
  const now = new Date();
  const byEmail = new Map(entries.map((e) => [e.email, e]));

  // A fixed complaint waiting for the student's confirmation closes as AUTO_CLOSED.
  // Everything else still open closes as WITHDRAWN.
  const resolvedIds = openComplaints.filter((c) => c.status === "RESOLVED").map((c) => c.id);
  const withdrawnIds = openComplaints.filter((c) => c.status !== "RESOLVED").map((c) => c.id);
  const closeFields = {
    status: "CLOSED",
    closedAt: now,
    nextEscalationAt: null,
    warnAt: null,
    pausedAt: null,
  };

  await db.$transaction(
    async (tx) => {
      await upsertRoster(tx, entries);
      await tx.rosterEntry.deleteMany({ where: { email: { notIn: emails } } });

      // Students who left earlier but are in this file again.
      const returning = await tx.user.findMany({
        where: { role: "STUDENT", active: false, email: { in: emails } },
        select: { id: true, email: true },
      });
      for (const person of returning) {
        const entry = byEmail.get(person.email);
        await tx.user.update({ where: { id: person.id }, data: { active: true } });
        await tx.residence.upsert({
          where: { userId: person.id },
          create: { userId: person.id, hostelId: entry.hostelId, room: entry.room },
          update: { hostelId: entry.hostelId, room: entry.room },
        });
      }

      if (userIds.length > 0) {
        await tx.user.updateMany({ where: { id: { in: userIds } }, data: { active: false } });
        await tx.session.deleteMany({ where: { userId: { in: userIds } } });
      }

      if (withdrawnIds.length > 0) {
        await tx.complaint.updateMany({
          where: { id: { in: withdrawnIds }, status: { not: "CLOSED" } },
          data: { ...closeFields, closeReason: "WITHDRAWN" },
        });
      }
      if (resolvedIds.length > 0) {
        await tx.complaint.updateMany({
          where: { id: { in: resolvedIds }, status: { not: "CLOSED" } },
          data: { ...closeFields, closeReason: "AUTO_CLOSED" },
        });
      }
      if (openComplaints.length > 0) {
        await tx.auditLog.createMany({
          data: openComplaints.map((c) => ({
            actorId,
            action: "COMPLAINT_CLOSED_STUDENT_LEFT",
            complaintId: c.id,
          })),
        });
      }

      await tx.auditLog.create({
        data: {
          actorId,
          action: "ROSTER_REPLACE",
          detail: {
            imported: entries.length,
            deactivated: userIds.length,
            complaintsClosed: openComplaints.length,
            rosterRemoved: rosterToRemove,
          },
        },
      });
    },
    { timeout: 60000, maxWait: 10000 }
  );
}