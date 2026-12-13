import Link from "next/link";

export default function Header() {
  return (
    <header className="site-header">
      <div className="site-header-inner">
        <Link href="/" className="site-name">
          Virtual Warden
        </Link>
      </div>
    </header>
  );
}