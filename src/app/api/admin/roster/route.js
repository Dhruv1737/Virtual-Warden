import { db } from "@/lib/db.js";
import { requireRole } from "@/lib/auth/guards.js";
import { isSameOrigin } from "@/lib/origin.js";
import { parseCsv } from "@/lib/csv.js";
import { MAX_ROSTER_CHARS, MAX_ROSTER_ROWS, validateRoster } from "@/lib/roster.js";

const CHUNK_SIZE = 100;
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

  for (let i = 0; i < result.valid.length; i += CHUNK_SIZE) {
    const chunk = result.valid.slice(i, i + CHUNK_SIZE);
    await db.$transaction(
      chunk.map((entry) =>
        db.rosterEntry.upsert({
          where: { email: entry.email },
          create: entry,
          update: { name: entry.name, hostelId: entry.hostelId, room: entry.room },
        })
      )
    );
  }

  await db.auditLog.create({
    data: {
      actorId: user.id,
      action: "ROSTER_IMPORT",
      detail: { imported: result.valid.length, rejected: result.errors.length },
    },
  });

  return Response.json({
    imported: result.valid.length,
    rejectedCount: result.errors.length,
    errors: result.errors.slice(0, MAX_ERRORS_RETURNED),
  });
}