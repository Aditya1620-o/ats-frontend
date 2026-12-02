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

function verdict(score: number): { label: string; tone: string; bar: string } {
  if (score >= 75) return { label: "Strong match", tone: "text-emerald-700", bar: "bg-emerald-500" };
  if (score >= 50) return { label: "Partial match", tone: "text-amber-700", bar: "bg-amber-500" };
  return { label: "Weak match", tone: "text-red-700", bar: "bg-red-500" };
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
      <div className="mt-5 flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
        <RefreshCw className="h-4 w-4 animate-spin text-indigo-600" />
        {analysis.status === "queued" ? "Waiting in the queue…" : "Reading your résumé and scoring it…"}
      </div>
    );
  }

  if (analysis.status === "failed") {
    const message =
      (analysis.error_code && ERROR_MESSAGES[analysis.error_code]) ?? ERROR_MESSAGES.PROCESSING_FAILED;
    return (
      <div className="mt-5 rounded-lg border border-red-200 bg-red-50 p-4">
        <div className="flex items-start gap-2 text-sm text-red-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <p>{message}</p>
        </div>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="mt-3 inline-flex items-center gap-1.5 rounded-md border border-red-200 bg-white px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Run again
          </button>
        )}
      </div>
    );
  }

  const score = Number(analysis.score ?? 0);
  const { label, tone, bar } = verdict(score);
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
    <div className="mt-5 space-y-5">
      <div className="rounded-lg border border-slate-200 bg-slate-50 p-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Keyword coverage</p>
            <p className="mt-1 text-4xl font-bold text-slate-900">
              {score.toFixed(0)}
              <span className="text-lg font-medium text-slate-400"> / 100</span>
            </p>
            <p className={`mt-1 text-sm font-semibold ${tone}`}>{label}</p>
          </div>
          <div className="text-right text-xs text-slate-500">
            <p>
              {used.length} used · {claimed.length} only listed · {missing.length} missing
            </p>
            <p className="mt-0.5">Engine v{analysis.engine_version}</p>
          </div>
        </div>
        <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-slate-200">
          <div className={`h-full ${bar}`} style={{ width: `${Math.min(100, Math.max(0, score))}%` }} />
        </div>
        <p className="mt-3 text-xs text-slate-500">
          Required skills count 3×, preferred 1×. A skill earns full points when it appears in Experience or
          Projects, 60% when it is only listed (for example in Skills), and nothing when it is missing.
        </p>
      </div>

      {(missing.some(isRequired) || claimed.length > 0) && (
        <div className="rounded-lg border border-indigo-200 bg-indigo-50 p-4 text-sm text-indigo-950">
          <p className="flex items-center gap-2 font-semibold">
            <ListChecks className="h-4 w-4" />
            What to improve
          </p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-indigo-900">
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

      <div className="grid gap-4 md:grid-cols-3">
        <SkillGroup
          title="Missing"
          icon={<XCircle className="h-4 w-4 text-red-500" />}
          items={missing}
          empty="Nothing missing."
        />
        <SkillGroup
          title="Only listed"
          icon={<AlertCircle className="h-4 w-4 text-amber-500" />}
          items={claimed}
          empty="No skills that are only listed."
        />
        <SkillGroup
          title="Used in your work"
          icon={<CheckCircle2 className="h-4 w-4 text-emerald-500" />}
          items={used}
          empty="No skills shown in Experience or Projects yet."
        />
      </div>

      {canShare && (
        <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
          {!shareUrl ? (
            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              <Link2 className="h-3.5 w-3.5" />
              Create share link (7 days)
            </button>
          ) : (
            <>
              <input
                readOnly
                value={shareUrl}
                className="min-w-0 flex-1 rounded-md border border-slate-300 bg-white px-2 py-1.5 font-mono text-xs text-slate-700"
                onFocus={(e) => e.currentTarget.select()}
              />
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
              >
                <Copy className="h-3.5 w-3.5" />
                {copied ? "Copied" : "Copy"}
              </button>
            </>
          )}
          {shareError && <span className="text-xs text-red-600">{shareError}</span>}
          <span className="text-xs text-slate-400">The link shows the score and skills only, never your résumé.</span>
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
    <div className="rounded-lg border border-slate-200 bg-white p-4">
      <p className="flex items-center gap-2 text-sm font-semibold text-slate-900">
        {icon}
        {title} <span className="font-normal text-slate-400">({items.length})</span>
      </p>
      {items.length === 0 ? (
        <p className="mt-2 text-xs text-slate-500">{empty}</p>
      ) : (
        <ul className="mt-2 space-y-1.5">
          {items.map((item) => (
            <li key={item.skill_id} className="flex items-center justify-between gap-2 text-xs">
              <span className="text-slate-800">
                {item.skill_name}
                {isRequired(item) ? (
                  <span className="ml-1.5 rounded bg-slate-900 px-1 py-0.5 text-[10px] font-medium text-white">
                    required
                  </span>
                ) : (
                  <span className="ml-1.5 rounded bg-slate-100 px-1 py-0.5 text-[10px] font-medium text-slate-600">
                    preferred
                  </span>
                )}
              </span>
              <span className="shrink-0 font-mono text-slate-500" title={item.found_in ? `Found in ${item.found_in}` : ""}>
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
