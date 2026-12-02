"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, FileText, Trash2, UserX } from "lucide-react";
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
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Your Data & Privacy</h1>
        <p className="mt-1 text-sm text-slate-600">
          Inspect your stored resumes and job descriptions, delete individual items, or withdraw consent completely.
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}
      {statusMessage && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {statusMessage}
        </div>
      )}

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">Consent Status</h2>
        {loading ? (
          <p className="mt-2 text-sm text-slate-500">Loading...</p>
        ) : (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-4">
            <div className="text-sm text-slate-700">
              <p>
                Status:{" "}
                <span className={`font-semibold ${consent?.consented ? "text-emerald-700" : "text-amber-700"}`}>
                  {consent?.consented ? "Active" : "Not consented / Withdrawn"}
                </span>
              </p>
              <p className="mt-0.5 text-xs text-slate-500">
                Notice version: <span className="font-mono">{consent?.notice_version ?? "2026-11-v1"}</span>
              </p>
            </div>
            {!consent?.consented && (
              <Link
                href="/consent"
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
              >
                Give consent
              </Link>
            )}
          </div>
        )}
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">Stored Resumes ({resumes.length})</h2>
        {resumes.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">No resumes stored for your current session.</p>
        ) : (
          <ul className="mt-3 divide-y divide-slate-100">
            {resumes.map((resume) => (
              <li key={resume.id} className="flex items-center justify-between py-3">
                <div className="flex items-center gap-3">
                  <FileText className="h-4 w-4 text-slate-400" />
                  <div>
                    <p className="text-sm font-medium text-slate-900">{resume.title}</p>
                    <p className="text-xs text-slate-500">
                      {resume.versions.length} version(s) · Created {new Date(resume.created_at).toLocaleString()}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteResume(resume.id)}
                  className="inline-flex items-center gap-1 rounded-md border border-red-200 px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">Saved Job Descriptions ({jds.length})</h2>
        {jds.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">No job descriptions saved for your current session.</p>
        ) : (
          <ul className="mt-3 divide-y divide-slate-100">
            {jds.map((jd) => (
              <li key={jd.job_description_id} className="flex items-center justify-between py-3">
                <div>
                  <p className="text-sm font-medium text-slate-900">{jd.title}</p>
                  <p className="text-xs text-slate-500">
                    {jd.required_skill_ids.length} required · {jd.preferred_skill_ids.length} preferred
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteJd(jd.job_description_id)}
                  className="inline-flex items-center gap-1 rounded-md border border-red-200 px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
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
              <h2 className="text-base font-semibold text-red-900">Delete My Account</h2>
              <p className="mt-1 text-sm text-red-800">
                Permanently deletes your account, résumé files, versions, analyses, saved job descriptions and share
                links. This cannot be undone.
              </p>
              {!confirmDeleteAccount ? (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteAccount(true)}
                  className="mt-4 rounded-lg border border-red-300 bg-white px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-50"
                >
                  Delete my account
                </button>
              ) : (
                <div className="mt-4 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={handleDeleteAccount}
                    className="rounded-lg bg-red-700 px-4 py-2 text-sm font-medium text-white hover:bg-red-800"
                  >
                    Yes, delete my account forever
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteAccount(false)}
                    className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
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
            <h2 className="text-base font-semibold text-red-900">Withdraw Consent & Delete All Data</h2>
            <p className="mt-1 text-sm text-red-800">
              This permanently removes your stored resume files, resume records, analyses, and saved job descriptions.
            </p>
            {!confirmWithdraw ? (
              <button
                type="button"
                onClick={() => setConfirmWithdraw(true)}
                className="mt-4 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
              >
                Withdraw consent & delete my data
              </button>
            ) : (
              <div className="mt-4 flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleWithdrawConsent}
                  className="rounded-lg bg-red-700 px-4 py-2 text-sm font-medium text-white hover:bg-red-800"
                >
                  Yes, permanently delete everything
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmWithdraw(false)}
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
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
