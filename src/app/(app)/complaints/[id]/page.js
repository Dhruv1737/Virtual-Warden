import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db.js";
import { requirePageUser } from "@/lib/auth/pageGuards.js";
import { complaintScope } from "@/lib/complaintAccess.js";
import { CLOSE_REASON_LABELS, LEVEL_LABELS } from "@/lib/labels.js";
import { roleLabel } from "@/lib/roles.js";
import { SEVERITY_LABELS } from "@/lib/severity.js";
import { buildTimeline } from "@/lib/timeline.js";
import { formatDateTime } from "@/lib/dates.js";
import { systemClock } from "@/lib/clock.js";
import StatusDot from "@/components/ui/StatusDot.js";
import CommentForm from "@/components/CommentForm.js";
import WithdrawButton from "@/components/WithdrawButton.js";

export const metadata = { title: "Complaint" };

const DAY_MS = 24 * 60 * 60 * 1000;

export default async function ComplaintPage({ params }) {
  const user = await requirePageUser();
  const { id } = await params;
  const isStudent = user.role === "STUDENT";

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
      resolvedNote: true,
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
      comments: {
        // Students never receive internal notes. The filter is part of the query.
        where: isStudent ? { isInternal: false } : {},
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          body: true,
          isInternal: true,
          createdAt: true,
          author: { select: { id: true, name: true, role: true } },
        },
      },
    },
  });
  if (!complaint) notFound();

  const isReporter = complaint.reporterId === user.id;
  const isSeniorWarden = user.role === "WARDEN" || user.role === "CHIEF_WARDEN";
  const showDescription = isReporter || !isStudent;
  const showReporter =
    isSeniorWarden || (user.role === "STAFF" && !complaint.category.isConfidential);
  const isClosed = complaint.status === "CLOSED";

  const now = systemClock.now();
  const filedRecently = now.getTime() - complaint.createdAt.getTime() < DAY_MS;
  const canWithdraw =
    isReporter &&
    (complaint.status === "OPEN" || (complaint.status === "ACKNOWLEDGED" && filedRecently));
  const canComment = !isClosed && (isReporter || !isStudent);

  // A follower can read the status but not the conversation.
  const visibleComments = showDescription
    ? complaint.comments.map((comment) => ({
        id: comment.id,
        body: comment.body,
        isInternal: comment.isInternal,
        createdAt: comment.createdAt,
        authorLabel:
          comment.author.id === user.id
            ? "You"
            : `${comment.author.name} (${roleLabel(comment.author.role)})`,
      }))
    : [];

  const timeline = buildTimeline({
    auditLogs: complaint.auditLogs,
    escalations: complaint.escalations,
    comments: visibleComments,
  });

  return (
    <main className="container container-form stack">
      <p className="text-sm">
        <Link href="/">← Home</Link>
      </p>

      <div className="stack">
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
        {canWithdraw ? <WithdrawButton complaintId={complaint.id} /> : null}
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

          {showDescription ? (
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
        <h2>Updates and messages</h2>
        {timeline.length === 0 ? (
          <p className="muted text-sm">Nothing has happened yet.</p>
        ) : (
          <ol className="timeline">
            {timeline.map((event) => (
              <li key={event.key}>
                <span className="muted text-sm">{formatDateTime(event.at)}</span>
                <div>
                  <div>
                    {event.text}
                    {event.isInternal ? (
                      <span className="muted text-sm"> · internal note, hidden from the student</span>
                    ) : null}
                  </div>
                  {event.body ? <p className="plain-text">{event.body}</p> : null}
                </div>
              </li>
            ))}
          </ol>
        )}

        {canComment ? (
          <CommentForm complaintId={complaint.id} canWriteInternal={!isStudent} />
        ) : null}
      </section>
    </main>
  );
}