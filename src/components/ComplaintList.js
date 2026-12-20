import Link from "next/link";
import StatusDot from "@/components/ui/StatusDot.js";
import { formatDateTime } from "@/lib/dates.js";

// complaints: [{ id, ticketNo, title, status, createdAt, meta }]
export default function ComplaintList({ complaints, emptyText }) {
  if (complaints.length === 0) {
    return <p className="muted">{emptyText}</p>;
  }

  return (
    <ul className="plain-list">
      {complaints.map((item) => (
        <li key={item.id} className="person-row">
          <div>
            <Link href={`/complaints/${item.id}`}>{item.title}</Link>
            <div className="text-sm muted">
              {item.ticketNo} · {formatDateTime(item.createdAt)}
              {item.meta ? ` · ${item.meta}` : ""}
            </div>
          </div>
          <StatusDot status={item.status} />
        </li>
      ))}
    </ul>
  );
}