import { NextResponse } from "next/server";
import { SESSION_COOKIE } from "@/lib/constants.js";

const PUBLIC_PAGES = [
  "/login",
  "/signup",
  "/forgot-password",
  "/reset-password",
  "/verify-email",
];

// Only checks that a session cookie exists. The real check is getCurrentUser().
export function proxy(request) {
  const { pathname } = request.nextUrl;

  const isPublic =
    PUBLIC_PAGES.includes(pathname) ||
    pathname.startsWith("/api/auth/") ||
    pathname.startsWith("/api/jobs/") || // protected by JOB_SECRET inside the route
    pathname === "/api/health";

  if (isPublic || request.cookies.has(SESSION_COOKIE)) {
    return NextResponse.next();
  }

  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Not logged in." }, { status: 401 });
  }
  return NextResponse.redirect(new URL("/login", request.url));
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};