"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Check, CircleHelp, FileSearch, History, Play, Plus, ShieldCheck } from "lucide-react";
import {
  AnalysisResponse,
  api,
  ApiError,
  ConsentResponse,
  JobDescriptionResponse,
  ResumeSummary,
} from "@/lib/api";
import { ROLE_TEMPLATES } from "@/lib/templates";
import { Alert } from "@/components/Alert";
import { FileDropzone } from "@/components/FileDropzone";
import { ParserView } from "@/components/ParserView";
import { ResultsPanel } from "@/components/ResultsPanel";
import { hasSeenTutorial, Tutorial } from "@/components/Tutorial";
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

  const [addingJd, setAddingJd] = useState(false);
  const [jdTitle, setJdTitle] = useState("");
  const [jdText, setJdText] = useState("");

  const [analysis, setAnalysis] = useState<AnalysisResponse | null>(null);
  const [activeTab, setActiveTab] = useState<"parser" | "history">("parser");
  const [historyKey, setHistoryKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [tutorialOpen, setTutorialOpen] = useState(false);
  const resultsRef = useRef<HTMLElement>(null);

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
    } catch (err) {
      // An ApiError only means there is no session yet; anything else means no response at all.
      if (!(err instanceof ApiError)) {
        setError("Can't reach the server. Check that the backend is running, then reload the page.");
      }
    } finally {
      setLoaded(true);
    }
  }

  useEffect(() => {
    loadWorkspace();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    // Runs after the loaded page is on screen, so the tutorial can find the consent banner.
    if (loaded && !hasSeenTutorial()) setTutorialOpen(true);
  }, [loaded]);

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
      setAddingJd(false);
      setInfo(
        `Saved "${created.title}" (${created.required_skill_ids.length} required, ${created.preferred_skill_ids.length} preferred skills detected).`
      );
    } catch (err) {
      setError(err instanceof ApiError ? `${err.message} (${err.code})` : "Could not save job description.");
    } finally {
      setBusy(false);
    }
  }

  function scrollToResults() {
    // Wait for the results to render so the section has its full height.
    requestAnimationFrame(() => resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  async function handleRunAnalysis() {
    if (!selectedVersionId || !selectedJdId) return;
    setError(null);
    setInfo(null);
    setBusy(true);
    try {
      const started = await api.createAnalysis(selectedVersionId, selectedJdId);
      setAnalysis(started);
      scrollToResults();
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
      scrollToResults();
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
  const activeVersion = activeResume?.versions.find((v) => v.version_id === selectedVersionId);
  const activeJd = jds.find((j) => j.job_description_id === selectedJdId);
  const showJdForm = jds.length === 0 || addingJd;

  let runHint = "Add a résumé and a job description to run the check.";
  if (activeVersion && activeJd) {
    runHint = `${activeResume?.title} (v${activeVersion.version_no}) against ${activeJd.title}`;
  } else if (activeJd) {
    runHint = "Add a résumé to run the check.";
  } else if (activeVersion) {
    runHint = "Add a job description to run the check.";
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-2xl">
          <h1 className="text-3xl font-bold tracking-tight">Check your résumé against a job</h1>
          <p className="mt-2 text-muted">
            See which skills from the job description your résumé proves, which it only lists, and which are missing.
          </p>
        </div>
        <button
          type="button"
          disabled={!loaded || tutorialOpen}
          onClick={() => setTutorialOpen(true)}
          className="btn-secondary"
        >
          <CircleHelp className="h-4 w-4" aria-hidden />
          Tutorial
        </button>
      </div>

      {loaded && !consent?.consented && (
        <div
          data-tour="consent"
          className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-brand/25 bg-brand-soft p-5"
        >
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-brand" aria-hidden />
            <div>
              <p className="font-semibold">Before you upload</p>
              <p className="text-sm text-muted">
                Confirm you are 18 or older and accept the privacy notice. You don&apos;t need an account.
              </p>
            </div>
          </div>
          <Link href="/consent" className="btn-primary">
            Review and accept
          </Link>
        </div>
      )}

      {error && <Alert tone="error">{error}</Alert>}
      {info && <Alert tone="success">{info}</Alert>}

      <div className="grid items-start gap-6 md:grid-cols-2">
        <section data-tour="resume" className="card min-w-0" aria-labelledby="resume-heading">
          <StepHeading id="resume-heading" step={1} done={Boolean(activeVersion)} title="Résumé" />

          <form onSubmit={handleUpload} className="mt-5 space-y-3" suppressHydrationWarning>
            <FileDropzone file={file} onChange={setFile} />
            {file && (
              <>
                {activeResume && (
                  <label className="flex items-center gap-2 text-sm text-muted">
                    <input
                      type="checkbox"
                      checked={uploadAsNewVersion}
                      onChange={(e) => setUploadAsNewVersion(e.target.checked)}
                    />
                    <span className="min-w-0 break-words">Save as a new version of {activeResume.title}</span>
                  </label>
                )}
                <button type="submit" disabled={busy} className="btn-primary w-full">
                  {busy ? "Uploading…" : "Upload résumé"}
                </button>
              </>
            )}
          </form>

          {resumes.length > 0 && (
            <div className="mt-5 grid gap-4 border-t border-line pt-5 lg:grid-cols-2">
              <div className="min-w-0">
                <label htmlFor="resume-select" className="label">
                  Résumé to check
                </label>
                <select
                  id="resume-select"
                  value={selectedResumeId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setSelectedResumeId(id);
                    const found = resumes.find((r) => r.id === id);
                    setSelectedVersionId(found?.versions[0]?.version_id ?? "");
                  }}
                  className="field"
                >
                  {resumes.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.title}
                    </option>
                  ))}
                </select>
              </div>
              {activeResume && activeResume.versions.length > 0 && (
                <div className="min-w-0">
                  <label htmlFor="version-select" className="label">
                    Version
                  </label>
                  <select
                    id="version-select"
                    value={selectedVersionId}
                    onChange={(e) => setSelectedVersionId(e.target.value)}
                    className="field"
                  >
                    {activeResume.versions.map((v) => (
                      <option key={v.version_id} value={v.version_id}>
                        v{v.version_no}, {new Date(v.created_at).toLocaleString()}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          )}
        </section>

        <section data-tour="jd" className="card min-w-0" aria-labelledby="jd-heading">
          <StepHeading id="jd-heading" step={2} done={Boolean(activeJd)} title="Job description" />

          {jds.length > 0 && (
            <div className="mt-5">
              <label htmlFor="jd-select" className="label">
                Job to check against
              </label>
              <select
                id="jd-select"
                value={selectedJdId}
                onChange={(e) => setSelectedJdId(e.target.value)}
                className="field"
              >
                {jds.map((j) => (
                  <option key={j.job_description_id} value={j.job_description_id}>
                    {j.title}
                  </option>
                ))}
              </select>
              {activeJd && (
                <p className="mt-2 text-sm text-muted">
                  {activeJd.required_skill_ids.length} required and {activeJd.preferred_skill_ids.length} preferred
                  skills detected
                </p>
              )}
              {!addingJd && (
                <button type="button" onClick={() => setAddingJd(true)} className="btn-secondary mt-4">
                  <Plus className="h-4 w-4" aria-hidden />
                  Add another job
                </button>
              )}
            </div>
          )}

          {showJdForm && (
            <form
              onSubmit={handleSaveJd}
              className={`mt-5 space-y-4 ${jds.length > 0 ? "border-t border-line pt-5" : ""}`}
              suppressHydrationWarning
            >
              <div>
                <label htmlFor="jd-template" className="label">
                  Start from a template <span className="font-normal text-muted">(optional)</span>
                </label>
                <select
                  id="jd-template"
                  defaultValue=""
                  onChange={(e) => handleTemplate(e.target.value)}
                  className="field"
                >
                  <option value="" disabled>
                    Choose a role
                  </option>
                  {ROLE_TEMPLATES.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="jd-title" className="label">
                  Job title
                </label>
                <input
                  id="jd-title"
                  type="text"
                  required
                  maxLength={255}
                  value={jdTitle}
                  onChange={(e) => setJdTitle(e.target.value)}
                  placeholder="Junior Java Backend Engineer"
                  className="field"
                  suppressHydrationWarning
                />
              </div>
              <div>
                <label htmlFor="jd-text" className="label">
                  Description
                </label>
                <textarea
                  id="jd-text"
                  required
                  minLength={200}
                  maxLength={10000}
                  rows={6}
                  value={jdText}
                  onChange={(e) => setJdText(e.target.value)}
                  placeholder="Paste the full job description"
                  aria-describedby="jd-count"
                  className="field resize-y"
                  suppressHydrationWarning
                />
                <p id="jd-count" className="mt-1 text-xs text-muted">
                  {jdText.trim().length < 200
                    ? `${200 - jdText.trim().length} more characters needed`
                    : `${jdText.length.toLocaleString("en")} of 10,000 characters`}
                </p>
              </div>
              <div className="flex gap-3">
                <button
                  type="submit"
                  disabled={busy || jdText.trim().length < 200 || !jdTitle.trim()}
                  className="btn-primary flex-1"
                >
                  Save job description
                </button>
                {addingJd && (
                  <button type="button" onClick={() => setAddingJd(false)} className="btn-secondary">
                    Cancel
                  </button>
                )}
              </div>
            </form>
          )}
        </section>
      </div>

      <section ref={resultsRef} data-tour="run" className="card" aria-labelledby="run-heading">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0">
            <StepHeading id="run-heading" step={3} done={analysis?.status === "done"} title="Match" />
            <p className="mt-2 break-words text-sm text-muted">{runHint}</p>
          </div>
          <button
            type="button"
            disabled={busy || !activeVersion || !activeJd}
            onClick={handleRunAnalysis}
            className="btn-primary w-full sm:w-auto"
          >
            <Play className="h-4 w-4" aria-hidden />
            Check match
          </button>
        </div>

        {analysis && (
          <div className="mt-6 border-t border-line pt-6">
            <ResultsPanel key={analysis.id} analysis={analysis} onRetry={handleRunAnalysis} />
          </div>
        )}
      </section>

      {activeResume && selectedVersionId && (
        <section className="card" aria-label="Résumé details">
          <div className="-mt-2 flex gap-6 border-b border-line">
            {(
              [
                ["parser", "What the parser reads", FileSearch],
                ["history", "Past checks", History],
              ] as const
            ).map(([tab, label, Icon]) => (
              <button
                key={tab}
                type="button"
                aria-pressed={activeTab === tab}
                onClick={() => setActiveTab(tab)}
                className={`-mb-px inline-flex items-center gap-2 border-b-2 py-3 text-sm font-semibold transition-colors ${
                  activeTab === tab ? "border-brand text-ink" : "border-transparent text-muted hover:text-ink"
                }`}
              >
                <Icon className="hidden h-4 w-4 sm:block" aria-hidden />
                {label}
              </button>
            ))}
          </div>
          <div className="pt-5">
            {activeTab === "parser" ? (
              <ParserView resumeId={activeResume.id} versionId={selectedVersionId} />
            ) : (
              <VersionHistory resumeId={activeResume.id} refreshKey={historyKey} onOpen={handleOpenAnalysis} />
            )}
          </div>
        </section>
      )}

      {tutorialOpen && <Tutorial onClose={() => setTutorialOpen(false)} />}
    </div>
  );
}

function StepHeading({ id, step, done, title }: { id: string; step: number; done: boolean; title: string }) {
  return (
    <h2 id={id} className="flex items-center gap-3 text-lg font-bold">
      <span
        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm ${
          done ? "bg-emerald-700 text-white" : "bg-brand-soft text-brand"
        }`}
      >
        {done ? <Check className="h-4 w-4" aria-label="Done" /> : step}
      </span>
      {title}
    </h2>
  );
}
