import Link from "next/link";
import { db } from "@/lib/db.js";
import { requirePageRole } from "@/lib/auth/pageGuards.js";
import ComplaintForm from "@/components/ComplaintForm.js";

export const metadata = { title: "Report a problem" };

export default async function ReportPage() {
  await requirePageRole("STUDENT");

  const categories = await db.category.findMany({
    where: { active: true },
    orderBy: { name: "asc" },
    select: { id: true, name: true, isConfidential: true },
  });

  return (
    <main className="container container-form stack">
      <p className="text-sm">
        <Link href="/">← Home</Link>
      </p>
      <h1>Report a problem</h1>
      <p className="muted">
        Tell us what is wrong. Your hostel and room are added automatically.
      </p>
      <section className="card">
        <ComplaintForm categories={categories} />
      </section>
    </main>
  );
}