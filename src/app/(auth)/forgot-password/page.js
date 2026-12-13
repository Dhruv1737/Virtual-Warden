import Link from "next/link";
import AuthForm from "@/components/AuthForm.js";

export const metadata = { title: "Forgot password" };

const FIELDS = [
  { id: "email", label: "Email", type: "email", autoComplete: "email", required: true },
];

export default function ForgotPasswordPage() {
  return (
    <main className="container container-auth stack">
      <h1>Forgot your password?</h1>
      <p className="muted">
        Enter your email and we will send you a link to choose a new one. The link works once and
        expires in 30 minutes.
      </p>
      <AuthForm endpoint="/api/auth/forgot" fields={FIELDS} submitLabel="Send reset link" />
      <p className="text-sm muted">
        <Link href="/login">Back to log in</Link>
      </p>
    </main>
  );
}