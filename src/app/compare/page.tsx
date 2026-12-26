"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Check,
  Copy,
  Database,
  ExternalLink,
  GitCompareArrows,
  Save,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Badge, ButtonLink, Card, PageHeader } from "@/components/ui";
import { CompareBarChart } from "@/components/charts/CompareBarChart";
import { CompareCostPartsChart } from "@/components/charts/CompareCostPartsChart";
import { CompareTrafficChart } from "@/components/charts/CompareTrafficChart";
import { formatCurrencyINR } from "@/lib/engine/cost";
import type { ScenarioRecord } from "@/lib/supabase/types";

function formatNumberDiff(a: number, b: number, unit = ""): string {
  const diff = Math.round((b - a) * 100) / 100;
  if (diff === 0) return `0${unit}`;
  const sign = diff > 0 ? "+" : "";
  return `${sign}${diff.toLocaleString("en-IN")}${unit}`;
}

function formatMoneyDiff(a: number, b: number): string {
  const diff = Math.round((b - a) * 100) / 100;
  if (diff === 0) return formatCurrencyINR(0);
  return `${diff > 0 ? "+" : ""}${formatCurrencyINR(diff)}`;
}

export default function ComparePage() {
  const [scenarios, setScenarios] = useState<ScenarioRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [idA, setIdA] = useState("");
  const [idB, setIdB] = useState("");
  const [copiedCompare, setCopiedCompare] = useState(false);

  const fetchScenarios = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/scenarios", { cache: "no-store" });
      const data = (await response.json()) as {
        scenarios?: ScenarioRecord[];
        error?: string;
      };
      if (!response.ok) {
        setError(data.error ?? "Failed to load scenarios from Supabase.");
        setScenarios([]);
        return;
      }
      const list = Array.isArray(data.scenarios) ? data.scenarios : [];
      setScenarios(list);
      if (list.length >= 1) {
        const params = new URLSearchParams(window.location.search);
        const paramA = params.get("a");
        const paramB = params.get("b");
        const initialA =
          paramA && list.some((s) => s.id === paramA) ? paramA : list[0].id;
        setIdA(initialA);
        const initialB =
          paramB && list.some((s) => s.id === paramB)
            ? paramB
            : list.find((s) => s.id !== initialA)?.id ?? list[0].id;
        setIdB(initialB);
      }
    } catch {
      setError("Network error while loading saved scenarios.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchScenarios();
  }, [fetchScenarios]);

  const handleCopyComparisonLink = async () => {
    try {
      const url = `${window.location.origin}/compare?a=${encodeURIComponent(
        idA
      )}&b=${encodeURIComponent(idB)}`;
      await navigator.clipboard.writeText(url);
      setCopiedCompare(true);
      setTimeout(() => setCopiedCompare(false), 2000);
    } catch {
      setError("Could not copy comparison link automatically.");
    }
  };

  const scenarioA = scenarios.find((s) => s.id === idA) ?? scenarios[0];
  const scenarioB =
    scenarios.find((s) => s.id === idB) ?? scenarios[1] ?? scenarios[0];

  const cheapA = scenarioA?.cost_breakdown?.cheapestOption;
  const cheapB = scenarioB?.cost_breakdown?.cheapestOption;
  const costDelta = (cheapB?.totalMonthly ?? 0) - (cheapA?.totalMonthly ?? 0);

  return (
    <AppShell title="Scenario Comparison">
      <div className="space-y-6">
        <PageHeader
          eyebrow="Supabase PostgreSQL · Side-by-Side Analysis"
          title="Scenario Comparison"
          description="Select any two saved Supabase scenarios to compare users, traffic patterns, storage, models, costs, instances, savings, and SLA breach hours."
          actions={
            <div className="flex flex-wrap gap-2">
              {scenarios.length >= 2 && idA && idB && (
                <button
                  type="button"
                  onClick={() => void handleCopyComparisonLink()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-200 bg-cyan-50 px-3.5 py-2.5 text-xs font-semibold text-cyan-800 hover:bg-cyan-100 sm:text-sm"
                >
                  {copiedCompare ? (
                    <>
                      <Check className="h-4 w-4 text-emerald-600" />
                      Copied Link!
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" />
                      Copy Link
                    </>
                  )}
                </button>
              )}
              <ButtonLink href="/scenarios" variant="secondary">
                <Save className="h-4 w-4" />
                Manage Scenarios
              </ButtonLink>
            </div>
          }
        />

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <span>{error}</span>
          </div>
        )}

        {loading && (
          <div className="space-y-4">
            <Card className="h-28 animate-pulse bg-slate-100/80 p-6">
              <div className="h-4 w-48 rounded bg-slate-200" />
            </Card>
            <Card className="h-72 animate-pulse bg-slate-100/80 p-6">
              <div className="h-4 w-64 rounded bg-slate-200" />
            </Card>
          </div>
        )}

        {!loading && !error && scenarios.length < 2 && (
          <Card className="mx-auto max-w-2xl p-8 text-center sm:p-10">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0b1630] text-cyan-300">
              <Database className="h-6 w-6" />
            </div>
            <h2 className="mt-4 text-lg font-bold text-[#0b1630]">
              {scenarios.length === 0
                ? "No Saved Scenarios to Compare"
                : "Save One More Scenario to Compare"}
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
              You currently have {scenarios.length} saved scenario
              {scenarios.length === 1 ? "" : "s"} in Supabase PostgreSQL. Save
              at least two scenarios to unlock side-by-side comparison.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <ButtonLink href="/scenarios" variant="primary">
                <Save className="h-4 w-4" />
                Go to Saved Scenarios
              </ButtonLink>
              <ButtonLink href="/configure" variant="secondary">
                Configure Workload
              </ButtonLink>
            </div>
          </Card>
        )}

        {!loading && scenarios.length >= 2 && scenarioA && scenarioB && (
          <>
            {/* Selectors */}
            <Card className="p-5 sm:p-6">
              <div className="grid items-end gap-4 md:grid-cols-11">
                <div className="md:col-span-5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wide text-blue-600">
                      Scenario A
                    </span>
                    <Link
                      href={`/scenario/${scenarioA.id}`}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 hover:underline"
                    >
                      Open snapshot
                      <ExternalLink className="h-3 w-3" />
                    </Link>
                  </div>
                  <select
                    value={idA}
                    onChange={(e) => setIdA(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-[#0b1630] outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                  >
                    {scenarios.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.scenario_name} (
                        {s.recommendation_result?.deployment?.model}{" "}
                        {s.recommendation_result?.service?.model})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="hidden items-center justify-center pb-2.5 md:col-span-1 md:flex">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-500">
                    <GitCompareArrows className="h-4 w-4" />
                  </div>
                </div>

                <div className="md:col-span-5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wide text-cyan-600">
                      Scenario B
                    </span>
                    <Link
                      href={`/scenario/${scenarioB.id}`}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-cyan-700 hover:underline"
                    >
                      Open snapshot
                      <ExternalLink className="h-3 w-3" />
                    </Link>
                  </div>
                  <select
                    value={idB}
                    onChange={(e) => setIdB(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-[#0b1630] outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20"
                  >
                    {scenarios.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.scenario_name} (
                        {s.recommendation_result?.deployment?.model}{" "}
                        {s.recommendation_result?.service?.model})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </Card>

            {/* Summary Cards */}
            <div className="grid gap-4 md:grid-cols-3">
              <Card className="border-l-4 border-l-blue-600 p-5">
                <p className="text-xs font-semibold uppercase tracking-wide text-blue-600">
                  Scenario A · Cheapest Option
                </p>
                <p className="mt-1 truncate text-sm font-bold text-[#0b1630]">
                  {scenarioA.scenario_name}
                </p>
                <p className="mt-2 font-mono text-2xl font-bold text-[#0b1630]">
                  {formatCurrencyINR(cheapA?.totalMonthly ?? 0)}
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  {cheapA?.label ?? "N/A"}
                </p>
              </Card>

              <Card className="border-l-4 border-l-cyan-500 p-5">
                <p className="text-xs font-semibold uppercase tracking-wide text-cyan-600">
                  Scenario B · Cheapest Option
                </p>
                <p className="mt-1 truncate text-sm font-bold text-[#0b1630]">
                  {scenarioB.scenario_name}
                </p>
                <p className="mt-2 font-mono text-2xl font-bold text-[#0b1630]">
                  {formatCurrencyINR(cheapB?.totalMonthly ?? 0)}
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  {cheapB?.label ?? "N/A"}
                </p>
              </Card>

              <Card className="bg-[#0b1630] p-5 text-white">
                <p className="text-xs font-semibold uppercase tracking-wide text-cyan-300">
                  Monthly Cost Delta (B − A)
                </p>
                <p className="mt-2 font-mono text-2xl font-bold">
                  {costDelta >= 0 ? "+" : ""}
                  {formatCurrencyINR(costDelta)}
                </p>
                <p className="mt-1 text-xs text-slate-300">
                  {costDelta === 0
                    ? "Identical cheapest monthly cost."
                    : costDelta > 0
                    ? "Scenario B costs more per month."
                    : "Scenario B costs less per month."}
                </p>
              </Card>
            </div>

            {/* Charts Grid */}
            <div className="grid gap-6 xl:grid-cols-2">
              <Card className="p-5 sm:p-6">
                <div className="mb-4">
                  <h2 className="text-base font-bold text-[#0b1630]">
                    Cheapest Plan Cost Breakdown
                  </h2>
                  <p className="text-xs text-slate-500">
                    Compute, Storage, Data Transfer, and Total Monthly comparison.
                  </p>
                </div>
                <CompareCostPartsChart
                  scenarioA={scenarioA}
                  scenarioB={scenarioB}
                />
              </Card>

              <Card className="p-5 sm:p-6">
                <div className="mb-4">
                  <h2 className="text-base font-bold text-[#0b1630]">
                    24-Hour Traffic Pattern Overlay
                  </h2>
                  <p className="text-xs text-slate-500">
                    Hourly RPS demand across all 24 hours.
                  </p>
                </div>
                <CompareTrafficChart
                  scenarioA={scenarioA}
                  scenarioB={scenarioB}
                />
              </Card>
            </div>

            {/* Full 5-Model Cost Chart */}
            <Card className="p-5 sm:p-6">
              <div className="mb-4">
                <h2 className="text-base font-bold text-[#0b1630]">
                  All 5 Monthly Cost Models: Scenario A vs Scenario B
                </h2>
                <p className="text-xs text-slate-500">
                  Grouped ABES Cloud totals across On-Demand, Reserved, PaaS,
                  SaaS, and On-Premise.
                </p>
              </div>
              <CompareBarChart scenarioA={scenarioA} scenarioB={scenarioB} />
            </Card>

            {/* Complete Comparison Table (all 12 required items) */}
            <Card className="p-5 sm:p-6">
              <h2 className="text-base font-bold text-[#0b1630]">
                Complete Metric Comparison
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Side-by-side comparison of inputs, recommendations, costs, and
                elasticity metrics with Delta (B − A).
              </p>

              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[680px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                      <th className="pb-3 font-medium">Metric</th>
                      <th className="pb-3 font-medium">
                        <Badge tone="blue">{scenarioA.scenario_name}</Badge>
                      </th>
                      <th className="pb-3 font-medium">
                        <Badge tone="cyan">{scenarioB.scenario_name}</Badge>
                      </th>
                      <th className="pb-3 font-medium text-right">
                        Delta (B − A)
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {[
                      {
                        label: "Number of Users",
                        a: (
                          scenarioA.workload_configuration?.users ?? 0
                        ).toLocaleString("en-IN"),
                        b: (
                          scenarioB.workload_configuration?.users ?? 0
                        ).toLocaleString("en-IN"),
                        delta: formatNumberDiff(
                          scenarioA.workload_configuration?.users ?? 0,
                          scenarioB.workload_configuration?.users ?? 0
                        ),
                      },
                      {
                        label: "Traffic Pattern",
                        a: `${
                          scenarioA.recommendation_result?.traffic?.pattern ??
                          "N/A"
                        } (Peak ${
                          scenarioA.recommendation_result?.traffic?.peakRps ?? 0
                        } RPS)`,
                        b: `${
                          scenarioB.recommendation_result?.traffic?.pattern ??
                          "N/A"
                        } (Peak ${
                          scenarioB.recommendation_result?.traffic?.peakRps ?? 0
                        } RPS)`,
                        delta: formatNumberDiff(
                          scenarioA.recommendation_result?.traffic?.peakRps ??
                            0,
                          scenarioB.recommendation_result?.traffic?.peakRps ??
                            0,
                          " RPS"
                        ),
                      },
                      {
                        label: "Storage Requirement",
                        a: `${
                          scenarioA.workload_configuration?.storageGb ?? 0
                        } GB`,
                        b: `${
                          scenarioB.workload_configuration?.storageGb ?? 0
                        } GB`,
                        delta: formatNumberDiff(
                          scenarioA.workload_configuration?.storageGb ?? 0,
                          scenarioB.workload_configuration?.storageGb ?? 0,
                          " GB"
                        ),
                      },
                      {
                        label: "Service Model",
                        a:
                          scenarioA.recommendation_result?.service?.model ??
                          "N/A",
                        b:
                          scenarioB.recommendation_result?.service?.model ??
                          "N/A",
                        delta:
                          scenarioA.recommendation_result?.service?.model ===
                          scenarioB.recommendation_result?.service?.model
                            ? "Same"
                            : "Changed",
                      },
                      {
                        label: "Deployment Model",
                        a:
                          scenarioA.recommendation_result?.deployment?.model ??
                          "N/A",
                        b:
                          scenarioB.recommendation_result?.deployment?.model ??
                          "N/A",
                        delta:
                          scenarioA.recommendation_result?.deployment?.model ===
                          scenarioB.recommendation_result?.deployment?.model
                            ? "Same"
                            : "Changed",
                      },
                      {
                        label: "Monthly Cost (Cheapest)",
                        a: formatCurrencyINR(cheapA?.totalMonthly ?? 0),
                        b: formatCurrencyINR(cheapB?.totalMonthly ?? 0),
                        delta: formatMoneyDiff(
                          cheapA?.totalMonthly ?? 0,
                          cheapB?.totalMonthly ?? 0
                        ),
                      },
                      {
                        label: "Compute Cost",
                        a: formatCurrencyINR(cheapA?.compute ?? 0),
                        b: formatCurrencyINR(cheapB?.compute ?? 0),
                        delta: formatMoneyDiff(
                          cheapA?.compute ?? 0,
                          cheapB?.compute ?? 0
                        ),
                      },
                      {
                        label: "Storage Cost",
                        a: formatCurrencyINR(cheapA?.storage ?? 0),
                        b: formatCurrencyINR(cheapB?.storage ?? 0),
                        delta: formatMoneyDiff(
                          cheapA?.storage ?? 0,
                          cheapB?.storage ?? 0
                        ),
                      },
                      {
                        label: "Transfer Cost (Egress)",
                        a: formatCurrencyINR(cheapA?.dataTransfer ?? 0),
                        b: formatCurrencyINR(cheapB?.dataTransfer ?? 0),
                        delta: formatMoneyDiff(
                          cheapA?.dataTransfer ?? 0,
                          cheapB?.dataTransfer ?? 0
                        ),
                      },
                      {
                        label: "Required Peak Instances",
                        a: `${
                          scenarioA.elasticity_result?.fixedPeakInstances ?? 0
                        } (${
                          scenarioA.elasticity_result
                            ?.dynamicInstanceHoursPerDay ?? 0
                        } inst-hrs/day)`,
                        b: `${
                          scenarioB.elasticity_result?.fixedPeakInstances ?? 0
                        } (${
                          scenarioB.elasticity_result
                            ?.dynamicInstanceHoursPerDay ?? 0
                        } inst-hrs/day)`,
                        delta: formatNumberDiff(
                          scenarioA.elasticity_result?.fixedPeakInstances ?? 0,
                          scenarioB.elasticity_result?.fixedPeakInstances ?? 0,
                          " inst"
                        ),
                      },
                      {
                        label: "Money Saved (Scaling / mo)",
                        a: `${formatCurrencyINR(
                          scenarioA.elasticity_result?.monthlyMoneySaved ?? 0
                        )} (${
                          scenarioA.elasticity_result
                            ?.overProvisioningWastePercent ?? 0
                        }% waste)`,
                        b: `${formatCurrencyINR(
                          scenarioB.elasticity_result?.monthlyMoneySaved ?? 0
                        )} (${
                          scenarioB.elasticity_result
                            ?.overProvisioningWastePercent ?? 0
                        }% waste)`,
                        delta: formatMoneyDiff(
                          scenarioA.elasticity_result?.monthlyMoneySaved ?? 0,
                          scenarioB.elasticity_result?.monthlyMoneySaved ?? 0
                        ),
                      },
                      {
                        label: "SLA Breach Hours",
                        a: `${
                          scenarioA.elasticity_result?.slaBreachHours ?? 0
                        } hrs`,
                        b: `${
                          scenarioB.elasticity_result?.slaBreachHours ?? 0
                        } hrs`,
                        delta: formatNumberDiff(
                          scenarioA.elasticity_result?.slaBreachHours ?? 0,
                          scenarioB.elasticity_result?.slaBreachHours ?? 0,
                          " hrs"
                        ),
                      },
                    ].map((row) => (
                      <tr key={row.label} className="hover:bg-slate-50">
                        <td className="py-3 font-medium text-slate-600">
                          {row.label}
                        </td>
                        <td className="py-3 font-mono text-xs font-semibold text-[#0b1630] sm:text-sm">
                          {row.a}
                        </td>
                        <td className="py-3 font-mono text-xs font-semibold text-[#0b1630] sm:text-sm">
                          {row.b}
                        </td>
                        <td className="py-3 text-right font-mono text-xs font-semibold text-slate-600">
                          {row.delta}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </>
        )}
      </div>
    </AppShell>
  );
}
