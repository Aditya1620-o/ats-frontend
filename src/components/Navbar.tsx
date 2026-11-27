"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { FileCheck2, LogOut, ShieldCheck, UserCircle2 } from "lucide-react";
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
    { href: "/", label: "Review" },
    { href: "/consent", label: "Consent" },
    { href: "/your-data", label: "Your Data" },
  ];

  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-2 font-semibold text-slate-900">
          <FileCheck2 className="h-5 w-5 text-indigo-600" />
          <span>ATS Resume Reviewer</span>
        </Link>

        <nav className="flex items-center gap-1 sm:gap-2">
          {navLinks.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                  active
                    ? "bg-indigo-50 text-indigo-700"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                {link.label}
              </Link>
            );
          })}

          {signedIn ? (
            <div className="ml-2 flex items-center gap-2 border-l border-slate-200 pl-3">
              <span className="hidden items-center gap-1.5 text-xs text-slate-600 sm:inline-flex">
                <UserCircle2 className="h-4 w-4 text-slate-400" />
                {email ?? "Signed in"}
              </span>
              <button
                type="button"
                onClick={() => api.logout()}
                className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign out
              </button>
            </div>
          ) : (
            <Link
              href="/auth"
              className="ml-2 inline-flex items-center gap-1.5 rounded-md bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-indigo-700"
            >
              <ShieldCheck className="h-4 w-4" />
              Sign in
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
