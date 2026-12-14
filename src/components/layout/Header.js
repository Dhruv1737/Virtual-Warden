import Link from "next/link";
import LogoutButton from "./LogoutButton.js";
import { roleLabel } from "@/lib/roles.js";

export default function Header({ user }) {
  return (
    <header className="site-header">
      <div className="site-header-inner">
        <Link href="/" className="site-name">
          Virtual Warden
        </Link>

        {user ? (
          <div className="header-right">
            {user.role === "ADMIN" ? (
              <Link href="/admin" className="text-sm">
                Admin
              </Link>
            ) : null}
            <span className="text-sm">
              {user.name} <span className="muted">· {roleLabel(user.role)}</span>
            </span>
            <LogoutButton />
          </div>
        ) : null}
      </div>
    </header>
  );
}