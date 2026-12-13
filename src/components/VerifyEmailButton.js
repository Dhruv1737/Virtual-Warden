"use client";

import { useState } from "react";
import Link from "next/link";
import Button from "@/components/ui/Button.js";

export default function VerifyEmailButton({ token }) {
  const [state, setState] = useState("idle");
  const [error, setError] = useState("");

  async function handleClick() {
    setState("pending");
    setError("");
    try {
      const response = await fetch("/api/auth/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(data.error || "This link is invalid or has expired.");
        setState("error");
        return;
      }
      setState("done");
    } catch {
      setError("Could not reach the server. Try again.");
      setState("error");
    }
  }

  if (state === "done") {
    return (
      <div className="stack">
        <p role="status">Your email is verified.</p>
        <Link href="/login" className="btn btn-primary">
          Log in
        </Link>
      </div>
    );
  }

  return (
    <div className="stack">
      {state === "error" ? (
        <p className="error-text" role="alert">
          {error}
        </p>
      ) : null}
      <Button onClick={handleClick} disabled={state === "pending"}>
        {state === "pending" ? "Please wait…" : "Verify my email"}
      </Button>
    </div>
  );
}