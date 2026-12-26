"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export function MiniTrafficChart({
  values,
  heightClass = "h-56",
  unitLabel = "RPS",
}: {
  values: number[];
  heightClass?: string;
  unitLabel?: string;
}) {
  const data = values.map((traffic, hour) => ({
    hour: `${hour.toString().padStart(2, "0")}:00`,
    traffic,
  }));

  return (
    <div className={`${heightClass} w-full`}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={data}
          margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
        >
          <defs>
            <linearGradient id="trafficFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#2563eb" stopOpacity={0.32} />
              <stop offset="95%" stopColor="#06b6d4" stopOpacity={0.03} />
            </linearGradient>
          </defs>
          <CartesianGrid
            strokeDasharray="3 3"
            stroke="#e2e8f0"
            vertical={false}
          />
          <XAxis
            dataKey="hour"
            tick={{ fill: "#64748b", fontSize: 11 }}
            axisLine={{ stroke: "#cbd5e1" }}
            tickLine={false}
            interval={3}
          />
          <YAxis
            tick={{ fill: "#64748b", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            width={44}
            label={{
              value: unitLabel,
              angle: -90,
              position: "insideLeft",
              style: { fill: "#64748b", fontSize: 10 },
            }}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "#0b1630",
              border: "1px solid #1e335f",
              borderRadius: "10px",
              color: "#f8fafc",
              fontSize: "12px",
            }}
            formatter={(v: number) => [`${v} ${unitLabel}`, "Traffic"]}
          />
          <Area
            type="monotone"
            dataKey="traffic"
            stroke="#2563eb"
            strokeWidth={2.5}
            fill="url(#trafficFill)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
