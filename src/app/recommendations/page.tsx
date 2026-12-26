"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  CloudCog,
  GitBranch,
  Layers,
  ListChecks,
  Scale,
  SlidersHorizontal,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Badge, ButtonLink, Card, PageHeader } from "@/components/ui";
import { useWorkload } from "@/context/WorkloadContext";
import { recommendCloud } from "@/lib/engine/recommend";
import {
  createInitialWorkloadDraft,
  getTrafficTemplate,
  validateWorkload,
  type WorkloadModel,
} from "@/lib/workload";

const STEADY_RPS = Array.from({ length: 24 }, () => 40);

const DEMO_WORKLOADS: { id: string; label: string; workload: WorkloadModel }[] =
  [
    {
      id: "campus-paas",
      label: "Campus ERP (Public PaaS)",
      workload: {
        applicationName: "ABES Campus ERP",
        applicationType: "College ERP",
        users: 1200,
        trafficTemplate: "college-erp",
        trafficCurveRps: getTrafficTemplate("college-erp").hourlyRps,
        storageGb: 500,
        egressGbPerMonth: 850,
        osControlRequired: false,
        dataOnCampus: false,
      },
    },
    {
      id: "small-saas",
      label: "Small Dept ERP (Public SaaS)",
      workload: {
        applicationName: "Dept Attendance Portal",
        applicationType: "College ERP",
        users: 280,
        trafficTemplate: "custom",
        trafficCurveRps: STEADY_RPS,
        storageGb: 180,
        egressGbPerMonth: 160,
        osControlRequired: false,
        dataOnCampus: false,
      },
    },
    {
      id: "community-lms",
      label: "Shared College LMS (Community PaaS)",
      workload: {
        applicationName: "Regional LMS Network",
        applicationType: "Educational Platform",
        users: 900,
        trafficTemplate: "custom",
        trafficCurveRps: STEADY_RPS,
        storageGb: 650,
        egressGbPerMonth: 420,
        osControlRequired: false,
        dataOnCampus: true,
      },
    },
    {
      id: "private-records",
      label: "Student Records DB (Private IaaS)",
      workload: {
        applicationName: "Confidential Records Vault",
        applicationType: "College ERP",
        users: 450,
        trafficTemplate: "custom",
        trafficCurveRps: STEADY_RPS,
        storageGb: 1600,
        egressGbPerMonth: 250,
        osControlRequired: true,
        dataOnCampus: true,
      },
    },
    {
      id: "hybrid-ai",
      label: "Food Surge / Research (Hybrid IaaS)",
      workload: {
        applicationName: "Campus AI Lab Portal",
        applicationType: "Food Delivery",
        users: 2400,
        trafficTemplate: "food-delivery",
        trafficCurveRps: getTrafficTemplate("food-delivery").hourlyRps,
        storageGb: 2600,
        egressGbPerMonth: 1450,
        osControlRequired: true,
        dataOnCampus: true,
      },
    },
  ];

function getDefaultWorkload(): WorkloadModel {
  const res = validateWorkload(createInitialWorkloadDraft());
  return res.model ?? DEMO_WORKLOADS[0].workload;
}

export default function RecommendationsPage() {
  const { validatedWorkload } = useWorkload();
  const [activeWorkload, setActiveWorkload] = useState<WorkloadModel>(() =>
    getDefaultWorkload()
  );
  const [sourceLabel, setSourceLabel] = useState<string>("Default Sample");
  const [selectedPresetId, setSelectedPresetId] = useState<string>("campus-paas");

  useEffect(() => {
    if (!validatedWorkload) return;
    setActiveWorkload(validatedWorkload);
    setSourceLabel("From Workload Configuration");
    setSelectedPresetId("custom-saved");
  }, [validatedWorkload]);

  const result = useMemo(() => recommendCloud(activeWorkload), [activeWorkload]);

  const handleSelectDemo = (demo: (typeof DEMO_WORKLOADS)[number]) => {
    setActiveWorkload(demo.workload);
    setSelectedPresetId(demo.id);
    setSourceLabel("Quick Rule Tester");
  };

  return (
    <AppShell title="Cloud Recommendations">
      <div className="space-y-6">
        <PageHeader
          eyebrow="Transparent Rule-Based Engine"
          title="Cloud Recommendations"
          description="Deterministic recommendations backed by explicit rules (S1–S4 for Service Model, D1–D4 for Deployment Model). Zero random picks."
          actions={
            <>
              <ButtonLink href="/how-we-decide" variant="secondary">
                How We Decide
              </ButtonLink>
              <ButtonLink href="/configure" variant="primary">
                <SlidersHorizontal className="h-4 w-4" />
                Configure Workload
              </ButtonLink>
            </>
          }
        />

        {/* Quick Workload Switcher */}
        <Card className="p-4 sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Active Workload · {sourceLabel}
              </p>
              <p className="mt-0.5 text-sm font-bold text-[#0b1630]">
                {result.workloadName}{" "}
                <span className="font-normal text-slate-500">
                  ({result.applicationType})
                </span>
              </p>
            </div>
            <Badge tone="cyan">Live Rule Evaluation</Badge>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {DEMO_WORKLOADS.map((demo) => {
              const active = selectedPresetId === demo.id;
              return (
                <button
                  key={demo.id}
                  type="button"
                  onClick={() => handleSelectDemo(demo)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? "border-blue-600 bg-[#0b1630] text-cyan-300"
                      : "border-slate-200 bg-slate-50 text-slate-700 hover:border-blue-300 hover:bg-blue-50"
                  }`}
                >
                  {demo.label}
                </button>
              );
            })}
          </div>
        </Card>

        {/* Primary Recommendation Hero */}
        <div className="rounded-2xl bg-[#0b1630] p-6 text-white shadow-xl sm:p-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/30 bg-cyan-400/10 px-3 py-1 text-xs font-semibold text-cyan-200">
                  <Sparkles className="h-3.5 w-3.5" />
                  Recommended Architecture
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 font-mono text-xs text-cyan-200">
                  <GitBranch className="h-3 w-3" />
                  Rules {result.service.ruleId} + {result.deployment.ruleId}
                </span>
              </div>

              <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
                {result.deployment.model} Cloud +{" "}
                <span className="text-cyan-300">{result.service.model}</span>
              </h2>
              <p className="max-w-2xl text-sm leading-relaxed text-slate-300">
                {result.service.summary} {result.deployment.summary}
              </p>
            </div>

            <div className="grid shrink-0 grid-cols-2 gap-3 sm:min-w-[290px]">
              <div className="rounded-xl border border-white/10 bg-[#132347] p-4">
                <p className="text-[11px] uppercase tracking-wide text-slate-400">
                  Service Rule ({result.service.ruleId})
                </p>
                <p className="mt-1 text-lg font-bold text-white">
                  {result.service.model}
                </p>
                <p className="mt-1 text-[11px] leading-snug text-cyan-200/90">
                  {result.service.ruleTitle}
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#132347] p-4">
                <p className="text-[11px] uppercase tracking-wide text-slate-400">
                  Deployment Rule ({result.deployment.ruleId})
                </p>
                <p className="mt-1 text-lg font-bold text-white">
                  {result.deployment.model}
                </p>
                <p className="mt-1 text-[11px] leading-snug text-cyan-200/90">
                  {result.deployment.ruleTitle}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Reasons for Recommendation */}
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Layers className="h-5 w-5 text-blue-600" />
                <h3 className="text-base font-bold text-[#0b1630]">
                  Why {result.service.model} (Rule {result.service.ruleId})
                </h3>
              </div>
              <Badge tone="blue">Service Model</Badge>
            </div>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-700">
              {result.service.reasons.map((reason) => (
                <li key={reason} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                  <span>{reason}</span>
                </li>
              ))}
            </ul>
          </Card>

          <Card className="p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CloudCog className="h-5 w-5 text-cyan-600" />
                <h3 className="text-base font-bold text-[#0b1630]">
                  Why {result.deployment.model} Cloud (Rule{" "}
                  {result.deployment.ruleId})
                </h3>
              </div>
              <Badge tone="cyan">Deployment Model</Badge>
            </div>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-700">
              {result.deployment.reasons.map((reason) => (
                <li key={reason} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-cyan-600" />
                  <span>{reason}</span>
                </li>
              ))}
            </ul>
          </Card>
        </div>

        {/* Input Factors Considered */}
        <Card className="p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <ListChecks className="h-5 w-5 text-[#0b1630]" />
            <h3 className="text-base font-bold text-[#0b1630]">
              Input Factors Considered
            </h3>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Every input below was evaluated deterministically to select{" "}
            {result.deployment.model} + {result.service.model}.
          </p>

          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {result.factorsConsidered.map((factor) => (
              <div
                key={factor.label}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5"
              >
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  {factor.label}
                </p>
                <p className="mt-1 font-mono text-sm font-bold text-[#0b1630]">
                  {factor.value}
                </p>
                <p className="mt-1.5 text-xs leading-snug text-slate-600">
                  {factor.impact}
                </p>
              </div>
            ))}
          </div>
        </Card>

        {/* Advantages & Disadvantages */}
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="p-5 sm:p-6">
            <div className="flex items-center gap-2">
              <ThumbsUp className="h-5 w-5 text-emerald-600" />
              <h3 className="text-base font-bold text-[#0b1630]">Advantages</h3>
            </div>

            <div className="mt-4 space-y-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-blue-600">
                  {result.service.label}
                </p>
                <ul className="mt-2 space-y-1.5 text-sm text-slate-700">
                  {result.service.advantages.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="border-t border-slate-100 pt-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-cyan-700">
                  {result.deployment.label}
                </p>
                <ul className="mt-2 space-y-1.5 text-sm text-slate-700">
                  {result.deployment.advantages.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </Card>

          <Card className="p-5 sm:p-6">
            <div className="flex items-center gap-2">
              <ThumbsDown className="h-5 w-5 text-amber-600" />
              <h3 className="text-base font-bold text-[#0b1630]">
                Disadvantages &amp; Trade-offs
              </h3>
            </div>

            <div className="mt-4 space-y-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-blue-600">
                  {result.service.label}
                </p>
                <ul className="mt-2 space-y-1.5 text-sm text-slate-700">
                  {result.service.disadvantages.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="border-t border-slate-100 pt-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-cyan-700">
                  {result.deployment.label}
                </p>
                <ul className="mt-2 space-y-1.5 text-sm text-slate-700">
                  {result.deployment.disadvantages.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </Card>
        </div>

        {/* Alternative Options */}
        <Card className="p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <Scale className="h-5 w-5 text-blue-600" />
            <h3 className="text-base font-bold text-[#0b1630]">
              Alternative Options Considered
            </h3>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Why the other service and deployment models were not selected for
            this workload.
          </p>

          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Other Service Models
              </p>
              {result.service.alternatives.map((alt) => (
                <div
                  key={alt.model}
                  className="rounded-xl border border-slate-200 bg-slate-50/60 p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-bold text-[#0b1630]">
                      {alt.label}
                    </p>
                    <Badge tone="slate">Not selected</Badge>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                    {alt.reasonNotSelected}
                  </p>
                </div>
              ))}
            </div>

            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Other Deployment Models
              </p>
              {result.deployment.alternatives.map((alt) => (
                <div
                  key={alt.model}
                  className="rounded-xl border border-slate-200 bg-slate-50/60 p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-bold text-[#0b1630]">
                      {alt.label}
                    </p>
                    <Badge tone="slate">Not selected</Badge>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                    {alt.reasonNotSelected}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </Card>

        {/* Next Step CTA */}
        <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center">
          <p className="text-sm text-slate-600">
            Want to inspect the exact thresholds and rule order behind this
            decision?
          </p>
          <ButtonLink href="/how-we-decide" variant="dark">
            Read How We Decide
            <ArrowRight className="h-4 w-4" />
          </ButtonLink>
        </div>
      </div>
    </AppShell>
  );
}
