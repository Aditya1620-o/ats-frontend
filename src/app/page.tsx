"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Briefcase,
  CheckCircle2,
  FileSearch,
  FileUp,
  History,
  Play,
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
import { ROLE_TEMPLATES } from "@/lib/templates";
import { ParserView } from "@/components/ParserView";
import { ResultsPanel } from "@/components/ResultsPanel";
import { VersionHistory } from "@/components/VersionHistory";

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
  const [activeTab, setActiveTab] = useState<"parser" | "history">("parser");
  const [historyKey, setHistoryKey] = useState(0);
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
        if (updated.status === "done" || updated.status === "failed") {
          setHistoryKey((key) => key + 1);
        }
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

  async function handleOpenAnalysis(id: string) {
    setError(null);
    try {
      setAnalysis(await api.getAnalysis(id));
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not open that check.");
    }
  }

  function handleTemplate(templateId: string) {
    const template = ROLE_TEMPLATES.find((t) => t.id === templateId);
    if (!template) return;
    setJdTitle(template.title);
    setJdText(template.text);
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

          <form onSubmit={handleUpload} className="mt-4 space-y-3" suppressHydrationWarning>
            <input
              type="file"
              accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-indigo-50 file:px-3 file:py-2 file:text-xs file:font-medium file:text-indigo-700 hover:file:bg-indigo-100"
              suppressHydrationWarning
            />

            {resumes.length > 0 && (
              <label className="flex items-center gap-2 text-xs text-slate-600">
                <input
                  type="checkbox"
                  checked={uploadAsNewVersion}
                  onChange={(e) => setUploadAsNewVersion(e.target.checked)}
                  className="rounded border-slate-300 text-indigo-600"
                  suppressHydrationWarning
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

          <form onSubmit={handleSaveJd} className="mt-4 space-y-3" suppressHydrationWarning>
            <select
              defaultValue=""
              onChange={(e) => handleTemplate(e.target.value)}
              className="w-full rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-700"
              aria-label="Start from a role template"
            >
              <option value="" disabled>
                Start from a role template…
              </option>
              {ROLE_TEMPLATES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </select>
            <input
              type="text"
              required
              maxLength={255}
              value={jdTitle}
              onChange={(e) => setJdTitle(e.target.value)}
              placeholder="Role title (e.g. Junior Java Backend Engineer)"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              suppressHydrationWarning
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
                suppressHydrationWarning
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

        {analysis && <ResultsPanel analysis={analysis} onRetry={handleRunAnalysis} />}
      </section>

      {activeResume && selectedVersionId && (
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 pb-3">
            <button
              type="button"
              onClick={() => setActiveTab("parser")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium ${
                activeTab === "parser" ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <FileSearch className="h-4 w-4" />
              Parser view
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("history")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium ${
                activeTab === "history" ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <History className="h-4 w-4" />
              Version history
            </button>
            <span className="ml-auto text-xs text-slate-500">{activeResume.title}</span>
          </div>
          <div className="pt-4">
            {activeTab === "parser" ? (
              <ParserView resumeId={activeResume.id} versionId={selectedVersionId} />
            ) : (
              <VersionHistory resumeId={activeResume.id} refreshKey={historyKey} onOpen={handleOpenAnalysis} />
            )}
          </div>
        </section>
      )}
    </div>
  );
}
