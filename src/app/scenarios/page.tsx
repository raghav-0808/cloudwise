"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Database,
  ExternalLink,
  GitCompareArrows,
  Loader2,
  Pencil,
  RefreshCw,
  Save,
  Search,
  SlidersHorizontal,
  Trash2,
  X,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Badge, ButtonLink, Card, PageHeader } from "@/components/ui";
import { useWorkload } from "@/context/WorkloadContext";
import { formatCurrencyINR } from "@/lib/engine/cost";
import type { ScenarioRecord } from "@/lib/supabase/types";

function formatDateLabel(iso: string): string {
  try {
    return new Intl.DateTimeFormat("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export default function ScenariosPage() {
  const router = useRouter();
  const { validatedWorkload, setValidatedWorkload } = useWorkload();

  const [scenarios, setScenarios] = useState<ScenarioRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<{
    message: string;
    shareId?: string;
  } | null>(null);
  const [query, setQuery] = useState("");

  // Save current validated workload state
  const [scenarioName, setScenarioName] = useState("");
  const [saving, setSaving] = useState(false);

  // Rename state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  // Delete & Share Link state
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    if (validatedWorkload && !scenarioName) {
      setScenarioName(validatedWorkload.applicationName);
    }
  }, [validatedWorkload, scenarioName]);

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
        setError(data.error ?? "Failed to load saved scenarios from Supabase.");
        setScenarios([]);
        return;
      }
      setScenarios(Array.isArray(data.scenarios) ? data.scenarios : []);
    } catch {
      setError("Network error while connecting to /api/scenarios.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchScenarios();
  }, [fetchScenarios]);

  const handleCopyShareUrl = async (id: string) => {
    try {
      const url = `${window.location.origin}/scenario/${id}`;
      await navigator.clipboard.writeText(url);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
    } catch {
      setError("Could not copy shareable link automatically.");
    }
  };

  const handleSaveScenario = async (e: FormEvent) => {
    e.preventDefault();
    if (!validatedWorkload) {
      setError(
        "Validate a workload profile on the Configure page before saving a scenario."
      );
      return;
    }

    const trimmed = scenarioName.trim();
    if (!trimmed) {
      setError("Please enter a scenario name.");
      return;
    }

    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      const response = await fetch("/api/scenarios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scenarioName: trimmed,
          workloadConfiguration: validatedWorkload,
        }),
      });
      const data = (await response.json()) as {
        scenario?: ScenarioRecord;
        error?: string;
      };
      if (!response.ok || !data.scenario) {
        setError(data.error ?? "Could not save scenario to Supabase.");
        return;
      }
      setScenarios((prev) => [data.scenario!, ...prev]);
      setSuccess({
        message: `Saved "${data.scenario.scenario_name}" to Supabase PostgreSQL.`,
        shareId: data.scenario.id,
      });
      setScenarioName("");
    } catch {
      setError("Network error while saving scenario.");
    } finally {
      setSaving(false);
    }
  };

  const startRename = (scen: ScenarioRecord) => {
    setEditingId(scen.id);
    setEditingName(scen.scenario_name);
    setError(null);
    setSuccess(null);
  };

  const handleRenameSubmit = async (id: string) => {
    const trimmed = editingName.trim();
    if (!trimmed) {
      setError("Scenario name cannot be empty.");
      return;
    }

    setUpdatingId(id);
    setError(null);
    setSuccess(null);
    try {
      const response = await fetch(`/api/scenarios/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scenarioName: trimmed }),
      });
      const data = (await response.json()) as {
        scenario?: ScenarioRecord;
        error?: string;
      };
      if (!response.ok || !data.scenario) {
        setError(data.error ?? "Could not rename scenario.");
        return;
      }
      setScenarios((prev) =>
        prev.map((item) => (item.id === id ? data.scenario! : item))
      );
      setEditingId(null);
      setEditingName("");
      setSuccess({
        message: `Renamed scenario to "${data.scenario.scenario_name}".`,
        shareId: data.scenario.id,
      });
    } catch {
      setError("Network error while renaming scenario.");
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDelete = async (scen: ScenarioRecord) => {
    setDeletingId(scen.id);
    setError(null);
    setSuccess(null);
    try {
      const response = await fetch(`/api/scenarios/${scen.id}`, {
        method: "DELETE",
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error ?? "Could not delete scenario.");
        return;
      }
      setScenarios((prev) => prev.filter((item) => item.id !== scen.id));
      setSuccess({
        message: `Deleted "${scen.scenario_name}" from Supabase.`,
      });
    } catch {
      setError("Network error while deleting scenario.");
    } finally {
      setDeletingId(null);
    }
  };

  const handleLoadScenario = (scen: ScenarioRecord) => {
    setValidatedWorkload(scen.workload_configuration);
    router.push("/dashboard");
  };

  const filtered = scenarios.filter((s) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    const service = s.recommendation_result?.service?.model ?? "";
    const deployment = s.recommendation_result?.deployment?.model ?? "";
    const appType = s.workload_configuration?.applicationType ?? "";
    return (
      s.scenario_name.toLowerCase().includes(q) ||
      service.toLowerCase().includes(q) ||
      deployment.toLowerCase().includes(q) ||
      appType.toLowerCase().includes(q)
    );
  });

  return (
    <AppShell title="Saved Scenarios">
      <div className="space-y-6">
        <PageHeader
          eyebrow="Supabase PostgreSQL Persistence"
          title="Saved Scenarios"
          description="Save completed workloads, share permanent /scenario/{id} links, rename or delete entries, and compare any two snapshots side by side."
          actions={
            <>
              <button
                type="button"
                onClick={() => void fetchScenarios()}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                <RefreshCw
                  className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
                />
                Refresh
              </button>
              <ButtonLink href="/compare" variant="primary">
                <GitCompareArrows className="h-4 w-4" />
                Compare Two Scenarios
              </ButtonLink>
            </>
          }
        />

        {/* Save Current Validated Workload Card */}
        <Card className="p-5 sm:p-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <Database className="h-4 w-4 text-cyan-600" />
                <h2 className="text-base font-bold text-[#0b1630]">
                  Save Current Workload to Supabase
                </h2>
              </div>
              {validatedWorkload ? (
                <p className="mt-1 text-xs text-slate-500">
                  Ready to save{" "}
                  <strong className="text-[#0b1630]">
                    {validatedWorkload.applicationName}
                  </strong>{" "}
                  ({validatedWorkload.users.toLocaleString("en-IN")} users ·{" "}
                  {validatedWorkload.storageGb} GB storage ·{" "}
                  {validatedWorkload.egressGbPerMonth} GB/mo transfer). The
                  server recomputes recommendation, cost, and elasticity
                  snapshots and generates a permanent shareable URL.
                </p>
              ) : (
                <p className="mt-1 text-xs text-slate-500">
                  No validated workload active yet. Configure and validate a
                  workload first to save it to PostgreSQL.
                </p>
              )}
            </div>

            {validatedWorkload ? (
              <form
                onSubmit={handleSaveScenario}
                className="flex w-full flex-col gap-2.5 sm:flex-row lg:w-auto"
              >
                <input
                  type="text"
                  value={scenarioName}
                  onChange={(e) => setScenarioName(e.target.value)}
                  maxLength={120}
                  placeholder="Enter scenario name..."
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0b1630] outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 sm:w-72"
                />
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-blue-700 disabled:opacity-60"
                >
                  {saving ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  {saving ? "Saving..." : "Save Scenario"}
                </button>
              </form>
            ) : (
              <ButtonLink href="/configure" variant="primary">
                <SlidersHorizontal className="h-4 w-4" />
                Configure Workload
              </ButtonLink>
            )}
          </div>
        </Card>

        {/* Feedback banners */}
        {error && (
          <div
            role="alert"
            className="flex items-start justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900"
          >
            <div className="flex items-start gap-2.5">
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

        {success && (
          <div
            role="status"
            className="flex flex-col gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              <span>{success.message}</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {success.shareId && (
                <>
                  <Link
                    href={`/scenario/${success.shareId}`}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Open Snapshot
                  </Link>
                  <button
                    type="button"
                    onClick={() => void handleCopyShareUrl(success.shareId!)}
                    className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                  >
                    {copiedId === success.shareId ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        Copied URL
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copy Share URL
                      </>
                    )}
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => setSuccess(null)}
                className="text-xs font-semibold underline"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {/* Search Bar */}
        <Card className="p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative max-w-md flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by name, app type, service, or deployment..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-[#0b1630] outline-none focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
            <p className="text-xs text-slate-500">
              Showing{" "}
              <span className="font-semibold text-[#0b1630]">
                {filtered.length}
              </span>{" "}
              of {scenarios.length} saved scenarios
            </p>
          </div>
        </Card>

        {/* Loading State */}
        {loading && (
          <div className="grid gap-5 md:grid-cols-2">
            {[1, 2].map((idx) => (
              <Card
                key={idx}
                className="h-56 animate-pulse bg-slate-100/80 p-6"
              >
                <div className="h-4 w-48 rounded bg-slate-200" />
                <div className="mt-3 h-3 w-32 rounded bg-slate-200" />
                <div className="mt-6 h-16 rounded-xl bg-slate-200" />
              </Card>
            ))}
          </div>
        )}

        {/* Empty State */}
        {!loading && !error && scenarios.length === 0 && (
          <Card className="p-10 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0b1630] text-cyan-300">
              <Database className="h-6 w-6" />
            </div>
            <h3 className="mt-4 text-base font-bold text-[#0b1630]">
              No Saved Scenarios Yet
            </h3>
            <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-slate-500 sm:text-sm">
              Your Supabase <code className="font-mono">scenarios</code> table
              is ready and empty. Validate a workload and click{" "}
              <strong>Save Scenario</strong> to persist your first snapshot.
            </p>
          </Card>
        )}

        {/* Scenario Cards Grid */}
        {!loading && filtered.length > 0 && (
          <div className="grid gap-5 md:grid-cols-2">
            {filtered.map((scen) => {
              const serviceModel =
                scen.recommendation_result?.service?.model ?? "N/A";
              const deploymentModel =
                scen.recommendation_result?.deployment?.model ?? "N/A";
              const cheapestMonthly =
                scen.cost_breakdown?.cheapestOption?.totalMonthly ?? 0;
              const wastePct =
                scen.elasticity_result?.overProvisioningWastePercent ?? 0;
              const users = scen.workload_configuration?.users ?? 0;
              const isEditing = editingId === scen.id;

              return (
                <Card
                  key={scen.id}
                  className="flex flex-col justify-between p-5 sm:p-6"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        {isEditing ? (
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              value={editingName}
                              onChange={(e) => setEditingName(e.target.value)}
                              maxLength={120}
                              autoFocus
                              className="w-full rounded-lg border border-blue-400 bg-white px-2.5 py-1 text-sm font-semibold text-[#0b1630] outline-none focus:ring-2 focus:ring-blue-500/20"
                            />
                            <button
                              type="button"
                              disabled={updatingId === scen.id}
                              onClick={() => void handleRenameSubmit(scen.id)}
                              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-600 text-white hover:bg-emerald-700"
                              aria-label="Save new scenario name"
                            >
                              {updatingId === scen.id ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Check className="h-4 w-4" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-slate-50"
                              aria-label="Cancel rename"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </div>
                        ) : (
                          <div className="flex flex-wrap items-center gap-2">
                            <Link
                              href={`/scenario/${scen.id}`}
                              className="truncate text-base font-bold text-[#0b1630] hover:text-blue-600 hover:underline"
                            >
                              {scen.scenario_name}
                            </Link>
                            <Badge tone="cyan">
                              {scen.workload_configuration?.applicationType ??
                                "Workload"}
                            </Badge>
                          </div>
                        )}
                        <p className="mt-1 text-xs text-slate-500">
                          Saved {formatDateLabel(scen.created_at)}
                        </p>
                      </div>
                      <Badge tone="navy">
                        {deploymentModel} {serviceModel}
                      </Badge>
                    </div>

                    <div className="mt-4 grid grid-cols-3 gap-2.5 rounded-xl bg-slate-50 p-3 text-center">
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                          Users
                        </p>
                        <p className="mt-0.5 font-mono text-sm font-bold text-[#0b1630]">
                          {users.toLocaleString("en-IN")}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                          Lowest Cost
                        </p>
                        <p className="mt-0.5 font-mono text-sm font-bold text-blue-700">
                          {formatCurrencyINR(cheapestMonthly)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                          Waste Cut
                        </p>
                        <p className="mt-0.5 font-mono text-sm font-bold text-emerald-700">
                          {wastePct}%
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
                    <div className="flex flex-wrap items-center gap-1">
                      <button
                        type="button"
                        onClick={() => void handleCopyShareUrl(scen.id)}
                        className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-cyan-700 hover:bg-cyan-50"
                        title={`Copy /scenario/${scen.id}`}
                      >
                        {copiedId === scen.id ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            Share
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => startRename(scen)}
                        className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Rename
                      </button>
                      <button
                        type="button"
                        disabled={deletingId === scen.id}
                        onClick={() => void handleDelete(scen)}
                        className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50 disabled:opacity-60"
                      >
                        {deletingId === scen.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="h-3.5 w-3.5" />
                        )}
                        Delete
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/compare?a=${scen.id}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <GitCompareArrows className="h-3.5 w-3.5" />
                        Compare
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleLoadScenario(scen)}
                        className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                      >
                        Load
                      </button>
                      <Link
                        href={`/scenario/${scen.id}`}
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
        )}

        {!loading && scenarios.length > 0 && filtered.length === 0 && (
          <Card className="p-10 text-center">
            <p className="text-sm font-semibold text-[#0b1630]">
              No saved scenarios match &ldquo;{query}&rdquo;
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
