import { requirePageRole } from "@/lib/auth/pageGuards.js";

export const metadata = { title: "Admin" };

export default async function AdminPage() {
  await requirePageRole("ADMIN");

  return (
    <main className="container container-form stack">
      <h1>Admin</h1>
      <p className="muted">Roster import and assignments will appear here.</p>
    </main>
  );
}