import Link from "next/link";

export default function HomePage() {
  return (
    <main className="min-h-screen">
      <header className="border-b border-white/10">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="text-sm font-semibold tracking-tight">AI for Jobs</div>
          <nav className="flex items-center gap-4 text-sm text-slate-200">
            <Link className="hover:text-white" href="/pricing">
              Pricing
            </Link>
            <Link className="hover:text-white" href="/login">
              Login
            </Link>
            <Link className="rounded-lg bg-white px-3 py-2 text-slate-950 hover:bg-slate-100" href="/dashboard">
              Open dashboard
            </Link>
          </nav>
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-6 py-16">
        <div className="grid gap-10 md:grid-cols-2 md:items-center">
          <div>
            <div className="inline-flex items-center rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-200">
              Job-ready drafts • Prompt library • Workflow history
            </div>
            <h1 className="mt-4 text-4xl font-semibold tracking-tight">
              A dashboard + AI assistant that helps people do better work.
            </h1>
            <p className="mt-4 text-slate-300">
              “AI for Jobs” turns repeatable best-practice prompts into workflows: outreach emails, campaign plans, and
              polished drafts you can ship fast.
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              <Link className="rounded-xl bg-white px-5 py-3 text-sm font-semibold text-slate-950 hover:bg-slate-100" href="/login">
                Start demo trial
              </Link>
              <Link className="rounded-xl border border-white/10 bg-white/5 px-5 py-3 text-sm text-slate-100 hover:bg-white/10" href="/pricing">
                View pricing
              </Link>
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-gradient-to-b from-white/10 to-white/5 p-6">
            <div className="text-xs text-slate-300">What you get</div>
            <ul className="mt-4 grid gap-3 text-sm text-slate-200">
              <li className="rounded-xl border border-white/10 bg-slate-950/30 p-4">
                <div className="font-semibold text-white">AI assistant</div>
                <div className="mt-1 text-slate-300">Sales/marketing modes for job-ready answers.</div>
              </li>
              <li className="rounded-xl border border-white/10 bg-slate-950/30 p-4">
                <div className="font-semibold text-white">Template / workflow library</div>
                <div className="mt-1 text-slate-300">Curated prompts with variables you can reuse.</div>
              </li>
              <li className="rounded-xl border border-white/10 bg-slate-950/30 p-4">
                <div className="font-semibold text-white">Draft history</div>
                <div className="mt-1 text-slate-300">Saved outputs for easy iteration and review.</div>
              </li>
            </ul>
          </div>
        </div>
      </section>
    </main>
  );
}

