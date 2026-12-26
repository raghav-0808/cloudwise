"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Clock,
  Info,
  PiggyBank,
  Server,
  SlidersHorizontal,
  TrendingDown,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Badge, ButtonLink, Card, KpiCard, PageHeader } from "@/components/ui";
import { ElasticityChart } from "@/components/charts/ElasticityChart";
import { type InfraType } from "@/lib/config";
import { useWorkload } from "@/context/WorkloadContext";
import { formatCurrencyINR } from "@/lib/engine/cost";
import {
  ALL_INFRA_PROFILES,
  simulateElasticity,
} from "@/lib/engine/elasticity";
import { getTrafficTemplate, type WorkloadModel } from "@/lib/workload";

const DEMO_CURVES: { id: string; label: string; values: number[] }[] = [
  {
    id: "active",
    label: "Active Workload",
    values: getTrafficTemplate("college-erp").hourlyRps,
  },
  {
    id: "sudden-spike",
    label: "Sudden Spike",
    values: [
      15, 12, 10, 10, 12, 15, 25, 35,
      45, 50, 260, 280, 190, 90, 55, 240,
      210, 110, 60, 40, 25, 20, 15, 12,
    ],
  },
  {
    id: "first-hour",
    label: "First-Hour Surge",
    values: [
      320, 310, 240, 160, 90, 60, 50, 55,
      65, 80, 95, 90, 75, 70, 80, 85,
      70, 60, 50, 45, 40, 35, 30, 25,
    ],
  },
  {
    id: "high-flat",
    label: "Continuous High",
    values: Array.from({ length: 24 }, () => 320),
  },
  {
    id: "zero",
    label: "Zero Traffic",
    values: Array.from({ length: 24 }, () => 0),
  },
  {
    id: "food-delivery",
    label: "Food Delivery",
    values: getTrafficTemplate("food-delivery").hourlyRps,
  },
];

export default function SimulatorPage() {
  const { validatedWorkload } = useWorkload();
  const [infraType, setInfraType] = useState<InfraType>("small");
  const [selectedCurveId, setSelectedCurveId] = useState<string>("active");
  const [activeCurve, setActiveCurve] = useState<number[]>(
    getTrafficTemplate("college-erp").hourlyRps
  );
  const [activeWorkloadName, setActiveWorkloadName] =
    useState<string>("ABES Campus ERP");
  const [showTraffic, setShowTraffic] = useState<boolean>(true);

  useEffect(() => {
    if (!validatedWorkload) return;
    setActiveCurve(validatedWorkload.trafficCurveRps);
    setActiveWorkloadName(validatedWorkload.applicationName);
  }, [validatedWorkload]);

  const currentCurve = useMemo(() => {
    if (selectedCurveId === "active") return activeCurve;
    return (
      DEMO_CURVES.find((c) => c.id === selectedCurveId)?.values ?? activeCurve
    );
  }, [selectedCurveId, activeCurve]);

  const result = useMemo(
    () => simulateElasticity(currentCurve, infraType),
    [currentCurve, infraType]
  );

  return (
    <AppShell title="Auto Scaling Simulator">
      <div className="space-y-6">
        <PageHeader
          eyebrow="24-Hour Elasticity Engine · Official Parameters"
          title="Auto Scaling Simulator"
          description="Simulates dynamic scaling with 70% target utilisation, minimum 1 instance, and a strict 1-hour scale-up delay against fixed peak provisioning."
          actions={
            <ButtonLink href="/configure" variant="secondary">
              <SlidersHorizontal className="h-4 w-4" />
              Edit Workload
            </ButtonLink>
          }
        />

        {/* Official Parameters Strip */}
        <div className="flex flex-wrap gap-2.5">
          <Badge tone="navy">
            <Activity className="h-3.5 w-3.5" />
            Target Utilisation: {Math.round(result.targetUtilization * 100)}%
          </Badge>
          <Badge tone="blue">
            <Server className="h-3.5 w-3.5" />
            Min Instances: {result.minInstances}
          </Badge>
          <Badge tone="cyan">
            <Clock className="h-3.5 w-3.5" />
            Scale-Up Delay: {result.scaleUpDelayHours} hour
          </Badge>
          <Badge tone="emerald">
            <ArrowUpRight className="h-3.5 w-3.5" />
            Scale-Up Events: {result.scaleUpEvents}
          </Badge>
          <Badge tone="amber">
            <ArrowDownRight className="h-3.5 w-3.5" />
            Scale-Down Events: {result.scaleDownEvents}
          </Badge>
        </div>

        {/* Controls: Infrastructure Type + Demo Curves */}
        <Card className="p-5 sm:p-6">
          <div className="grid gap-5 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Infrastructure Type
              </p>
              <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
                {ALL_INFRA_PROFILES.map((profile) => {
                  const active = infraType === profile.id;
                  return (
                    <button
                      key={profile.id}
                      type="button"
                      onClick={() => setInfraType(profile.id)}
                      className={`rounded-xl border px-3.5 py-2.5 text-left transition-all ${
                        active
                          ? "border-blue-600 bg-[#0b1630] text-white shadow-xs"
                          : "border-slate-200 bg-slate-50 text-[#0b1630] hover:border-blue-300"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold">
                          {profile.shortLabel}
                        </span>
                        <span
                          className={`font-mono text-[11px] font-semibold ${
                            active ? "text-cyan-300" : "text-blue-600"
                          }`}
                        >
                          ₹{profile.hourlyRate}/hr
                        </span>
                      </div>
                      <p
                        className={`mt-0.5 text-[11px] ${
                          active ? "text-slate-300" : "text-slate-500"
                        }`}
                      >
                        {profile.capacityRps} RPS max ({profile.effectiveCapacityRps}{" "}
                        RPS @ 70%)
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-6">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Traffic Curve (Active: {selectedCurveId === "active" ? activeWorkloadName : DEMO_CURVES.find((c) => c.id === selectedCurveId)?.label})
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {DEMO_CURVES.map((curve) => {
                  const active = selectedCurveId === curve.id;
                  return (
                    <button
                      key={curve.id}
                      type="button"
                      onClick={() => setSelectedCurveId(curve.id)}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                        active
                          ? "border-cyan-500 bg-cyan-50 text-cyan-800 ring-1 ring-cyan-400/30"
                          : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      {curve.label}
                    </button>
                  );
                })}
              </div>

              <label className="mt-4 inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-600">
                <input
                  type="checkbox"
                  checked={showTraffic}
                  onChange={(e) => setShowTraffic(e.target.checked)}
                  className="h-4 w-4 accent-indigo-600"
                />
                Show 24-hour Traffic (RPS) line on chart
              </label>
            </div>
          </div>
        </Card>

        {/* KPI Cards */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <KpiCard
            label="Over-Provisioning Waste"
            value={`${result.overProvisioningWastePercent}%`}
            sublabel="Fixed peak vs dynamic capacity"
            accent="blue"
            icon={<TrendingDown className="h-5 w-5" />}
          />
          <KpiCard
            label="Money Saved (Monthly)"
            value={formatCurrencyINR(result.monthlyMoneySaved)}
            sublabel={`${formatCurrencyINR(result.dailyMoneySaved)} saved per day (× 30)`}
            accent="emerald"
            icon={<PiggyBank className="h-5 w-5" />}
          />
          <KpiCard
            label="Total SLA Breach Hours"
            value={`${result.slaBreachHours} hrs`}
            sublabel={
              result.aboveTargetHours > 0
                ? `${result.aboveTargetHours} hr(s) above 70% target`
                : "Available cap vs raw traffic"
            }
            accent={result.slaBreachHours > 0 ? "rose" : "emerald"}
            icon={<AlertTriangle className="h-5 w-5" />}
          />
          <KpiCard
            label="Instance-Hours / Day"
            value={`${result.dynamicInstanceHoursPerDay} vs ${result.fixedInstanceHoursPerDay}`}
            sublabel={`Fixed peak = ${result.fixedPeakInstances} instance(s)`}
            accent="navy"
            icon={<Server className="h-5 w-5" />}
          />
        </div>

        {/* Interactive Chart */}
        <Card className="p-5 sm:p-6">
          <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-bold text-[#0b1630]">
                24-Hour Elasticity Simulation ({result.infra.shortLabel})
              </h2>
              <p className="text-xs text-slate-500">
                Dots on the cyan line mark:{" "}
                <span className="font-semibold text-rose-600">Red = SLA Breach</span>
                {" · "}
                <span className="font-semibold text-emerald-600">
                  Green = Scale-Up requested
                </span>
                {" · "}
                <span className="font-semibold text-amber-600">
                  Amber = Scale-Down
                </span>
              </p>
            </div>
            <Badge tone="slate">
              Fixed {formatCurrencyINR(result.fixedDailyCost)}/day vs Dynamic{" "}
              {formatCurrencyINR(result.dynamicDailyCost)}/day
            </Badge>
          </div>
          <ElasticityChart
            data={result.hourly}
            heightClass="h-96"
            showTraffic={showTraffic}
          />
        </Card>

        {/* Scaling & Scale-Down Policy Card */}
        <Card className="border-l-4 border-l-blue-600 p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <Info className="h-5 w-5 text-blue-600" />
            <h2 className="text-base font-bold text-[#0b1630]">
              Documented Scaling &amp; Scale-Down Policy
            </h2>
          </div>
          <div className="mt-3 grid gap-4 text-xs leading-relaxed text-slate-600 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl bg-slate-50 p-3.5">
              <p className="font-bold text-[#0b1630]">1. Cold Start (Hour 0)</p>
              <p className="mt-1">
                Simulation begins at <strong>1 running instance</strong>. A
                spike at 00:00 therefore experiences the 1-hour boot delay and
                scales up for 01:00.
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3.5">
              <p className="font-bold text-[#0b1630]">
                2. Scale-Up (1-Hour Delay)
              </p>
              <p className="mt-1">
                When <code className="font-mono">required(h) &gt; actual(h)</code>,
                extra instances are requested during hour <em>h</em> and only
                serve traffic starting at hour <em>h + 1</em>.
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3.5">
              <p className="font-bold text-[#0b1630]">
                3. Scale-Down Policy
              </p>
              <p className="mt-1">
                When <code className="font-mono">required(h) &lt; actual(h)</code>,
                excess capacity is released at the end of hour <em>h</em> so
                hour <em>h + 1</em> runs <code className="font-mono">max(1, required(h))</code>.
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3.5">
              <p className="font-bold text-[#0b1630]">4. SLA Breach Rule</p>
              <p className="mt-1">
                Flagged whenever raw traffic exceeds{" "}
                <code className="font-mono">actual × capacity</code> (&gt;100%
                utilization). Load between 70% and 100% is labeled{" "}
                <strong>Above 70%</strong>.
              </p>
            </div>
          </div>
        </Card>

        {/* Full 24-Hour Log Table */}
        <Card className="p-5 sm:p-6">
          <h2 className="text-base font-bold text-[#0b1630]">
            Hourly Simulation Log (All 24 Hours)
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Formula: required = max(1, ceil(RPS ÷ ({result.infra.capacityRps} ×
            0.70 = {result.infra.effectiveCapacityRps})))
          </p>

          <div className="mt-4 max-h-[460px] overflow-auto rounded-xl border border-slate-200">
            <table className="w-full min-w-[820px] text-left text-xs sm:text-sm">
              <thead className="sticky top-0 bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-3.5 py-3 font-medium">Hour</th>
                  <th className="px-3.5 py-3 font-medium text-right">
                    Traffic (RPS)
                  </th>
                  <th className="px-3.5 py-3 font-medium text-right">
                    Required
                  </th>
                  <th className="px-3.5 py-3 font-medium text-right">
                    Actual Avail.
                  </th>
                  <th className="px-3.5 py-3 font-medium text-right">
                    Avail. Cap (RPS)
                  </th>
                  <th className="px-3.5 py-3 font-medium text-right">
                    Util. %
                  </th>
                  <th className="px-3.5 py-3 font-medium">Scaling Event</th>
                  <th className="px-3.5 py-3 font-medium text-center">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {result.hourly.map((row) => (
                  <tr
                    key={row.hour}
                    className={
                      row.slaBreach
                        ? "bg-rose-50/70"
                        : row.aboveTargetUtilization
                        ? "bg-amber-50/40"
                        : "hover:bg-slate-50"
                    }
                  >
                    <td className="px-3.5 py-2.5 font-mono font-semibold text-[#0b1630]">
                      {row.hourLabel}
                    </td>
                    <td className="px-3.5 py-2.5 text-right font-mono text-slate-700">
                      {row.trafficRps}
                    </td>
                    <td className="px-3.5 py-2.5 text-right font-mono font-semibold text-blue-700">
                      {row.requiredInstances}
                    </td>
                    <td className="px-3.5 py-2.5 text-right font-mono font-bold text-cyan-700">
                      {row.actualInstances}
                    </td>
                    <td className="px-3.5 py-2.5 text-right font-mono text-slate-600">
                      {row.availableCapacityRps}
                    </td>
                    <td
                      className={`px-3.5 py-2.5 text-right font-mono ${
                        row.slaBreach
                          ? "font-bold text-rose-600"
                          : "text-slate-700"
                      }`}
                    >
                      {row.utilizationPercent}%
                    </td>
                    <td className="px-3.5 py-2.5 text-xs text-slate-600">
                      {row.event === "scale-up" ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                          <ArrowUpRight className="h-3.5 w-3.5" />
                          {row.eventNote}
                        </span>
                      ) : row.event === "scale-down" ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-amber-700">
                          <ArrowDownRight className="h-3.5 w-3.5" />
                          {row.eventNote}
                        </span>
                      ) : (
                        <span className="text-slate-400">Steady</span>
                      )}
                    </td>
                    <td className="px-3.5 py-2.5 text-center">
                      {row.slaBreach ? (
                        <Badge tone="rose">SLA Breach</Badge>
                      ) : row.aboveTargetUtilization ? (
                        <Badge tone="amber">Above 70%</Badge>
                      ) : (
                        <Badge tone="emerald">Healthy</Badge>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </AppShell>
  );
}
