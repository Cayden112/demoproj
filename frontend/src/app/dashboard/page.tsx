import Link from "next/link";
import AIChat from "@/components/AIChat";
import TemplateLibrary from "@/components/TemplateLibrary";
import DraftHistory from "@/components/DraftHistory";

export default function DashboardPage() {
  return (
    <main className="min-h-screen">
      <header className="border-b border-white/10">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <Link className="text-sm font-semibold tracking-tight" href="/">
            AI for Jobs
          </Link>
          <div className="text-sm text-slate-300">Dashboard</div>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl gap-6 px-6 py-8 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <AIChat />
        </div>
        <div className="grid gap-6 lg:col-span-3">
          <TemplateLibrary />
          <DraftHistory />
        </div>
      </div>
    </main>
  );
}

