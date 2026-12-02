"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, FileSearch, RefreshCw } from "lucide-react";
import { api, ApiError, ParsedVersionResponse } from "@/lib/api";

const SECTION_ORDER = ["experience", "projects", "skills", "education", "other"];
const SECTION_LABELS: Record<string, string> = {
  experience: "Experience",
  projects: "Projects",
  skills: "Skills",
  education: "Education",
  other: "Other / unlabelled",
};

function explainWarning(code: string): string {
  const [kind, page] = code.split(":");
  const onPage = page ? ` on page ${page}` : "";
  switch (kind) {
    case "TWO_COLUMN_LAYOUT":
      return `Two-column layout${onPage}. This checker reads each column separately, but many ATS read straight across the page and mix the columns together. A single-column layout is safer.`;
    case "IMAGE_ONLY_PAGE":
      return `Little or no selectable text${onPage}. It is probably an image, which most ATS cannot read.`;
    case "TABLE_LAYOUT":
      return "The document uses tables. Some ATS skip or scramble table cells; plain paragraphs and bullets are safer.";
    case "TEXT_BOXES":
      return "The document uses text boxes. Their text was not read here, and many ATS skip it too.";
    case "NO_TEXT_EXTRACTED":
      return "No text could be extracted. Export a text-based PDF or DOCX.";
    default:
      return code;
  }
}

interface ParserViewProps {
  resumeId: string;
  versionId: string;
}

export function ParserView({ resumeId, versionId }: ParserViewProps) {
  const [parsed, setParsed] = useState<ParsedVersionResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showText, setShowText] = useState(false);

  useEffect(() => {
    if (!resumeId || !versionId) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    setParsed(null);
    api
      .getParsedVersion(resumeId, versionId)
      .then((result) => {
        if (!cancelled) setParsed(result);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof ApiError ? err.message : "Could not load the parser view.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [resumeId, versionId]);

  if (loading) {
    return (
      <p className="flex items-center gap-2 text-sm text-slate-500">
        <RefreshCw className="h-4 w-4 animate-spin" />
        Reading the file the way the engine does…
      </p>
    );
  }
  if (error) {
    return <p className="text-sm text-red-600">{error}</p>;
  }
  if (!parsed) {
    return <p className="text-sm text-slate-500">Select a résumé version to see what a parser reads from it.</p>;
  }

  const foundSections = SECTION_ORDER.filter((key) => parsed.sections[key]);
  const hasWorkSection = Boolean(parsed.sections.experience || parsed.sections.projects);

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        {parsed.warnings.length === 0 ? (
          <p className="flex items-center gap-2 text-sm text-emerald-700">
            <CheckCircle2 className="h-4 w-4" />
            No layout problems found in version {parsed.version_no}.
          </p>
        ) : (
          parsed.warnings.map((warning) => (
            <p
              key={warning}
              className="flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              {explainWarning(warning)}
            </p>
          ))
        )}
        {!hasWorkSection && (
          <p className="flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            No Experience or Projects heading was recognised, so skills can only count as &quot;listed&quot;. Use a
            plain heading such as &quot;Experience&quot;, &quot;Internships&quot; or &quot;Projects&quot;.
          </p>
        )}
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        {foundSections.map((key) => (
          <div key={key} className="rounded-lg border border-slate-200 bg-white p-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{SECTION_LABELS[key]}</p>
            <p className="mt-1.5 max-h-48 overflow-y-auto whitespace-pre-line text-xs leading-relaxed text-slate-700">
              {parsed.sections[key]}
            </p>
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={() => setShowText((value) => !value)}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-700 hover:text-indigo-900"
      >
        <FileSearch className="h-3.5 w-3.5" />
        {showText ? "Hide" : "Show"} full extracted text
      </button>
      {showText && (
        <pre className="max-h-96 overflow-auto whitespace-pre-wrap rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
          {parsed.text || "(no text)"}
        </pre>
      )}
    </div>
  );
}
