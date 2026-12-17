import Link from "next/link";
import { db } from "@/lib/db.js";
import { requirePageRole } from "@/lib/auth/pageGuards.js";
import { roleLabel } from "@/lib/roles.js";
import CreateUserForm from "@/components/CreateUserForm.js";
import UserActiveButton from "@/components/UserActiveButton.js";

export const metadata = { title: "Staff and wardens" };

const MANAGED_ROLES = ["STAFF", "WARDEN", "CHIEF_WARDEN"];

export default async function PeoplePage() {
  const admin = await requirePageRole("ADMIN");

  const people = await db.user.findMany({
    where: { role: { in: [...MANAGED_ROLES, "ADMIN"] } },
    orderBy: [{ role: "asc" }, { name: "asc" }],
    select: { id: true, name: true, email: true, role: true, active: true },
  });

  return (
    <main className="container container-form stack">
      <p className="text-sm">
        <Link href="/admin">← Admin</Link>
      </p>
      <h1>Staff and wardens</h1>
      <p className="muted">
        Create accounts for the people who handle complaints. They get an email with a link to set
        their own password.
      </p>

      <section className="card stack">
        <h2>Add a person</h2>
        <CreateUserForm />
      </section>

      <section className="card">
        <h2>Accounts</h2>
        <ul className="plain-list">
          {people.map((person) => (
            <li key={person.id} className="person-row">
              <div>
                <div>
                  {person.name}
                  {person.id === admin.id ? <span className="muted"> (you)</span> : null}
                </div>
                <div className="text-sm muted">
                  {person.email} · {roleLabel(person.role)}
                  {person.active ? "" : " · Inactive"}
                </div>
              </div>
              {MANAGED_ROLES.includes(person.role) ? (
                <UserActiveButton id={person.id} active={person.active} />
              ) : null}
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}