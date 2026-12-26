/**
 * Shared Stateless API Request Parsing & Estimate Helpers
 * ---------------------------------------------------------------------------
 * Used by BOTH POST /api/estimate and POST /api/scenarios so validation and
 * calculation orchestration live in ONE place with zero duplicated logic.
 */

import {
  ABES_CLOUD_ASSUMPTIONS,
  CLOUDWISE_CONFIG,
  type ComputeBillingMode,
  type InfraType,
  type VmSize,
} from "./config.ts";
import {
  calculateMonthlyCosts,
  type MonthlyCostReport,
} from "./engine/cost.ts";
import {
  simulateElasticity,
  type ElasticitySimulationResult,
} from "./engine/elasticity.ts";
import {
  recommendCloud,
  type RecommendationResult,
} from "./engine/recommend.ts";
import {
  validateWorkload,
  type TrafficTemplateId,
  type WorkloadDraft,
  type WorkloadModel,
  type WorkloadValidationErrors,
} from "./workload.ts";

export const ALLOWED_VM_SIZES: readonly VmSize[] = ["small", "medium", "large"];
export const ALLOWED_BILLING_MODES: readonly ComputeBillingMode[] = [
  "variable_hourly",
  "fixed_peak",
];
export const ALLOWED_INFRA_TYPES: readonly InfraType[] = [
  "small",
  "medium",
  "large",
  "paas",
];

export interface EstimateOptions {
  vmSize: VmSize;
  billingMode: ComputeBillingMode;
  infraType: InfraType;
}

export interface EstimateResponsePayload {
  configVersion: string;
  workload: WorkloadModel;
  recommendation: {
    serviceModel: RecommendationResult["service"]["model"];
    deploymentModel: RecommendationResult["deployment"]["model"];
    service: RecommendationResult["service"];
    deployment: RecommendationResult["deployment"];
    traffic: RecommendationResult["traffic"];
    factorsConsidered: RecommendationResult["factorsConsidered"];
  };
  costComparison: MonthlyCostReport;
  elasticity: ElasticitySimulationResult;
}

/**
 * Converts an arbitrary parsed JSON object into a WorkloadDraft so strict
 * validation produces clear per-field error messages instead of silently
 * coercing bad inputs to 0 or defaults.
 */
export function toWorkloadDraft(raw: unknown): WorkloadDraft | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;

  const rawCurve = obj.trafficCurveRps ?? obj.trafficCurve;
  const curve = Array.isArray(rawCurve)
    ? rawCurve.map((v) => (v === null || v === undefined ? "" : String(v)))
    : [];

  return {
    applicationName:
      typeof obj.applicationName === "string" ? obj.applicationName : "",
    applicationType:
      typeof obj.applicationType === "string" ? obj.applicationType : "",
    users:
      obj.users === undefined || obj.users === null ? "" : String(obj.users),
    trafficTemplate:
      typeof obj.trafficTemplate === "string"
        ? (obj.trafficTemplate as TrafficTemplateId)
        : "custom",
    trafficCurveRps: curve,
    storageGb:
      obj.storageGb === undefined || obj.storageGb === null
        ? ""
        : String(obj.storageGb),
    egressGbPerMonth:
      obj.egressGbPerMonth === undefined || obj.egressGbPerMonth === null
        ? obj.egressGb === undefined || obj.egressGb === null
          ? ""
          : String(obj.egressGb)
        : String(obj.egressGbPerMonth),
    osControlRequired:
      typeof obj.osControlRequired === "boolean" ? obj.osControlRequired : null,
    dataOnCampus:
      typeof obj.dataOnCampus === "boolean" ? obj.dataOnCampus : null,
  };
}

/**
 * Validates optional estimate options (`vmSize`, `billingMode`, `infraType`).
 * Returns explicit errors if a caller sends an invalid option value.
 */
export function parseEstimateOptions(body: Record<string, unknown>): {
  valid: boolean;
  errors: string[];
  options: EstimateOptions;
} {
  const errors: string[] = [];

  let vmSize: VmSize = ABES_CLOUD_ASSUMPTIONS.defaultVmSize;
  if (body.vmSize !== undefined) {
    if (ALLOWED_VM_SIZES.includes(body.vmSize as VmSize)) {
      vmSize = body.vmSize as VmSize;
    } else {
      errors.push(
        `Invalid vmSize "${String(body.vmSize)}". Allowed values: ${ALLOWED_VM_SIZES.join(", ")}.`
      );
    }
  }

  let billingMode: ComputeBillingMode =
    ABES_CLOUD_ASSUMPTIONS.defaultBillingMode;
  if (body.billingMode !== undefined) {
    if (ALLOWED_BILLING_MODES.includes(body.billingMode as ComputeBillingMode)) {
      billingMode = body.billingMode as ComputeBillingMode;
    } else {
      errors.push(
        `Invalid billingMode "${String(body.billingMode)}". Allowed values: ${ALLOWED_BILLING_MODES.join(", ")}.`
      );
    }
  }

  let infraType: InfraType = vmSize;
  if (body.infraType !== undefined) {
    if (ALLOWED_INFRA_TYPES.includes(body.infraType as InfraType)) {
      infraType = body.infraType as InfraType;
    } else {
      errors.push(
        `Invalid infraType "${String(body.infraType)}". Allowed values: ${ALLOWED_INFRA_TYPES.join(", ")}.`
      );
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    options: { vmSize, billingMode, infraType },
  };
}

/**
 * Flattens WorkloadValidationErrors into a clean list of readable messages
 * suitable for JSON API error responses.
 */
export function flattenValidationErrors(
  errors: WorkloadValidationErrors
): string[] {
  const list = [
    errors.applicationName,
    errors.applicationType,
    errors.users,
    errors.trafficCurveSummary,
    errors.storageGb,
    errors.egressGbPerMonth,
    errors.osControlRequired,
    errors.dataOnCampus,
  ].filter(Boolean) as string[];

  return list;
}

/**
 * Reuses the existing pure recommendation, cost, and elasticity engines
 * to produce one complete estimate response payload.
 */
export function computeFullEstimate(
  workload: WorkloadModel,
  options: EstimateOptions
): EstimateResponsePayload {
  const rec = recommendCloud(workload);
  const costComparison = calculateMonthlyCosts(workload, {
    vmSize: options.vmSize,
    billingMode: options.billingMode,
  });
  const elasticity = simulateElasticity(
    workload.trafficCurveRps,
    options.infraType
  );

  return {
    configVersion: CLOUDWISE_CONFIG.version,
    workload,
    recommendation: {
      serviceModel: rec.service.model,
      deploymentModel: rec.deployment.model,
      service: rec.service,
      deployment: rec.deployment,
      traffic: rec.traffic,
      factorsConsidered: rec.factorsConsidered,
    },
    costComparison,
    elasticity,
  };
}

/** Validates a raw workload object from JSON using the shared validator. */
export function validateRawWorkload(raw: unknown) {
  const draft = toWorkloadDraft(raw);
  if (!draft) {
    return {
      valid: false as const,
      messages: ["Workload payload must be a JSON object."],
      details: null,
      model: undefined,
    };
  }

  const result = validateWorkload(draft);
  if (!result.valid || !result.model) {
    return {
      valid: false as const,
      messages: flattenValidationErrors(result.errors),
      details: result.errors,
      model: undefined,
    };
  }

  return {
    valid: true as const,
    messages: [] as string[],
    details: null,
    model: result.model,
  };
}
