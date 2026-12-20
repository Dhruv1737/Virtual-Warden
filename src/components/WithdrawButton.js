"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/ui/Button.js";

export default function WithdrawButton({ complaintId }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function handleClick() {
    if (!window.confirm("Withdraw this complaint? This closes it and cannot be undone.")) return;

    setPending(true);
    setError("");
    try {
      const response = await fetch(`/api/complaints/${complaintId}/withdraw`, { method: "POST" });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(data.error || "Could not withdraw the complaint.");
        router.refresh();
        return;
      }
      router.refresh();
    } catch {
      setError("Could not reach the server. Try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="stack">
      <div>
        <Button variant="secondary" onClick={handleClick} disabled={pending}>
          {pending ? "Withdrawing…" : "Withdraw complaint"}
        </Button>
      </div>
      {error ? (
        <p className="error-text text-sm" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}