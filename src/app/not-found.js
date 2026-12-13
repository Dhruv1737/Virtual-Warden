import Link from "next/link";

export const metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <main className="container container-form stack">
      <h1>Page not found</h1>
      <p className="muted">The page you are looking for does not exist or has moved.</p>
      <p>
        <Link href="/">Go to the home page</Link>
      </p>
    </main>
  );
}