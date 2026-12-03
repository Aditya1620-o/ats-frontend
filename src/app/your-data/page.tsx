"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, FileText, Trash2, UserX } from "lucide-react";
import { Alert } from "@/components/Alert";
import {
  api,
  ApiError,
  ConsentResponse,
  getStoredSession,
  JobDescriptionResponse,
  ResumeSummary,
} from "@/lib/api";

export default function YourDataPage() {
  const [consent, setConsent] = useState<ConsentResponse | null>(null);
  const [resumes, setResumes] = useState<ResumeSummary[]>([]);
  const [jds, setJds] = useState<JobDescriptionResponse[]>([]);
  const [confirmWithdraw, setConfirmWithdraw] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [confirmDeleteAccount, setConfirmDeleteAccount] = useState(false);
  const [loading, setLoading] = useState(true);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function loadAll() {
    setLoading(true);
    setError(null);
    try {
      const consentData = await api.getConsent();
      setConsent(consentData);

      const [resumeList, jdList] = await Promise.all([
        api.listResumes().catch(() => []),
        api.listJobDescriptions().catch(() => []),
      ]);
      setResumes(resumeList);
      setJds(jdList);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not load your data.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    setSignedIn(Boolean(getStoredSession().accessToken));
    loadAll();
  }, []);

  async function handleDeleteAccount() {
    setError(null);
    setStatusMessage(null);
    try {
      await api.deleteAccount();
      setConfirmDeleteAccount(false);
      setSignedIn(false);
      setResumes([]);
      setJds([]);
      setConsent(null);
      setStatusMessage("Your account and all its data were deleted. You are now signed out.");
    } catch (err) {
      setError(err instanceof ApiError ? `${err.message} (${err.code})` : "Failed to delete your account.");
    }
  }

  async function handleDeleteResume(id: string) {
    setError(null);
    try {
      await api.deleteResume(id);
      setResumes((prev) => prev.filter((r) => r.id !== id));
      setStatusMessage("Resume and all its versions were deleted.");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to delete resume.");
    }
  }

  async function handleDeleteJd(id: string) {
    setError(null);
    try {
      await api.deleteJobDescription(id);
      setJds((prev) => prev.filter((j) => j.job_description_id !== id));
      setStatusMessage("Job description deleted.");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to delete job description.");
    }
  }

  async function handleWithdrawConsent() {
    setError(null);
    setStatusMessage(null);
    try {
      await api.withdrawConsent();
      setConfirmWithdraw(false);
      setResumes([]);
      setJds([]);
      setConsent((prev) =>
        prev ? { ...prev, consented: false } : { consented: false, notice_version: "2026-11-v1" }
      );
      setStatusMessage("Consent withdrawn. All stored resume files, resumes, and job descriptions were deleted.");
    } catch (err) {
      setError(err instanceof ApiError ? `${err.message} (${err.code})` : "Failed to withdraw consent.");
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Your data</h1>
        <p className="mt-1 text-sm text-muted">
          Inspect your stored resumes and job descriptions, delete individual items, or withdraw consent completely.
        </p>
      </div>

      {error && (
        <Alert tone="error">{error}</Alert>
      )}
      {statusMessage && (
        <Alert tone="success">{statusMessage}</Alert>
      )}

      <section className="card">
        <h2 className="text-lg font-bold">Consent</h2>
        {loading ? (
          <p className="mt-2 text-sm text-muted">Loading...</p>
        ) : (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-4">
            <div className="text-sm text-muted">
              <p>
                Status:{" "}
                <span className={`font-semibold ${consent?.consented ? "text-emerald-700" : "text-amber-700"}`}>
                  {consent?.consented ? "Active" : "Not consented / Withdrawn"}
                </span>
              </p>
              <p className="mt-0.5 text-xs text-muted">
                Notice version: <span className="font-mono">{consent?.notice_version ?? "2026-11-v1"}</span>
              </p>
            </div>
            {!consent?.consented && (
              <Link
                href="/consent"
                className="btn-primary"
              >
                Give consent
              </Link>
            )}
          </div>
        )}
      </section>

      <section className="card">
        <h2 className="text-lg font-bold">Résumés ({resumes.length})</h2>
        {resumes.length === 0 ? (
          <p className="mt-2 text-sm text-muted">No resumes stored for your current session.</p>
        ) : (
          <ul className="mt-3 divide-y divide-line">
            {resumes.map((resume) => (
              <li key={resume.id} className="flex items-center justify-between gap-4 py-3">
                <div className="flex min-w-0 items-center gap-3">
                  <FileText className="h-4 w-4 shrink-0 text-muted" />
                  <div className="min-w-0">
                    <p className="break-words text-sm font-medium text-ink">{resume.title}</p>
                    <p className="text-xs text-muted">
                      {resume.versions.length} version(s) · Created {new Date(resume.created_at).toLocaleString()}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  aria-label={`Delete ${resume.title}`}
                  onClick={() => handleDeleteResume(resume.id)}
                  className="btn-danger-quiet shrink-0"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card">
        <h2 className="text-lg font-bold">Job descriptions ({jds.length})</h2>
        {jds.length === 0 ? (
          <p className="mt-2 text-sm text-muted">No job descriptions saved for your current session.</p>
        ) : (
          <ul className="mt-3 divide-y divide-line">
            {jds.map((jd) => (
              <li key={jd.job_description_id} className="flex items-center justify-between gap-4 py-3">
                <div>
                  <p className="break-words text-sm font-medium text-ink">{jd.title}</p>
                  <p className="text-xs text-muted">
                    {jd.required_skill_ids.length} required · {jd.preferred_skill_ids.length} preferred
                  </p>
                </div>
                <button
                  type="button"
                  aria-label={`Delete ${jd.title}`}
                  onClick={() => handleDeleteJd(jd.job_description_id)}
                  className="btn-danger-quiet shrink-0"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {signedIn && (
        <section className="rounded-xl border border-red-300 bg-white p-6">
          <div className="flex items-start gap-3">
            <UserX className="mt-0.5 h-5 w-5 text-red-600" />
            <div className="flex-1">
              <h2 className="text-base font-semibold text-red-900">Delete account</h2>
              <p className="mt-1 text-sm text-red-800">
                Permanently deletes your account, résumé files, versions, analyses, saved job descriptions and share
                links. This cannot be undone.
              </p>
              {!confirmDeleteAccount ? (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteAccount(true)}
                  className="mt-4 btn-danger-quiet"
                >
                  Delete my account
                </button>
              ) : (
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={handleDeleteAccount}
                    className="btn-danger"
                  >
                    Yes, delete my account forever
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteAccount(false)}
                    className="btn-secondary"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      <section className="rounded-xl border border-red-200 bg-red-50/60 p-6">
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-0.5 h-5 w-5 text-red-600" />
          <div className="flex-1">
            <h2 className="text-base font-semibold text-red-900">Withdraw consent and delete all data</h2>
            <p className="mt-1 text-sm text-red-800">
              This permanently removes your stored resume files, resume records, analyses, and saved job descriptions.
            </p>
            {!confirmWithdraw ? (
              <button
                type="button"
                onClick={() => setConfirmWithdraw(true)}
                className="mt-4 btn-danger"
              >
                Withdraw and delete
              </button>
            ) : (
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleWithdrawConsent}
                  className="btn-danger"
                >
                  Yes, permanently delete everything
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmWithdraw(false)}
                  className="btn-secondary"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
