import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db.js";
import { requirePageUser } from "@/lib/auth/pageGuards.js";
import { complaintScope } from "@/lib/complaintAccess.js";
import { CLOSE_REASON_LABELS, LEVEL_LABELS } from "@/lib/labels.js";
import { SEVERITY_LABELS } from "@/lib/severity.js";
import { buildTimeline } from "@/lib/timeline.js";
import { formatDateTime } from "@/lib/dates.js";
import StatusDot from "@/components/ui/StatusDot.js";

export const metadata = { title: "Complaint" };

export default async function ComplaintPage({ params }) {
  const user = await requirePageUser();
  const { id } = await params;

  // The visibility rules run inside the query. If it is not visible, it is a 404.
  const scope = await complaintScope(user);
  const complaint = await db.complaint.findFirst({
    where: { AND: [{ id }, scope] },
    select: {
      id: true,
      ticketNo: true,
      title: true,
      description: true,
      status: true,
      severity: true,
      level: true,
      room: true,
      createdAt: true,
      ackAt: true,
      ackDueAt: true,
      resolveDueAt: true,
      resolvedAt: true,
      resolvedNote: true,
      closedAt: true,
      closeReason: true,
      reporterId: true,
      hostel: { select: { name: true } },
      category: { select: { name: true, isConfidential: true } },
      reporter: { select: { name: true } },
      assignedTo: { select: { name: true } },
      _count: { select: { followers: true } },
      escalations: {
        orderBy: { createdAt: "asc" },
        select: { id: true, createdAt: true, toLevel: true, reason: true },
      },
      auditLogs: {
        orderBy: { createdAt: "asc" },
        select: { id: true, action: true, createdAt: true },
      },
    },
  });
  if (!complaint) notFound();

  const isReporter = complaint.reporterId === user.id;
  const isStudent = user.role === "STUDENT";
  const isSeniorWarden = user.role === "WARDEN" || user.role === "CHIEF_WARDEN";
  const showDescription = isReporter || !isStudent;
  const showReporter =
    isSeniorWarden || (user.role === "STAFF" && !complaint.category.isConfidential);

  const timeline = buildTimeline({
    auditLogs: complaint.auditLogs,
    escalations: complaint.escalations,
  });
  const isClosed = complaint.status === "CLOSED";

  return (
    <main className="container container-form stack">
      <p className="text-sm">
        <Link href="/">← Home</Link>
      </p>

      <div>
        <p className="text-sm muted">{complaint.ticketNo}</p>
        <h1>{complaint.title}</h1>
        <p>
          <StatusDot status={complaint.status} />
          {isClosed && complaint.closeReason
            ? ` · ${CLOSE_REASON_LABELS[complaint.closeReason]}`
            : ""}
        </p>
      </div>

      {showDescription ? (
        <section className="card stack">
          <h2>What happened</h2>
          <p className="plain-text">{complaint.description}</p>
        </section>
      ) : (
        <section className="card stack">
          <p className="muted">
            You are following this complaint and will be told when it is fixed.
          </p>
        </section>
      )}

      <section className="card stack">
        <h2>Details</h2>
        <dl className="detail-list">
          <dt>Category</dt>
          <dd>{complaint.category.name}</dd>

          <dt>Hostel</dt>
          <dd>{complaint.hostel.name}</dd>

          {isReporter || !isStudent ? (
            <>
              <dt>Room</dt>
              <dd>{complaint.room}</dd>
            </>
          ) : null}

          {showReporter ? (
            <>
              <dt>Reported by</dt>
              <dd>{complaint.reporter.name}</dd>
            </>
          ) : null}

          {!isStudent ? (
            <>
              <dt>Severity</dt>
              <dd>{SEVERITY_LABELS[complaint.severity]}</dd>

              <dt>Level</dt>
              <dd>{LEVEL_LABELS[complaint.level]}</dd>

              <dt>Assigned to</dt>
              <dd>{complaint.assignedTo?.name ?? "Nobody yet"}</dd>

              {complaint._count.followers > 0 ? (
                <>
                  <dt>Also affected</dt>
                  <dd>{complaint._count.followers} other students</dd>
                </>
              ) : null}
            </>
          ) : null}

          <dt>Filed</dt>
          <dd>{formatDateTime(complaint.createdAt)}</dd>

          {!isClosed ? (
            <>
              <dt>Acknowledge by</dt>
              <dd>{complaint.ackAt ? "Done" : formatDateTime(complaint.ackDueAt)}</dd>

              <dt>Fix by</dt>
              <dd>{formatDateTime(complaint.resolveDueAt)}</dd>
            </>
          ) : null}

          {complaint.resolvedNote && showDescription ? (
            <>
              <dt>How it was fixed</dt>
              <dd className="plain-text">{complaint.resolvedNote}</dd>
            </>
          ) : null}
        </dl>
      </section>

      <section className="card stack">
        <h2>Timeline</h2>
        {timeline.length === 0 ? (
          <p className="muted text-sm">Nothing has happened yet.</p>
        ) : (
          <ol className="timeline">
            {timeline.map((event) => (
              <li key={event.key}>
                <span className="muted text-sm">{formatDateTime(event.at)}</span>
                <span>{event.text}</span>
              </li>
            ))}
          </ol>
        )}
      </section>
    </main>
  );
}