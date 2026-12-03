"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Share2 } from "lucide-react";
import { Alert } from "@/components/Alert";
import { api, ApiError, PublicReport } from "@/lib/api";
import { ResultsPanel } from "@/components/ResultsPanel";

// The site is a static export, so the token travels as ?token=... rather than a dynamic route.
export default function SharedReportPage() {
  return (
    <Suspense fallback={<p className="text-sm text-muted">Loading report…</p>}>
      <SharedReport />
    </Suspense>
  );
}

function SharedReport() {
  const token = useSearchParams().get("token");
  const [report, setReport] = useState<PublicReport | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) {
      setError("This link is missing its report token.");
      return;
    }
    api
      .getSharedReport(token)
      .then(setReport)
      .catch((err) => {
        setError(
          err instanceof ApiError && err.status === 404
            ? "This report has expired, was revoked, or never existed."
            : "The report could not be loaded."
        );
      });
  }, [token]);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Share2 className="h-5 w-5 text-brand" />
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Shared ATS report</h1>
          <p className="text-sm text-muted">
            Keyword coverage of one résumé against one job description. The résumé itself is not shared.
          </p>
        </div>
      </div>

      {error && (
        <Alert tone="error">{error}</Alert>
      )}

      {!error && !report && <p className="text-sm text-muted">Loading report…</p>}

      {report && (
        <section className="card">
          <ResultsPanel analysis={report.analysis} canShare={false} />
          <p className="mt-4 text-xs text-muted">
            Link expires {new Date(report.expires_at).toLocaleString()}.
          </p>
        </section>
      )}

      <Link href="/" className="inline-block text-sm font-medium text-brand hover:text-brand-dark">
        Check your own résumé →
      </Link>
    </div>
  );
}
