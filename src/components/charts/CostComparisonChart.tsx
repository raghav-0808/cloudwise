"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export interface CostChartRow {
  key: string;
  shortLabel: string;
  compute: number;
  storage: number;
  dataTransfer: number;
  managementOrOps?: number;
  totalMonthly: number;
}

const BAR_COLORS: Record<string, string> = {
  onDemandIaas: "#2563eb",
  reservedIaas: "#06b6d4",
  paas: "#0b1630",
  saas: "#3b82f6",
  onPremise: "#64748b",
};

function formatTooltipINR(value: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function CostComparisonChart({
  data,
  mode = "total",
  cheapestKey,
}: {
  data: Array<
    Omit<CostChartRow, "dataTransfer"> & {
      dataTransfer?: number;
      egress?: number;
    }
  >;
  mode?: "total" | "stacked";
  cheapestKey?: string;
}) {
  const normalized: CostChartRow[] = data.map((item) => ({
    key: item.key,
    shortLabel: item.shortLabel,
    compute: item.compute,
    storage: item.storage,
    dataTransfer: item.dataTransfer ?? item.egress ?? 0,
    managementOrOps: item.managementOrOps,
    totalMonthly: item.totalMonthly,
  }));

  const hasOps = normalized.some((row) => (row.managementOrOps ?? 0) > 0);

  return (
    <div className="h-80 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={normalized}
          margin={{ top: 12, right: 16, left: 6, bottom: 4 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
          <XAxis
            dataKey="shortLabel"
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
            itemStyle={{ color: "#e2e8f0" }}
            formatter={(value: number, name: string) => [
              formatTooltipINR(value),
              name,
            ]}
          />
          {mode === "total" ? (
            <Bar
              dataKey="totalMonthly"
              name="Total Monthly Cost"
              radius={[8, 8, 0, 0]}
              maxBarSize={68}
            >
              {normalized.map((entry) => (
                <Cell
                  key={entry.key}
                  fill={
                    cheapestKey && entry.key === cheapestKey
                      ? "#06b6d4"
                      : BAR_COLORS[entry.key] ?? "#2563eb"
                  }
                />
              ))}
            </Bar>
          ) : (
            <>
              <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }} />
              <Bar
                dataKey="compute"
                name="Compute"
                stackId="a"
                fill="#0b1630"
                maxBarSize={68}
              />
              <Bar
                dataKey="storage"
                name="Storage"
                stackId="a"
                fill="#2563eb"
                maxBarSize={68}
              />
              <Bar
                dataKey="dataTransfer"
                name="Data Transfer"
                stackId="a"
                fill="#06b6d4"
                radius={hasOps ? undefined : [8, 8, 0, 0]}
                maxBarSize={68}
              />
              {hasOps && (
                <Bar
                  dataKey="managementOrOps"
                  name="Ops / Mgmt"
                  stackId="a"
                  fill="#94a3b8"
                  radius={[8, 8, 0, 0]}
                  maxBarSize={68}
                />
              )}
            </>
          )}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
