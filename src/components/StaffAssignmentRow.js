"use client";

import { useState } from "react";

export default function StaffAssignmentRow({
  hostelId,
  categoryId,
  categoryName,
  staff,
  initialPrimary,
  initialBackup,
}) {
  const [primary, setPrimary] = useState(initialPrimary ?? "");
  const [backup, setBackup] = useState(initialBackup ?? "");
  const [status, setStatus] = useState("");
  const [failed, setFailed] = useState(false);

  async function save(nextPrimary, nextBackup) {
    setStatus("Saving…");
    setFailed(false);
    try {
      const response = await fetch("/api/admin/assignments/staff", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          hostelId,
          categoryId,
          userId: nextPrimary || null,
          backupUserId: nextBackup || null,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setFailed(true);
        setStatus(data.error || "Could not save.");
        return;
      }
      setStatus("Saved");
    } catch {
      setFailed(true);
      setStatus("Could not reach the server.");
    }
  }

  function handlePrimary(event) {
    const next = event.target.value;
    // Clearing the owner also clears the backup. A backup equal to the new owner is dropped.
    const nextBackup = next === "" || next === backup ? "" : backup;
    setPrimary(next);
    setBackup(nextBackup);
    save(next, nextBackup);
  }

  function handleBackup(event) {
    const next = event.target.value;
    setBackup(next);
    save(primary, next);
  }

  return (
    <div className="assign-row">
      <div>
        <div>{categoryName}</div>
        <div className={`text-sm ${failed ? "error-text" : "muted"}`} role="status">
          {status}
        </div>
      </div>

      <select
        className="field-input"
        aria-label={`Owner for ${categoryName}`}
        value={primary}
        onChange={handlePrimary}
      >
        <option value="">No owner</option>
        {staff.map((person) => (
          <option key={person.id} value={person.id}>
            {person.name}
          </option>
        ))}
      </select>

      <select
        className="field-input"
        aria-label={`Backup for ${categoryName}`}
        value={backup}
        onChange={handleBackup}
        disabled={!primary}
      >
        <option value="">No backup</option>
        {staff
          .filter((person) => person.id !== primary)
          .map((person) => (
            <option key={person.id} value={person.id}>
              {person.name}
            </option>
          ))}
      </select>
    </div>
  );
}