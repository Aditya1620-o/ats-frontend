"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, KeyRound, Mail, Sparkles } from "lucide-react";
import { Alert } from "@/components/Alert";
import { GOOGLE_CLIENT_ID, GoogleSignInButton } from "@/components/GoogleSignInButton";
import { api, ApiError, getStoredSession } from "@/lib/api";

export default function AuthPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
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

  async function handleGoogleLogin(idToken: string) {
    setError(null);
    setMessage(null);
    setLoading(true);
    try {
      await api.loginWithGoogle(idToken);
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
      <div className="card">
        <div className="mb-5 flex rounded-lg bg-paper p-1">
          <button
            type="button"
            onClick={() => setMode("login")}
            className={`flex-1 rounded-md py-2 text-sm font-medium transition ${
              mode === "login" ? "bg-white text-ink shadow-sm" : "text-muted"
            }`}
          >
            Sign in
          </button>
          <button
            type="button"
            onClick={() => setMode("signup")}
            className={`flex-1 rounded-md py-2 text-sm font-medium transition ${
              mode === "signup" ? "bg-white text-ink shadow-sm" : "text-muted"
            }`}
          >
            Create account
          </button>
        </div>

        <h1 className="text-2xl font-bold tracking-tight">
          {mode === "login" ? "Welcome back" : "Create your account"}
        </h1>
        <p className="mt-1 text-sm text-muted">
          {mode === "login"
            ? "Sign in to see your résumés and past checks."
            : "Keep your résumés, jobs and past checks in one place."}
        </p>

        {error && (
          <Alert tone="error" className="mt-4">{error}</Alert>
        )}
        {message && (
          <Alert tone="success" className="mt-4">{message}</Alert>
        )}

        {GOOGLE_CLIENT_ID && (
          <div className="mt-5">
            <GoogleSignInButton onCredential={handleGoogleLogin} />
            <div className="mt-5 flex items-center gap-3 text-sm text-muted">
              <div className="h-px flex-1 bg-line" />
              or use your email
              <div className="h-px flex-1 bg-line" />
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4" suppressHydrationWarning>
          <div>
            <label htmlFor="email" className="label">
              Email
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 -translate-y-1/2 w-4 text-muted" />
              <input
                id="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="field pl-9"
                suppressHydrationWarning
              />
            </div>
          </div>

          <div>
            <label htmlFor="password" className="label">
              Password
            </label>
            <div className="relative">
              <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 -translate-y-1/2 w-4 text-muted" />
              <input
                id="password"
                type="password"
                autoComplete={mode === "signup" ? "new-password" : "current-password"}
                required
                minLength={mode === "signup" ? 12 : 1}
                maxLength={72}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === "signup" ? "At least 12 characters" : "Your password"}
                className="field pl-9"
                suppressHydrationWarning
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs text-muted">
            <input
              type="checkbox"
              checked={claimGuest}
              onChange={(e) => setClaimGuest(e.target.checked)}
              suppressHydrationWarning
            />
            Transfer any active guest resumes and JDs to this account
          </label>

          <button
            type="submit"
            disabled={loading}
            className="btn-primary w-full"
          >
            <span>{loading ? "Working..." : mode === "login" ? "Sign in" : "Create account"}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        {signedIn && (
          <div className="mt-5 border-t border-line pt-4">
            <button
              type="button"
              onClick={handleClaimNow}
              disabled={loading}
              className="btn-secondary w-full"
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
