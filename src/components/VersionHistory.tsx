"use client";

import { useEffect, useState } from "react";
import { ArrowDownRight, ArrowUpRight, History } from "lucide-react";
import { Alert } from "@/components/Alert";
import { AnalysisSummary, api, ApiError } from "@/lib/api";

interface VersionHistoryProps {
  resumeId: string;
  /** Change this value to reload, for example after an analysis finishes. */
  refreshKey: number;
  onOpen: (analysisId: string) => void;
}

/**
 * Lists every check run for one résumé. For each job description, a score is compared with the
 * previous finished version so the user can see whether an edit helped.
 */
export function VersionHistory({ resumeId, refreshKey, onOpen }: VersionHistoryProps) {
  const [rows, setRows] = useState<AnalysisSummary[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!resumeId) return;
    let cancelled = false;
    api
      .listAnalyses(resumeId)
      .then((result) => {
        if (!cancelled) {
          setRows(result);
          setError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof ApiError ? err.message : "Could not load history.");
      });
    return () => {
      cancelled = true;
    };
  }, [resumeId, refreshKey]);

  if (error) return <Alert tone="error">{error}</Alert>;
  if (rows.length === 0) {
    return (
      <p className="flex items-center gap-2 text-sm text-muted">
        <History className="h-4 w-4" />
        No checks yet for this résumé. Run one, upload an improved version, and run it again to compare.
      </p>
    );
  }

  const deltas = new Map<string, number>();
  const byJob = new Map<string, AnalysisSummary[]>();
  for (const row of rows) {
    if (row.status !== "done" || row.score === null) continue;
    const list = byJob.get(row.job_description_id) ?? [];
    list.push(row);
    byJob.set(row.job_description_id, list);
  }
  for (const list of byJob.values()) {
    list.sort((a, b) => a.version_no - b.version_no);
    for (let index = 1; index < list.length; index++) {
      deltas.set(list[index].id, Number(list[index].score) - Number(list[index - 1].score));
    }
  }

  return (
    <div className="relative overflow-x-auto">
      <table className="w-full min-w-xl text-left text-sm">
        <thead className="border-b border-line text-muted">
          <tr>
            <th className="py-2 pr-4">Job description</th>
            <th className="py-2 pr-4">Version</th>
            <th className="py-2 pr-4">Score</th>
            <th className="py-2 pr-4">Change</th>
            <th className="py-2 pr-4">Checked</th>
            <th className="py-2">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {rows.map((row) => {
            const delta = deltas.get(row.id);
            return (
              <tr key={row.id}>
                <td className="py-2 pr-4 font-medium text-ink">{row.job_description_title}</td>
                <td className="py-2 pr-4 text-muted">v{row.version_no}</td>
                <td className="py-2 pr-4 tabular-nums">
                  {row.status === "done" && row.score !== null ? (
                    Number(row.score).toFixed(0)
                  ) : (
                    <span className="capitalize text-muted">{row.status}</span>
                  )}
                </td>
                <td className="py-2 pr-4 tabular-nums">
                  {delta === undefined ? (
                    <span className="text-muted">—</span>
                  ) : delta >= 0 ? (
                    <span className="inline-flex items-center text-emerald-700">
                      <ArrowUpRight className="h-3.5 w-3.5" />+{delta.toFixed(0)}
                    </span>
                  ) : (
                    <span className="inline-flex items-center text-red-700">
                      <ArrowDownRight className="h-3.5 w-3.5" />
                      {delta.toFixed(0)}
                    </span>
                  )}
                </td>
                <td className="py-2 pr-4 text-muted">{new Date(row.created_at).toLocaleString()}</td>
                <td className="py-2 text-right">
                  <button
                    type="button"
                    onClick={() => onOpen(row.id)}
                    className="btn-secondary"
                  >
                    Open
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
