"use client";

import { useEffect, useState } from "react";
import { ArrowDownRight, ArrowUpRight, History } from "lucide-react";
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

  if (error) return <p className="text-sm text-red-600">{error}</p>;
  if (rows.length === 0) {
    return (
      <p className="flex items-center gap-2 text-sm text-slate-500">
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
    <div className="overflow-x-auto">
      <table className="w-full text-left text-xs">
        <thead className="border-b border-slate-200 text-slate-500">
          <tr>
            <th className="py-2 pr-4">Job description</th>
            <th className="py-2 pr-4">Version</th>
            <th className="py-2 pr-4">Score</th>
            <th className="py-2 pr-4">Change</th>
            <th className="py-2 pr-4">Checked</th>
            <th className="py-2" />
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map((row) => {
            const delta = deltas.get(row.id);
            return (
              <tr key={row.id}>
                <td className="py-2 pr-4 font-medium text-slate-900">{row.job_description_title}</td>
                <td className="py-2 pr-4 text-slate-600">v{row.version_no}</td>
                <td className="py-2 pr-4 font-mono">
                  {row.status === "done" && row.score !== null ? (
                    Number(row.score).toFixed(0)
                  ) : (
                    <span className="uppercase text-slate-400">{row.status}</span>
                  )}
                </td>
                <td className="py-2 pr-4 font-mono">
                  {delta === undefined ? (
                    <span className="text-slate-300">—</span>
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
                <td className="py-2 pr-4 text-slate-500">{new Date(row.created_at).toLocaleString()}</td>
                <td className="py-2 text-right">
                  <button
                    type="button"
                    onClick={() => onOpen(row.id)}
                    className="rounded-md border border-slate-300 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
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
