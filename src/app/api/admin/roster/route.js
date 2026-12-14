import { db } from "@/lib/db.js";
import { requireRole } from "@/lib/auth/guards.js";
import { isSameOrigin } from "@/lib/origin.js";
import { parseCsv } from "@/lib/csv.js";
import { MAX_ROSTER_CHARS, MAX_ROSTER_ROWS, validateRoster } from "@/lib/roster.js";
import { applyReplace, planReplace, upsertRoster } from "@/lib/rosterImport.js";

const MAX_ERRORS_RETURNED = 100;

export async function POST(request) {
  if (!isSameOrigin(request)) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  const { user, error } = await requireRole("ADMIN");
  if (error) return error;

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }

  const csv = body?.csv;
  const mode = body?.mode === "replace" ? "replace" : "merge";
  const confirm = body?.confirm === true;

  if (typeof csv !== "string" || csv.length === 0) {
    return Response.json({ error: "No file content received." }, { status: 400 });
  }
  if (csv.length > MAX_ROSTER_CHARS) {
    return Response.json({ error: "The file is too large." }, { status: 413 });
  }

  const rows = parseCsv(csv);
  if (rows.length > MAX_ROSTER_ROWS + 1) {
    return Response.json(
      { error: `A roster file can have at most ${MAX_ROSTER_ROWS} rows.` },
      { status: 413 }
    );
  }

  const hostels = await db.hostel.findMany({ select: { id: true, name: true } });
  const result = validateRoster(rows, hostels);

  if (result.headerError) {
    return Response.json({ error: result.headerError }, { status: 400 });
  }

  const shownErrors = result.errors.slice(0, MAX_ERRORS_RETURNED);

  if (mode === "merge") {
    await upsertRoster(db, result.valid);
    await db.auditLog.create({
      data: {
        actorId: user.id,
        action: "ROSTER_IMPORT",
        detail: { imported: result.valid.length, rejected: result.errors.length },
      },
    });
    return Response.json({
      mode,
      imported: result.valid.length,
      rejectedCount: result.errors.length,
      errors: shownErrors,
    });
  }

  // Replace mode. Refuse when any row is bad, so a typo can never deactivate a student.
  if (result.errors.length > 0) {
    return Response.json(
      {
        error:
          "Replace was not done. Fix the rejected rows first, because anyone missing from the file would be deactivated.",
        errors: shownErrors,
      },
      { status: 400 }
    );
  }
  if (result.valid.length === 0) {
    return Response.json(
      { error: "The file has no students. Replace would deactivate everyone, so it was refused." },
      { status: 400 }
    );
  }

  const plan = await planReplace(result.valid);

  if (!confirm) {
    return Response.json({
      mode,
      preview: true,
      entriesInFile: result.valid.length,
      toDeactivate: plan.userIds.length,
      complaintsToClose: plan.openComplaints.length,
      rosterEntriesToRemove: plan.rosterToRemove,
    });
  }

  await applyReplace(user.id, result.valid, plan);
  return Response.json({
    mode,
    imported: result.valid.length,
    deactivated: plan.userIds.length,
    complaintsClosed: plan.openComplaints.length,
    rosterRemoved: plan.rosterToRemove,
    rejectedCount: 0,
    errors: [],
  });
}