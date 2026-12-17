"use client";

import { useEffect, useState } from "react";
import Button from "@/components/ui/Button.js";
import Field from "@/components/ui/Field.js";
import StatusDot from "@/components/ui/StatusDot.js";

const MAX_DESCRIPTION = 2000;

export default function ComplaintForm({ categories }) {
  const [categoryId, setCategoryId] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [urgent, setUrgent] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);

  const category = categories.find((item) => item.id === categoryId);
  const trimmedTitle = title.trim();
  const canSuggest = Boolean(category) && !category.isConfidential && trimmedTitle.length >= 4;
  const visibleSuggestions = canSuggest ? suggestions : [];

  useEffect(() => {
    if (!canSuggest) return;

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const query = new URLSearchParams({ categoryId, title: trimmedTitle });
        const response = await fetch(`/api/complaints/similar?${query}`, {
          signal: controller.signal,
        });
        if (!response.ok) return;
        const data = await response.json();
        setSuggestions(data.suggestions ?? []);
      } catch {
        // Suggestions are optional, so a failed lookup is ignored.
      }
    }, 500);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [canSuggest, categoryId, trimmedTitle]);

  async function handleMeToo(id) {
    setError("");
    setMessage("");
    try {
      const response = await fetch(`/api/complaints/${id}/follow`, { method: "POST" });
      if (!response.ok) {
        setError("Could not add you to that complaint. Please try again.");
        return;
      }
      setSuggestions((list) => list.filter((item) => item.id !== id));
      setMessage(
        "Thanks. You will be told when that problem is fixed, so there is no need to file it again."
      );
    } catch {
      setError("Could not reach the server. Try again.");
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setMessage("");
    setPending(true);

    try {
      const response = await fetch("/api/complaints", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ categoryId, title, description, isUrgentFlag: urgent }),
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        setError(data.error || "Something went wrong. Please try again.");
        return;
      }

      setMessage(`Your complaint was filed. Your ticket number is ${data.ticketNo}.`);
      setCategoryId("");
      setTitle("");
      setDescription("");
      setUrgent(false);
      setSuggestions([]);
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="stack" noValidate>
      <div className="field">
        <label className="field-label" htmlFor="category">
          What is the problem about?
        </label>
        <select
          id="category"
          className="field-input"
          value={categoryId}
          onChange={(event) => setCategoryId(event.target.value)}
          required
        >
          <option value="">Choose a category…</option>
          {categories.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </select>
        {category?.isConfidential ? (
          <p className="field-hint">
            This is private. Only the warden of your hostel and the chief warden can see it. Hostel
            staff cannot.
          </p>
        ) : null}
      </div>

      <Field
        id="title"
        label="Short title"
        type="text"
        value={title}
        maxLength={120}
        onChange={(event) => setTitle(event.target.value)}
        hint="For example: No water in the bathroom on the 2nd floor."
        required
      />

      {visibleSuggestions.length > 0 ? (
        <div className="card stack">
          <h3>Is it the same problem?</h3>
          <p className="text-sm muted">
            Other students in your hostel already reported something similar. If it is the same, tap
            Me too instead of filing it again.
          </p>
          <div>
            {visibleSuggestions.map((item) => (
              <div key={item.id} className="suggestion">
                <div>
                  <div>{item.title}</div>
                  <div className="text-sm muted">
                    <StatusDot status={item.status} />
                    {item.followers > 0 ? ` · ${item.followers} more affected` : ""}
                  </div>
                </div>
                <Button variant="secondary" onClick={() => handleMeToo(item.id)}>
                  Me too
                </Button>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      <div className="field">
        <label className="field-label" htmlFor="description">
          What is happening?
        </label>
        <textarea
          id="description"
          className="field-input"
          value={description}
          maxLength={MAX_DESCRIPTION}
          onChange={(event) => setDescription(event.target.value)}
          required
        />
        <p className="field-hint">
          {description.length} / {MAX_DESCRIPTION}
        </p>
      </div>

      <label className="checkbox-row">
        <input type="checkbox" checked={urgent} onChange={(event) => setUrgent(event.target.checked)} />
        <span>
          This is urgent
          <span className="field-hint"> Tick this only if it is a safety or health risk, or cannot wait until tomorrow.</span>
        </span>
      </label>

      {error ? (
        <p className="error-text" role="alert">
          {error}
        </p>
      ) : null}
      {message ? <p role="status">{message}</p> : null}

      <Button type="submit" disabled={pending}>
        {pending ? "Filing…" : "File complaint"}
      </Button>
    </form>
  );
}