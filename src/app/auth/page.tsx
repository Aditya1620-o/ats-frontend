"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, KeyRound, Mail, Sparkles } from "lucide-react";
import { api, ApiError, getStoredSession } from "@/lib/api";

export default function AuthPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [googleIdToken, setGoogleIdToken] = useState("");
  const [claimGuest, setClaimGuest] = useState(true);
  const [signedIn, setSignedIn] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setSignedIn(Boolean(getStoredSession().accessToken));
  }, []);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setMessage(null);
    setLoading(true);
    try {
      if (mode === "signup") {
        await api.signup(email.trim(), password);
      } else {
        await api.login(email.trim(), password);
      }
      setSignedIn(true);

      if (claimGuest) {
        try {
          const claimed = await api.claimGuestSession();
          if (claimed.claimed) {
            setMessage("Signed in and transferred your guest resumes, JDs, and consent.");
          }
        } catch {
          // No active guest cookie to claim; continue normally.
        }
      }
      router.push("/");
    } catch (err) {
      setError(err instanceof ApiError ? `${err.message} (${err.code})` : "Authentication failed.");
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleLogin(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setMessage(null);
    setLoading(true);
    try {
      await api.loginWithGoogle(googleIdToken.trim());
      setSignedIn(true);
      if (claimGuest) {
        try {
          await api.claimGuestSession();
        } catch {
          // ignore if no guest session exists
        }
      }
      router.push("/");
    } catch (err) {
      setError(err instanceof ApiError ? `${err.message} (${err.code})` : "Google sign-in failed.");
    } finally {
      setLoading(false);
    }
  }

  async function handleClaimNow() {
    setError(null);
    setMessage(null);
    setLoading(true);
    try {
      await api.claimGuestSession();
      setMessage("Guest session data claimed into your account.");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "No active guest session found to claim.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-5 flex rounded-lg bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setMode("login")}
            className={`flex-1 rounded-md py-2 text-sm font-medium transition ${
              mode === "login" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600"
            }`}
          >
            Sign in
          </button>
          <button
            type="button"
            onClick={() => setMode("signup")}
            className={`flex-1 rounded-md py-2 text-sm font-medium transition ${
              mode === "signup" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600"
            }`}
          >
            Create account
          </button>
        </div>

        <h1 className="text-xl font-semibold text-slate-900">
          {mode === "login" ? "Welcome back" : "Save your resume history"}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          {mode === "login"
            ? "Sign in with your email and password."
            : "Use at least 12 characters for your password."}
        </p>

        {error && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </div>
        )}
        {message && (
          <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
            {message}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4" suppressHydrationWarning>
          <div>
            <label className="block text-sm font-medium text-slate-700">Email</label>
            <div className="relative mt-1">
              <Mail className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-indigo-500 focus:outline-none"
                suppressHydrationWarning
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">Password</label>
            <div className="relative mt-1">
              <KeyRound className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="password"
                required
                minLength={mode === "signup" ? 12 : 1}
                maxLength={72}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === "signup" ? "At least 12 characters" : "Your password"}
                className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-indigo-500 focus:outline-none"
                suppressHydrationWarning
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-600">
            <input
              type="checkbox"
              checked={claimGuest}
              onChange={(e) => setClaimGuest(e.target.checked)}
              className="rounded border-slate-300 text-indigo-600"
              suppressHydrationWarning
            />
            Transfer any active guest resumes and JDs to this account
          </label>

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            <span>{loading ? "Working..." : mode === "login" ? "Sign in" : "Create account"}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <div className="my-5 flex items-center gap-3 text-xs text-slate-400">
          <div className="h-px flex-1 bg-slate-200" />
          <span>OR GOOGLE ID TOKEN</span>
          <div className="h-px flex-1 bg-slate-200" />
        </div>

        <form onSubmit={handleGoogleLogin} className="space-y-2">
          <input
            type="text"
            value={googleIdToken}
            onChange={(e) => setGoogleIdToken(e.target.value)}
            placeholder="Paste Google ID token from Google Identity Services"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-indigo-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading || !googleIdToken.trim()}
            className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            Continue with Google
          </button>
        </form>

        {signedIn && (
          <div className="mt-5 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={handleClaimNow}
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-medium text-indigo-700 hover:bg-indigo-100"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Claim active guest session into current account
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
