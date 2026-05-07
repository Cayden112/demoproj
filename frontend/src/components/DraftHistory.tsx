"use client";

import { useEffect, useState } from "react";
import { listWorkflowRuns } from "@/lib/api";

type WorkflowRun = {
  id: string;
  createdAt: string;
  status: "queued" | "completed" | "failed";
  errorMessage: string | null;
  outputPayload: any;
  template?: { id: string; name: string; roleMode: string } | null;
};

export default function DraftHistory() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [runs, setRuns] = useState<WorkflowRun[]>([]);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        setError(null);
        const res = await listWorkflowRuns(20);
        setRuns(res as WorkflowRun[]);
      } catch (e: any) {
        setError(e?.message ?? "Failed to load history");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading)
    return (
      <section className="rounded-2xl border border-white/10 bg-white/5 p-5 text-sm text-slate-200">
        Loading drafts...
      </section>
    );

  return (
    <section className="rounded-2xl border border-white/10 bg-white/5 p-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold">Drafts / History</h2>
          <div className="mt-1 text-xs text-slate-300">Recent workflow runs</div>
        </div>
      </div>

      {error ? <p className="mt-3 text-sm text-red-300">{error}</p> : null}

      {runs.length === 0 ? (
        <p className="mt-4 text-sm text-slate-300">No drafts yet.</p>
      ) : (
        <div className="mt-4 grid gap-3">
          {runs.map((run) => (
            <div key={run.id} className="rounded-2xl border border-white/10 bg-slate-950/30 p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-semibold text-white">
                    {run.template?.roleMode?.toUpperCase()} - {run.template?.name ?? "Template"}
                  </div>
                  <div className="mt-1 text-xs text-slate-400">
                    {new Date(run.createdAt).toLocaleString()} • {run.status}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setExpandedId((prev) => (prev === run.id ? null : run.id))}
                  className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-100 hover:bg-white/10"
                >
                  {expandedId === run.id ? "Hide" : "Open"}
                </button>
              </div>

              {expandedId === run.id ? (
                <div className="mt-4">
                  {run.status === "failed" ? (
                    <div className="whitespace-pre-wrap text-sm text-red-300">{run.errorMessage ?? "Unknown error"}</div>
                  ) : (
                    <pre className="whitespace-pre-wrap rounded-xl border border-white/10 bg-slate-950/40 p-4 text-sm text-slate-100">
                      {typeof run.outputPayload === "string" ? run.outputPayload : JSON.stringify(run.outputPayload, null, 2)}
                    </pre>
                  )}
                </div>
              ) : null}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

