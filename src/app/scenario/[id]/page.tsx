"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Coins,
  Copy,
  Database,
  GitCompareArrows,
  HardDrive,
  Link2,
  Loader2,
  Pencil,
  Server,
  Sparkles,
  Trash2,
  UploadCloud,
  Users,
  X,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Badge, ButtonLink, Card, KpiCard, PageHeader } from "@/components/ui";
import { CostComparisonChart } from "@/components/charts/CostComparisonChart";
import { ElasticityChart } from "@/components/charts/ElasticityChart";
import { MiniTrafficChart } from "@/components/charts/MiniTrafficChart";
import { useWorkload } from "@/context/WorkloadContext";
import { formatCurrencyINR } from "@/lib/engine/cost";
import type { ScenarioRecord } from "@/lib/supabase/types";

function formatDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat("en-IN", {
      dateStyle: "long",
      timeStyle: "short",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function ScenarioDetailContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { setValidatedWorkload } = useWorkload();

  const id = typeof params?.id === "string" ? params.id : "";

  const [scenario, setScenario] = useState<ScenarioRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [copiedUrl, setCopiedUrl] = useState(false);
  const [costChartMode, setCostChartMode] = useState<"total" | "stacked">(
    "stacked"
  );

  // Rename state
  const [isRenaming, setIsRenaming] = useState(false);
  const [draftName, setDraftName] = useState("");
  const [savingName, setSavingName] = useState(false);

  // Delete state
  const [deleting, setDeleting] = useState(false);

  const loadScenario = useCallback(async () => {
    if (!id) {
      setNotFound(true);
      setLoading(false);
      return;
    }

    setLoading(true);
    setNotFound(false);
    setError(null);
    try {
      const response = await fetch(`/api/scenarios/${encodeURIComponent(id)}`, {
        cache: "no-store",
      });
      const data = (await response.json()) as {
        scenario?: ScenarioRecord;
        error?: string;
      };

      if (response.status === 404 || response.status === 400) {
        setNotFound(true);
        setError(
          data.error ??
            "This scenario could not be found or its ID is invalid."
        );
        return;
      }

      if (!response.ok || !data.scenario) {
        setError(data.error ?? "Failed to retrieve scenario from Supabase.");
        return;
      }

      setScenario(data.scenario);
      setDraftName(data.scenario.scenario_name);
    } catch {
      setError("Network error while loading this scenario from Supabase.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadScenario();
  }, [loadScenario]);

  const handleCopyShareUrl = async () => {
    try {
      const url = `${window.location.origin}/scenario/${id}`;
      await navigator.clipboard.writeText(url);
      setCopiedUrl(true);
      setNotice("Shareable URL copied to clipboard.");
      setTimeout(() => setCopiedUrl(false), 2200);
    } catch {
      setError("Could not copy URL automatically — copy it from the address bar.");
    }
  };

  const handleSaveRename = async () => {
    if (!scenario) return;
    const trimmed = draftName.trim();
    if (!trimmed) {
      setError("Scenario name cannot be empty.");
      return;
    }
    setSavingName(true);
    setError(null);
    setNotice(null);
    try {
      const response = await fetch(
        `/api/scenarios/${encodeURIComponent(scenario.id)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ scenarioName: trimmed }),
        }
      );
      const data = (await response.json()) as {
        scenario?: ScenarioRecord;
        error?: string;
      };
      if (!response.ok || !data.scenario) {
        setError(data.error ?? "Could not rename scenario.");
        return;
      }
      setScenario(data.scenario);
      setDraftName(data.scenario.scenario_name);
      setIsRenaming(false);
      setNotice(`Scenario renamed to "${data.scenario.scenario_name}".`);
    } catch {
      setError("Network error while renaming scenario.");
    } finally {
      setSavingName(false);
    }
  };

  const handleDelete = async () => {
    if (!scenario) return;
    setDeleting(true);
    setError(null);
    try {
      const response = await fetch(
        `/api/scenarios/${encodeURIComponent(scenario.id)}`,
        { method: "DELETE" }
      );
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error ?? "Could not delete scenario.");
        setDeleting(false);
        return;
      }
      router.push("/scenarios");
    } catch {
      setError("Network error while deleting scenario.");
      setDeleting(false);
    }
  };

  const handleLoadIntoDashboard = () => {
    if (!scenario) return;
    setValidatedWorkload(scenario.workload_configuration);
    router.push("/dashboard");
  };

  return (
    <AppShell title="Saved Scenario Snapshot">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <ButtonLink href="/scenarios" variant="secondary">
            <ArrowLeft className="h-4 w-4" />
            Back to Scenario History
          </ButtonLink>

          {scenario && (
            <button
              type="button"
              onClick={() => void handleCopyShareUrl()}
              className="inline-flex items-center gap-2 rounded-xl border border-cyan-200 bg-cyan-50 px-4 py-2 text-xs font-semibold text-cyan-800 transition-colors hover:bg-cyan-100 sm:text-sm"
            >
              {copiedUrl ? (
                <>
                  <Check className="h-4 w-4 text-emerald-600" />
                  Link Copied!
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" />
                  Copy Shareable URL
                </>
              )}
            </button>
          )}
        </div>

        {loading && (
          <div className="space-y-6">
            <Card className="h-32 animate-pulse bg-slate-100/80 p-6">
              <div className="h-5 w-64 rounded bg-slate-200" />
            </Card>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {[1, 2, 3, 4].map((idx) => (
                <Card key={idx} className="h-28 animate-pulse bg-slate-100/80 p-5">
                  <div className="h-3 w-24 rounded bg-slate-200" />
                </Card>
              ))}
            </div>
            <Card className="h-72 animate-pulse bg-slate-100/80 p-6">
              <div className="h-4 w-48 rounded bg-slate-200" />
            </Card>
          </div>
        )}

        {!loading && (notFound || (!scenario && error)) && (
          <Card className="mx-auto max-w-2xl p-8 text-center sm:p-12">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
              <AlertCircle className="h-7 w-7" />
            </div>
            <h1 className="mt-4 text-xl font-bold text-[#0b1630]">
              {notFound ? "Scenario Not Found" : "Database Error"}
            </h1>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
              {error ??
                "This shareable scenario link does not match any record in Supabase PostgreSQL. It may have been deleted."}
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <ButtonLink href="/scenarios" variant="primary">
                <Database className="h-4 w-4" />
                View Saved Scenarios
              </ButtonLink>
              <button
                type="button"
                onClick={() => void loadScenario()}
                className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Retry
              </button>
            </div>
          </Card>
        )}

        {!loading && scenario && (
          <>
            {error && (
              <div
                role="alert"
                className="flex items-start justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900"
              >
                <div className="flex items-start gap-2">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                  <span>{error}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setError(null)}
                  className="text-xs font-semibold underline"
                >
                  Dismiss
                </button>
              </div>
            )}

            {notice && (
              <div
                role="status"
                className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
              >
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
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

            {/* Header with Rename & Actions */}
            <Card className="p-5 sm:p-6">
              <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="navy">
                      <Database className="h-3 w-3" />
                      Supabase Snapshot
                    </Badge>
                    <Badge tone="cyan">
                      {scenario.workload_configuration.applicationType}
                    </Badge>
                    <span className="text-xs text-slate-500">
                      Saved {formatDate(scenario.created_at)}
                    </span>
                  </div>

                  {isRenaming ? (
                    <div className="mt-3 flex max-w-md items-center gap-2">
                      <input
                        type="text"
                        value={draftName}
                        onChange={(e) => setDraftName(e.target.value)}
                        maxLength={120}
                        autoFocus
                        className="w-full rounded-xl border border-blue-400 bg-white px-3.5 py-2 text-base font-bold text-[#0b1630] outline-none focus:ring-2 focus:ring-blue-500/20"
                      />
                      <button
                        type="button"
                        disabled={savingName}
                        onClick={() => void handleSaveRename()}
                        className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white hover:bg-emerald-700"
                        aria-label="Save scenario name"
                      >
                        {savingName ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Check className="h-4 w-4" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setIsRenaming(false);
                          setDraftName(scenario.scenario_name);
                        }}
                        className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 hover:bg-slate-50"
                        aria-label="Cancel rename"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ) : (
                    <PageHeader
                      title={scenario.scenario_name}
                      description={`Shareable permanent link for ${scenario.workload_configuration.applicationName}.`}
                    />
                  )}

                  <div className="mt-3 inline-flex max-w-full items-center gap-2 rounded-lg bg-slate-100 px-3 py-1.5 font-mono text-[11px] text-slate-600">
                    <Link2 className="h-3.5 w-3.5 shrink-0 text-cyan-600" />
                    <span className="truncate">/scenario/{scenario.id}</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsRenaming(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Rename
                  </button>
                  <ButtonLink
                    href={`/compare?a=${scenario.id}`}
                    variant="secondary"
                  >
                    <GitCompareArrows className="h-4 w-4" />
                    Compare
                  </ButtonLink>
                  <button
                    type="button"
                    onClick={handleLoadIntoDashboard}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 sm:text-sm"
                  >
                    Load in Dashboard
                  </button>
                  <button
                    type="button"
                    disabled={deleting}
                    onClick={() => void handleDelete()}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-60"
                  >
                    {deleting ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="h-3.5 w-3.5" />
                    )}
                    Delete
                  </button>
                </div>
              </div>
            </Card>

            {/* KPI Summary Row */}
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <KpiCard
                label="Recommended Setup"
                value={`${scenario.recommendation_result.deployment.model} ${scenario.recommendation_result.service.model}`}
                sublabel={`Rules ${scenario.recommendation_result.service.ruleId} + ${scenario.recommendation_result.deployment.ruleId}`}
                accent="navy"
                icon={<Sparkles className="h-5 w-5" />}
              />
              <KpiCard
                label="Cheapest Monthly Cost"
                value={formatCurrencyINR(
                  scenario.cost_breakdown.cheapestOption.totalMonthly
                )}
                sublabel={scenario.cost_breakdown.cheapestOption.label}
                accent="blue"
                icon={<Coins className="h-5 w-5" />}
              />
              <KpiCard
                label="Elastic Money Saved"
                value={formatCurrencyINR(
                  scenario.elasticity_result.monthlyMoneySaved
                )}
                sublabel={`${scenario.elasticity_result.overProvisioningWastePercent}% waste vs fixed peak`}
                accent="emerald"
                icon={<Activity className="h-5 w-5" />}
              />
              <KpiCard
                label="SLA Breach Hours"
                value={`${scenario.elasticity_result.slaBreachHours} hrs`}
                sublabel={`Peak required: ${scenario.elasticity_result.fixedPeakInstances} instance(s)`}
                accent={
                  scenario.elasticity_result.slaBreachHours > 0
                    ? "rose"
                    : "emerald"
                }
                icon={<AlertTriangle className="h-5 w-5" />}
              />
            </div>

            {/* Workload Config & Traffic Curve */}
            <div className="grid gap-6 xl:grid-cols-12">
              <Card className="p-5 sm:p-6 xl:col-span-5">
                <h2 className="text-base font-bold text-[#0b1630]">
                  Workload Configuration
                </h2>
                <div className="mt-4 grid grid-cols-3 gap-2.5">
                  <div className="rounded-xl bg-slate-50 p-3">
                    <div className="flex items-center gap-1 text-[11px] text-slate-500">
                      <Users className="h-3.5 w-3.5 text-blue-600" />
                      Users
                    </div>
                    <p className="mt-1 font-mono text-base font-bold text-[#0b1630]">
                      {scenario.workload_configuration.users.toLocaleString(
                        "en-IN"
                      )}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3">
                    <div className="flex items-center gap-1 text-[11px] text-slate-500">
                      <HardDrive className="h-3.5 w-3.5 text-cyan-600" />
                      Storage
                    </div>
                    <p className="mt-1 font-mono text-base font-bold text-[#0b1630]">
                      {scenario.workload_configuration.storageGb} GB
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3">
                    <div className="flex items-center gap-1 text-[11px] text-slate-500">
                      <UploadCloud className="h-3.5 w-3.5 text-blue-600" />
                      Transfer
                    </div>
                    <p className="mt-1 font-mono text-base font-bold text-[#0b1630]">
                      {scenario.workload_configuration.egressGbPerMonth} GB
                    </p>
                  </div>
                </div>

                <div className="mt-4 space-y-2.5 text-sm">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <span className="text-slate-600">Traffic pattern</span>
                    <Badge tone="blue">
                      {scenario.recommendation_result.traffic.pattern} (
                      {scenario.recommendation_result.traffic.peakToAvgRatio}×)
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <span className="text-slate-600">OS-level control</span>
                    <Badge tone="slate">
                      {scenario.workload_configuration.osControlRequired
                        ? "Yes"
                        : "No"}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between pb-1">
                    <span className="text-slate-600">Data on campus</span>
                    <Badge tone="slate">
                      {scenario.workload_configuration.dataOnCampus
                        ? "Yes"
                        : "No"}
                    </Badge>
                  </div>
                </div>
              </Card>

              <Card className="p-5 sm:p-6 xl:col-span-7">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-bold text-[#0b1630]">
                      24-Hour Traffic Curve
                    </h2>
                    <p className="text-xs text-slate-500">
                      Peak {scenario.recommendation_result.traffic.peakRps} RPS ·
                      Avg {scenario.recommendation_result.traffic.avgRps} RPS
                    </p>
                  </div>
                  <Badge tone="cyan">RPS</Badge>
                </div>
                <MiniTrafficChart
                  values={scenario.workload_configuration.trafficCurveRps}
                  heightClass="h-56"
                  unitLabel="RPS"
                />
              </Card>
            </div>

            {/* Recommendation Rationale */}
            <div className="grid gap-6 lg:grid-cols-2">
              <Card className="p-5 sm:p-6">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-base font-bold text-[#0b1630]">
                    Service Recommendation:{" "}
                    {scenario.recommendation_result.service.model}
                  </h2>
                  <Badge tone="blue">
                    Rule {scenario.recommendation_result.service.ruleId}
                  </Badge>
                </div>
                <ul className="mt-3 space-y-2 text-sm text-slate-700">
                  {scenario.recommendation_result.service.reasons.map((r) => (
                    <li key={r} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                      <span>{r}</span>
                    </li>
                  ))}
                </ul>
              </Card>

              <Card className="p-5 sm:p-6">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-base font-bold text-[#0b1630]">
                    Deployment Recommendation:{" "}
                    {scenario.recommendation_result.deployment.model}
                  </h2>
                  <Badge tone="cyan">
                    Rule {scenario.recommendation_result.deployment.ruleId}
                  </Badge>
                </div>
                <ul className="mt-3 space-y-2 text-sm text-slate-700">
                  {scenario.recommendation_result.deployment.reasons.map((r) => (
                    <li key={r} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-cyan-600" />
                      <span>{r}</span>
                    </li>
                  ))}
                </ul>
              </Card>
            </div>

            {/* Monthly Cost Breakdown */}
            <Card className="p-5 sm:p-6">
              <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-base font-bold text-[#0b1630]">
                    Monthly Cost Breakdown ({scenario.cost_breakdown.monthDays}{" "}
                    days / {scenario.cost_breakdown.monthHours} hrs)
                  </h2>
                  <p className="text-xs text-slate-500">
                    Saved ABES Cloud rate snapshot ({scenario.cost_breakdown.vmSize} VM)
                  </p>
                </div>
                <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1">
                  <button
                    type="button"
                    onClick={() => setCostChartMode("total")}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                      costChartMode === "total"
                        ? "bg-[#0b1630] text-white"
                        : "text-slate-600"
                    }`}
                  >
                    Total
                  </button>
                  <button
                    type="button"
                    onClick={() => setCostChartMode("stacked")}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                      costChartMode === "stacked"
                        ? "bg-[#0b1630] text-white"
                        : "text-slate-600"
                    }`}
                  >
                    Stacked
                  </button>
                </div>
              </div>

              <CostComparisonChart
                data={scenario.cost_breakdown.options}
                mode={costChartMode}
                cheapestKey={scenario.cost_breakdown.cheapestOption.key}
              />

              <div className="mt-5 overflow-x-auto">
                <table className="w-full min-w-[680px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                      <th className="pb-2.5 font-medium">Option</th>
                      <th className="pb-2.5 font-medium text-right">Compute</th>
                      <th className="pb-2.5 font-medium text-right">Storage</th>
                      <th className="pb-2.5 font-medium text-right">
                        Data Transfer
                      </th>
                      <th className="pb-2.5 font-medium text-right">
                        Total Monthly
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {scenario.cost_breakdown.options.map((opt) => (
                      <tr key={opt.key}>
                        <td className="py-3 font-semibold text-[#0b1630]">
                          <div className="flex items-center gap-2">
                            <span>{opt.label}</span>
                            {opt.key ===
                              scenario.cost_breakdown.cheapestOption.key && (
                              <Badge tone="cyan">Cheapest</Badge>
                            )}
                          </div>
                        </td>
                        <td className="py-3 text-right font-mono text-slate-700">
                          {formatCurrencyINR(opt.compute)}
                        </td>
                        <td className="py-3 text-right font-mono text-slate-700">
                          {formatCurrencyINR(opt.storage)}
                        </td>
                        <td className="py-3 text-right font-mono text-slate-700">
                          {formatCurrencyINR(opt.dataTransfer)}
                        </td>
                        <td className="py-3 text-right font-mono font-bold text-[#0b1630]">
                          {formatCurrencyINR(opt.totalMonthly)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>

            {/* Elasticity Simulation Result */}
            <Card className="p-5 sm:p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-[#0b1630]">
                    24-Hour Elasticity Simulation
                  </h2>
                  <p className="text-xs text-slate-500">
                    {scenario.elasticity_result.infra.label} ·{" "}
                    {Math.round(
                      scenario.elasticity_result.targetUtilization * 100
                    )}
                    % target · {scenario.elasticity_result.scaleUpDelayHours}h
                    scale-up delay
                  </p>
                </div>
                <Badge tone="navy">
                  <Server className="h-3.5 w-3.5" />
                  Dynamic {scenario.elasticity_result.dynamicInstanceHoursPerDay}{" "}
                  vs Fixed {scenario.elasticity_result.fixedInstanceHoursPerDay}{" "}
                  inst-hrs/day
                </Badge>
              </div>
              <ElasticityChart
                data={scenario.elasticity_result.hourly}
                heightClass="h-80"
              />
            </Card>
          </>
        )}
      </div>
    </AppShell>
  );
}

export default function ScenarioDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#f4f7fb] p-6 sm:p-10">
          <div className="mx-auto max-w-6xl space-y-6">
            <Card className="h-32 animate-pulse bg-slate-100/80 p-6">
              <div className="h-5 w-64 rounded bg-slate-200" />
            </Card>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {[1, 2, 3, 4].map((idx) => (
                <Card
                  key={idx}
                  className="h-28 animate-pulse bg-slate-100/80 p-5"
                >
                  <div className="h-3 w-24 rounded bg-slate-200" />
                </Card>
              ))}
            </div>
            <Card className="h-72 animate-pulse bg-slate-100/80 p-6">
              <div className="h-4 w-48 rounded bg-slate-200" />
            </Card>
          </div>
        </div>
      }
    >
      <ScenarioDetailContent />
    </Suspense>
  );
}
