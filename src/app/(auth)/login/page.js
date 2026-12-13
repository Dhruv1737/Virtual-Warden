import Link from "next/link";
import AuthForm from "@/components/AuthForm.js";
import { redirectIfLoggedIn } from "@/lib/auth/redirectIfLoggedIn.js";

export const metadata = { title: "Log in" };

const FIELDS = [
  { id: "email", label: "Email", type: "email", autoComplete: "email", required: true },
  { id: "password", label: "Password", type: "password", autoComplete: "current-password", required: true },
];

export default async function LoginPage() {
  await redirectIfLoggedIn();

  return (
    <main className="container container-auth stack">
      <h1>Log in</h1>
      <AuthForm
        endpoint="/api/auth/login"
        fields={FIELDS}
        submitLabel="Log in"
        redirectTo="/"
        redirectUnverifiedTo="/verify-email"
      />
      <p className="text-sm">
        <Link href="/forgot-password">Forgot your password?</Link>
      </p>
      <p className="text-sm muted">
        New here? <Link href="/signup">Create an account</Link>
      </p>
    </main>
  );
}