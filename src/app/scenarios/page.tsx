"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Database,
  GitCompareArrows,
  Search,
  Trash2,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import {
  Badge,
  ButtonLink,
  Card,
  PageHeader,
  SampleDataBanner,
} from "@/components/ui";
import { SAMPLE_SCENARIOS, formatINR } from "@/lib/sample-data";

export default function ScenariosPage() {
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState<string | null>(null);

  const filtered = SAMPLE_SCENARIOS.filter(
    (s) =>
      s.name.toLowerCase().includes(query.toLowerCase()) ||
      s.description.toLowerCase().includes(query.toLowerCase()) ||
      s.recommendation.deploymentModel
        .toLowerCase()
        .includes(query.toLowerCase())
  );

  return (
    <AppShell title="Saved Scenarios">
      <div className="space-y-6">
        <PageHeader
          eyebrow="Persistence · Supabase PostgreSQL (Next Phase)"
          title="Saved Scenarios"
          description="Browse sample saved workloads and cost snapshots. Once Supabase is connected, every save and delete will persist in PostgreSQL."
          actions={
            <ButtonLink href="/compare" variant="primary">
              <GitCompareArrows className="h-4 w-4" />
              Compare Two Scenarios
            </ButtonLink>
          }
        />

        <SampleDataBanner />

        {notice && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            <div className="flex items-center gap-2">
              <Database className="h-4 w-4 text-amber-600" />
              <span>{notice}</span>
            </div>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="text-xs font-semibold underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Search bar */}
        <Card className="p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search scenarios by name or deployment..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-[#0b1630] outline-none focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
            <p className="text-xs text-slate-500">
              Showing <span className="font-semibold text-[#0b1630]">{filtered.length}</span>{" "}
              of {SAMPLE_SCENARIOS.length} sample scenarios
            </p>
          </div>
        </Card>

        {/* Scenario Cards Grid */}
        <div className="grid gap-5 md:grid-cols-2">
          {filtered.map((scen) => {
            const cheapest = scen.costs.reduce((min, cur) =>
              cur.totalMonthly < min.totalMonthly ? cur : min
            );

            return (
              <Card
                key={scen.id}
                className="flex flex-col justify-between p-5 sm:p-6"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base font-bold text-[#0b1630]">
                          {scen.name}
                        </h2>
                        <Badge tone="cyan">{scen.tag}</Badge>
                      </div>
                      <p className="mt-1 text-xs text-slate-500">
                        {scen.createdAtLabel}
                      </p>
                    </div>
                    <Badge tone="navy">
                      {scen.recommendation.deploymentModel}{" "}
                      {scen.recommendation.serviceModel}
                    </Badge>
                  </div>

                  <p className="mt-3 text-sm text-slate-600">
                    {scen.description}
                  </p>

                  <div className="mt-4 grid grid-cols-3 gap-2.5 rounded-xl bg-slate-50 p-3 text-center">
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                        Users
                      </p>
                      <p className="mt-0.5 font-mono text-sm font-bold text-[#0b1630]">
                        {scen.input.users.toLocaleString("en-IN")}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                        Lowest Cost
                      </p>
                      <p className="mt-0.5 font-mono text-sm font-bold text-blue-700">
                        {formatINR(cheapest.totalMonthly)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                        Waste Cut
                      </p>
                      <p className="mt-0.5 font-mono text-sm font-bold text-emerald-700">
                        {scen.elasticity.wastePercent}%
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between gap-2 border-t border-slate-100 pt-4">
                  <button
                    type="button"
                    onClick={() =>
                      setNotice(
                        `Delete for "${scen.name}" is disabled in sample UI mode until Supabase is connected.`
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>

                  <div className="flex items-center gap-2">
                    <Link
                      href={`/compare?a=${scen.id}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <GitCompareArrows className="h-3.5 w-3.5" />
                      Compare
                    </Link>
                    <Link
                      href="/dashboard"
                      className="inline-flex items-center gap-1 rounded-lg bg-[#0b1630] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#132347]"
                    >
                      Open
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>

        {filtered.length === 0 && (
          <Card className="p-10 text-center">
            <p className="text-sm font-semibold text-[#0b1630]">
              No sample scenarios match &ldquo;{query}&rdquo;
            </p>
            <button
              type="button"
              onClick={() => setQuery("")}
              className="mt-3 text-xs font-semibold text-blue-600 hover:underline"
            >
              Clear search
            </button>
          </Card>
        )}
      </div>
    </AppShell>
  );
}
