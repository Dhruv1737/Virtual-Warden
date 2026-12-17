import Link from "next/link";
import { db } from "@/lib/db.js";

export async function StudentHome({ user }) {
  const hostel = user.hostelId
    ? await db.hostel.findUnique({ where: { id: user.hostelId }, select: { name: true } })
    : null;

  return (
    <main className="container container-form stack">
      <h1>Hello, {user.name}</h1>
      {hostel ? (
        <p className="muted">
          {hostel.name}, room {user.room}
        </p>
      ) : (
        <p className="error-text">
          Your hostel and room are not set. Please contact the hostel office.
        </p>
      )}

      <section className="card stack">
        <h2>Your complaints</h2>
                <p className="muted">You have not reported anything yet.</p>
        <div>
          <Link href="/report" className="btn btn-primary">
            Report a problem
          </Link>
        </div>
      </section>
    </main>
  );
}

export async function StaffHome({ user }) {
  const links = await db.staffAssignment.findMany({
    where: { OR: [{ userId: user.id }, { backupUserId: user.id }] },
    orderBy: [{ hostel: { name: "asc" } }, { category: { name: "asc" } }],
    select: {
      userId: true,
      hostel: { select: { name: true } },
      category: { select: { name: true } },
    },
  });
  const owned = links.filter((link) => link.userId === user.id);
  const backup = links.filter((link) => link.userId !== user.id);

  return (
    <main className="container container-form stack">
      <h1>Hello, {user.name}</h1>

      <section className="card stack">
        <h2>Complaints assigned to you</h2>
        <p className="muted">Nothing is waiting for you.</p>
      </section>

      <section className="card stack">
        <h2>Your areas</h2>
        {owned.length === 0 ? (
          <p className="muted text-sm">You do not own any category yet. The admin assigns these.</p>
        ) : (
          <ul className="result-list">
            {owned.map((link) => (
              <li key={`${link.hostel.name}:${link.category.name}`}>
                {link.hostel.name}: {link.category.name}
              </li>
            ))}
          </ul>
        )}
        {backup.length > 0 ? (
          <>
            <h3>Backup for</h3>
            <ul className="result-list">
              {backup.map((link) => (
                <li key={`${link.hostel.name}:${link.category.name}`}>
                  {link.hostel.name}: {link.category.name}
                </li>
              ))}
            </ul>
          </>
        ) : null}
      </section>
    </main>
  );
}

export async function WardenHome({ user }) {
  const hostels = await db.hostel.findMany({
    where: { id: { in: user.wardenHostelIds } },
    orderBy: { name: "asc" },
    select: { name: true },
  });

  return (
    <main className="container container-form stack">
      <h1>Hello, {user.name}</h1>

      <section className="card stack">
        <h2>Needs your attention</h2>
        <p className="muted">Nothing is waiting for you.</p>
      </section>

      <section className="card stack">
        <h2>Your hostels</h2>
        {hostels.length === 0 ? (
          <p className="muted text-sm">You are not assigned to a hostel yet. The admin assigns these.</p>
        ) : (
          <ul className="result-list">
            {hostels.map((hostel) => (
              <li key={hostel.name}>{hostel.name}</li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}

export async function ChiefWardenHome({ user }) {
  const hostels = await db.hostel.findMany({
    orderBy: { name: "asc" },
    select: {
      name: true,
      wardenAssignments: { select: { user: { select: { name: true } } } },
    },
  });

  return (
    <main className="container container-form stack">
      <h1>Hello, {user.name}</h1>

      <section className="card stack">
        <h2>Escalated to you</h2>
        <p className="muted">Nothing is waiting for you.</p>
      </section>

      <section className="card stack">
        <h2>Hostels and wardens</h2>
        <ul className="result-list">
          {hostels.map((hostel) => {
            const names = hostel.wardenAssignments.map((a) => a.user.name);
            return (
              <li key={hostel.name}>
                {hostel.name}:{" "}
                {names.length > 0 ? names.join(", ") : <span className="error-text">no warden</span>}
              </li>
            );
          })}
        </ul>
      </section>
    </main>
  );
}

export async function AdminHome({ user }) {
  const [rosterEntries, students, staff, wardens, hostelsWithoutWarden] = await Promise.all([
    db.rosterEntry.count(),
    db.user.count({ where: { role: "STUDENT", active: true } }),
    db.user.count({ where: { role: "STAFF", active: true } }),
    db.user.count({ where: { role: "WARDEN", active: true } }),
    db.hostel.count({ where: { wardenAssignments: { none: {} } } }),
  ]);

  return (
    <main className="container container-form stack">
      <h1>Hello, {user.name}</h1>

      <section className="card stack">
        <h2>Overview</h2>
        <ul className="result-list">
          <li>{rosterEntries} students on the roster</li>
          <li>{students} student accounts</li>
          <li>{staff} staff accounts</li>
          <li>{wardens} wardens</li>
        </ul>
        {hostelsWithoutWarden > 0 ? (
          <p className="error-text text-sm">
            {hostelsWithoutWarden} {hostelsWithoutWarden === 1 ? "hostel has" : "hostels have"} no
            warden, so escalations from there would have nowhere to go.{" "}
            <Link href="/admin/assignments">Fix this</Link>
          </p>
        ) : null}
      </section>

      <div>
        <Link href="/admin" className="btn btn-primary">
          Open admin
        </Link>
      </div>
    </main>
  );
}