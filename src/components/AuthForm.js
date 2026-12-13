"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/ui/Button.js";
import Field from "@/components/ui/Field.js";

export default function AuthForm({
  endpoint,
  fields,
  submitLabel,
  extraBody = {},
  redirectTo,
  redirectUnverifiedTo,
}) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setMessage("");
    setPending(true);

    const form = new FormData(event.currentTarget);
    const body = { ...extraBody };
    for (const field of fields) body[field.id] = form.get(field.id);

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        setError(data.error || "Something went wrong. Please try again.");
        return;
      }

      if (data.verified === false && redirectUnverifiedTo) {
        router.push(redirectUnverifiedTo);
        router.refresh();
      } else if (redirectTo) {
        router.push(redirectTo);
        router.refresh();
      } else {
        setMessage(data.message || "Done.");
      }
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="stack" noValidate>
      {fields.map((field) => (
        <Field key={field.id} {...field} />
      ))}

      {error ? (
        <p className="error-text" role="alert">
          {error}
        </p>
      ) : null}
      {message ? <p role="status">{message}</p> : null}

      <Button type="submit" disabled={pending}>
        {pending ? "Please wait…" : submitLabel}
      </Button>
    </form>
  );
}