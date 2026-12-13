import Link from "next/link";
import AuthForm from "@/components/AuthForm.js";

export const metadata = { title: "Choose a new password" };

const FIELDS = [
  {
    id: "password",
    label: "New password",
    type: "password",
    autoComplete: "new-password",
    required: true,
    hint: "8 to 72 characters.",
  },
];

export default async function ResetPasswordPage({ searchParams }) {
  const { token } = await searchParams;

  if (typeof token !== "string" || !token) {
    return (
      <main className="container container-auth stack">
        <h1>Reset link needed</h1>
        <p className="muted">Open the link from your email, or ask for a new one.</p>
        <p>
          <Link href="/forgot-password">Send a new reset link</Link>
        </p>
      </main>
    );
  }

  return (
    <main className="container container-auth stack">
      <h1>Choose a new password</h1>
      <AuthForm
        endpoint="/api/auth/reset"
        fields={FIELDS}
        extraBody={{ token }}
        submitLabel="Save new password"
        redirectTo="/login"
      />
    </main>
  );
}