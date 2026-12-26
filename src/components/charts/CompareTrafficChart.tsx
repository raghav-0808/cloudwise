"use client";

import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { ScenarioRecord } from "@/lib/supabase/types";

export function CompareTrafficChart({
  scenarioA,
  scenarioB,
}: {
  scenarioA: ScenarioRecord;
  scenarioB: ScenarioRecord;
}) {
  const curveA = scenarioA.workload_configuration?.trafficCurveRps ?? [];
  const curveB = scenarioB.workload_configuration?.trafficCurveRps ?? [];

  const data = Array.from({ length: 24 }, (_, hour) => ({
    hourLabel: `${hour.toString().padStart(2, "0")}:00`,
    a: curveA[hour] ?? 0,
    b: curveB[hour] ?? 0,
  }));

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 12, right: 16, left: 0, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
          <XAxis
            dataKey="hourLabel"
            tick={{ fill: "#475569", fontSize: 11 }}
            axisLine={{ stroke: "#cbd5e1" }}
            tickLine={false}
            interval={2}
          />
          <YAxis
            tick={{ fill: "#475569", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            label={{
              value: "RPS",
              angle: -90,
              position: "insideLeft",
              style: { fill: "#64748b", fontSize: 11 },
            }}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "#0b1630",
              border: "1px solid #1e335f",
              borderRadius: "12px",
              color: "#f8fafc",
              fontSize: "12px",
            }}
            formatter={(value: number, name: string) => [`${value} RPS`, name]}
          />
          <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }} />
          <Line
            type="monotone"
            dataKey="a"
            name={scenarioA.scenario_name}
            stroke="#2563eb"
            strokeWidth={2.5}
            dot={false}
          />
          <Line
            type="monotone"
            dataKey="b"
            name={scenarioB.scenario_name}
            stroke="#06b6d4"
            strokeWidth={2.5}
            strokeDasharray="6 3"
            dot={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
