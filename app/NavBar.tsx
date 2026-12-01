"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import ThemeToggle from "./ThemeToggle";

export default function NavBar({ email, children }: { email?: string; children?: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();

  const signOut = async () => {
    await supabase?.auth.signOut();
    router.replace("/login");
  };

  return (
    <header className="top">
      <div className="brand">
        <h1>Bill Splitter</h1>
        <nav className="tabs" aria-label="Pages">
          <Link href="/" aria-current={pathname === "/" ? "page" : undefined}>
            Split
          </Link>
          <Link href="/history" aria-current={pathname === "/history" ? "page" : undefined}>
            History
          </Link>
        </nav>
      </div>
      <div className="top-actions">
        {children}
        <ThemeToggle />
        {email && (
          <span className="who-am-i muted" title={email}>
            {email}
          </span>
        )}
        <button className="link" onClick={signOut}>
          Sign out
        </button>
      </div>
    </header>
  );
}
