import Link from "next/link";
import {
  Activity,
  ArrowRight,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Cloud,
  GitCompareArrows,
  Save,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import {
  SAMPLE_COSTS,
  SAMPLE_ELASTICITY,
  SAMPLE_RECOMMENDATION,
  formatINR,
} from "@/lib/sample-data";

const FEATURES = [
  {
    title: "Workload Configuration",
    description:
      "Model users, 24-hour traffic curves, storage, egress, OS control, and campus residency rules.",
    href: "/configure",
    icon: SlidersHorizontal,
  },
  {
    title: "Smart Recommendations",
    description:
      "Compare IaaS, PaaS, and SaaS alongside Public, Private, Hybrid, and Community deployment.",
    href: "/recommendations",
    icon: Sparkles,
  },
  {
    title: "5-Way Cost Comparison",
    description:
      "Inspect monthly breakdowns across On-Demand, Reserved, PaaS, SaaS, and On-Premise.",
    href: "/costs",
    icon: BarChart3,
  },
  {
    title: "Auto Scaling Simulator",
    description:
      "Visualize 70% target utilization, minimum 1 instance, and 1-hour scale-up delay impact.",
    href: "/simulator",
    icon: Activity,
  },
  {
    title: "Saved Scenarios",
    description:
      "Persist workloads and cost snapshots in Supabase PostgreSQL (coming next phase).",
    href: "/scenarios",
    icon: Save,
  },
  {
    title: "Scenario Comparison",
    description:
      "Place any two saved workloads side-by-side to evaluate trade-offs and cost deltas.",
    href: "/compare",
    icon: GitCompareArrows,
  },
];

export default function LandingPage() {
  const lowestSample = SAMPLE_COSTS.reduce((min, cur) =>
    cur.totalMonthly < min.totalMonthly ? cur : min
  );

  return (
    <div className="min-h-screen bg-[#f4f7fb]">
      {/* Dark Navy Hero Wrapper */}
      <div className="relative overflow-hidden bg-[#0b1630] text-white">
        {/* Subtle cyan/blue ambient glows */}
        <div className="pointer-events-none absolute -top-24 right-[-6rem] h-[28rem] w-[28rem] rounded-full bg-cyan-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 left-[-6rem] h-[26rem] w-[26rem] rounded-full bg-blue-600/25 blur-3xl" />

        {/* Top Navbar */}
        <header className="relative z-10 mx-auto flex h-20 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-cyan-400 text-[#060d1f] shadow-lg shadow-cyan-500/25">
              <Cloud className="h-5 w-5" strokeWidth={2.4} />
            </div>
            <div>
              <p className="text-base font-bold leading-none tracking-tight">
                CloudWise
              </p>
              <p className="mt-1 text-[10px] font-medium uppercase tracking-[0.16em] text-cyan-300">
                Cloud
              </p>
            </div>
          </Link>

          <nav className="hidden items-center gap-6 text-sm font-medium text-slate-300 md:flex">
            <Link href="/dashboard" className="hover:text-white transition-colors">
              Dashboard
            </Link>
            <Link href="/configure" className="hover:text-white transition-colors">
              Configure
            </Link>
            <Link href="/costs" className="hover:text-white transition-colors">
              Costs
            </Link>
            <Link href="/simulator" className="hover:text-white transition-colors">
              Simulator
            </Link>
            <Link href="/how-we-decide" className="hover:text-white transition-colors">
              How We Decide
            </Link>
          </nav>

          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 rounded-xl bg-cyan-400 px-4 py-2 text-sm font-semibold text-[#060d1f] transition-colors hover:bg-cyan-300"
          >
            <span>Open Dashboard</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </header>

        {/* Hero Section */}
        <section className="relative z-10 mx-auto grid max-w-7xl items-center gap-12 px-4 pb-20 pt-10 sm:px-6 lg:grid-cols-12 lg:px-8 lg:pb-24 lg:pt-14">
          <div className="space-y-6 lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/30 bg-cyan-400/10 px-3.5 py-1 text-xs font-medium text-cyan-200">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Stateless Architecture · Sample UI Preview</span>
            </div>

            <h1 className="text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-[3.4rem] lg:leading-[1.08]">
              Make smarter cloud cost &amp;{" "}
              <span className="bg-gradient-to-r from-blue-400 to-cyan-300 bg-clip-text text-transparent">
                architecture decisions
              </span>
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
              CloudWise turns your 24-hour workload profile into transparent
              recommendations, 5-way monthly cost comparisons, and elasticity
              simulations—built for clarity, not guesswork.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-600/25 transition-colors hover:bg-blue-500"
              >
                <span>Launch Dashboard</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/configure"
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/5 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/10"
              >
                <SlidersHorizontal className="h-4 w-4 text-cyan-300" />
                <span>Configure Workload</span>
              </Link>
            </div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs text-slate-300/90">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-cyan-400" />
                Single Config Source
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-cyan-400" />
                70% Target Elasticity
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-cyan-400" />
                Zero Paid Cloud APIs
              </span>
            </div>
          </div>

          {/* Hero Preview Snapshot Card */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-white/15 bg-[#132347]/75 p-6 shadow-2xl backdrop-blur-md">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-cyan-300">
                    Sample Snapshot
                  </p>
                  <p className="mt-1 text-lg font-bold text-white">
                    Campus LMS Portal
                  </p>
                </div>
                <span className="rounded-full border border-cyan-400/30 bg-cyan-400/10 px-3 py-1 text-xs font-semibold text-cyan-200">
                  {SAMPLE_RECOMMENDATION.deploymentModel} {SAMPLE_RECOMMENDATION.serviceModel}
                </span>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3.5">
                <div className="rounded-xl border border-white/10 bg-[#0b1630]/80 p-4">
                  <p className="text-[11px] uppercase tracking-wide text-slate-400">
                    Lowest Sample Plan
                  </p>
                  <p className="mt-1.5 font-mono text-xl font-bold text-white">
                    {formatINR(lowestSample.totalMonthly)}
                  </p>
                  <p className="mt-1 text-[11px] text-cyan-300">
                    {lowestSample.label} / mo
                  </p>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#0b1630]/80 p-4">
                  <p className="text-[11px] uppercase tracking-wide text-slate-400">
                    Elastic Savings
                  </p>
                  <p className="mt-1.5 font-mono text-xl font-bold text-emerald-300">
                    {formatINR(SAMPLE_ELASTICITY.moneySavedMonthly)}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-300">
                    {SAMPLE_ELASTICITY.overProvisioningWastePercent}% waste cut
                  </p>
                </div>
              </div>

              {/* Mini bar visual */}
              <div className="mt-5 space-y-2.5">
                {SAMPLE_COSTS.map((item) => {
                  const pct = Math.round((item.totalMonthly / 55000) * 100);
                  return (
                    <div key={item.key} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-300">{item.label}</span>
                        <span className="font-mono text-white">
                          {formatINR(item.totalMonthly)}
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                        <div
                          className={`h-full rounded-full ${
                            item.key === "paas"
                              ? "bg-gradient-to-r from-blue-400 to-cyan-300"
                              : "bg-blue-500/70"
                          }`}
                          style={{ width: `${Math.min(pct, 100)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <p className="mt-4 text-center text-[11px] text-slate-400">
                Illustrative sample figures only — ABES Cloud engine pending.
              </p>
            </div>
          </div>
        </section>
      </div>

      {/* Features Grid */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-cyan-600">
              Platform Modules
            </p>
            <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-[#0b1630] sm:text-3xl">
              Everything required for Cloud Hackathon 2026
            </h2>
          </div>
          <Link
            href="/how-we-decide"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:text-blue-700"
          >
            <BookOpen className="h-4 w-4" />
            <span>Read How We Decide</span>
          </Link>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature) => {
            const Icon = feature.icon;
            return (
              <Link
                key={feature.href}
                href={feature.href}
                className="group rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[0_2px_12px_-4px_rgba(11,22,48,0.06)] transition-all hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-[0_12px_28px_-10px_rgba(11,22,48,0.14)]"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600 transition-colors group-hover:bg-[#0b1630] group-hover:text-cyan-300">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-bold text-[#0b1630]">
                  {feature.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {feature.description}
                </p>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-blue-600 group-hover:text-cyan-700">
                  Open page
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-6">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8">
          <p>CloudWise </p>
        </div>
      </footer>
    </div>
  );
}
