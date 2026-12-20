"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/ui/Button.js";

const MAX_LENGTH = 1000;

export default function CommentForm({ complaintId, canWriteInternal }) {
  const router = useRouter();
  const [body, setBody] = useState("");
  const [internal, setInternal] = useState(false);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setPending(true);

    try {
      const response = await fetch(`/api/complaints/${complaintId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body, isInternal: internal }),
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        setError(data.error || "Could not send the message. Please try again.");
        return;
      }

      setBody("");
      setInternal(false);
      router.refresh();
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="stack" noValidate>
      <div className="field">
        <label className="field-label" htmlFor="comment-body">
          Write a message
        </label>
        <textarea
          id="comment-body"
          className="field-input"
          value={body}
          maxLength={MAX_LENGTH}
          onChange={(event) => setBody(event.target.value)}
          required
        />
        <p className="field-hint">
          {body.length} / {MAX_LENGTH}
        </p>
      </div>

      {canWriteInternal ? (
        <label className="checkbox-row">
          <input
            type="checkbox"
            checked={internal}
            onChange={(event) => setInternal(event.target.checked)}
          />
          <span>
            Internal note
            <span className="field-hint"> Only staff and wardens can see this. The student cannot.</span>
          </span>
        </label>
      ) : null}

      {error ? (
        <p className="error-text" role="alert">
          {error}
        </p>
      ) : null}

      <Button type="submit" disabled={pending || body.trim().length === 0}>
        {pending ? "Sending…" : "Send"}
      </Button>
    </form>
  );
}