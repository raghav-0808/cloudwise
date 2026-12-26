"use client";

import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Coins,
  Database,
  HardDrive,
  SlidersHorizontal,
  Sparkles,
  UploadCloud,
  Users,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Badge, ButtonLink, Card, KpiCard, PageHeader } from "@/components/ui";
import { CostComparisonChart } from "@/components/charts/CostComparisonChart";
import { ElasticityChart } from "@/components/charts/ElasticityChart";
import { MiniTrafficChart } from "@/components/charts/MiniTrafficChart";
import { useWorkload } from "@/context/WorkloadContext";
import { formatCurrencyINR } from "@/lib/engine/cost";

export default function DashboardPage() {
  const {
    validatedWorkload,
    validatedAt,
    isHydrated,
    recommendation,
    costReport,
    elasticity,
  } = useWorkload();

  if (!isHydrated) {
    return (
      <AppShell title="Dashboard">
        <div className="space-y-6">
          <PageHeader
            eyebrow="Executive Overview"
            title="CloudWise Dashboard"
            description="Loading your latest validated workload..."
          />
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[1, 2, 3, 4].map((idx) => (
              <Card key={idx} className="h-32 animate-pulse bg-slate-100/80 p-5">
                <div className="h-3 w-24 rounded bg-slate-200" />
                <div className="mt-4 h-7 w-36 rounded bg-slate-200" />
              </Card>
            ))}
          </div>
        </div>
      </AppShell>
    );
  }

  // Empty state when no workload has been validated yet (zero fake sample stats)
  if (!validatedWorkload || !recommendation || !costReport || !elasticity) {
    return (
      <AppShell title="Dashboard">
        <div className="space-y-6">
          <PageHeader
            eyebrow="Executive Overview"
            title="CloudWise Dashboard"
            description="Monitor your latest validated workload, recommended cloud architecture, monthly costs, and 24-hour elasticity simulation."
            actions={
              <ButtonLink href="/configure" variant="primary">
                <SlidersHorizontal className="h-4 w-4" />
                Configure Workload
              </ButtonLink>
            }
          />

          <Card className="mx-auto max-w-2xl p-8 text-center sm:p-12">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#0b1630] text-cyan-300 shadow-lg">
              <SlidersHorizontal className="h-7 w-7" />
            </div>
            <h2 className="mt-5 text-xl font-bold text-[#0b1630] sm:text-2xl">
              No Validated Workload Yet
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-600">
              To keep your dashboard accurate, CloudWise does not display fake
              sample metrics. Configure and validate a workload profile to see
              live recommendations, ABES Cloud costs, and elasticity charts.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <ButtonLink href="/configure" variant="primary">
                <SlidersHorizontal className="h-4 w-4" />
                Configure Workload
              </ButtonLink>
              <ButtonLink href="/how-we-decide" variant="secondary">
                How We Decide
              </ButtonLink>
            </div>
          </Card>
        </div>
      </AppShell>
    );
  }

  const formattedValidatedAt = validatedAt
    ? new Intl.DateTimeFormat("en-IN", {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(new Date(validatedAt))
    : "Validated";

  return (
    <AppShell title="Dashboard">
      <div className="space-y-6">
        <PageHeader
          eyebrow={`Latest Validated · ${validatedWorkload.applicationType}`}
          title={validatedWorkload.applicationName}
          description={`Live dashboard computed from your latest validated workload (${formattedValidatedAt}). Editing inputs won't change these results until you validate again.`}
          actions={
            <>
              <ButtonLink href="/compare" variant="secondary">
                Compare Scenarios
              </ButtonLink>
              <ButtonLink href="/configure" variant="primary">
                <SlidersHorizontal className="h-4 w-4" />
                Edit Workload
              </ButtonLink>
            </>
          }
        />

        {/* Dynamic KPI Grid */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <KpiCard
            label="Recommended Setup"
            value={`${recommendation.deployment.model} ${recommendation.service.model}`}
            sublabel={`Rules ${recommendation.service.ruleId} + ${recommendation.deployment.ruleId}`}
            accent="navy"
            icon={<Sparkles className="h-5 w-5" />}
          />
          <KpiCard
            label="Estimated Monthly Cost"
            value={formatCurrencyINR(costReport.cheapestOption.totalMonthly)}
            sublabel={`Cheapest: ${costReport.cheapestOption.shortLabel}`}
            trend={`${costReport.vmSize} VM`}
            accent="blue"
            icon={<Coins className="h-5 w-5" />}
          />
          <KpiCard
            label="Elastic Money Saved"
            value={formatCurrencyINR(elasticity.monthlyMoneySaved)}
            sublabel={`${elasticity.overProvisioningWastePercent}% waste vs fixed peak`}
            accent="emerald"
            icon={<Activity className="h-5 w-5" />}
          />
          <KpiCard
            label="SLA Breach Hours"
            value={`${elasticity.slaBreachHours} hrs`}
            sublabel={`1-hour delay (${elasticity.infra.shortLabel})`}
            accent={elasticity.slaBreachHours > 0 ? "rose" : "emerald"}
            icon={<AlertTriangle className="h-5 w-5" />}
          />
        </div>

        {/* Charts Row */}
        <div className="grid gap-6 xl:grid-cols-12">
          <Card className="p-5 sm:p-6 xl:col-span-6">
            <div className="mb-4 flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-[#0b1630]">
                  Monthly Cost Comparison
                </h2>
                <p className="text-xs text-slate-500">
                  All 5 ABES Cloud pricing options ({costReport.monthDays} days /{" "}
                  {costReport.monthHours} hrs)
                </p>
              </div>
              <Link
                href="/costs"
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700"
              >
                Full breakdown
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <CostComparisonChart
              data={costReport.options}
              cheapestKey={costReport.cheapestOption.key}
            />
          </Card>

          <Card className="p-5 sm:p-6 xl:col-span-6">
            <div className="mb-4 flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-[#0b1630]">
                  24-Hour Elasticity Simulation
                </h2>
                <p className="text-xs text-slate-500">
                  {elasticity.infra.label} · Red dots mark SLA breaches
                </p>
              </div>
              <Link
                href="/simulator"
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700"
              >
                Open simulator
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <ElasticityChart data={elasticity.hourly} />
          </Card>
        </div>

        {/* Validated Workload Details + Traffic Overview */}
        <div className="grid gap-6 xl:grid-cols-12">
          <Card className="p-5 sm:p-6 xl:col-span-5">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h2 className="truncate text-base font-bold text-[#0b1630]">
                  {validatedWorkload.applicationName}
                </h2>
                <p className="text-xs text-slate-500">
                  Latest validated workload profile
                </p>
              </div>
              <Badge tone="cyan">{validatedWorkload.applicationType}</Badge>
            </div>

            <div className="mt-5 grid grid-cols-3 gap-2.5">
              <div className="rounded-xl bg-slate-50 p-3">
                <div className="flex items-center gap-1 text-[11px] text-slate-500">
                  <Users className="h-3.5 w-3.5 text-blue-600" />
                  Users
                </div>
                <p className="mt-1 font-mono text-base font-bold text-[#0b1630]">
                  {validatedWorkload.users.toLocaleString("en-IN")}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <div className="flex items-center gap-1 text-[11px] text-slate-500">
                  <HardDrive className="h-3.5 w-3.5 text-cyan-600" />
                  Storage
                </div>
                <p className="mt-1 font-mono text-base font-bold text-[#0b1630]">
                  {validatedWorkload.storageGb} GB
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <div className="flex items-center gap-1 text-[11px] text-slate-500">
                  <UploadCloud className="h-3.5 w-3.5 text-blue-600" />
                  Transfer
                </div>
                <p className="mt-1 font-mono text-base font-bold text-[#0b1630]">
                  {validatedWorkload.egressGbPerMonth} GB
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-2.5 text-sm">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <span className="text-slate-600">Recommended service model</span>
                <Badge tone="blue">{recommendation.service.model}</Badge>
              </div>
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <span className="text-slate-600">Recommended deployment</span>
                <Badge tone="cyan">{recommendation.deployment.model}</Badge>
              </div>
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <span className="text-slate-600">OS-level control required</span>
                <Badge tone="slate">
                  {validatedWorkload.osControlRequired ? "Yes" : "No"}
                </Badge>
              </div>
              <div className="flex items-center justify-between pb-1">
                <span className="text-slate-600">Data must remain on campus</span>
                <Badge tone="slate">
                  {validatedWorkload.dataOnCampus ? "Yes" : "No"}
                </Badge>
              </div>
            </div>

            <div className="mt-5">
              <ButtonLink
                href="/recommendations"
                variant="dark"
                className="w-full"
              >
                View Recommendation Rationale
                <ArrowRight className="h-4 w-4" />
              </ButtonLink>
            </div>
          </Card>

          <Card className="flex flex-col justify-between p-5 sm:p-6 xl:col-span-7">
            <div>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-[#0b1630]">
                    24-Hour Traffic Overview
                  </h2>
                  <p className="text-xs text-slate-500">
                    Pattern: {recommendation.traffic.pattern} (
                    {recommendation.traffic.peakToAvgRatio}× peak-to-avg ratio)
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Badge tone="blue">
                    Peak: {recommendation.traffic.peakRps} RPS
                  </Badge>
                  <Badge tone="cyan">
                    Avg: {recommendation.traffic.avgRps} RPS
                  </Badge>
                </div>
              </div>

              <MiniTrafficChart
                values={validatedWorkload.trafficCurveRps}
                heightClass="h-56"
                unitLabel="RPS"
              />
            </div>

            <div className="mt-5 flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-2.5 text-xs text-slate-600">
                <Database className="mt-0.5 h-4 w-4 shrink-0 text-cyan-600" />
                <p>
                  <strong className="text-[#0b1630]">
                    Saved Scenarios (Supabase):
                  </strong>{" "}
                  Cloud persistence will be connected in Phase 7. Currently your
                  latest validated workload is persisted locally in your browser.
                </p>
              </div>
              <Link
                href="/scenarios"
                className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700"
              >
                Open Scenarios
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
