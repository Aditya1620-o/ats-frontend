"use client";

import { useState } from "react";
import { AlertCircle, CheckCircle2, Copy, Link2, ListChecks, RefreshCw, XCircle } from "lucide-react";
import { AnalysisItem, AnalysisResponse, api, ApiError } from "@/lib/api";

const ERROR_MESSAGES: Record<string, string> = {
  UNREADABLE_FILE: "The résumé file could not be opened. Re-export it as a PDF or DOCX and upload it again.",
  NO_TEXT_EXTRACTED:
    "No text could be read from this résumé. It is probably a scanned image; export a text-based PDF from Word or Google Docs instead.",
  NO_SKILLS_IN_JOB_DESCRIPTION:
    "None of the skills in this job description are in the skill catalogue, so there is nothing to score against. Try a fuller job description or a role template.",
  TIMED_OUT: "The check took too long and was stopped. Run it again.",
  PROCESSING_FAILED: "Something went wrong while scoring. Run the check again in a moment.",
};

const SECTION_LABELS: Record<string, string> = {
  experience: "Experience",
  projects: "Projects",
  skills: "Skills",
  education: "Education",
  other: "Other",
};

function verdict(score: number): { label: string; tone: string; ring: string } {
  if (score >= 75) return { label: "Strong match", tone: "text-emerald-700", ring: "stroke-emerald-600" };
  if (score >= 50) return { label: "Partial match", tone: "text-amber-700", ring: "stroke-amber-600" };
  return { label: "Weak match", tone: "text-red-700", ring: "stroke-red-600" };
}

function isRequired(item: AnalysisItem): boolean {
  return Number(item.weight) >= 3;
}

function byImportance(a: AnalysisItem, b: AnalysisItem): number {
  return Number(b.weight) - Number(a.weight) || a.skill_name.localeCompare(b.skill_name);
}

interface ResultsPanelProps {
  analysis: AnalysisResponse;
  onRetry?: () => void;
  /** Owners can create a share link; the public report page passes false. */
  canShare?: boolean;
}

export function ResultsPanel({ analysis, onRetry, canShare = true }: ResultsPanelProps) {
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [shareError, setShareError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  if (analysis.status === "queued" || analysis.status === "processing") {
    return (
      <div className="flex items-center gap-3 rounded-lg bg-brand-soft p-4 text-sm" role="status">
        <RefreshCw className="h-4 w-4 animate-spin text-brand" />
        {analysis.status === "queued" ? "Waiting in the queue…" : "Reading your résumé and scoring it…"}
      </div>
    );
  }

  if (analysis.status === "failed") {
    const message =
      (analysis.error_code && ERROR_MESSAGES[analysis.error_code]) ?? ERROR_MESSAGES.PROCESSING_FAILED;
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-4">
        <div className="flex items-start gap-2 text-sm text-red-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <p>{message}</p>
        </div>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="mt-3 btn-danger-quiet"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Run again
          </button>
        )}
      </div>
    );
  }

  const score = Number(analysis.score ?? 0);
  const { label, tone, ring } = verdict(score);
  const missing = analysis.items.filter((i) => i.status === "missing").sort(byImportance);
  const claimed = analysis.items.filter((i) => i.status === "claimed").sort(byImportance);
  const used = analysis.items.filter((i) => i.status === "used").sort(byImportance);
  const totalWeight = analysis.items.reduce((sum, i) => sum + Number(i.weight), 0);
  const claimedGain =
    totalWeight === 0
      ? 0
      : (claimed.reduce((sum, i) => sum + Number(i.weight) - Number(i.points), 0) / totalWeight) * 100;

  async function handleShare() {
    setShareError(null);
    try {
      const shared = await api.shareAnalysis(analysis.id);
      setShareUrl(`${window.location.origin}/report?token=${encodeURIComponent(shared.token)}`);
    } catch (err) {
      setShareError(err instanceof ApiError ? err.message : "Could not create a share link.");
    }
  }

  async function handleCopy() {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard access can be blocked; the link stays visible to copy by hand.
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col items-center gap-6 sm:flex-row sm:gap-8">
        <div
          className="relative h-36 w-36 shrink-0"
          role="img"
          aria-label={`Keyword coverage ${score.toFixed(0)} out of 100`}
        >
          <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90" aria-hidden>
            <circle cx="50" cy="50" r="43" fill="none" strokeWidth="9" className="stroke-slate-200" />
            {score > 0 && (
              <circle
                cx="50"
                cy="50"
                r="43"
                fill="none"
                strokeWidth="9"
                pathLength={100}
                strokeDasharray={`${Math.min(100, score)} 100`}
                className={ring}
              />
            )}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center" aria-hidden>
            <span className="text-4xl font-bold leading-none tabular-nums">{score.toFixed(0)}</span>
            <span className="mt-1 text-xs text-muted">out of 100</span>
          </div>
        </div>
        <div className="text-center sm:text-left">
          <p className={`text-2xl font-bold ${tone}`}>{label}</p>
          <p className="mt-1">
            {used.length} used in your work, {claimed.length} only listed, {missing.length} missing
          </p>
          <details className="mt-3 max-w-xl text-sm text-muted">
            <summary className="font-medium text-brand">How the score works</summary>
            <p className="mt-2">
              Required skills count three times as much as preferred ones. A skill earns full points when it appears
              in Experience or Projects, 60% when it is only listed (for example in Skills), and nothing when it is
              missing. Scored with engine v{analysis.engine_version}.
            </p>
          </details>
        </div>
      </div>

      {(missing.some(isRequired) || claimed.length > 0) && (
        <div className="rounded-lg bg-brand-soft p-5 text-sm">
          <p className="flex items-center gap-2 text-base font-bold">
            <ListChecks className="h-4 w-4" />
            What to improve
          </p>
          <ul className="mt-2 max-w-3xl list-disc space-y-2 pl-5">
            {missing.filter(isRequired).length > 0 && (
              <li>
                Required but missing:{" "}
                <strong>{missing.filter(isRequired).map((i) => i.skill_name).join(", ")}</strong>. If you have used
                them, add a bullet in Experience or Projects that names the skill and what you built with it.
              </li>
            )}
            {claimed.length > 0 && (
              <li>
                <strong>{claimed.map((i) => i.skill_name).join(", ")}</strong>{" "}
                {claimed.length === 1 ? "is" : "are"} only listed. Showing{" "}
                {claimed.length === 1 ? "it" : "them"} in a project or job bullet could add up to{" "}
                <strong>{claimedGain.toFixed(0)} points</strong>.
              </li>
            )}
          </ul>
        </div>
      )}

      <div className="grid gap-x-8 gap-y-6 md:grid-cols-3">
        <SkillGroup
          title="Missing"
          icon={<XCircle className="h-4 w-4 text-red-600" />}
          items={missing}
          empty="Nothing missing."
        />
        <SkillGroup
          title="Only listed"
          icon={<AlertCircle className="h-4 w-4 text-amber-600" />}
          items={claimed}
          empty="No skills that are only listed."
        />
        <SkillGroup
          title="Used in your work"
          icon={<CheckCircle2 className="h-4 w-4 text-emerald-600" />}
          items={used}
          empty="No skills shown in Experience or Projects yet."
        />
      </div>

      {canShare && (
        <div className="flex flex-wrap items-center gap-3 border-t border-line pt-5">
          {!shareUrl ? (
            <button
              type="button"
              onClick={handleShare}
              className="btn-secondary"
            >
              <Link2 className="h-3.5 w-3.5" />
              Create share link (7 days)
            </button>
          ) : (
            <>
              <input
                readOnly
                value={shareUrl}
                className="field min-w-0 flex-1 basis-60"
                aria-label="Share link"
                onFocus={(e) => e.currentTarget.select()}
              />
              <button
                type="button"
                onClick={handleCopy}
                className="btn-secondary"
              >
                <Copy className="h-3.5 w-3.5" />
                {copied ? "Copied" : "Copy"}
              </button>
            </>
          )}
          {shareError && <span className="text-sm text-red-700">{shareError}</span>}
          <span className="text-sm text-muted">The link shows the score and skills only, never your résumé.</span>
        </div>
      )}
    </div>
  );
}

function SkillGroup({
  title,
  icon,
  items,
  empty,
}: {
  title: string;
  icon: React.ReactNode;
  items: AnalysisItem[];
  empty: string;
}) {
  return (
    <div className="min-w-0">
      <p className="flex items-center gap-2 border-b border-line pb-2 font-semibold">
        {icon}
        {title} <span className="ml-auto font-normal tabular-nums text-muted">{items.length}</span>
      </p>
      {items.length === 0 ? (
        <p className="mt-3 text-sm text-muted">{empty}</p>
      ) : (
        <ul className="divide-y divide-line">
          {items.map((item) => (
            <li key={item.skill_id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
              <span className="min-w-0 break-words font-medium">
                {item.skill_name}
                {isRequired(item) ? (
                  <span className="ml-2 text-xs font-semibold text-brand">
                    required
                  </span>
                ) : (
                  <span className="ml-2 text-xs font-normal text-muted">
                    preferred
                  </span>
                )}
              </span>
              <span className="shrink-0 text-xs text-muted" title={item.found_in ? `Found in ${item.found_in}` : ""}>
                {item.found_in ? `${SECTION_LABELS[item.found_in.toLowerCase()] ?? item.found_in} · ` : ""}
                {Number(item.points)}/{Number(item.weight)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
