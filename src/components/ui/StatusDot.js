const STATUS_LABELS = {
  OPEN: "Open",
  ACKNOWLEDGED: "Acknowledged",
  IN_PROGRESS: "In progress",
  WAITING_ON_STUDENT: "Waiting on you",
  RESOLVED: "Fixed",
  REOPENED: "Reopened",
  CLOSED: "Closed",
};

const ACTIVE = new Set(["OPEN", "ACKNOWLEDGED", "IN_PROGRESS", "REOPENED"]);

export default function StatusDot({ status, overdue = false }) {
  const label = STATUS_LABELS[status] ?? status;
  const classes = [
    "status",
    ACTIVE.has(status) ? "status-active" : "",
    overdue ? "status-overdue" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <span className={classes}>
      <span className="status-dot" aria-hidden="true" />
      {label}
    </span>
  );
}