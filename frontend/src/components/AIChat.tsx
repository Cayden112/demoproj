"use client";

import { useMemo, useState } from "react";
import { aiChat } from "@/lib/api";

type ChatRoleMode = "sales" | "marketing";

export default function AIChat() {
  const [roleMode, setRoleMode] = useState<ChatRoleMode>("sales");
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Array<{ role: "user" | "assistant"; content: string }>>([]);
  const [loading, setLoading] = useState(false);

  const assistantHeader = useMemo(() => {
    if (roleMode === "sales") return "Sales assistant";
    return "Marketing assistant";
  }, [roleMode]);

  async function onSend() {
    const trimmed = input.trim();
    if (!trimmed || loading) return;

    setLoading(true);
    setMessages((m) => [...m, { role: "user", content: trimmed }]);
    setInput("");

    try {
      const resp = await aiChat({
        roleMode,
        prompt: trimmed,
      });
      const content = resp?.message ? String(resp.message) : "No message returned.";
      setMessages((m) => [...m, { role: "assistant", content }]);
    } catch (e: any) {
      setMessages((m) => [...m, { role: "assistant", content: e?.message ?? "Request failed." }]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="rounded-2xl border border-white/10 bg-white/5 p-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold">{assistantHeader}</h2>
          <div className="mt-1 text-xs text-slate-300">Ask for job-ready drafts, ideas, and rewrites.</div>
        </div>
        <div className="flex gap-2 rounded-xl border border-white/10 bg-slate-950/40 p-1">
          <button
            type="button"
            onClick={() => setRoleMode("sales")}
            className={[
              "rounded-lg px-3 py-1.5 text-xs font-semibold",
              roleMode === "sales" ? "bg-white text-slate-950" : "text-slate-200 hover:bg-white/10",
            ].join(" ")}
          >
            Sales
          </button>
          <button
            type="button"
            onClick={() => setRoleMode("marketing")}
            className={[
              "rounded-lg px-3 py-1.5 text-xs font-semibold",
              roleMode === "marketing" ? "bg-white text-slate-950" : "text-slate-200 hover:bg-white/10",
            ].join(" ")}
          >
            Marketing
          </button>
        </div>
      </div>

      <div className="mt-4 min-h-[280px] rounded-2xl border border-white/10 bg-slate-950/30 p-4">
        {messages.length === 0 ? (
          <div className="text-sm text-slate-300">
            Try: “Write a cold email to a CTO for a 20-minute demo” or “Make a 4-week campaign plan for a SaaS trial.”
          </div>
        ) : (
          <div className="grid gap-4">
            {messages.map((msg, idx) => (
              <div key={idx} className="grid gap-1">
                <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                  {msg.role === "user" ? "You" : "AI"}
                </div>
                <div className="whitespace-pre-wrap text-sm text-slate-100">{msg.content}</div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="mt-4 flex gap-3">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Type your request..."
          onKeyDown={(e) => {
            if (e.key === "Enter") onSend();
          }}
          className="flex-1 rounded-xl border border-white/10 bg-slate-950/40 px-4 py-3 text-sm text-slate-50 outline-none placeholder:text-slate-500 focus:border-white/20"
        />
        <button
          type="button"
          onClick={onSend}
          disabled={loading}
          className="rounded-xl bg-white px-4 py-3 text-sm font-semibold text-slate-950 hover:bg-slate-100 disabled:opacity-60"
        >
          {loading ? "Thinking..." : "Send"}
        </button>
      </div>
    </section>
  );
}

