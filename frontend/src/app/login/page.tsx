"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { login } from "@/lib/api";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed) return;

    try {
      setLoading(true);
      setError(null);
      await login({ email: trimmed });
      router.push("/dashboard");
    } catch (e: any) {
      setError(e?.message ?? "Login failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-950 text-slate-50">
      <div className="mx-auto max-w-xl px-6 py-16">
        <div className="rounded-2xl border border-white/10 bg-white/5 p-8 shadow-sm">
          <div className="text-sm font-medium text-slate-200">AI for Jobs</div>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight">Sign in</h1>
          <p className="mt-2 text-sm text-slate-300">
            Enter your email to start a demo trial. We’ll create your account and unlock the dashboard.
          </p>

          <form onSubmit={onSubmit} className="mt-6 grid gap-3">
            <label className="grid gap-2">
              <span className="text-sm text-slate-200">Email</span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                className="w-full rounded-xl border border-white/10 bg-slate-950/40 px-4 py-3 text-slate-50 outline-none ring-0 placeholder:text-slate-500 focus:border-white/20"
              />
            </label>

            {error ? <div className="text-sm text-red-300">{error}</div> : null}

            <button
              type="submit"
              disabled={loading}
              className="mt-1 inline-flex items-center justify-center rounded-xl bg-white px-4 py-3 text-sm font-semibold text-slate-950 hover:bg-slate-100 disabled:opacity-60"
            >
              {loading ? "Signing in..." : "Continue"}
            </button>
          </form>

          <div className="mt-6 text-xs text-slate-400">
            By continuing you agree to the demo terms. Replace this with real auth + Stripe for production.
          </div>
        </div>
      </div>
    </main>
  );
}

