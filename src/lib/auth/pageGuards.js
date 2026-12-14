import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "./getCurrentUser.js";

// For pages: returns the user, or redirects to login / verify-email.
export async function requirePageUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!user.emailVerifiedAt) redirect("/verify-email");
  return user;
}

// For pages limited to certain roles. A wrong role sees a 404.
export async function requirePageRole(...roles) {
  const user = await requirePageUser();
  if (!roles.includes(user.role)) notFound();
  return user;
}