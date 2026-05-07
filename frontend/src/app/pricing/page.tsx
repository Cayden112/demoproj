import Link from "next/link";

export default function PricingPage() {
  return (
    <main className="min-h-screen">
      <header className="border-b border-white/10">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link className="text-sm font-semibold tracking-tight" href="/">
            AI for Jobs
          </Link>
          <nav className="flex items-center gap-4 text-sm text-slate-200">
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
        <h1 className="text-3xl font-semibold tracking-tight">Pricing</h1>
        <p className="mt-2 text-slate-300">Simple plans for individuals and small teams.</p>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          <div className="rounded-2xl border border-white/10 bg-white/5 p-6">
            <div className="text-sm font-semibold">Starter</div>
            <div className="mt-1 text-sm text-slate-300">For personal workflows.</div>
            <div className="mt-4 text-3xl font-semibold">
              $19<span className="text-sm font-medium text-slate-300">/mo</span>
            </div>
            <ul className="mt-6 grid gap-2 text-sm text-slate-200">
              <li>AI assistant (Sales/Marketing)</li>
              <li>Built-in templates</li>
              <li>Workflow history</li>
            </ul>
            <Link
              className="mt-6 inline-flex w-full items-center justify-center rounded-xl bg-white px-4 py-3 text-sm font-semibold text-slate-950 hover:bg-slate-100"
              href="/login"
            >
              Start demo trial
            </Link>
          </div>

          <div className="rounded-2xl border border-white/10 bg-gradient-to-b from-white/10 to-white/5 p-6">
            <div className="text-sm font-semibold">Pro</div>
            <div className="mt-1 text-sm text-slate-300">For power users.</div>
            <div className="mt-4 text-3xl font-semibold">
              $49<span className="text-sm font-medium text-slate-300">/mo</span>
            </div>
            <ul className="mt-6 grid gap-2 text-sm text-slate-200">
              <li>Everything in Starter</li>
              <li>Custom templates</li>
              <li>Higher rate limits</li>
            </ul>
            <Link
              className="mt-6 inline-flex w-full items-center justify-center rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-semibold text-white hover:bg-white/10"
              href="/login"
            >
              Contact sales
            </Link>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/5 p-6">
            <div className="text-sm font-semibold">Team</div>
            <div className="mt-1 text-sm text-slate-300">For teams that share playbooks.</div>
            <div className="mt-4 text-3xl font-semibold">
              $99<span className="text-sm font-medium text-slate-300">/mo</span>
            </div>
            <ul className="mt-6 grid gap-2 text-sm text-slate-200">
              <li>Shared templates</li>
              <li>Admin billing</li>
              <li>Priority support</li>
            </ul>
            <Link
              className="mt-6 inline-flex w-full items-center justify-center rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-semibold text-white hover:bg-white/10"
              href="/login"
            >
              Get a quote
            </Link>
          </div>
        </div>

        <p className="mt-10 text-xs text-slate-400">
          Note: Stripe checkout is implemented in the backend, but this MVP also supports a demo login path for local
          development.
        </p>
      </section>
    </main>
  );
}

