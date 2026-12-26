/**
 * CloudWise Rule-Based Recommendation Engine
 * ---------------------------------------------------------------------------
 * Pure TypeScript module (no React, no database, no randomness).
 * Every threshold and model description comes straight from src/lib/config.ts
 * so the engine and the "How We Decide" page stay 100% consistent.
 */

import {
  DEPLOYMENT_MODEL_PROFILES,
  RECOMMENDATION_CONFIG,
  SERVICE_MODEL_PROFILES,
} from "../config.ts";
import type { DeploymentModel, ServiceModel } from "../types.ts";
import type { WorkloadModel } from "../workload.ts";

export type TrafficPattern =
  | "Zero / Idle"
  | "Steady"
  | "Moderate / Variable"
  | "Highly Spiky";

export interface TrafficAnalysis {
  peakRps: number;
  minRps: number;
  avgRps: number;
  peakToAvgRatio: number;
  pattern: TrafficPattern;
}

export interface InputFactor {
  label: string;
  value: string;
  impact: string;
}

export interface AlternativeOption<T extends string> {
  model: T;
  label: string;
  reasonNotSelected: string;
}

export interface ModelDecision<T extends string> {
  model: T;
  label: string;
  summary: string;
  ruleId: string;
  ruleTitle: string;
  reasons: string[];
  advantages: readonly string[];
  disadvantages: readonly string[];
  alternatives: AlternativeOption<T>[];
}

export interface RecommendationResult {
  workloadName: string;
  applicationType: string;
  traffic: TrafficAnalysis;
  service: ModelDecision<ServiceModel>;
  deployment: ModelDecision<DeploymentModel>;
  factorsConsidered: InputFactor[];
}

const ALL_SERVICE_MODELS: readonly ServiceModel[] = ["IaaS", "PaaS", "SaaS"];
const ALL_DEPLOYMENT_MODELS: readonly DeploymentModel[] = [
  "Public",
  "Private",
  "Hybrid",
  "Community",
];

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Computes descriptive 24-hour traffic characteristics from the 24 RPS values.
 */
export function analyzeTraffic(trafficCurveRps: number[]): TrafficAnalysis {
  if (trafficCurveRps.length === 0) {
    return {
      peakRps: 0,
      minRps: 0,
      avgRps: 0,
      peakToAvgRatio: 1,
      pattern: "Zero / Idle",
    };
  }

  const peakRps = Math.max(...trafficCurveRps);
  const minRps = Math.min(...trafficCurveRps);
  const total = trafficCurveRps.reduce((sum, v) => sum + v, 0);
  const avgRps = round2(total / trafficCurveRps.length);

  if (peakRps === 0 || avgRps === 0) {
    return {
      peakRps: 0,
      minRps: 0,
      avgRps: 0,
      peakToAvgRatio: 1,
      pattern: "Zero / Idle",
    };
  }

  const peakToAvgRatio = round2(peakRps / avgRps);
  const { moderatePeakToAvgRatio, spikyPeakToAvgRatio } =
    RECOMMENDATION_CONFIG.traffic;

  let pattern: TrafficPattern = "Steady";
  if (peakToAvgRatio >= spikyPeakToAvgRatio) {
    pattern = "Highly Spiky";
  } else if (peakToAvgRatio >= moderatePeakToAvgRatio) {
    pattern = "Moderate / Variable";
  }

  return {
    peakRps,
    minRps,
    avgRps,
    peakToAvgRatio,
    pattern,
  };
}

function evaluateServiceModel(
  workload: WorkloadModel,
  traffic: TrafficAnalysis
): ModelDecision<ServiceModel> {
  const cfg = RECOMMENDATION_CONFIG.service;
  let model: ServiceModel;
  let ruleId: string;
  let ruleTitle: string;
  const reasons: string[] = [];

  const isSaasEligibleApp = cfg.saasEligibleAppTypes.includes(
    workload.applicationType
  );

  // Rule S1: Explicit OS-level control always requires IaaS
  if (workload.osControlRequired) {
    model = "IaaS";
    ruleId = "S1";
    ruleTitle = "OS-level control required";
    reasons.push(
      "OS-level control is set to Yes, so your team needs root access and custom OS configuration that only IaaS offers."
    );
    if (workload.storageGb >= cfg.highStorageGbForIaas) {
      reasons.push(
        `Large storage requirement (${workload.storageGb} GB) also benefits from dedicated disk tuning.`
      );
    }
    if (traffic.peakRps >= cfg.highPeakRpsForIaas) {
      reasons.push(
        `High peak traffic (${traffic.peakRps} RPS) favors granular compute and networking control.`
      );
    }
  }
  // Rule S2: Extreme storage or peak traffic scale favors IaaS
  else if (
    workload.storageGb >= cfg.highStorageGbForIaas ||
    traffic.peakRps >= cfg.highPeakRpsForIaas
  ) {
    model = "IaaS";
    ruleId = "S2";
    ruleTitle = "Very high storage or peak traffic";
    if (workload.storageGb >= cfg.highStorageGbForIaas) {
      reasons.push(
        `Storage (${workload.storageGb} GB) meets or exceeds the ${cfg.highStorageGbForIaas} GB threshold for dedicated IaaS tuning.`
      );
    }
    if (traffic.peakRps >= cfg.highPeakRpsForIaas) {
      reasons.push(
        `Peak traffic (${traffic.peakRps} RPS) meets or exceeds the ${cfg.highPeakRpsForIaas} RPS threshold where granular VM scaling excels.`
      );
    }
    reasons.push(
      "Even without OS-level control required, workloads at this scale benefit from full infrastructure control."
    );
  }
  // Rule S3: Small, steady, flexible institutional workload fits turnkey SaaS
  else if (
    !workload.dataOnCampus &&
    isSaasEligibleApp &&
    traffic.pattern === "Steady" &&
    workload.users <= cfg.saasMaxUsers &&
    workload.storageGb <= cfg.saasMaxStorageGb
  ) {
    model = "SaaS";
    ruleId = "S3";
    ruleTitle = "Standard, small, steady institutional app";
    reasons.push(
      `${workload.applicationType} is a standard institutional workload well served by ready-to-use SaaS products.`
    );
    reasons.push(
      `Steady traffic (${traffic.peakToAvgRatio}× peak-to-average ratio), ${workload.users} users (≤ ${cfg.saasMaxUsers}), and ${workload.storageGb} GB storage (≤ ${cfg.saasMaxStorageGb} GB) fit turnkey subscription tiers.`
    );
    reasons.push(
      "Neither OS-level control nor on-campus data residency is required, minimizing maintenance overhead."
    );
  }
  // Rule S4: Balanced default is PaaS
  else {
    model = "PaaS";
    ruleId = "S4";
    ruleTitle = "Balanced default for variable/custom apps";
    reasons.push(
      "OS-level control is not required, so PaaS saves team effort by handling OS patching and runtime upkeep."
    );
    if (traffic.pattern === "Highly Spiky" || traffic.pattern === "Moderate / Variable") {
      reasons.push(
        `${traffic.pattern} traffic (${traffic.peakToAvgRatio}× peak-to-avg ratio) benefits from managed platform autoscaling.`
      );
    }
    if (workload.users > cfg.saasMaxUsers) {
      reasons.push(
        `User base (${workload.users.toLocaleString("en-IN")} users) exceeds the ${cfg.saasMaxUsers}-user SaaS threshold, making PaaS more flexible and cost-controllable.`
      );
    }
    if (workload.dataOnCampus) {
      reasons.push(
        "On-campus data residency rules out standard multi-tenant public SaaS options."
      );
    }
    if (!isSaasEligibleApp) {
      reasons.push(
        `${workload.applicationType} typically benefits from custom application code hosted on a managed runtime rather than off-the-shelf SaaS.`
      );
    }
    if (workload.storageGb > cfg.saasMaxStorageGb) {
      reasons.push(
        `Storage (${workload.storageGb} GB) exceeds the ${cfg.saasMaxStorageGb} GB SaaS threshold while staying below the ${cfg.highStorageGbForIaas} GB IaaS threshold.`
      );
    }
  }

  const profile = SERVICE_MODEL_PROFILES[model];

  const alternatives: AlternativeOption<ServiceModel>[] = ALL_SERVICE_MODELS.filter(
    (m) => m !== model
  ).map((alt) => ({
    model: alt,
    label: SERVICE_MODEL_PROFILES[alt].label,
    reasonNotSelected: explainServiceAlternative(alt, model, workload, traffic),
  }));

  return {
    model,
    label: profile.label,
    summary: profile.summary,
    ruleId,
    ruleTitle,
    reasons,
    advantages: profile.advantages,
    disadvantages: profile.disadvantages,
    alternatives,
  };
}

function explainServiceAlternative(
  alt: ServiceModel,
  selected: ServiceModel,
  workload: WorkloadModel,
  traffic: TrafficAnalysis
): string {
  const cfg = RECOMMENDATION_CONFIG.service;

  if (alt === "IaaS") {
    return "Adds OS patching and server management overhead that isn't needed because OS control is No and workload scale is below IaaS thresholds.";
  }

  if (alt === "PaaS") {
    if (selected === "IaaS") {
      if (workload.osControlRequired) {
        return "Does not grant the root/OS-level control marked as required for this workload.";
      }
      return `Less granular hardware/disk tuning than IaaS for ${workload.storageGb} GB storage or ${traffic.peakRps} RPS peak traffic.`;
    }
    return "Requires building and maintaining custom app code when a turnkey SaaS subscription already fits this small, steady institutional workload.";
  }

  // alt === "SaaS"
  if (workload.osControlRequired) {
    return "Cannot provide OS-level or root server access.";
  }
  if (workload.dataOnCampus) {
    return "Standard SaaS services rarely satisfy strict on-campus data residency requirements.";
  }
  if (!cfg.saasEligibleAppTypes.includes(workload.applicationType)) {
    return `Too rigid for a custom "${workload.applicationType}" application.`;
  }
  if (traffic.pattern !== "Steady") {
    return `Traffic is ${traffic.pattern} (${traffic.peakToAvgRatio}× peak-to-avg); SaaS works best for flat, steady usage.`;
  }
  if (workload.users > cfg.saasMaxUsers) {
    return `User count (${workload.users}) exceeds the ${cfg.saasMaxUsers}-user threshold for turnkey SaaS.`;
  }
  return `Storage (${workload.storageGb} GB) exceeds the ${cfg.saasMaxStorageGb} GB SaaS threshold.`;
}

function evaluateDeploymentModel(
  workload: WorkloadModel,
  traffic: TrafficAnalysis
): ModelDecision<DeploymentModel> {
  const cfg = RECOMMENDATION_CONFIG.deployment;
  let model: DeploymentModel;
  let ruleId: string;
  let ruleTitle: string;
  const reasons: string[] = [];

  const isCommunityEligible = cfg.communityEligibleAppTypes.includes(
    workload.applicationType
  );

  // Rule D4 shortcut: data allowed off campus -> Public
  if (!workload.dataOnCampus) {
    model = "Public";
    ruleId = "D4";
    ruleTitle = "Flexible residency (default)";
    reasons.push(
      "Data is not restricted to campus, unlocking elastic Public Cloud regions with zero campus hardware investment."
    );
    if (traffic.pattern === "Highly Spiky" || traffic.pattern === "Moderate / Variable") {
      reasons.push(
        `${traffic.pattern} traffic (${traffic.peakToAvgRatio}× peak-to-avg) makes pay-as-you-go cloud scaling much more efficient than fixed servers.`
      );
    }
    if (workload.egressGbPerMonth >= cfg.highEgressGbForHybrid) {
      reasons.push(
        `High outbound transfer (${workload.egressGbPerMonth} GB/mo) is easily served by Public Cloud networking.`
      );
    }
  }
  // Rule D1: On-campus data + bursty traffic or high egress -> Hybrid
  else if (
    traffic.pattern === "Highly Spiky" ||
    workload.egressGbPerMonth >= cfg.highEgressGbForHybrid
  ) {
    model = "Hybrid";
    ruleId = "D1";
    ruleTitle = "On-campus data + bursty traffic or high egress";
    reasons.push(
      "Sensitive data must remain on campus, ruling out a pure Public Cloud deployment."
    );
    if (traffic.pattern === "Highly Spiky") {
      reasons.push(
        `Highly spiky traffic (${traffic.peakToAvgRatio}× peak-to-avg) would waste significant campus hardware if provisioned solely for peaks.`
      );
    }
    if (workload.egressGbPerMonth >= cfg.highEgressGbForHybrid) {
      reasons.push(
        `Outbound transfer (${workload.egressGbPerMonth} GB/mo) meets or exceeds the ${cfg.highEgressGbForHybrid} GB/mo threshold, favoring cloud offloading.`
      );
    }
    reasons.push(
      "Hybrid keeps core records on campus while bursting compute and delivery traffic to public cloud."
    );
  }
  // Rule D2: On-campus institutional app without custom OS -> Community
  else if (isCommunityEligible && !workload.osControlRequired) {
    model = "Community";
    ruleId = "D2";
    ruleTitle = "Shared institutional workload on campus";
    reasons.push(
      "Data must remain on campus, so open Public Cloud is excluded."
    );
    reasons.push(
      `${workload.applicationType} is a standardized institutional app without OS-level lock-in, ideal for a Community Cloud shared among partner colleges.`
    );
    reasons.push(
      "Sharing compliant infrastructure lowers capital and staffing costs compared to building an isolated Private Cloud."
    );
  }
  // Rule D3: Strict on-campus residency fallback -> Private
  else {
    model = "Private";
    ruleId = "D3";
    ruleTitle = "Strict on-campus residency & dedicated control";
    reasons.push(
      "Data must remain on campus with dedicated governance and isolation."
    );
    if (workload.osControlRequired) {
      reasons.push(
        "OS-level control is required, making a dedicated single-tenant Private Cloud safer than shared infrastructure."
      );
    } else if (!isCommunityEligible) {
      reasons.push(
        `${workload.applicationType} is not a standardized multi-campus system suited to Community Cloud sharing.`
      );
    }
    reasons.push(
      `Predictable traffic (${traffic.pattern}, ${traffic.peakToAvgRatio}× peak-to-avg) and moderate egress (${workload.egressGbPerMonth} GB/mo) fit fixed campus capacity well.`
    );
  }

  const profile = DEPLOYMENT_MODEL_PROFILES[model];

  const alternatives: AlternativeOption<DeploymentModel>[] =
    ALL_DEPLOYMENT_MODELS.filter((m) => m !== model).map((alt) => ({
      model: alt,
      label: DEPLOYMENT_MODEL_PROFILES[alt].label,
      reasonNotSelected: explainDeploymentAlternative(alt, workload, traffic),
    }));

  return {
    model,
    label: profile.label,
    summary: profile.summary,
    ruleId,
    ruleTitle,
    reasons,
    advantages: profile.advantages,
    disadvantages: profile.disadvantages,
    alternatives,
  };
}

function explainDeploymentAlternative(
  alt: DeploymentModel,
  workload: WorkloadModel,
  traffic: TrafficAnalysis
): string {
  const cfg = RECOMMENDATION_CONFIG.deployment;

  if (alt === "Public") {
    return "Cannot satisfy the requirement that data must remain on campus.";
  }

  if (alt === "Private") {
    if (!workload.dataOnCampus) {
      return "Adds expensive upfront hardware and campus maintenance even though data is allowed off campus.";
    }
    if (
      traffic.pattern === "Highly Spiky" ||
      workload.egressGbPerMonth >= cfg.highEgressGbForHybrid
    ) {
      return "Pure on-campus hardware would sit heavily idle outside peak hours or struggle with high outbound egress.";
    }
    return "More expensive than sharing compliant infrastructure across partner institutions in a Community Cloud.";
  }

  if (alt === "Hybrid") {
    if (!workload.dataOnCampus) {
      return "Adds cross-network complexity without a residency requirement forcing data onto campus.";
    }
    return `Traffic (${traffic.pattern}) and egress (${workload.egressGbPerMonth} GB/mo) stay below Hybrid burst thresholds, avoiding extra integration complexity.`;
  }

  // alt === "Community"
  if (!workload.dataOnCampus) {
    return "Unnecessary multi-institution governance overhead when Public Cloud is already permitted.";
  }
  if (
    traffic.pattern === "Highly Spiky" ||
    workload.egressGbPerMonth >= cfg.highEgressGbForHybrid
  ) {
    return "Partner community clouds typically lack the burst capacity and egress headroom needed for spiky or high-transfer loads.";
  }
  if (workload.osControlRequired) {
    return "Custom OS-level control conflicts with standardized shared Community Cloud infrastructure.";
  }
  return `"${workload.applicationType}" is not categorized as a standard shared campus workload (College ERP / Educational Platform).`;
}

/**
 * Main entry point: deterministically evaluates a validated WorkloadModel
 * and returns a fully explained Service + Deployment recommendation.
 */
export function recommendCloud(workload: WorkloadModel): RecommendationResult {
  const traffic = analyzeTraffic(workload.trafficCurveRps);
  const service = evaluateServiceModel(workload, traffic);
  const deployment = evaluateDeploymentModel(workload, traffic);

  const factorsConsidered: InputFactor[] = [
    {
      label: "Application Type",
      value: workload.applicationType,
      impact: "Checks eligibility for turnkey SaaS and shared Community Cloud.",
    },
    {
      label: "OS-Level Control",
      value: workload.osControlRequired ? "Yes (Required)" : "No",
      impact: workload.osControlRequired
        ? "Forces IaaS (Rule S1) and prevents Community sharing."
        : "Unlocks managed PaaS, SaaS, or Community Cloud.",
    },
    {
      label: "Data Must Remain On Campus",
      value: workload.dataOnCampus ? "Yes (Restricted)" : "No (Flexible)",
      impact: workload.dataOnCampus
        ? "Excludes pure Public Cloud and Public SaaS."
        : "Enables Public Cloud elasticity and lower upfront cost.",
    },
    {
      label: "Number of Users",
      value: `${workload.users.toLocaleString("en-IN")} users`,
      impact:
        workload.users <= RECOMMENDATION_CONFIG.service.saasMaxUsers
          ? `Within SaaS threshold (≤ ${RECOMMENDATION_CONFIG.service.saasMaxUsers}).`
          : `Above SaaS threshold (> ${RECOMMENDATION_CONFIG.service.saasMaxUsers}).`,
    },
    {
      label: "Traffic Pattern (24h)",
      value: `${traffic.pattern} (${traffic.peakToAvgRatio}× ratio)`,
      impact: `Peak ${traffic.peakRps} RPS · Avg ${traffic.avgRps} RPS · Min ${traffic.minRps} RPS.`,
    },
    {
      label: "Storage Required",
      value: `${workload.storageGb.toLocaleString("en-IN")} GB`,
      impact:
        workload.storageGb >= RECOMMENDATION_CONFIG.service.highStorageGbForIaas
          ? `High storage (≥ ${RECOMMENDATION_CONFIG.service.highStorageGbForIaas} GB) triggers IaaS.`
          : workload.storageGb <= RECOMMENDATION_CONFIG.service.saasMaxStorageGb
          ? `Within SaaS storage cap (≤ ${RECOMMENDATION_CONFIG.service.saasMaxStorageGb} GB).`
          : "Moderate storage suits PaaS or IaaS.",
    },
    {
      label: "Data Transfer Out (Egress)",
      value: `${workload.egressGbPerMonth.toLocaleString("en-IN")} GB / mo`,
      impact:
        workload.egressGbPerMonth >=
        RECOMMENDATION_CONFIG.deployment.highEgressGbForHybrid
          ? `High egress (≥ ${RECOMMENDATION_CONFIG.deployment.highEgressGbForHybrid} GB/mo) triggers Hybrid if on campus.`
          : "Moderate egress fits standard networking tiers.",
    },
  ];

  return {
    workloadName: workload.applicationName,
    applicationType: workload.applicationType,
    traffic,
    service,
    deployment,
    factorsConsidered,
  };
}
