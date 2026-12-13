import { redirect } from "next/navigation";
import { getCurrentUser } from "./getCurrentUser.js";

export async function redirectIfLoggedIn() {
  const user = await getCurrentUser();
  if (user) redirect("/");
}