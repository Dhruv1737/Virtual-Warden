import Link from "next/link";
import { requirePageRole } from "@/lib/auth/pageGuards.js";

export const metadata = { title: "Admin" };

export default async function AdminPage() {
  await requirePageRole("ADMIN");

  return (
    <main className="container container-form stack">
      <h1>Admin</h1>
      <p className="muted">Set up who can use Virtual Warden and who handles complaints.</p>

      <section className="card stack">
        <h2>Roster</h2>
        <p className="muted text-sm">
          Upload the list of residents who are allowed to sign up. You can also replace it when a
          new batch arrives.
        </p>
        <div>
          <Link href="/admin/roster" className="btn btn-primary">
            Import roster
          </Link>
        </div>
      </section>
    </main>
  );
}
