"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/ui/Button.js";

export default function RosterImport() {
  const router = useRouter();
  const [file, setFile] = useState(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  async function handleSubmit(event) {
    event.preventDefault();
    if (!file) {
      setError("Choose a CSV file first.");
      return;
    }
    setPending(true);
    setError("");
    setResult(null);

    try {
      const csv = await file.text();
      const response = await fetch("/api/admin/roster", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ csv }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(data.error || "The import failed.");
        return;
      }
      setResult(data);
      router.refresh();
    } catch {
      setError("Could not reach the server. Try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="stack">
      <div className="field">
        <label className="field-label" htmlFor="roster-file">
          Roster CSV file
        </label>
        <input
          id="roster-file"
          type="file"
          accept=".csv,text/csv"
          className="field-input"
          onChange={(event) => setFile(event.target.files?.[0] ?? null)}
        />
        <p className="field-hint">Columns: email, name, hostel, room. The first line is the header.</p>
      </div>

      {error ? (
        <p className="error-text" role="alert">
          {error}
        </p>
      ) : null}

      {result ? (
        <div className="stack" role="status">
          <p>
            Imported {result.imported} {result.imported === 1 ? "entry" : "entries"}
            {result.rejectedCount > 0 ? `, rejected ${result.rejectedCount}.` : "."}
          </p>
          {result.errors.length > 0 ? (
            <ul className="result-list text-sm">
              {result.errors.map((item) => (
                <li key={`${item.line}-${item.message}`}>
                  Line {item.line}: {item.message}
                </li>
              ))}
            </ul>
          ) : null}
          {result.rejectedCount > result.errors.length ? (
            <p className="text-sm muted">Showing the first {result.errors.length} problems.</p>
          ) : null}
        </div>
      ) : null}

      <Button type="submit" disabled={pending}>
        {pending ? "Importing…" : "Import roster"}
      </Button>
    </form>
  );
}