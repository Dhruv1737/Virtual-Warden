import { z } from "zod";

export const MAX_ROSTER_ROWS = 2000;
export const MAX_ROSTER_CHARS = 500_000;

const REQUIRED_COLUMNS = ["email", "name", "hostel", "room"];
const emailCheck = z.string().max(254).pipe(z.email());

// rows: output of parseCsv (first row is the header).
// hostels: [{ id, name }].
// Returns { headerError, valid: [{ email, name, hostelId, room }], errors: [{ line, message }] }.
export function validateRoster(rows, hostels) {
  const result = { headerError: null, valid: [], errors: [] };

  if (rows.length === 0) {
    result.headerError = "The file is empty.";
    return result;
  }

  const header = rows[0].map((cell) => cell.trim().toLowerCase());
  const missing = REQUIRED_COLUMNS.filter((column) => !header.includes(column));
  if (missing.length > 0) {
    result.headerError = `Missing column(s): ${missing.join(", ")}. The first line must be: email,name,hostel,room`;
    return result;
  }

  const col = Object.fromEntries(REQUIRED_COLUMNS.map((c) => [c, header.indexOf(c)]));
  const hostelIdByName = new Map(hostels.map((h) => [h.name.toLowerCase(), h.id]));
  const seen = new Set();

  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    const line = i + 1;
    if (row.every((cell) => cell.trim() === "")) continue;

    const email = (row[col.email] ?? "").trim().toLowerCase();
    const name = (row[col.name] ?? "").trim();
    const hostelName = (row[col.hostel] ?? "").trim();
    const room = (row[col.room] ?? "").trim();

    if (!emailCheck.safeParse(email).success) {
      result.errors.push({ line, message: "Invalid email." });
      continue;
    }
    if (seen.has(email)) {
      result.errors.push({ line, message: `Duplicate email in this file: ${email}` });
      continue;
    }
    if (name.length < 1 || name.length > 100) {
      result.errors.push({ line, message: "Name must be 1 to 100 characters." });
      continue;
    }
    const hostelId = hostelIdByName.get(hostelName.toLowerCase());
    if (!hostelId) {
      result.errors.push({ line, message: `Unknown hostel "${hostelName}".` });
      continue;
    }
    if (room.length < 1 || room.length > 20) {
      result.errors.push({ line, message: "Room must be 1 to 20 characters." });
      continue;
    }

    seen.add(email);
    result.valid.push({ email, name, hostelId, room });
  }

  return result;
}