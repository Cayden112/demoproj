"use client";

import { useEffect, useMemo, useState } from "react";
import { listTemplates, runWorkflow } from "@/lib/api";

type TemplateRoleMode = "sales" | "marketing";

type Template = {
  id: string;
  roleMode: TemplateRoleMode;
  name: string;
  version: number;
  userId: string | null;
  templateText: string;
};

function extractTemplateKeys(templateText: string) {
  const keys = new Set<string>();
  const re = /{{\s*([a-zA-Z0-9_]+)\s*}}/g;
  for (const match of templateText.matchAll(re)) {
    const key = match[1];
    if (key) keys.add(key);
  }
  return Array.from(keys);
}

function latestByIdentity(templates: Template[]) {
  const map = new Map<string, Template>();
  for (const t of templates) {
    const identity = `${t.userId ?? "builtin"}:${t.roleMode}:${t.name}`;
    const existing = map.get(identity);
    if (!existing || t.version > existing.version) map.set(identity, t);
  }
  return Array.from(map.values()).sort((a, b) => (a.name < b.name ? -1 : 1));
}

export default function TemplateLibrary() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(null);

  const [userRequest, setUserRequest] = useState("");
  const [inputs, setInputs] = useState<Record<string, string>>({});

  const [running, setRunning] = useState(false);
  const [output, setOutput] = useState<any>(null);

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        setError(null);
        const res = await listTemplates();
        const builtin = (res?.builtin ?? []) as Template[];
        const custom = (res?.custom ?? []) as Template[];
        const latest = latestByIdentity([...builtin, ...custom]);
        setTemplates(latest);
        if (latest[0]?.id) setSelectedTemplateId(latest[0].id);
      } catch (e: any) {
        setError(e?.message ?? "Failed to load templates");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const selectedTemplate = useMemo(() => {
    return templates.find((t) => t.id === selectedTemplateId) ?? null;
  }, [templates, selectedTemplateId]);

  const variableKeys = useMemo(() => {
    if (!selectedTemplate) return [];
    const keys = extractTemplateKeys(selectedTemplate.templateText);
    // The template can reference userRequest, but we collect it separately.
    return keys.filter((k) => k !== "userRequest");
  }, [selectedTemplate]);

  useEffect(() => {
    // Reset inputs when changing templates.
    if (!selectedTemplate) return;
    const initial: Record<string, string> = {};
    for (const k of variableKeys) initial[k] = "";
    setInputs(initial);
    setOutput(null);
    setUserRequest("");
  }, [selectedTemplateId, selectedTemplate, variableKeys]);

  async function onRun() {
    if (!selectedTemplate) return;
    setRunning(true);
    setOutput(null);
    try {
      const res = await runWorkflow({
        templateId: selectedTemplate.id,
        inputs,
        userRequest,
      });
      setOutput(res?.result ?? res);
    } catch (e: any) {
      setOutput({ error: e?.message ?? "Run failed" });
    } finally {
      setRunning(false);
    }
  }

  if (loading)
    return (
      <section className="rounded-2xl border border-white/10 bg-white/5 p-5 text-sm text-slate-200">
        Loading templates...
      </section>
    );

  return (
    <section className="rounded-2xl border border-white/10 bg-white/5 p-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold">Template / Workflow Library</h2>
          <div className="mt-1 text-xs text-slate-300">Run a template to generate a job-ready draft.</div>
        </div>
      </div>

      {error ? <p className="mt-3 text-sm text-red-300">{error}</p> : null}

      <div className="mt-4 grid gap-4">
        <label className="grid gap-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">Templates</span>
          <select
            value={selectedTemplateId ?? ""}
            onChange={(e) => setSelectedTemplateId(e.target.value)}
            className="w-full rounded-xl border border-white/10 bg-slate-950/40 px-4 py-3 text-sm text-slate-50 outline-none focus:border-white/20"
          >
            {templates.map((t) => (
              <option key={t.id} value={t.id}>
                {t.roleMode.toUpperCase()} - {t.name} (v{t.version})
              </option>
            ))}
          </select>
        </label>

        {selectedTemplate ? (
          <div className="rounded-2xl border border-white/10 bg-slate-950/30 p-4">
            <div className="grid gap-4">
              <label className="grid gap-2">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">Your request</span>
                <textarea
                  value={userRequest}
                  onChange={(e) => setUserRequest(e.target.value)}
                  placeholder="e.g., I need an outreach email for a SaaS demo to CTOs"
                  className="w-full min-h-[96px] rounded-xl border border-white/10 bg-slate-950/40 px-4 py-3 text-sm text-slate-50 outline-none placeholder:text-slate-500 focus:border-white/20"
                />
              </label>

              {variableKeys.length > 0 ? (
                <div className="grid gap-3">
                  <div className="text-xs font-semibold uppercase tracking-wide text-slate-400">Template variables</div>
                  <div className="grid gap-3 md:grid-cols-2">
                    {variableKeys.map((k) => (
                      <label key={k} className="grid gap-2">
                        <span className="text-xs text-slate-300">{k}</span>
                        <input
                          value={inputs[k] ?? ""}
                          onChange={(e) => setInputs((prev) => ({ ...prev, [k]: e.target.value }))}
                          placeholder={k}
                          className="w-full rounded-xl border border-white/10 bg-slate-950/40 px-4 py-3 text-sm text-slate-50 outline-none placeholder:text-slate-500 focus:border-white/20"
                        />
                      </label>
                    ))}
                  </div>
                </div>
              ) : null}

              <details className="rounded-xl border border-white/10 bg-white/5 px-4 py-3">
                <summary className="cursor-pointer text-sm text-slate-200">View template prompt (placeholders)</summary>
                <pre className="mt-3 whitespace-pre-wrap text-xs text-slate-300">{selectedTemplate.templateText}</pre>
              </details>

              <button
                type="button"
                onClick={onRun}
                disabled={running || !userRequest.trim()}
                className="inline-flex items-center justify-center rounded-xl bg-white px-4 py-3 text-sm font-semibold text-slate-950 hover:bg-slate-100 disabled:opacity-60"
              >
                {running ? "Generating..." : "Run workflow"}
              </button>

              {output ? (
                <div className="rounded-2xl border border-white/10 bg-slate-950/40 p-4">
                  <div className="text-xs font-semibold uppercase tracking-wide text-slate-400">Draft output</div>
                  <pre className="mt-2 whitespace-pre-wrap text-sm text-slate-100">
                    {typeof output === "string" ? output : JSON.stringify(output, null, 2)}
                  </pre>
                </div>
              ) : null}
            </div>
          </div>
        ) : (
          <p className="text-sm text-slate-300">Select a template to run.</p>
        )}
      </div>
    </section>
  );
}

