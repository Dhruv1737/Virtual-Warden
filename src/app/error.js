"use client";

import Button from "@/components/ui/Button.js";

export default function Error({ reset }) {
  return (
    <main className="container container-form stack">
      <h1>Something went wrong</h1>
      <p className="muted">
        The page could not be loaded. Try again, and if it keeps happening, let the hostel office know.
      </p>
      <Button onClick={() => reset()}>Try again</Button>
    </main>
  );
}