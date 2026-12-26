"use client";

import {
  Area,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export interface ElasticityChartRow {
  hourLabel: string;
  trafficRps?: number;
  traffic?: number;
  requiredInstances: number;
  actualInstances?: number;
  dynamicInstances?: number;
  fixedPeakInstances: number;
  availableCapacityRps?: number;
  utilizationPercent: number;
  slaBreach: boolean;
  event?: "scale-up" | "scale-down" | "steady";
  eventNote?: string;
}

function CustomTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload: ElasticityChartRow & { _traffic: number; _actual: number } }>;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const row = payload[0].payload;

  return (
    <div className="min-w-[215px] rounded-xl border border-[#1e335f] bg-[#0b1630] p-3 text-xs text-slate-100 shadow-xl">
      <div className="flex items-center justify-between border-b border-white/10 pb-1.5">
        <span className="font-mono font-bold text-white">{row.hourLabel}</span>
        {row.slaBreach ? (
          <span className="rounded bg-rose-500/25 px-1.5 py-0.5 text-[10px] font-bold text-rose-300">
            SLA BREACH
          </span>
        ) : (
          <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300">
            Healthy
          </span>
        )}
      </div>

      <div className="mt-2 space-y-1 font-mono text-[11px]">
        <div className="flex justify-between gap-4">
          <span className="text-slate-400">Traffic:</span>
          <span className="text-indigo-300">{row._traffic} RPS</span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-slate-400">Required (70%):</span>
          <span className="text-blue-300">{row.requiredInstances} inst</span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-slate-400">Actual Running:</span>
          <span className="text-cyan-300">{row._actual} inst</span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-slate-400">Fixed Peak:</span>
          <span className="text-slate-300">{row.fixedPeakInstances} inst</span>
        </div>
        {row.availableCapacityRps !== undefined && (
          <div className="flex justify-between gap-4">
            <span className="text-slate-400">Available Cap:</span>
            <span>{row.availableCapacityRps} RPS</span>
          </div>
        )}
        <div className="flex justify-between gap-4">
          <span className="text-slate-400">Utilization:</span>
          <span className={row.utilizationPercent > 100 ? "text-rose-300" : ""}>
            {row.utilizationPercent}%
          </span>
        </div>
      </div>

      {row.eventNote && (
        <p className="mt-2 border-t border-white/10 pt-1.5 text-[10px] text-cyan-200/90">
          {row.event === "scale-up"
            ? "▲ Scale-Up: "
            : row.event === "scale-down"
            ? "▼ Scale-Down: "
            : "• "}
          {row.eventNote}
        </p>
      )}
    </div>
  );
}

export function ElasticityChart({
  data,
  heightClass = "h-80",
  showTraffic = true,
}: {
  data: ElasticityChartRow[];
  heightClass?: string;
  showTraffic?: boolean;
}) {
  const normalized = data.map((row) => ({
    ...row,
    _traffic: row.trafficRps ?? row.traffic ?? 0,
    _actual: row.actualInstances ?? row.dynamicInstances ?? 1,
  }));

  return (
    <div className={`${heightClass} w-full`}>
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart
          data={normalized}
          margin={{ top: 12, right: showTraffic ? 14 : 16, left: 0, bottom: 4 }}
        >
          <defs>
            <linearGradient id="dynamicGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.32} />
              <stop offset="95%" stopColor="#06b6d4" stopOpacity={0.03} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
          <XAxis
            dataKey="hourLabel"
            tick={{ fill: "#475569", fontSize: 11 }}
            axisLine={{ stroke: "#cbd5e1" }}
            tickLine={false}
            interval={2}
          />
          <YAxis
            yAxisId="left"
            tick={{ fill: "#475569", fontSize: 12 }}
            axisLine={false}
            tickLine={false}
            allowDecimals={false}
            label={{
              value: "Instances",
              angle: -90,
              position: "insideLeft",
              style: { fill: "#64748b", fontSize: 11 },
            }}
          />
          {showTraffic && (
            <YAxis
              yAxisId="right"
              orientation="right"
              tick={{ fill: "#6366f1", fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              label={{
                value: "RPS",
                angle: 90,
                position: "insideRight",
                style: { fill: "#6366f1", fontSize: 11 },
              }}
            />
          )}
          <Tooltip content={<CustomTooltip />} />
          <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }} />

          {showTraffic && (
            <Line
              yAxisId="right"
              type="monotone"
              dataKey="_traffic"
              name="Traffic (RPS)"
              stroke="#6366f1"
              strokeWidth={1.8}
              strokeOpacity={0.75}
              dot={false}
            />
          )}

          <Line
            yAxisId="left"
            type="stepAfter"
            dataKey="fixedPeakInstances"
            name="Fixed Peak Provisioning"
            stroke="#94a3b8"
            strokeWidth={2}
            strokeDasharray="6 4"
            dot={false}
          />

          <Area
            yAxisId="left"
            type="stepAfter"
            dataKey="_actual"
            name="Actual Available Instances"
            stroke="#06b6d4"
            strokeWidth={2.5}
            fill="url(#dynamicGrad)"
            dot={(props) => {
              const { cx, cy, payload, index } = props;
              if (payload?.slaBreach) {
                return (
                  <circle
                    key={`breach-${index}`}
                    cx={cx}
                    cy={cy}
                    r={5.5}
                    fill="#e11d48"
                    stroke="#ffffff"
                    strokeWidth={2}
                  />
                );
              }
              if (payload?.event === "scale-up") {
                return (
                  <circle
                    key={`up-${index}`}
                    cx={cx}
                    cy={cy}
                    r={4}
                    fill="#10b981"
                    stroke="#ffffff"
                    strokeWidth={1.5}
                  />
                );
              }
              if (payload?.event === "scale-down") {
                return (
                  <circle
                    key={`down-${index}`}
                    cx={cx}
                    cy={cy}
                    r={4}
                    fill="#f59e0b"
                    stroke="#ffffff"
                    strokeWidth={1.5}
                  />
                );
              }
              return <g key={`empty-${index}`} />;
            }}
          />

          <Line
            yAxisId="left"
            type="stepAfter"
            dataKey="requiredInstances"
            name="Required (70% target)"
            stroke="#2563eb"
            strokeWidth={2}
            dot={false}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
