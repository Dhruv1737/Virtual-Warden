"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/ui/Button.js";

export default function UserActiveButton({ id, active }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function handleClick() {
    if (active && !window.confirm("Deactivate this account? They will be logged out.")) return;
    setPending(true);
    try {
      await fetch(`/api/admin/users/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active: !active }),
      });
      router.refresh();
    } finally {
      setPending(false);
    }
  }

  return (
    <Button variant="secondary" onClick={handleClick} disabled={pending}>
      {active ? "Deactivate" : "Reactivate"}
    </Button>
  );
}