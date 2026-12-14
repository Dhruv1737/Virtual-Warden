import Link from "next/link";
import { db } from "@/lib/db.js";
import { requirePageRole } from "@/lib/auth/pageGuards.js";
import RosterImport from "@/components/RosterImport.js";

export const metadata = { title: "Roster" };

export default async function RosterPage() {
  await requirePageRole("ADMIN");

  const [hostels, counts] = await Promise.all([
    db.hostel.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    db.rosterEntry.groupBy({ by: ["hostelId"], _count: { _all: true } }),
  ]);
  const countByHostel = new Map(counts.map((c) => [c.hostelId, c._count._all]));

  return (
    <main className="container container-form stack">
      <p className="text-sm">
        <Link href="/admin">← Admin</Link>
      </p>
      <h1>Roster</h1>
      <p className="muted">
        Only students on the roster can sign up. Uploading again updates existing entries.
      </p>

      <section className="card stack">
        <h2>Import</h2>
        <RosterImport />
      </section>

      <section className="card stack">
        <h2>Entries per hostel</h2>
        <ul className="result-list">
          {hostels.map((hostel) => (
            <li key={hostel.id}>
              {hostel.name}: {countByHostel.get(hostel.id) ?? 0}
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
