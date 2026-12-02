"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Layers,
  ShieldCheck,
  Database,
  ScanSearch,
  LogOut,
  ArrowRight,
  Sparkles,
} from "lucide-react";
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
    { href: "/", label: "Workspace", icon: ScanSearch },
    { href: "/consent", label: "Consent & Privacy", icon: ShieldCheck },
    { href: "/your-data", label: "Your Data", icon: Database },
  ];

  const userInitial = email ? email.charAt(0).toUpperCase() : "U";

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/80 backdrop-blur-md transition-all">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-2.5 sm:px-6">
        {/* Brand identity */}
        <div className="flex items-center gap-3">
          <Link href="/" className="group flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-950 text-white shadow-sm ring-1 ring-slate-800/10 transition-transform group-hover:scale-[1.03]">
              <Layers className="h-4 w-4 text-emerald-400 transition-transform group-hover:rotate-6" />
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-semibold tracking-tight text-slate-950">
                ATS<span className="font-light text-slate-400">/</span>Reviewer
              </span>
              <span className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                Deterministic Engine
              </span>
            </div>
          </Link>
        </div>

        {/* Center / Navigation Pills */}
        <nav className="flex items-center rounded-full border border-slate-200/80 bg-slate-100/70 p-1 text-xs">
          {navLinks.map((link) => {
            const active = pathname === link.href;
            const Icon = link.icon;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`relative flex items-center gap-1.5 rounded-full px-3 py-1.5 font-medium transition-all ${
                  active
                    ? "bg-white text-slate-950 shadow-xs font-semibold"
                    : "text-slate-600 hover:text-slate-950 hover:bg-white/50"
                }`}
              >
                <Icon className={`h-3.5 w-3.5 ${active ? "text-slate-900" : "text-slate-400"}`} />
                <span className="hidden sm:inline">{link.label}</span>
                <span className="sm:hidden">{link.label.split(" ")[0]}</span>
              </Link>
            );
          })}
        </nav>

        {/* Right action / user session */}
        <div className="flex items-center gap-2">
          {signedIn ? (
            <div className="flex items-center gap-2">
              <div className="hidden items-center gap-2 rounded-full border border-slate-200/80 bg-white/90 py-1 pl-1.5 pr-3 shadow-2xs sm:flex">
                <div className="flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-tr from-slate-900 to-slate-700 text-[10px] font-bold text-white">
                  {userInitial}
                </div>
                <span className="max-w-[130px] truncate text-xs font-medium text-slate-700">
                  {email}
                </span>
              </div>
              <button
                type="button"
                onClick={() => api.logout()}
                className="group flex h-8 items-center gap-1.5 rounded-lg border border-slate-200/80 bg-white px-2.5 text-xs font-medium text-slate-600 shadow-2xs hover:border-red-200 hover:bg-red-50/50 hover:text-red-600 transition-colors"
                title="Sign out"
              >
                <LogOut className="h-3.5 w-3.5 text-slate-400 transition-colors group-hover:text-red-500" />
                <span className="hidden sm:inline">Sign out</span>
              </button>
            </div>
          ) : (
            <Link
              href="/auth"
              className="group inline-flex h-8 items-center gap-1.5 rounded-lg bg-slate-950 px-3.5 text-xs font-medium text-white shadow-xs hover:bg-slate-800 transition-all active:scale-[0.98]"
            >
              <span>Sign in</span>
              <ArrowRight className="h-3.5 w-3.5 text-slate-400 transition-transform group-hover:translate-x-0.5" />
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
