"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/ui/Button.js";

export default function HostelWardens({ hostelId, assigned, available }) {
  const router = useRouter();
  const [selected, setSelected] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function change(userId, isAssigned) {
    setPending(true);
    setError("");
    try {
      const response = await fetch("/api/admin/assignments/wardens", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, hostelId, assigned: isAssigned }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(data.error || "Could not save.");
        return;
      }
      setSelected("");
      router.refresh();
    } catch {
      setError("Could not reach the server. Try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="stack">
      {assigned.length === 0 ? (
        <p className="text-sm muted">No warden assigned yet.</p>
      ) : (
        <ul className="plain-list">
          {assigned.map((warden) => (
            <li key={warden.id} className="person-row">
              <span>{warden.name}</span>
              <Button variant="secondary" onClick={() => change(warden.id, false)} disabled={pending}>
                Remove
              </Button>
            </li>
          ))}
        </ul>
      )}

      {available.length > 0 ? (
        <div className="inline-controls">
          <select
            className="field-input"
            aria-label="Choose a warden to add"
            value={selected}
            onChange={(event) => setSelected(event.target.value)}
          >
            <option value="">Add a warden…</option>
            {available.map((warden) => (
              <option key={warden.id} value={warden.id}>
                {warden.name}
              </option>
            ))}
          </select>
          <Button onClick={() => change(selected, true)} disabled={pending || !selected}>
            Add
          </Button>
        </div>
      ) : null}

      {error ? (
        <p className="error-text text-sm" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}