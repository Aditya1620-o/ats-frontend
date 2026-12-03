"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { LogOut, ScanSearch } from "lucide-react";
import { api, getStoredSession } from "@/lib/api";

export function Navbar() {
  const pathname = usePathname();
  const [email, setEmail] = useState<string | null>(null);
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    const sync = () => {
      const session = getStoredSession();
      setSignedIn(Boolean(session.accessToken));
      setEmail(session.email);
    };
    sync();
    window.addEventListener("ats-auth-changed", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("ats-auth-changed", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const navLinks = [
    { href: "/", label: "Workspace" },
    { href: "/consent", label: "Privacy" },
    { href: "/your-data", label: "Your data" },
  ];

  return (
    <header className="sticky top-0 z-50 border-b border-line bg-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-8 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5 py-3">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand text-white">
            <ScanSearch className="h-4.5 w-4.5" aria-hidden />
          </span>
          <span className="font-bold tracking-tight">ATS Reviewer</span>
        </Link>

        <nav
          aria-label="Main"
          className="order-last -mx-4 flex w-[calc(100%+2rem)] gap-6 border-t border-line px-4 sm:order-none sm:mx-0 sm:w-auto sm:flex-1 sm:border-0 sm:px-0"
        >
          {navLinks.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={`-mb-px border-b-2 py-3 text-sm font-medium transition-colors sm:py-4.5 ${
                  active ? "border-brand text-ink" : "border-transparent text-muted hover:text-ink"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {signedIn ? (
          <div className="flex items-center gap-3">
            <span className="hidden max-w-48 truncate text-sm text-muted md:block">{email}</span>
            <button type="button" onClick={() => api.logout()} className="btn-secondary">
              <LogOut className="h-4 w-4" aria-hidden />
              Sign out
            </button>
          </div>
        ) : (
          <Link href="/auth" className="btn-secondary">
            Sign in
          </Link>
        )}
      </div>
    </header>
  );
}
