import Link from "next/link";
import AuthForm from "@/components/AuthForm.js";
import VerifyEmailButton from "@/components/VerifyEmailButton.js";

export const metadata = { title: "Verify your email" };

const RESEND_FIELDS = [
  { id: "email", label: "Email", type: "email", autoComplete: "email", required: true },
];

export default async function VerifyEmailPage({ searchParams }) {
  const { token } = await searchParams;

  if (typeof token === "string" && token) {
    return (
      <main className="container container-auth stack">
        <h1>Verify your email</h1>
        <p className="muted">Confirm below to finish setting up your account.</p>
        <VerifyEmailButton token={token} />
      </main>
    );
  }

  return (
    <main className="container container-auth stack">
      <h1>Check your email</h1>
      <p className="muted">
        We sent you a link to verify your email. Open it to continue. If it has not arrived, we can
        send a new one.
      </p>
      <AuthForm
        endpoint="/api/auth/resend"
        fields={RESEND_FIELDS}
        submitLabel="Send a new link"
      />
      <p className="text-sm muted">
        Already verified? <Link href="/login">Log in</Link>
      </p>
    </main>
  );
}