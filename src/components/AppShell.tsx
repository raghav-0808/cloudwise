"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  BarChart3,
  BookOpen,
  Cloud,
  GitCompareArrows,
  Home,
  LayoutDashboard,
  Menu,
  Save,
  SlidersHorizontal,
  Sparkles,
  X,
} from "lucide-react";

const NAV_GROUPS = [
  {
    title: "Overview",
    items: [
      { label: "Landing Page", href: "/", icon: Home },
      { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
    ],
  },
  {
    title: "Analysis",
    items: [
      { label: "Workload Config", href: "/configure", icon: SlidersHorizontal },
      { label: "Recommendations", href: "/recommendations", icon: Sparkles },
      { label: "Cost Comparison", href: "/costs", icon: BarChart3 },
      { label: "Scaling Simulator", href: "/simulator", icon: Activity },
    ],
  },
  {
    title: "Scenarios & Rules",
    items: [
      { label: "Saved Scenarios", href: "/scenarios", icon: Save },
      { label: "Scenario Compare", href: "/compare", icon: GitCompareArrows },
      { label: "How We Decide", href: "/how-we-decide", icon: BookOpen },
    ],
  },
];

export function AppShell({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#0b1630] text-slate-200">
      {/* Brand */}
      <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
        <Link
          href="/"
          className="flex items-center gap-2.5"
          onClick={() => setMobileOpen(false)}
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-cyan-400 text-[#060d1f] shadow-lg shadow-cyan-500/20">
            <Cloud className="h-5 w-5" strokeWidth={2.4} />
          </div>
          <div>
            <p className="text-[15px] font-bold leading-none text-white tracking-tight">
              CloudWise
            </p>
            <p className="mt-1 text-[10px] font-medium uppercase tracking-[0.16em] text-cyan-300/80">
              Hackathon 2026
            </p>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white lg:hidden"
          aria-label="Close navigation menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-6">
        {NAV_GROUPS.map((group) => (
          <div key={group.title}>
            <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400/80">
              {group.title}
            </p>
            <ul className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                        active
                          ? "bg-gradient-to-r from-blue-600/90 to-cyan-500/25 text-white shadow-sm ring-1 ring-cyan-400/30"
                          : "text-slate-300 hover:bg-white/[0.06] hover:text-white"
                      }`}
                    >
                      <Icon
                        className={`h-4 w-4 shrink-0 transition-colors ${
                          active
                            ? "text-cyan-300"
                            : "text-slate-400 group-hover:text-cyan-300"
                        }`}
                      />
                      <span className="truncate">{item.label}</span>
                      {active && (
                        <span className="ml-auto h-1.5 w-1.5 rounded-full bg-cyan-300" />
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Bottom status card */}
      <div className="border-t border-white/10 p-4">
        <div className="rounded-xl border border-cyan-400/20 bg-[#132347]/80 p-3.5">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-cyan-400 animate-pulse" />
            <p className="text-xs font-semibold text-white">Sample Data Mode</p>
          </div>
          <p className="mt-1.5 text-[11px] leading-relaxed text-slate-300/90">
            Pricing engine &amp; Supabase sync are paused until the official
            ABES Cloud sheet is added.
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#f4f7fb]">
      {/* Desktop sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-64 lg:shadow-xl">
        {sidebarContent}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <button
            type="button"
            aria-label="Dismiss menu backdrop"
            className="fixed inset-0 bg-[#060d1f]/70 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 h-full w-72 max-w-[82vw] shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main area */}
      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-[#0b1630]">
                {title}
              </p>
              <p className="hidden text-[11px] text-slate-500 sm:block">
                Cloud Architecture &amp; Cost Decision Workspace
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="hidden items-center gap-1.5 rounded-full border border-cyan-200 bg-cyan-50 px-3 py-1 text-xs font-medium text-cyan-800 sm:inline-flex">
              <span className="h-1.5 w-1.5 rounded-full bg-cyan-500" />
              Sample Data
            </span>
            <Link
              href="/configure"
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-blue-700 sm:text-sm"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>Configure</span>
            </Link>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>

        <footer className="border-t border-slate-200/70 bg-white/60 px-4 py-4 text-center text-xs text-slate-500 sm:px-6 lg:px-8">
          CloudWise · Cloud Hackathon 2026 UI Scaffold · Built with Next.js,
          Tailwind CSS &amp; Recharts (Sample data only)
        </footer>
      </div>
    </div>
  );
}
