"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Coins,
  Info,
  Server,
  SlidersHorizontal,
  TrendingDown,
  Trophy,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Badge, ButtonLink, Card, KpiCard, PageHeader } from "@/components/ui";
import { CostComparisonChart } from "@/components/charts/CostComparisonChart";
import {
  ABES_CLOUD_ASSUMPTIONS,
  ABES_CLOUD_PRICING,
  ASSUMPTION_NOTES,
  type ComputeBillingMode,
  type VmSize,
} from "@/lib/config";
import { useWorkload } from "@/context/WorkloadContext";
import {
  calculateMonthlyCosts,
  formatCurrencyINR,
  type CostOptionKey,
} from "@/lib/engine/cost";
import {
  createInitialWorkloadDraft,
  getTrafficTemplate,
  validateWorkload,
  type WorkloadModel,
} from "@/lib/workload";

const VM_SIZES: { id: VmSize; label: string; rate: number; cap: number }[] = [
  {
    id: "small",
    label: "Small VM",
    rate: ABES_CLOUD_PRICING.vmHourlyRates.small,
    cap: ABES_CLOUD_ASSUMPTIONS.vmCapacityRps.small,
  },
  {
    id: "medium",
    label: "Medium VM",
    rate: ABES_CLOUD_PRICING.vmHourlyRates.medium,
    cap: ABES_CLOUD_ASSUMPTIONS.vmCapacityRps.medium,
  },
  {
    id: "large",
    label: "Large VM",
    rate: ABES_CLOUD_PRICING.vmHourlyRates.large,
    cap: ABES_CLOUD_ASSUMPTIONS.vmCapacityRps.large,
  },
];

function getDefaultWorkload(): WorkloadModel {
  const res = validateWorkload(createInitialWorkloadDraft());
  return (
    res.model ?? {
      applicationName: "ABES Campus ERP",
      applicationType: "College ERP",
      users: 1200,
      trafficTemplate: "college-erp",
      trafficCurveRps: getTrafficTemplate("college-erp").hourlyRps,
      storageGb: 500,
      egressGbPerMonth: 850,
      osControlRequired: false,
      dataOnCampus: false,
    }
  );
}

export default function CostsPage() {
  const { validatedWorkload } = useWorkload();
  const [workload, setWorkload] = useState<WorkloadModel>(() =>
    getDefaultWorkload()
  );
  const [sourceLabel, setSourceLabel] = useState("Default Workload");
  const [vmSize, setVmSize] = useState<VmSize>(
    ABES_CLOUD_ASSUMPTIONS.defaultVmSize
  );
  const [billingMode, setBillingMode] = useState<ComputeBillingMode>(
    ABES_CLOUD_ASSUMPTIONS.defaultBillingMode
  );
  const [chartMode, setChartMode] = useState<"total" | "stacked">("stacked");
  const [selectedKey, setSelectedKey] = useState<CostOptionKey>("onDemandIaas");

  useEffect(() => {
    if (!validatedWorkload) return;
    setWorkload(validatedWorkload);
    setSourceLabel("From Workload Configuration");
  }, [validatedWorkload]);

  const report = useMemo(
    () => calculateMonthlyCosts(workload, { vmSize, billingMode }),
    [workload, vmSize, billingMode]
  );

  const selectedOption =
    report.options.find((opt) => opt.key === selectedKey) ?? report.options[0];

  return (
    <AppShell title="Cost Comparison">
      <div className="space-y-6">
        <PageHeader
          eyebrow="ABES Cloud Rate Card · 30 Days = 720 Hours"
          title="Monthly Cost Calculator"
          description="Exact ABES Cloud pricing across On-Demand IaaS, Reserved IaaS (40% off, 720h), PaaS, SaaS, and On-Premise."
          actions={
            <>
              <ButtonLink href="/configure" variant="secondary">
                <SlidersHorizontal className="h-4 w-4" />
                Edit Workload
              </ButtonLink>
              <ButtonLink href="/simulator" variant="primary">
                Scaling Simulator
                <ArrowRight className="h-4 w-4" />
              </ButtonLink>
            </>
          }
        />

        {/* Active Workload & Interactive Controls */}
        <Card className="p-5 sm:p-6">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="cyan">{sourceLabel}</Badge>
                <span className="text-xs text-slate-500">
                  {workload.users.toLocaleString("en-IN")} users ·{" "}
                  {workload.storageGb} GB storage · {workload.egressGbPerMonth}{" "}
                  GB/mo transfer
                </span>
              </div>
              <h2 className="mt-1.5 text-lg font-bold text-[#0b1630]">
                {workload.applicationName}
              </h2>
            </div>

            <div className="flex flex-wrap items-end gap-4">
              {/* VM Size Selector */}
              <div>
                <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  IaaS VM Size
                </p>
                <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1">
                  {VM_SIZES.map((vm) => (
                    <button
                      key={vm.id}
                      type="button"
                      onClick={() => setVmSize(vm.id)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                        vmSize === vm.id
                          ? "bg-[#0b1630] text-cyan-300 shadow-xs"
                          : "text-slate-600 hover:text-[#0b1630]"
                      }`}
                      title={`Assumed ${vm.cap} RPS capacity`}
                    >
                      {vm.label.replace(" VM", "")} (₹{vm.rate}/hr)
                    </button>
                  ))}
                </div>
              </div>

              {/* Billing Mode Switcher */}
              <div>
                <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  On-Demand &amp; PaaS Hours
                </p>
                <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1">
                  <button
                    type="button"
                    onClick={() => setBillingMode("variable_hourly")}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                      billingMode === "variable_hourly"
                        ? "bg-blue-600 text-white shadow-xs"
                        : "text-slate-600 hover:text-[#0b1630]"
                    }`}
                  >
                    Variable Hourly
                  </button>
                  <button
                    type="button"
                    onClick={() => setBillingMode("fixed_peak")}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                      billingMode === "fixed_peak"
                        ? "bg-blue-600 text-white shadow-xs"
                        : "text-slate-600 hover:text-[#0b1630]"
                    }`}
                  >
                    Fixed Peak (720h)
                  </button>
                </div>
              </div>
            </div>
          </div>
        </Card>

        {/* KPI Cards */}
        <div className="grid gap-4 sm:grid-cols-3">
          <KpiCard
            label="Cheapest Option"
            value={formatCurrencyINR(report.cheapestOption.totalMonthly)}
            sublabel={report.cheapestOption.label}
            trend="Best Cost"
            accent="cyan"
            icon={<Trophy className="h-5 w-5" />}
          />
          <KpiCard
            label="Highest Option"
            value={formatCurrencyINR(report.highestOption.totalMonthly)}
            sublabel={report.highestOption.label}
            accent="navy"
            icon={<Server className="h-5 w-5" />}
          />
          <KpiCard
            label="Monthly Savings Spread"
            value={formatCurrencyINR(report.monthlySpread)}
            sublabel={`Fixed month: ${report.monthDays} days (${report.monthHours} hrs)`}
            accent="emerald"
            icon={<TrendingDown className="h-5 w-5" />}
          />
        </div>

        {/* Interactive Option Switcher (5 cards) */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {report.options.map((opt) => {
            const isSelected = opt.key === selectedOption.key;
            const isCheapest = opt.key === report.cheapestOption.key;
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => setSelectedKey(opt.key)}
                className={`rounded-2xl border p-4 text-left transition-all ${
                  isSelected
                    ? "border-blue-600 bg-[#0b1630] text-white shadow-lg"
                    : "border-slate-200 bg-white text-[#0b1630] hover:border-blue-300 hover:shadow-xs"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`text-xs font-semibold ${
                      isSelected ? "text-cyan-300" : "text-slate-500"
                    }`}
                  >
                    {opt.shortLabel}
                  </span>
                  {isCheapest && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        isSelected
                          ? "bg-cyan-400 text-[#060d1f]"
                          : "bg-cyan-50 text-cyan-700 ring-1 ring-cyan-200"
                      }`}
                    >
                      Cheapest
                    </span>
                  )}
                </div>
                <p className="mt-2 font-mono text-lg font-bold">
                  {formatCurrencyINR(opt.totalMonthly)}
                </p>
                <p
                  className={`mt-1 text-[11px] ${
                    isSelected ? "text-slate-300" : "text-slate-500"
                  }`}
                >
                  {opt.details.unitsLabel}
                </p>
              </button>
            );
          })}
        </div>

        {/* Selected Option Detail Spotlight */}
        <Card className="border-l-4 border-l-cyan-500 p-5 sm:p-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Coins className="h-4 w-4 text-cyan-600" />
                <h3 className="text-base font-bold text-[#0b1630]">
                  Selected Option: {selectedOption.label}
                </h3>
                {selectedOption.key === report.cheapestOption.key && (
                  <Badge tone="cyan">Cheapest Monthly Option</Badge>
                )}
              </div>
              <p className="mt-1.5 font-mono text-xs text-slate-600">
                Compute formula: {selectedOption.details.formulaSummary}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl bg-slate-50 px-3.5 py-2.5">
                <p className="text-[10px] font-semibold uppercase text-slate-500">
                  Compute
                </p>
                <p className="mt-0.5 font-mono text-sm font-bold text-[#0b1630]">
                  {formatCurrencyINR(selectedOption.compute)}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 px-3.5 py-2.5">
                <p className="text-[10px] font-semibold uppercase text-slate-500">
                  Storage
                </p>
                <p className="mt-0.5 font-mono text-sm font-bold text-[#0b1630]">
                  {formatCurrencyINR(selectedOption.storage)}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 px-3.5 py-2.5">
                <p className="text-[10px] font-semibold uppercase text-slate-500">
                  Data Transfer
                </p>
                <p className="mt-0.5 font-mono text-sm font-bold text-[#0b1630]">
                  {formatCurrencyINR(selectedOption.dataTransfer)}
                </p>
              </div>
              <div className="rounded-xl bg-[#0b1630] px-3.5 py-2.5 text-white">
                <p className="text-[10px] font-semibold uppercase text-cyan-300">
                  Total / Month
                </p>
                <p className="mt-0.5 font-mono text-sm font-bold">
                  {formatCurrencyINR(selectedOption.totalMonthly)}
                </p>
              </div>
            </div>
          </div>
        </Card>

        {/* Chart Card */}
        <Card className="p-5 sm:p-6">
          <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-bold text-[#0b1630]">
                5-Way Cost Comparison Chart
              </h2>
              <p className="text-xs text-slate-500">
                Compare total monthly costs or inspect Compute, Storage, and
                Data Transfer stacks.
              </p>
            </div>
            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setChartMode("total")}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  chartMode === "total"
                    ? "bg-[#0b1630] text-white shadow-xs"
                    : "text-slate-600 hover:text-[#0b1630]"
                }`}
              >
                Total Cost
              </button>
              <button
                type="button"
                onClick={() => setChartMode("stacked")}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  chartMode === "stacked"
                    ? "bg-[#0b1630] text-white shadow-xs"
                    : "text-slate-600 hover:text-[#0b1630]"
                }`}
              >
                Stacked Breakdown
              </button>
            </div>
          </div>

          <CostComparisonChart
            data={report.options}
            mode={chartMode}
            cheapestKey={report.cheapestOption.key}
          />
        </Card>

        {/* Full Breakdown Table */}
        <Card className="p-5 sm:p-6">
          <h2 className="text-base font-bold text-[#0b1630]">
            Complete Monthly Breakdown (All 5 Options)
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Click any row to inspect its formula above. All amounts use 2
            decimal precision.
          </p>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                  <th className="pb-3 font-medium">Hosting Option</th>
                  <th className="pb-3 font-medium text-right">Compute</th>
                  <th className="pb-3 font-medium text-right">Storage</th>
                  <th className="pb-3 font-medium text-right">Data Transfer</th>
                  <th className="pb-3 font-medium text-right">Total Monthly</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {report.options.map((row) => {
                  const isCheapest = row.key === report.cheapestOption.key;
                  const isSelected = row.key === selectedOption.key;
                  return (
                    <tr
                      key={row.key}
                      onClick={() => setSelectedKey(row.key)}
                      className={`cursor-pointer transition-colors ${
                        isSelected
                          ? "bg-blue-50/70"
                          : "hover:bg-slate-50/80"
                      }`}
                    >
                      <td className="py-3.5 pr-4">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-[#0b1630]">
                            {row.label}
                          </span>
                          {isCheapest && <Badge tone="cyan">Cheapest</Badge>}
                        </div>
                        <p className="mt-0.5 font-mono text-[11px] text-slate-500">
                          {row.details.formulaSummary}
                        </p>
                      </td>
                      <td className="py-3.5 text-right font-mono text-slate-700">
                        {formatCurrencyINR(row.compute)}
                      </td>
                      <td className="py-3.5 text-right font-mono text-slate-700">
                        {formatCurrencyINR(row.storage)}
                      </td>
                      <td className="py-3.5 text-right font-mono text-slate-700">
                        {formatCurrencyINR(row.dataTransfer)}
                      </td>
                      <td className="py-3.5 text-right font-mono text-base font-bold text-[#0b1630]">
                        {formatCurrencyINR(row.totalMonthly)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>

        {/* Documented Pricing Assumptions */}
        <Card className="p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <Info className="h-5 w-5 text-cyan-600" />
            <h2 className="text-base font-bold text-[#0b1630]">
              Documented Pricing Assumptions (Configurable in config.ts)
            </h2>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Exact ABES Cloud rates are loaded verbatim; the assumptions below
            fill details not explicitly stated in the rate card and can be
            changed in <code className="font-mono">src/lib/config.ts</code>.
          </p>

          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {ASSUMPTION_NOTES.map((note) => (
              <div
                key={note.id}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5"
              >
                <div className="flex items-center gap-2">
                  <Badge tone="navy">{note.id}</Badge>
                  <p className="text-xs font-bold text-[#0b1630]">
                    {note.title}
                  </p>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  {note.detail}
                </p>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </AppShell>
  );
}
