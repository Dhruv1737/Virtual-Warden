import Link from "next/link";
import AuthForm from "@/components/AuthForm.js";
import { redirectIfLoggedIn } from "@/lib/auth/redirectIfLoggedIn.js";

export const metadata = { title: "Sign up" };

const FIELDS = [
  {
    id: "email",
    label: "Email",
    type: "email",
    autoComplete: "email",
    required: true,
    hint: "Use the email address the hostel office has on its roster.",
  },
  {
    id: "password",
    label: "Password",
    type: "password",
    autoComplete: "new-password",
    required: true,
    hint: "8 to 72 characters.",
  },
];

export default async function SignupPage() {
  await redirectIfLoggedIn();

  return (
    <main className="container container-auth stack">
      <h1>Sign up</h1>
      <p className="muted text-sm">
        Only residents on the hostel roster can create an account.
      </p>
      <AuthForm endpoint="/api/auth/signup" fields={FIELDS} submitLabel="Create account" />
      <p className="text-sm muted">
        Already have an account? <Link href="/login">Log in</Link>
      </p>
    </main>
  );
}