"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import {
  Activity,
  AlertCircle,
  AppWindow,
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  ClipboardPaste,
  Copy,
  Eraser,
  HardDrive,
  RotateCcw,
  Shield,
  Terminal,
  UploadCloud,
  Users,
} from "lucide-react";
import { Badge, Card } from "@/components/ui";
import { MiniTrafficChart } from "@/components/charts/MiniTrafficChart";
import { useWorkload } from "@/context/WorkloadContext";
import {
  APPLICATION_TYPES,
  HOURS_IN_DAY,
  TRAFFIC_TEMPLATES,
  createEmptyWorkloadDraft,
  createInitialWorkloadDraft,
  getTrafficInputStats,
  getTrafficTemplate,
  parseStrictNumber,
  parseTrafficBulkInput,
  validateWorkload,
  type TrafficTemplateId,
  type WorkloadDraft,
  type WorkloadModel,
  type WorkloadValidationErrors,
} from "@/lib/workload";

function SectionHeader({
  step,
  title,
  description,
  icon,
}: {
  step: string;
  title: string;
  description: string;
  icon: ReactNode;
}) {
  return (
    <div className="flex items-start gap-3.5 border-b border-slate-100 pb-4">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0b1630] text-cyan-300 shadow-sm">
        {icon}
      </div>
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-cyan-600">
          {step}
        </p>
        <h2 className="text-base font-bold text-[#0b1630] sm:text-lg">
          {title}
        </h2>
        <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
          {description}
        </p>
      </div>
    </div>
  );
}

function YesNoField({
  id,
  label,
  description,
  value,
  error,
  onChange,
  icon,
}: {
  id: string;
  label: string;
  description: string;
  value: boolean | null;
  error?: string;
  onChange: (next: boolean) => void;
  icon: ReactNode;
}) {
  return (
    <div
      className={`rounded-xl border p-4 transition-colors ${
        error
          ? "border-rose-300 bg-rose-50/40"
          : "border-slate-200 bg-slate-50/50"
      }`}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-blue-600 shadow-xs ring-1 ring-slate-200">
            {icon}
          </div>
          <div>
            <p id={id} className="text-sm font-semibold text-[#0b1630]">
              {label}
            </p>
            <p className="mt-0.5 text-xs text-slate-500">{description}</p>
          </div>
        </div>

        <div
          role="radiogroup"
          aria-labelledby={id}
          className="inline-flex shrink-0 rounded-xl border border-slate-200 bg-white p-1"
        >
          <button
            type="button"
            role="radio"
            aria-checked={value === true}
            onClick={() => onChange(true)}
            className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition-colors ${
              value === true
                ? "bg-[#0b1630] text-cyan-300 shadow-xs"
                : "text-slate-600 hover:bg-slate-50"
            }`}
          >
            Yes
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={value === false}
            onClick={() => onChange(false)}
            className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition-colors ${
              value === false
                ? "bg-blue-600 text-white shadow-xs"
                : "text-slate-600 hover:bg-slate-50"
            }`}
          >
            No
          </button>
        </div>
      </div>

      {error && (
        <p className="mt-2.5 flex items-center gap-1.5 text-xs font-medium text-rose-600">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          {error}
        </p>
      )}
    </div>
  );
}

const EMPTY_ERRORS: WorkloadValidationErrors = { trafficCurveHours: {} };

function modelToDraft(model: WorkloadModel): WorkloadDraft {
  return {
    applicationName: model.applicationName,
    applicationType: model.applicationType,
    users: String(model.users),
    trafficTemplate: model.trafficTemplate,
    trafficCurveRps: model.trafficCurveRps.map(String),
    storageGb: String(model.storageGb),
    egressGbPerMonth: String(model.egressGbPerMonth),
    osControlRequired: model.osControlRequired,
    dataOnCampus: model.dataOnCampus,
  };
}

export function WorkloadForm() {
  const { validatedWorkload, isHydrated, setValidatedWorkload } = useWorkload();
  const [draft, setDraft] = useState<WorkloadDraft>(() =>
    createInitialWorkloadDraft()
  );
  const [didSyncFromContext, setDidSyncFromContext] = useState(false);
  const [errors, setErrors] = useState<WorkloadValidationErrors>(EMPTY_ERRORS);
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [validatedModel, setValidatedModel] = useState<WorkloadModel | null>(
    null
  );
  const [showJson, setShowJson] = useState(false);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkText, setBulkText] = useState("");
  const [bulkError, setBulkError] = useState<string | null>(null);
  const [bulkSuccess, setBulkSuccess] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Initialize form draft once from the latest validated workload (if any)
  useEffect(() => {
    if (!isHydrated || didSyncFromContext) return;
    if (validatedWorkload) {
      setDraft(modelToDraft(validatedWorkload));
    }
    setDidSyncFromContext(true);
  }, [isHydrated, didSyncFromContext, validatedWorkload]);

  const revalidateIfNeeded = (nextDraft: WorkloadDraft) => {
    setValidatedModel(null);
    if (hasSubmitted) {
      setErrors(validateWorkload(nextDraft).errors);
    }
  };

  const updateField = <K extends keyof WorkloadDraft>(
    field: K,
    value: WorkloadDraft[K]
  ) => {
    const next = { ...draft, [field]: value };
    setDraft(next);
    revalidateIfNeeded(next);
  };

  const updateHour = (hour: number, rawValue: string) => {
    const nextCurve = draft.trafficCurveRps.map((val, idx) =>
      idx === hour ? rawValue : val
    );
    const next: WorkloadDraft = {
      ...draft,
      trafficTemplate: "custom",
      trafficCurveRps: nextCurve,
    };
    setDraft(next);
    setBulkSuccess(null);
    revalidateIfNeeded(next);
  };

  const applyTemplate = (templateId: TrafficTemplateId) => {
    const template = getTrafficTemplate(templateId);
    const next: WorkloadDraft = {
      ...draft,
      trafficTemplate: template.id,
      trafficCurveRps: template.hourlyRps.map(String),
      applicationType:
        draft.applicationType === "" ? template.suggestedAppType : draft.applicationType,
    };
    setDraft(next);
    setBulkError(null);
    setBulkSuccess(`Applied "${template.name}" template (24 hourly RPS values).`);
    revalidateIfNeeded(next);
  };

  const handleApplyBulk = () => {
    const result = parseTrafficBulkInput(bulkText);
    if (!result.valid || !result.values) {
      setBulkError(result.error ?? "Invalid traffic list.");
      setBulkSuccess(null);
      return;
    }
    const next: WorkloadDraft = {
      ...draft,
      trafficTemplate: "custom",
      trafficCurveRps: result.values,
    };
    setDraft(next);
    setBulkError(null);
    setBulkSuccess("Loaded all 24 hourly traffic values successfully.");
    revalidateIfNeeded(next);
  };

  const handleResetSample = () => {
    setDraft(createInitialWorkloadDraft());
    setErrors(EMPTY_ERRORS);
    setHasSubmitted(false);
    setValidatedModel(null);
    setBulkError(null);
    setBulkSuccess(null);
  };

  const handleClearAll = () => {
    setDraft(createEmptyWorkloadDraft());
    setErrors(EMPTY_ERRORS);
    setHasSubmitted(false);
    setValidatedModel(null);
    setBulkText("");
    setBulkError(null);
    setBulkSuccess(null);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setHasSubmitted(true);
    const result = validateWorkload(draft);
    setErrors(result.errors);
    if (result.valid && result.model) {
      setValidatedModel(result.model);
      setValidatedWorkload(result.model);
    } else {
      setValidatedModel(null);
    }
  };

  const handleCopyJson = async () => {
    if (!validatedModel) return;
    try {
      await navigator.clipboard.writeText(
        JSON.stringify(validatedModel, null, 2)
      );
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  // Safe numeric preview array for chart (treats invalid/negative inputs as 0 in visual only)
  const chartValues = draft.trafficCurveRps.map((raw) => {
    const num = parseStrictNumber(raw);
    return num !== null && num >= 0 ? num : 0;
  });

  const stats = getTrafficInputStats(draft.trafficCurveRps);
  const topErrors = [
    errors.applicationName,
    errors.applicationType,
    errors.users,
    errors.trafficCurveSummary,
    errors.storageGb,
    errors.egressGbPerMonth,
    errors.osControlRequired,
    errors.dataOnCampus,
  ].filter(Boolean) as string[];

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white px-4 py-3 shadow-xs sm:px-5">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
          <Badge tone="navy">4 Sections</Badge>
          <span>
            Active template:{" "}
            <strong className="text-[#0b1630]">
              {getTrafficTemplate(draft.trafficTemplate).name}
            </strong>
          </span>
          <span className="hidden text-slate-300 sm:inline">|</span>
          <span className="hidden sm:inline">
            Valid hours:{" "}
            <strong
              className={
                stats.validCount === HOURS_IN_DAY
                  ? "text-emerald-700"
                  : "text-rose-600"
              }
            >
              {stats.validCount}/{HOURS_IN_DAY}
            </strong>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleClearAll}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
          >
            <Eraser className="h-3.5 w-3.5" />
            Clear Form
          </button>
          <button
            type="button"
            onClick={handleResetSample}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-[#0b1630] hover:bg-slate-100"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Default
          </button>
        </div>
      </div>

      {/* SECTION 1: Application Information */}
      <Card className="p-5 sm:p-6">
        <SectionHeader
          step="Section 1 of 4"
          title="Application Information"
          description="Basic identity and scale of the workload you want CloudWise to evaluate."
          icon={<AppWindow className="h-5 w-5" />}
        />

        <div className="mt-5 grid gap-5 md:grid-cols-3">
          <label className="block">
            <span className="text-sm font-semibold text-slate-700">
              Application Name <span className="text-rose-500">*</span>
            </span>
            <input
              type="text"
              name="applicationName"
              value={draft.applicationName}
              onChange={(e) => updateField("applicationName", e.target.value)}
              placeholder="e.g., Campus LMS Portal"
              aria-invalid={Boolean(errors.applicationName)}
              className={`mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm text-[#0b1630] outline-none transition ${
                errors.applicationName
                  ? "border-rose-400 bg-rose-50/40 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20"
                  : "border-slate-300 bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
              }`}
            />
            {errors.applicationName ? (
              <p className="mt-1.5 text-xs font-medium text-rose-600">
                {errors.applicationName}
              </p>
            ) : (
              <p className="mt-1.5 text-xs text-slate-400">
                Used to label this workload in saved scenarios.
              </p>
            )}
          </label>

          <label className="block">
            <span className="text-sm font-semibold text-slate-700">
              Application Type <span className="text-rose-500">*</span>
            </span>
            <select
              name="applicationType"
              value={draft.applicationType}
              onChange={(e) => updateField("applicationType", e.target.value)}
              aria-invalid={Boolean(errors.applicationType)}
              className={`mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm text-[#0b1630] outline-none transition ${
                errors.applicationType
                  ? "border-rose-400 bg-rose-50/40 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20"
                  : "border-slate-300 bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
              }`}
            >
              <option value="">Select application type…</option>
              {APPLICATION_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
            {errors.applicationType ? (
              <p className="mt-1.5 text-xs font-medium text-rose-600">
                {errors.applicationType}
              </p>
            ) : (
              <p className="mt-1.5 text-xs text-slate-400">
                Helps categorize your workload profile.
              </p>
            )}
          </label>

          <label className="block">
            <span className="flex items-center gap-1.5 text-sm font-semibold text-slate-700">
              <Users className="h-4 w-4 text-blue-600" />
              Number of Users <span className="text-rose-500">*</span>
            </span>
            <input
              type="text"
              inputMode="numeric"
              name="users"
              value={draft.users}
              onChange={(e) => updateField("users", e.target.value)}
              placeholder="e.g., 1200"
              aria-invalid={Boolean(errors.users)}
              className={`mt-1.5 w-full rounded-xl border px-3.5 py-2.5 font-mono text-sm text-[#0b1630] outline-none transition ${
                errors.users
                  ? "border-rose-400 bg-rose-50/40 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20"
                  : "border-slate-300 bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
              }`}
            />
            {errors.users ? (
              <p className="mt-1.5 text-xs font-medium text-rose-600">
                {errors.users}
              </p>
            ) : (
              <p className="mt-1.5 text-xs text-slate-400">
                Whole number (minimum 1 user).
              </p>
            )}
          </label>
        </div>
      </Card>

      {/* SECTION 2: Traffic Configuration */}
      <Card className="p-5 sm:p-6">
        <SectionHeader
          step="Section 2 of 4"
          title="Traffic Configuration (24 Hours · Requests / Second)"
          description="Choose a predefined template or enter exactly 24 hourly traffic values in requests per second (RPS)."
          icon={<Activity className="h-5 w-5" />}
        />

        {/* Templates */}
        <div className="mt-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Predefined Workload Templates
          </p>
          <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
            {TRAFFIC_TEMPLATES.map((template) => {
              const active = draft.trafficTemplate === template.id;
              return (
                <button
                  key={template.id}
                  type="button"
                  onClick={() => applyTemplate(template.id)}
                  className={`rounded-xl border p-3 text-left transition-all ${
                    active
                      ? "border-blue-600 bg-blue-50/80 shadow-xs ring-1 ring-blue-500/30"
                      : "border-slate-200 bg-white hover:border-blue-300 hover:bg-slate-50"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-xs font-bold ${
                        active ? "text-blue-700" : "text-[#0b1630]"
                      }`}
                    >
                      {template.name}
                    </span>
                    {active && (
                      <span className="h-2 w-2 rounded-full bg-cyan-500" />
                    )}
                  </div>
                  <p className="mt-1 text-[11px] leading-snug text-slate-500">
                    {template.description}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Live chart + summary pills */}
        <div className="mt-6 rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold text-[#0b1630]">
              Live 24-Hour Traffic Curve Preview (RPS)
            </p>
            <div className="flex flex-wrap gap-2">
              <Badge tone="blue">Peak: {stats.peakRps} RPS</Badge>
              <Badge tone="cyan">Avg: {stats.avgRps} RPS</Badge>
              <Badge tone="slate">Min: {stats.minRps} RPS</Badge>
              {stats.invalidCount > 0 && (
                <Badge tone="rose">{stats.invalidCount} invalid</Badge>
              )}
            </div>
          </div>
          <MiniTrafficChart
            values={chartValues}
            heightClass="h-60"
            unitLabel="RPS"
          />
        </div>

        {/* Bulk CSV paste helper (great for pasting 24 values or testing length validation) */}
        <div className="mt-5">
          <button
            type="button"
            onClick={() => setBulkOpen((prev) => !prev)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700"
          >
            <ClipboardPaste className="h-3.5 w-3.5" />
            {bulkOpen
              ? "Hide comma-separated paste box"
              : "Paste 24 values as comma-separated list"}
          </button>

          {bulkOpen && (
            <div className="mt-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <label className="block text-xs font-medium text-slate-600">
                Paste exactly 24 numbers separated by commas, spaces, or new
                lines (in RPS):
              </label>
              <textarea
                rows={2}
                value={bulkText}
                onChange={(e) => {
                  setBulkText(e.target.value);
                  setBulkError(null);
                  setBulkSuccess(null);
                }}
                placeholder="10, 8, 6, 5, 5, 8, 15, 30, 60, 85, 95, 90, 70, 80, 92, 95, 80, 60, 45, 35, 25, 18, 14, 12"
                className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-[#0b1630] outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
              />
              <div className="mt-2.5 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleApplyBulk}
                  className="rounded-lg bg-[#0b1630] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#132347]"
                >
                  Apply 24 Values
                </button>
                {bulkError && (
                  <span className="text-xs font-medium text-rose-600">
                    {bulkError}
                  </span>
                )}
              </div>
            </div>
          )}

          {bulkSuccess && !bulkError && (
            <p className="mt-2 text-xs font-medium text-emerald-700">
              {bulkSuccess}
            </p>
          )}
        </div>

        {/* Summary traffic error */}
        {errors.trafficCurveSummary && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
            <span>{errors.trafficCurveSummary}</span>
          </div>
        )}

        {/* 24 hourly inputs */}
        <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8">
          {draft.trafficCurveRps.map((val, hour) => {
            const hourError = errors.trafficCurveHours[hour];
            return (
              <label
                key={hour}
                className={`rounded-xl border p-2.5 transition-colors ${
                  hourError
                    ? "border-rose-400 bg-rose-50/70"
                    : "border-slate-200 bg-slate-50/70 focus-within:border-blue-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-blue-500/15"
                }`}
              >
                <span className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                  <span>{hour.toString().padStart(2, "0")}:00</span>
                  <span>RPS</span>
                </span>
                <input
                  type="text"
                  inputMode="decimal"
                  name={`traffic_hour_${hour}`}
                  value={val}
                  onChange={(e) => updateHour(hour, e.target.value)}
                  aria-label={`Traffic at ${hour.toString().padStart(2, "0")}:00 in requests per second`}
                  aria-invalid={Boolean(hourError)}
                  className="mt-1 w-full bg-transparent font-mono text-sm font-semibold text-[#0b1630] outline-none"
                />
                {hourError && (
                  <span
                    className="mt-1 block text-[10px] font-medium leading-tight text-rose-600"
                    title={hourError}
                  >
                    Invalid
                  </span>
                )}
              </label>
            );
          })}
        </div>
      </Card>

      {/* SECTION 3: Storage */}
      <Card className="p-5 sm:p-6">
        <SectionHeader
          step="Section 3 of 4"
          title="Storage & Data Transfer"
          description="Specify persistent disk/object storage and outbound monthly network traffic."
          icon={<HardDrive className="h-5 w-5" />}
        />

        <div className="mt-5 grid gap-5 md:grid-cols-2">
          <label className="block">
            <span className="flex items-center gap-1.5 text-sm font-semibold text-slate-700">
              <HardDrive className="h-4 w-4 text-cyan-600" />
              Storage Required (GB) <span className="text-rose-500">*</span>
            </span>
            <div className="relative mt-1.5">
              <input
                type="text"
                inputMode="decimal"
                name="storageGb"
                value={draft.storageGb}
                onChange={(e) => updateField("storageGb", e.target.value)}
                placeholder="e.g., 500"
                aria-invalid={Boolean(errors.storageGb)}
                className={`w-full rounded-xl border py-2.5 pl-3.5 pr-12 font-mono text-sm text-[#0b1630] outline-none transition ${
                  errors.storageGb
                    ? "border-rose-400 bg-rose-50/40 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20"
                    : "border-slate-300 bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                }`}
              />
              <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400">
                GB
              </span>
            </div>
            {errors.storageGb ? (
              <p className="mt-1.5 text-xs font-medium text-rose-600">
                {errors.storageGb}
              </p>
            ) : (
              <p className="mt-1.5 text-xs text-slate-400">
                Database, media files, backups, and logs (0 or higher).
              </p>
            )}
          </label>

          <label className="block">
            <span className="flex items-center gap-1.5 text-sm font-semibold text-slate-700">
              <UploadCloud className="h-4 w-4 text-blue-600" />
              Data Transfer Out (GB / month){" "}
              <span className="text-rose-500">*</span>
            </span>
            <div className="relative mt-1.5">
              <input
                type="text"
                inputMode="decimal"
                name="egressGbPerMonth"
                value={draft.egressGbPerMonth}
                onChange={(e) =>
                  updateField("egressGbPerMonth", e.target.value)
                }
                placeholder="e.g., 850"
                aria-invalid={Boolean(errors.egressGbPerMonth)}
                className={`w-full rounded-xl border py-2.5 pl-3.5 pr-20 font-mono text-sm text-[#0b1630] outline-none transition ${
                  errors.egressGbPerMonth
                    ? "border-rose-400 bg-rose-50/40 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20"
                    : "border-slate-300 bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                }`}
              />
              <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400">
                GB / mo
              </span>
            </div>
            {errors.egressGbPerMonth ? (
              <p className="mt-1.5 text-xs font-medium text-rose-600">
                {errors.egressGbPerMonth}
              </p>
            ) : (
              <p className="mt-1.5 text-xs text-slate-400">
                Outbound internet bandwidth sent to users each month (0 or
                higher).
              </p>
            )}
          </label>
        </div>
      </Card>

      {/* SECTION 4: Infrastructure Requirements */}
      <Card className="p-5 sm:p-6">
        <SectionHeader
          step="Section 4 of 4"
          title="Infrastructure Requirements"
          description="Control and data-residency preferences used later by the Recommendation Engine."
          icon={<Shield className="h-5 w-5" />}
        />

        <div className="mt-5 space-y-4">
          <YesNoField
            id="os-control-field"
            label="Is OS-level control required?"
            description="Choose Yes if your app needs root SSH access, custom kernel settings, or OS-level packages."
            value={draft.osControlRequired}
            error={errors.osControlRequired}
            onChange={(val) => updateField("osControlRequired", val)}
            icon={<Terminal className="h-4 w-4" />}
          />

          <YesNoField
            id="data-campus-field"
            label="Must data remain on campus?"
            description="Choose Yes if college policy or compliance rules prohibit storing sensitive data off campus."
            value={draft.dataOnCampus}
            error={errors.dataOnCampus}
            onChange={(val) => updateField("dataOnCampus", val)}
            icon={<Building2 className="h-4 w-4" />}
          />
        </div>
      </Card>

      {/* Submit Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <p className="text-xs text-slate-500">
          Validates all four sections and updates your Dashboard,
          Recommendations, Cost Calculator, and Elasticity Simulator.
        </p>
        <button
          type="submit"
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-sm shadow-blue-600/20 transition-colors hover:bg-blue-700"
        >
          <CheckCircle2 className="h-4 w-4" />
          Validate Workload
        </button>
      </div>

      {/* Validation Error Card (appears directly below Validate button when invalid) */}
      {hasSubmitted && topErrors.length > 0 && (
        <div
          role="alert"
          className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-900 shadow-xs"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
            <div>
              <p className="font-bold">
                Validation Failed — Please fix {topErrors.length}{" "}
                {topErrors.length === 1 ? "issue" : "issues"} above:
              </p>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-rose-800 sm:text-sm">
                {topErrors.map((err) => (
                  <li key={err}>{err}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Validation Result Card (appears directly below Validate button on success) */}
      {validatedModel && (
        <div
          role="status"
          className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-emerald-950 shadow-[0_2px_12px_-4px_rgba(11,22,48,0.08)] sm:p-6"
        >
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-xs">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="text-base font-bold text-emerald-950 sm:text-lg">
                Workload Successfully Validated
              </h3>
              <p className="mt-1 text-sm text-emerald-900/90">
                Your workload profile is valid and saved as the latest active
                workload across the Dashboard, Recommendations, Cost Calculator,
                and Elasticity Simulator.
              </p>

              <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-xl border border-emerald-200/80 bg-white/80 px-3 py-2">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-emerald-700">
                    Application
                  </p>
                  <p className="truncate text-xs font-bold text-[#0b1630]">
                    {validatedModel.applicationName}
                  </p>
                </div>
                <div className="rounded-xl border border-emerald-200/80 bg-white/80 px-3 py-2">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-emerald-700">
                    Users
                  </p>
                  <p className="font-mono text-xs font-bold text-[#0b1630]">
                    {validatedModel.users.toLocaleString("en-IN")}
                  </p>
                </div>
                <div className="rounded-xl border border-emerald-200/80 bg-white/80 px-3 py-2">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-emerald-700">
                    Storage
                  </p>
                  <p className="font-mono text-xs font-bold text-[#0b1630]">
                    {validatedModel.storageGb} GB
                  </p>
                </div>
                <div className="rounded-xl border border-emerald-200/80 bg-white/80 px-3 py-2">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-emerald-700">
                    Data Transfer
                  </p>
                  <p className="font-mono text-xs font-bold text-[#0b1630]">
                    {validatedModel.egressGbPerMonth} GB / mo
                  </p>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-3">
                <Link
                  href="/recommendations"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-emerald-800"
                >
                  View Recommendation
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <button
                  type="button"
                  onClick={handleCopyJson}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-white px-4 py-2.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      Copied JSON!
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy JSON
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setShowJson((prev) => !prev)}
                  className="text-xs font-semibold text-emerald-800 underline underline-offset-2 hover:text-emerald-950"
                >
                  {showJson ? "Hide JSON Preview" : "Show JSON Preview"}
                </button>
              </div>

              {showJson && (
                <pre className="mt-4 max-h-60 overflow-auto rounded-xl border border-emerald-200 bg-[#0b1630] p-4 font-mono text-xs text-cyan-200">
                  {JSON.stringify(validatedModel, null, 2)}
                </pre>
              )}
            </div>
          </div>
        </div>
      )}
    </form>
  );
}
