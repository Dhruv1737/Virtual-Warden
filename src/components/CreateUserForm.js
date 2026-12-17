"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/ui/Button.js";
import Field from "@/components/ui/Field.js";

export default function CreateUserForm() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    setError("");
    setMessage("");
    setPending(true);

    const data = new FormData(form);
    try {
      const response = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: data.get("name"),
          email: data.get("email"),
          role: data.get("role"),
        }),
      });
      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        setError(result.error || "Could not create the account.");
        return;
      }

      setMessage(
        result.emailSent
          ? "Account created. An email with a link to set a password was sent."
          : "Account created, but the email could not be sent. The person can use Forgot password."
      );
      form.reset();
      router.refresh();
    } catch {
      setError("Could not reach the server. Try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="stack" noValidate>
      <Field id="name" label="Name" type="text" autoComplete="off" required />
      <Field id="email" label="Email" type="email" autoComplete="off" required />

      <div className="field">
        <label className="field-label" htmlFor="role">
          Role
        </label>
        <select id="role" name="role" className="field-input" defaultValue="STAFF">
          <option value="STAFF">Staff (caretaker, electrician, housekeeping, IT, mess)</option>
          <option value="WARDEN">Warden</option>
          <option value="CHIEF_WARDEN">Chief warden</option>
        </select>
      </div>

      {error ? (
        <p className="error-text" role="alert">
          {error}
        </p>
      ) : null}
      {message ? <p role="status">{message}</p> : null}

      <Button type="submit" disabled={pending}>
        {pending ? "Creating…" : "Create account"}
      </Button>
    </form>
  );
}