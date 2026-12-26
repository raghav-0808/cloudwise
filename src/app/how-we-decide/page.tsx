import {
  Activity,
  ArrowRight,
  CloudCog,
  FileCode2,
  GitBranch,
  Layers,
  ShieldCheck,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Badge, ButtonLink, Card, PageHeader } from "@/components/ui";
import {
  CLOUDWISE_CONFIG,
  DEPLOYMENT_MODEL_PROFILES,
  DEPLOYMENT_RULE_DOCS,
  RECOMMENDATION_CONFIG,
  SERVICE_MODEL_PROFILES,
  SERVICE_RULE_DOCS,
} from "@/lib/config";

export default function HowWeDecidePage() {
  return (
    <AppShell title="How We Decide">
      <div className="space-y-6">
        <PageHeader
          eyebrow="Transparency & Methodology"
          title="How We Decide"
          description="Every recommendation in CloudWise is produced by clear, deterministic rules—no black boxes and no random guesses. This page reads directly from the exact rules file used by the engine."
          actions={
            <ButtonLink href="/recommendations" variant="primary">
              Try Live Recommendations
              <ArrowRight className="h-4 w-4" />
            </ButtonLink>
          }
        />

        {/* Single Source of Truth */}
        <div className="rounded-2xl bg-[#0b1630] p-6 text-white shadow-lg sm:p-8">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/30 bg-cyan-400/10 px-3 py-1 text-xs font-semibold text-cyan-200">
                <FileCode2 className="h-3.5 w-3.5" />
                Single Source of Truth
              </div>
              <h2 className="text-2xl font-bold tracking-tight">
                Rules live in{" "}
                <code className="font-mono text-cyan-300">
                  src/lib/config.ts
                </code>
              </h2>
              <p className="max-w-2xl text-sm text-slate-300">
                The engine (<code className="font-mono text-cyan-200">src/lib/engine/recommend.ts</code>)
                is pure TypeScript, separate from all UI code. It evaluates
                rules top-to-bottom — the <strong>first matching rule wins</strong>{" "}
                — and returns the exact Rule ID alongside every recommendation.
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-[#132347] p-4 font-mono text-xs text-cyan-200">
              <p>version: &quot;{CLOUDWISE_CONFIG.version}&quot;</p>
              <p>
                moderateRatio:{" "}
                {RECOMMENDATION_CONFIG.traffic.moderatePeakToAvgRatio}×
              </p>
              <p>
                spikyRatio: {RECOMMENDATION_CONFIG.traffic.spikyPeakToAvgRatio}×
              </p>
              <p>
                iaasStorage:{" "}
                {RECOMMENDATION_CONFIG.service.highStorageGbForIaas} GB
              </p>
              <p>
                iaasPeakRps: {RECOMMENDATION_CONFIG.service.highPeakRpsForIaas}{" "}
                RPS
              </p>
              <p>
                hybridEgress:{" "}
                {RECOMMENDATION_CONFIG.deployment.highEgressGbForHybrid} GB/mo
              </p>
            </div>
          </div>
        </div>

        {/* Step 1: Traffic Classification */}
        <Card className="p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <Activity className="h-5 w-5 text-cyan-600" />
            <h3 className="text-base font-bold text-[#0b1630]">
              Step 1 — How We Classify Your 24-Hour Traffic
            </h3>
          </div>
          <p className="mt-1 text-sm text-slate-600">
            We measure how sharp your traffic peaks are using{" "}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-[#0b1630]">
              peakToAvgRatio = peakRps ÷ avgRps
            </code>
            .
          </p>

          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <Badge tone="slate">Zero / Idle</Badge>
              <p className="mt-2 font-mono text-xs text-[#0b1630]">
                peakRps === 0
              </p>
              <p className="mt-1 text-xs text-slate-600">
                No active traffic across all 24 hours.
              </p>
            </div>
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
              <Badge tone="emerald">Steady</Badge>
              <p className="mt-2 font-mono text-xs text-[#0b1630]">
                ratio &lt; {RECOMMENDATION_CONFIG.traffic.moderatePeakToAvgRatio}×
              </p>
              <p className="mt-1 text-xs text-slate-600">
                Flat, predictable usage throughout day and night.
              </p>
            </div>
            <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-4">
              <Badge tone="blue">Moderate / Variable</Badge>
              <p className="mt-2 font-mono text-xs text-[#0b1630]">
                {RECOMMENDATION_CONFIG.traffic.moderatePeakToAvgRatio}× to{" "}
                {RECOMMENDATION_CONFIG.traffic.spikyPeakToAvgRatio}×
              </p>
              <p className="mt-1 text-xs text-slate-600">
                Clear daytime/evening differences without extreme bursts.
              </p>
            </div>
            <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4">
              <Badge tone="amber">Highly Spiky</Badge>
              <p className="mt-2 font-mono text-xs text-[#0b1630]">
                ratio &ge; {RECOMMENDATION_CONFIG.traffic.spikyPeakToAvgRatio}×
              </p>
              <p className="mt-1 text-xs text-slate-600">
                Sharp rushes (exam results, lunch/dinner orders, checkout peaks).
              </p>
            </div>
          </div>
        </Card>

        {/* Step 2: Service Model Rules */}
        <Card className="p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Layers className="h-5 w-5 text-blue-600" />
              <h3 className="text-base font-bold text-[#0b1630]">
                Step 2 — Service Model Rules (IaaS / PaaS / SaaS)
              </h3>
            </div>
            <Badge tone="blue">Evaluated top → bottom</Badge>
          </div>

          <div className="mt-4 space-y-3">
            {SERVICE_RULE_DOCS.map((rule) => (
              <div
                key={rule.id}
                className="rounded-xl border border-slate-200 bg-white p-4"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-lg bg-[#0b1630] px-2.5 py-0.5 font-mono text-xs font-bold text-cyan-300">
                    <GitBranch className="h-3 w-3" />
                    {rule.id}
                  </span>
                  <span className="text-sm font-bold text-[#0b1630]">
                    {rule.title}
                  </span>
                  <Badge tone="blue">&rarr; {rule.model}</Badge>
                </div>
                <p className="mt-2 rounded-lg bg-slate-50 px-3 py-1.5 font-mono text-xs text-slate-700">
                  IF {rule.condition}
                </p>
                <p className="mt-2 text-sm text-slate-600">
                  {rule.plainEnglish}
                </p>
              </div>
            ))}
          </div>
        </Card>

        {/* Step 3: Deployment Model Rules */}
        <Card className="p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CloudCog className="h-5 w-5 text-cyan-600" />
              <h3 className="text-base font-bold text-[#0b1630]">
                Step 3 — Deployment Model Rules (Public / Private / Hybrid /
                Community)
              </h3>
            </div>
            <Badge tone="cyan">Evaluated top → bottom</Badge>
          </div>

          <div className="mt-4 space-y-3">
            {DEPLOYMENT_RULE_DOCS.map((rule) => (
              <div
                key={rule.id}
                className="rounded-xl border border-slate-200 bg-white p-4"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-lg bg-[#0b1630] px-2.5 py-0.5 font-mono text-xs font-bold text-cyan-300">
                    <GitBranch className="h-3 w-3" />
                    {rule.id}
                  </span>
                  <span className="text-sm font-bold text-[#0b1630]">
                    {rule.title}
                  </span>
                  <Badge tone="cyan">&rarr; {rule.model}</Badge>
                </div>
                <p className="mt-2 rounded-lg bg-slate-50 px-3 py-1.5 font-mono text-xs text-slate-700">
                  IF {rule.condition}
                </p>
                <p className="mt-2 text-sm text-slate-600">
                  {rule.plainEnglish}
                </p>
              </div>
            ))}
          </div>
        </Card>

        {/* Beginner Glossary */}
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="p-5 sm:p-6">
            <h3 className="text-base font-bold text-[#0b1630]">
              Quick Guide: Service Models
            </h3>
            <div className="mt-4 space-y-3">
              {Object.entries(SERVICE_MODEL_PROFILES).map(([key, profile]) => (
                <div key={key} className="rounded-xl bg-slate-50 p-3.5">
                  <p className="text-sm font-bold text-[#0b1630]">
                    {profile.label}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    {profile.summary}
                  </p>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-5 sm:p-6">
            <h3 className="text-base font-bold text-[#0b1630]">
              Quick Guide: Deployment Models
            </h3>
            <div className="mt-4 space-y-3">
              {Object.entries(DEPLOYMENT_MODEL_PROFILES).map(
                ([key, profile]) => (
                  <div key={key} className="rounded-xl bg-slate-50 p-3.5">
                    <p className="text-sm font-bold text-[#0b1630]">
                      {profile.label}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">
                      {profile.summary}
                    </p>
                  </div>
                )
              )}
            </div>
          </Card>
        </div>

        {/* Guarantees Footer */}
        <Card className="flex items-start gap-3 border-emerald-200 bg-emerald-50/60 p-5 text-sm text-emerald-950">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
          <p>
            <strong>Note on official pricing:</strong> Recommendation rules are
            active now and tested with automated unit tests. Exact ABES Cloud
            monthly pricing formulas and the elasticity cost engine will be
            connected once the official Cloud Hackathon 2026 pricing sheet is
            provided.
          </p>
        </Card>
      </div>
    </AppShell>
  );
}
