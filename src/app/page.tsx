"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Briefcase,
  CheckCircle2,
  FileUp,
  Play,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import {
  AnalysisResponse,
  api,
  ApiError,
  ConsentResponse,
  JobDescriptionResponse,
  ResumeSummary,
} from "@/lib/api";

export default function WorkspacePage() {
  const [consent, setConsent] = useState<ConsentResponse | null>(null);
  const [resumes, setResumes] = useState<ResumeSummary[]>([]);
  const [jds, setJds] = useState<JobDescriptionResponse[]>([]);

  const [selectedResumeId, setSelectedResumeId] = useState<string>("");
  const [selectedVersionId, setSelectedVersionId] = useState<string>("");
  const [selectedJdId, setSelectedJdId] = useState<string>("");

  const [file, setFile] = useState<File | null>(null);
  const [uploadAsNewVersion, setUploadAsNewVersion] = useState(false);

  const [jdTitle, setJdTitle] = useState("");
  const [jdText, setJdText] = useState("");

  const [analysis, setAnalysis] = useState<AnalysisResponse | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  async function loadWorkspace() {
    try {
      const consentStatus = await api.getConsent();
      setConsent(consentStatus);

      const [resumeList, jdList] = await Promise.all([
        api.listResumes().catch(() => []),
        api.listJobDescriptions().catch(() => []),
      ]);
      setResumes(resumeList);
      setJds(jdList);

      if (resumeList.length > 0 && !selectedResumeId) {
        setSelectedResumeId(resumeList[0].id);
        if (resumeList[0].versions.length > 0) {
          setSelectedVersionId(resumeList[0].versions[0].version_id);
        }
      }
      if (jdList.length > 0 && !selectedJdId) {
        setSelectedJdId(jdList[0].job_description_id);
      }
    } catch {
      // ignore initial unauthenticated/guest load failure
    }
  }

  useEffect(() => {
    loadWorkspace();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!analysis || (analysis.status !== "queued" && analysis.status !== "processing")) {
      return;
    }
    const timer = setInterval(async () => {
      try {
        const updated = await api.getAnalysis(analysis.id);
        setAnalysis(updated);
      } catch {
        // retry on next interval
      }
    }, 2000);
    return () => clearInterval(timer);
  }, [analysis]);

  async function handleUpload(event: FormEvent) {
    event.preventDefault();
    if (!file) return;
    setError(null);
    setInfo(null);
    setBusy(true);
    try {
      const targetResume = uploadAsNewVersion && selectedResumeId ? selectedResumeId : undefined;
      const uploaded = await api.uploadResume(file, targetResume);
      const updatedResumes = await api.listResumes();
      setResumes(updatedResumes);
      setSelectedResumeId(uploaded.resume_id);
      setSelectedVersionId(uploaded.version_id);
      setFile(null);
      setInfo(`Uploaded ${uploaded.filename} (version ${uploaded.version_no}).`);
    } catch (err) {
      setError(err instanceof ApiError ? `${err.message} (${err.code})` : "Upload failed.");
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveJd(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setInfo(null);
    setBusy(true);
    try {
      const created = await api.createJobDescription(jdTitle.trim(), jdText.trim());
      setJds((prev) => [created, ...prev]);
      setSelectedJdId(created.job_description_id);
      setJdTitle("");
      setJdText("");
      setInfo(
        `Saved "${created.title}" (${created.required_skill_ids.length} required, ${created.preferred_skill_ids.length} preferred skills detected).`
      );
    } catch (err) {
      setError(err instanceof ApiError ? `${err.message} (${err.code})` : "Could not save job description.");
    } finally {
      setBusy(false);
    }
  }

  async function handleRunAnalysis() {
    if (!selectedVersionId || !selectedJdId) return;
    setError(null);
    setInfo(null);
    setBusy(true);
    try {
      const started = await api.createAnalysis(selectedVersionId, selectedJdId);
      setAnalysis(started);
    } catch (err) {
      setError(err instanceof ApiError ? `${err.message} (${err.code})` : "Could not start analysis.");
    } finally {
      setBusy(false);
    }
  }

  const activeResume = resumes.find((r) => r.id === selectedResumeId);

  return (
    <div className="space-y-6">
      {!consent?.consented && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-indigo-200 bg-indigo-50 p-4">
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 h-5 w-5 text-indigo-600" />
            <div>
              <p className="text-sm font-semibold text-indigo-950">Consent required before uploading</p>
              <p className="text-xs text-indigo-800">
                Confirm you are 18+ and accept the privacy notice (as a guest or signed-in user) to begin.
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <Link
              href="/consent"
              className="rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-indigo-700"
            >
              Confirm consent
            </Link>
            <Link
              href="/auth"
              className="rounded-lg border border-indigo-200 bg-white px-3.5 py-2 text-xs font-medium text-indigo-700 hover:bg-indigo-100"
            >
              Sign in
            </Link>
          </div>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {info && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{info}</span>
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        {/* Upload Resume Panel */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-2">
            <FileUp className="h-5 w-5 text-indigo-600" />
            <h2 className="text-lg font-semibold text-slate-900">1. Upload Resume</h2>
          </div>
          <p className="mt-1 text-xs text-slate-500">PDF or DOCX, up to 5 MB.</p>

          <form onSubmit={handleUpload} className="mt-4 space-y-3">
            <input
              type="file"
              accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-indigo-50 file:px-3 file:py-2 file:text-xs file:font-medium file:text-indigo-700 hover:file:bg-indigo-100"
            />

            {resumes.length > 0 && (
              <label className="flex items-center gap-2 text-xs text-slate-600">
                <input
                  type="checkbox"
                  checked={uploadAsNewVersion}
                  onChange={(e) => setUploadAsNewVersion(e.target.checked)}
                  className="rounded border-slate-300 text-indigo-600"
                />
                Upload as a new version of selected resume
              </label>
            )}

            <button
              type="submit"
              disabled={busy || !file}
              className="w-full rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {busy ? "Uploading..." : "Upload Resume"}
            </button>
          </form>

          {resumes.length > 0 && (
            <div className="mt-5 space-y-2 border-t border-slate-100 pt-4">
              <label className="block text-xs font-medium text-slate-700">Selected resume & version</label>
              <select
                value={selectedResumeId}
                onChange={(e) => {
                  const id = e.target.value;
                  setSelectedResumeId(id);
                  const found = resumes.find((r) => r.id === id);
                  setSelectedVersionId(found?.versions[0]?.version_id ?? "");
                }}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                {resumes.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.title} ({r.versions.length} version{r.versions.length === 1 ? "" : "s"})
                  </option>
                ))}
              </select>

              {activeResume && activeResume.versions.length > 0 && (
                <select
                  value={selectedVersionId}
                  onChange={(e) => setSelectedVersionId(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-700"
                >
                  {activeResume.versions.map((v) => (
                    <option key={v.version_id} value={v.version_id}>
                      v{v.version_no} · {Math.round(v.size_bytes / 1024)} KB ·{" "}
                      {new Date(v.created_at).toLocaleString()}
                    </option>
                  ))}
                </select>
              )}
            </div>
          )}
        </section>

        {/* Job Description Input Panel */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-2">
            <Briefcase className="h-5 w-5 text-indigo-600" />
            <h2 className="text-lg font-semibold text-slate-900">2. Job Description</h2>
          </div>
          <p className="mt-1 text-xs text-slate-500">Paste 200 to 10,000 characters.</p>

          <form onSubmit={handleSaveJd} className="mt-4 space-y-3">
            <input
              type="text"
              required
              maxLength={255}
              value={jdTitle}
              onChange={(e) => setJdTitle(e.target.value)}
              placeholder="Role title (e.g. Junior Java Backend Engineer)"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
            <div>
              <textarea
                required
                minLength={200}
                maxLength={10000}
                rows={4}
                value={jdText}
                onChange={(e) => setJdText(e.target.value)}
                placeholder="Paste the full job description text here..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
              <p className="text-right text-xs text-slate-400">{jdText.length} / 10,000 chars</p>
            </div>
            <button
              type="submit"
              disabled={busy || jdText.trim().length < 200 || !jdTitle.trim()}
              className="w-full rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
            >
              Save Job Description
            </button>
          </form>

          {jds.length > 0 && (
            <div className="mt-5 space-y-2 border-t border-slate-100 pt-4">
              <label className="block text-xs font-medium text-slate-700">Selected JD</label>
              <select
                value={selectedJdId}
                onChange={(e) => setSelectedJdId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                {jds.map((j) => (
                  <option key={j.job_description_id} value={j.job_description_id}>
                    {j.title} ({j.required_skill_ids.length} req / {j.preferred_skill_ids.length} pref)
                  </option>
                ))}
              </select>
            </div>
          )}
        </section>
      </div>

      {/* Run Analysis & Status */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">3. Run ATS Check</h2>
            <p className="text-xs text-slate-500">
              Scores your selected resume version deterministically against the selected JD.
            </p>
          </div>
          <button
            type="button"
            disabled={busy || !selectedVersionId || !selectedJdId}
            onClick={handleRunAnalysis}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            <Play className="h-4 w-4" />
            Analyze Match
          </button>
        </div>

        {analysis && (
          <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-sm">
                <span className="font-medium text-slate-700">Status: </span>
                <span className="rounded bg-white px-2 py-0.5 font-mono text-xs font-semibold uppercase text-slate-900 shadow-xs">
                  {analysis.status}
                </span>
                {analysis.score !== null && (
                  <span className="ml-4 text-lg font-bold text-indigo-700">
                    Score: {analysis.score}%
                  </span>
                )}
              </div>
              {analysis.status === "failed" && (
                <button
                  type="button"
                  onClick={handleRunAnalysis}
                  className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Retry ({analysis.error_code ?? "FAILED"})
                </button>
              )}
            </div>

            {analysis.items.length > 0 && (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 text-slate-500">
                    <tr>
                      <th className="py-2 pr-4">Skill</th>
                      <th className="py-2 pr-4">Status</th>
                      <th className="py-2 pr-4">Found In</th>
                      <th className="py-2 text-right">Points</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {analysis.items.map((item) => (
                      <tr key={item.skill_id}>
                        <td className="py-2 pr-4 font-medium text-slate-900">{item.skill_name}</td>
                        <td className="py-2 pr-4 uppercase">{item.status}</td>
                        <td className="py-2 pr-4 text-slate-600">{item.found_in ?? "—"}</td>
                        <td className="py-2 text-right font-mono">
                          {item.points} / {item.weight}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
