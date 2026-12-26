"use client";

import { useState } from "react";
import { GitCompareArrows } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import {
  Badge,
  Card,
  PageHeader,
  SampleDataBanner,
} from "@/components/ui";
import { CompareBarChart } from "@/components/charts/CompareBarChart";
import { SAMPLE_SCENARIOS, formatINR } from "@/lib/sample-data";

export default function ComparePage() {
  const [idA, setIdA] = useState(SAMPLE_SCENARIOS[0].id);
  const [idB, setIdB] = useState(SAMPLE_SCENARIOS[1].id);

  const scenarioA =
    SAMPLE_SCENARIOS.find((s) => s.id === idA) ?? SAMPLE_SCENARIOS[0];
  const scenarioB =
    SAMPLE_SCENARIOS.find((s) => s.id === idB) ?? SAMPLE_SCENARIOS[1];

  const lowestA = scenarioA.costs.reduce((m, c) =>
    c.totalMonthly < m.totalMonthly ? c : m
  );
  const lowestB = scenarioB.costs.reduce((m, c) =>
    c.totalMonthly < m.totalMonthly ? c : m
  );
  const costDelta = lowestB.totalMonthly - lowestA.totalMonthly;

  const diffRows = [
    {
      label: "Recommended Service",
      a: scenarioA.recommendation.serviceModel,
      b: scenarioB.recommendation.serviceModel,
    },
    {
      label: "Recommended Deployment",
      a: scenarioA.recommendation.deploymentModel,
      b: scenarioB.recommendation.deploymentModel,
    },
    {
      label: "Users",
      a: scenarioA.input.users.toLocaleString("en-IN"),
      b: scenarioB.input.users.toLocaleString("en-IN"),
    },
    {
      label: "Storage",
      a: `${scenarioA.input.storageGb} GB`,
      b: `${scenarioB.input.storageGb} GB`,
    },
    {
      label: "Data Transfer Out",
      a: `${scenarioA.input.egressGb} GB`,
      b: `${scenarioB.input.egressGb} GB`,
    },
    {
      label: "OS-Level Control",
      a: scenarioA.input.osControlRequired ? "Required" : "Not Needed",
      b: scenarioB.input.osControlRequired ? "Required" : "Not Needed",
    },
    {
      label: "Data On Campus",
      a: scenarioA.input.dataOnCampus ? "Yes" : "No",
      b: scenarioB.input.dataOnCampus ? "Yes" : "No",
    },
    {
      label: "Over-Provisioning Waste",
      a: `${scenarioA.elasticity.wastePercent}%`,
      b: `${scenarioB.elasticity.wastePercent}%`,
    },
    {
      label: "Elastic Money Saved / mo",
      a: formatINR(scenarioA.elasticity.moneySavedMonthly),
      b: formatINR(scenarioB.elasticity.moneySavedMonthly),
    },
    {
      label: "SLA Breach Hours",
      a: `${scenarioA.elasticity.slaBreachHours} hrs`,
      b: `${scenarioB.elasticity.slaBreachHours} hrs`,
    },
  ];

  return (
    <AppShell title="Scenario Comparison">
      <div className="space-y-6">
        <PageHeader
          eyebrow="Side-by-Side Analysis"
          title="Scenario Comparison"
          description="Pick any two saved scenarios to compare costs, elasticity metrics, and architectural recommendations side by side."
        />

        <SampleDataBanner />

        {/* Selectors */}
        <Card className="p-5 sm:p-6">
          <div className="grid items-end gap-4 md:grid-cols-11">
            <label className="block md:col-span-5">
              <span className="text-xs font-semibold uppercase tracking-wide text-blue-600">
                Scenario A
              </span>
              <select
                value={idA}
                onChange={(e) => setIdA(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-[#0b1630] outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
              >
                {SAMPLE_SCENARIOS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.recommendation.deploymentModel}{" "}
                    {s.recommendation.serviceModel})
                  </option>
                ))}
              </select>
            </label>

            <div className="hidden items-center justify-center pb-2.5 md:col-span-1 md:flex">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-500">
                <GitCompareArrows className="h-4 w-4" />
              </div>
            </div>

            <label className="block md:col-span-5">
              <span className="text-xs font-semibold uppercase tracking-wide text-cyan-600">
                Scenario B
              </span>
              <select
                value={idB}
                onChange={(e) => setIdB(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-[#0b1630] outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20"
              >
                {SAMPLE_SCENARIOS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.recommendation.deploymentModel}{" "}
                    {s.recommendation.serviceModel})
                  </option>
                ))}
              </select>
            </label>
          </div>
        </Card>

        {/* Summary Highlight Cards */}
        <div className="grid gap-4 md:grid-cols-3">
          <Card className="border-l-4 border-l-blue-600 p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-blue-600">
              Scenario A · Lowest Plan
            </p>
            <p className="mt-1 text-sm font-bold text-[#0b1630]">
              {scenarioA.name}
            </p>
            <p className="mt-2 font-mono text-2xl font-bold text-[#0b1630]">
              {formatINR(lowestA.totalMonthly)}
            </p>
            <p className="mt-0.5 text-xs text-slate-500">{lowestA.label} / mo</p>
          </Card>

          <Card className="border-l-4 border-l-cyan-500 p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-cyan-600">
              Scenario B · Lowest Plan
            </p>
            <p className="mt-1 text-sm font-bold text-[#0b1630]">
              {scenarioB.name}
            </p>
            <p className="mt-2 font-mono text-2xl font-bold text-[#0b1630]">
              {formatINR(lowestB.totalMonthly)}
            </p>
            <p className="mt-0.5 text-xs text-slate-500">{lowestB.label} / mo</p>
          </Card>

          <Card className="bg-[#0b1630] p-5 text-white">
            <p className="text-xs font-semibold uppercase tracking-wide text-cyan-300">
              Lowest-Cost Delta (B − A)
            </p>
            <p className="mt-2 font-mono text-2xl font-bold">
              {costDelta >= 0 ? "+" : ""}
              {formatINR(costDelta)}
            </p>
            <p className="mt-1 text-xs text-slate-300">
              {costDelta === 0
                ? "Identical lowest monthly sample cost."
                : costDelta > 0
                ? "Scenario B costs more per month (sample)."
                : "Scenario B costs less per month (sample)."}
            </p>
          </Card>
        </div>

        {/* Grouped Cost Chart */}
        <Card className="p-5 sm:p-6">
          <div className="mb-4">
            <h2 className="text-base font-bold text-[#0b1630]">
              Monthly Cost Models: Scenario A vs Scenario B
            </h2>
            <p className="text-xs text-slate-500">
              Grouped sample totals across all 5 pricing options.
            </p>
          </div>
          <CompareBarChart scenarioA={scenarioA} scenarioB={scenarioB} />
        </Card>

        {/* Side-by-side table */}
        <Card className="p-5 sm:p-6">
          <h2 className="text-base font-bold text-[#0b1630]">
            Attribute Comparison
          </h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                  <th className="pb-3 font-medium">Metric</th>
                  <th className="pb-3 font-medium">
                    <Badge tone="blue">{scenarioA.name}</Badge>
                  </th>
                  <th className="pb-3 font-medium">
                    <Badge tone="cyan">{scenarioB.name}</Badge>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {diffRows.map((row) => (
                  <tr key={row.label} className="hover:bg-slate-50">
                    <td className="py-3 font-medium text-slate-600">
                      {row.label}
                    </td>
                    <td className="py-3 font-mono font-semibold text-[#0b1630]">
                      {row.a}
                    </td>
                    <td className="py-3 font-mono font-semibold text-[#0b1630]">
                      {row.b}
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
