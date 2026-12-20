import { ESCALATION_REASON_LABELS, LEVEL_LABELS } from "./labels.js";

const AUDIT_TEXT = {
  COMPLAINT_CREATED: "Complaint filed",
  COMPLAINT_CLOSED_STUDENT_LEFT: "Closed because the student left the hostel",
};

// Returns a list of { key, at, text }, oldest first.
export function buildTimeline({ auditLogs, escalations }) {
  const events = [];

  for (const entry of auditLogs) {
    const text = AUDIT_TEXT[entry.action];
    if (text) events.push({ key: `a-${entry.id}`, at: entry.createdAt, text });
  }

  for (const item of escalations) {
    const level = LEVEL_LABELS[item.toLevel] ?? `level ${item.toLevel}`;
    const reason = ESCALATION_REASON_LABELS[item.reason];
    events.push({
      key: `e-${item.id}`,
      at: item.createdAt,
      text: reason ? `Escalated to ${level} because ${reason}` : `Escalated to ${level}`,
    });
  }

  return events.sort((a, b) => a.at.getTime() - b.at.getTime());
}