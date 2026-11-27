"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, ShieldAlert, ShieldCheck } from "lucide-react";
import { api, ApiError, ConsentResponse, getStoredSession } from "@/lib/api";

export default function ConsentPage() {
  const router = useRouter();
  const [consent, setConsent] = useState<ConsentResponse | null>(null);
  const [signedIn, setSignedIn] = useState(false);
  const [ageChoice, setAgeChoice] = useState<"over18" | "under18" | null>(null);
  const [noticeAccepted, setNoticeAccepted] = useState(false);
  const [captchaToken, setCaptchaToken] = useState("dev-turnstile-token");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setSignedIn(Boolean(getStoredSession().accessToken));
    api
      .getConsent()
      .then(setConsent)
      .catch(() => {
        // ignore initial status error
      });
  }, []);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);

    if (ageChoice !== "over18") {
      setError("You must be at least 18 years old to use this service.");
      return;
    }
    if (!noticeAccepted) {
      setError("Please confirm you have read and agree to the privacy notice.");
      return;
    }

    setLoading(true);
    try {
      if (!signedIn) {
        // Ensure a guest session exists before recording consent (or reuse if already present).
        try {
          await api.giveConsent();
          router.push("/");
          return;
        } catch (err) {
          if (err instanceof ApiError && err.code === "GUEST_SESSION_REQUIRED") {
            await api.createGuestSession(captchaToken.trim() || "test", true);
          } else {
            throw err;
          }
        }
      }
      const res = await api.giveConsent();
      setConsent(res);
      router.push("/");
    } catch (err) {
      setError(err instanceof ApiError ? `${err.message} (${err.code})` : "Could not record consent.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-start gap-3">
          <ShieldCheck className="mt-0.5 h-6 w-6 text-indigo-600" />
          <div>
            <h1 className="text-xl font-semibold text-slate-900">Privacy Notice & Consent</h1>
            <p className="mt-1 text-sm text-slate-600">
              Notice version: <span className="font-mono font-medium">{consent?.notice_version ?? "2026-11-v1"}</span>
            </p>
          </div>
        </div>

        {consent?.consented && (
          <div className="mt-4 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>
              Consent is active for your current session.{" "}
              <Link href="/" className="font-medium underline">
                Go to workspace
              </Link>
            </span>
          </div>
        )}

        <div className="mt-5 space-y-3 rounded-lg bg-slate-50 p-4 text-sm text-slate-700">
          <p className="font-medium text-slate-900">What we store and why:</p>
          <ul className="list-disc space-y-1.5 pl-5">
            <li>Uploaded resumes (PDF/DOCX) are stored privately and used only to extract text and score skill coverage against your chosen job description.</li>
            <li>Guest sessions and all uploaded guest files expire automatically after 24 hours.</li>
            <li>You can withdraw consent and permanently delete all your files, resumes, and job descriptions anytime from the <Link href="/your-data" className="text-indigo-600 underline">Your Data</Link> page.</li>
          </ul>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div>
            <p className="text-sm font-medium text-slate-900">Age confirmation</p>
            <div className="mt-2 flex gap-3">
              <button
                type="button"
                onClick={() => setAgeChoice("over18")}
                className={`rounded-lg border px-4 py-2 text-sm font-medium transition ${
                  ageChoice === "over18"
                    ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                    : "border-slate-300 text-slate-700 hover:bg-slate-50"
                }`}
              >
                I am 18 or older
              </button>
              <button
                type="button"
                onClick={() => setAgeChoice("under18")}
                className={`rounded-lg border px-4 py-2 text-sm font-medium transition ${
                  ageChoice === "under18"
                    ? "border-amber-600 bg-amber-50 text-amber-800"
                    : "border-slate-300 text-slate-700 hover:bg-slate-50"
                }`}
              >
                I am under 18
              </button>
            </div>
          </div>

          {ageChoice === "under18" && (
            <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                You must be at least 18 years old to upload resumes or run analyses. No session or personal data has been stored.
              </span>
            </div>
          )}

          {!signedIn && ageChoice === "over18" && (
            <div>
              <label className="block text-sm font-medium text-slate-700">
                Guest verification token (Cloudflare Turnstile)
              </label>
              <input
                type="text"
                value={captchaToken}
                onChange={(e) => setCaptchaToken(e.target.value)}
                placeholder="Turnstile token (or test token when TURNSTILE_ENABLED=false)"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
              <p className="mt-1 text-xs text-slate-500">
                In production, this is populated automatically by the Turnstile widget.
              </p>
            </div>
          )}

          <label className="flex items-start gap-2.5 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={noticeAccepted}
              onChange={(e) => setNoticeAccepted(e.target.checked)}
              className="mt-0.5 rounded border-slate-300 text-indigo-600"
            />
            <span>I agree to the processing of my resume and job description data as described above.</span>
          </label>

          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading || ageChoice === "under18"}
            className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {loading ? "Saving..." : signedIn ? "Confirm Consent" : "Start Guest Session & Confirm Consent"}
          </button>
        </form>
      </div>
    </div>
  );
}
