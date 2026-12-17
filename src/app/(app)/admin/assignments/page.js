import Link from "next/link";
import { db } from "@/lib/db.js";
import { requirePageRole } from "@/lib/auth/pageGuards.js";
import HostelWardens from "@/components/HostelWardens.js";
import StaffAssignmentRow from "@/components/StaffAssignmentRow.js";

export const metadata = { title: "Assignments" };

export default async function AssignmentsPage() {
  await requirePageRole("ADMIN");

  const [hostels, wardens, staff, categories, confidential, wardenLinks, staffLinks] =
    await Promise.all([
      db.hostel.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
      db.user.findMany({
        where: { role: "WARDEN", active: true },
        orderBy: { name: "asc" },
        select: { id: true, name: true },
      }),
      db.user.findMany({
        where: { role: "STAFF", active: true },
        orderBy: { name: "asc" },
        select: { id: true, name: true },
      }),
      db.category.findMany({
        where: { active: true, isConfidential: false },
        orderBy: { name: "asc" },
        select: { id: true, name: true },
      }),
      db.category.findMany({
        where: { active: true, isConfidential: true },
        orderBy: { name: "asc" },
        select: { name: true },
      }),
      db.wardenAssignment.findMany({ select: { userId: true, hostelId: true } }),
      db.staffAssignment.findMany({
        select: { hostelId: true, categoryId: true, userId: true, backupUserId: true },
      }),
    ]);

  const wardenById = new Map(wardens.map((w) => [w.id, w]));
  const staffByKey = new Map(staffLinks.map((s) => [`${s.hostelId}:${s.categoryId}`, s]));

  return (
    <main className="container container-form stack">
      <p className="text-sm">
        <Link href="/admin">← Admin</Link>
      </p>
      <h1>Assignments</h1>

      <section className="card stack">
        <h2>Wardens</h2>
        <p className="muted text-sm">
          The warden is level 2. Complaints escalate to them when staff miss a deadline.
        </p>
        {wardens.length === 0 ? (
          <p className="text-sm">
            There are no wardens yet. <Link href="/admin/people">Create one first.</Link>
          </p>
        ) : null}
        {hostels.map((hostel) => {
          const assignedIds = new Set(
            wardenLinks.filter((l) => l.hostelId === hostel.id).map((l) => l.userId)
          );
          const assigned = [...assignedIds].map((id) => wardenById.get(id)).filter(Boolean);
          const available = wardens.filter((w) => !assignedIds.has(w.id));
          return (
            <div key={hostel.id} className="stack">
              <h3>{hostel.name}</h3>
              <HostelWardens hostelId={hostel.id} assigned={assigned} available={available} />
            </div>
          );
        })}
      </section>

      <section className="card stack">
        <h2>Staff owners</h2>
        <p className="muted text-sm">
          The owner is level 1 and gets new complaints in that category. The backup is used when the
          owner is away. Changes save as soon as you pick.
        </p>
        {confidential.length > 0 ? (
          <p className="text-sm muted">
            Not listed here: {confidential.map((c) => c.name).join(", ")}. These are confidential and
            go straight to wardens.
          </p>
        ) : null}
        {staff.length === 0 ? (
          <p className="text-sm">
            There are no staff yet. <Link href="/admin/people">Create some first.</Link>
          </p>
        ) : null}
        {hostels.map((hostel) => (
          <div key={hostel.id} className="stack">
            <h3>{hostel.name}</h3>
            <div>
              {categories.map((category) => {
                const link = staffByKey.get(`${hostel.id}:${category.id}`);
                return (
                  <StaffAssignmentRow
                    key={`${hostel.id}:${category.id}`}
                    hostelId={hostel.id}
                    categoryId={category.id}
                    categoryName={category.name}
                    staff={staff}
                    initialPrimary={link?.userId ?? null}
                    initialBackup={link?.backupUserId ?? null}
                  />
                );
              })}
            </div>
          </div>
        ))}
      </section>
    </main>
  );
}