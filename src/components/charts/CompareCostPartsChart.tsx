"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatCurrencyINR } from "@/lib/engine/cost";
import type { ScenarioRecord } from "@/lib/supabase/types";

export function CompareCostPartsChart({
  scenarioA,
  scenarioB,
}: {
  scenarioA: ScenarioRecord;
  scenarioB: ScenarioRecord;
}) {
  const cheapA = scenarioA.cost_breakdown?.cheapestOption;
  const cheapB = scenarioB.cost_breakdown?.cheapestOption;

  const data = [
    {
      label: "Compute",
      a: cheapA?.compute ?? 0,
      b: cheapB?.compute ?? 0,
    },
    {
      label: "Storage",
      a: cheapA?.storage ?? 0,
      b: cheapB?.storage ?? 0,
    },
    {
      label: "Data Transfer",
      a: cheapA?.dataTransfer ?? 0,
      b: cheapB?.dataTransfer ?? 0,
    },
    {
      label: "Total Monthly",
      a: cheapA?.totalMonthly ?? 0,
      b: cheapB?.totalMonthly ?? 0,
    },
  ];

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 12, right: 16, left: 6, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fill: "#475569", fontSize: 12 }}
            axisLine={{ stroke: "#cbd5e1" }}
            tickLine={false}
          />
          <YAxis
            tick={{ fill: "#475569", fontSize: 12 }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v) =>
              v >= 1000 ? `₹${Math.round(v / 1000)}k` : `₹${v}`
            }
          />
          <Tooltip
            cursor={{ fill: "rgba(37, 99, 235, 0.06)" }}
            contentStyle={{
              backgroundColor: "#0b1630",
              border: "1px solid #1e335f",
              borderRadius: "12px",
              color: "#f8fafc",
              fontSize: "12px",
            }}
            formatter={(value: number, name: string) => [
              formatCurrencyINR(value),
              name,
            ]}
          />
          <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }} />
          <Bar
            dataKey="a"
            name={scenarioA.scenario_name}
            fill="#2563eb"
            radius={[6, 6, 0, 0]}
            maxBarSize={46}
          />
          <Bar
            dataKey="b"
            name={scenarioB.scenario_name}
            fill="#06b6d4"
            radius={[6, 6, 0, 0]}
            maxBarSize={46}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
