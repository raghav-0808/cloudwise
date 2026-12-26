/**
 * CloudWise Monthly Cost Calculator Engine
 * ---------------------------------------------------------------------------
 * Pure TypeScript calculation functions using the exact ABES Cloud rate card
 * and configurable assumptions from src/lib/config.ts.
 *
 * Fixed month: 30 days = 720 hours.
 * All intermediate calculations keep full floating-point precision; currency
 * outputs are rounded cleanly to 2 decimal places.
 */

import {
  ABES_CLOUD_ASSUMPTIONS,
  ABES_CLOUD_PRICING,
  type ComputeBillingMode,
  type VmSize,
} from "../config.ts";
import type { WorkloadModel } from "../workload.ts";

export type CostOptionKey =
  | "onDemandIaas"
  | "reservedIaas"
  | "paas"
  | "saas"
  | "onPremise";

export interface CostCalculatorOptions {
  vmSize?: VmSize;
  billingMode?: ComputeBillingMode;
  targetUtilization?: number;
  minInstances?: number;
  saasChargesStorage?: boolean;
  saasChargesEgress?: boolean;
  onPremChargesStorage?: boolean;
  onPremChargesEgress?: boolean;
}

export interface CalculatedCostOption {
  key: CostOptionKey;
  label: string;
  shortLabel: string;
  compute: number;
  storage: number;
  dataTransfer: number;
  totalMonthly: number;
  /** Helpful metadata for transparent formula display in UI / API */
  details: {
    formulaSummary: string;
    unitsLabel: string;
    billedInstanceHours?: number;
    peakInstances?: number;
    effectiveHourlyRate?: number;
    amortizedCapex?: number;
    monthlyOpex?: number;
  };
}

export interface MonthlyCostReport {
  monthDays: number;
  monthHours: number;
  vmSize: VmSize;
  billingMode: ComputeBillingMode;
  targetUtilization: number;
  options: CalculatedCostOption[];
  cheapestOption: CalculatedCostOption;
  highestOption: CalculatedCostOption;
  monthlySpread: number;
}

/** Rounds currency values safely to 2 decimal places (avoids float artifacts). */
export function roundCurrency(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/** Formats INR currency showing decimals when non-zero (always up to 2 places). */
export function formatCurrencyINR(value: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(roundCurrency(value));
}

/**
 * Computes required instances for a given RPS load using target utilization
 * and a minimum instance floor.
 */
export function computeRequiredInstances(
  rps: number,
  capacityPerInstanceRps: number,
  targetUtilization: number = ABES_CLOUD_ASSUMPTIONS.sizingTargetUtilization,
  minInstances: number = ABES_CLOUD_ASSUMPTIONS.minInstances
): number {
  if (rps <= 0) return minInstances;
  const effectiveCapacity = capacityPerInstanceRps * targetUtilization;
  return Math.max(minInstances, Math.ceil(rps / effectiveCapacity));
}

export function getHourlyInstanceStats(
  trafficCurveRps: number[],
  capacityPerInstanceRps: number,
  targetUtilization: number = ABES_CLOUD_ASSUMPTIONS.sizingTargetUtilization,
  minInstances: number = ABES_CLOUD_ASSUMPTIONS.minInstances
) {
  const hourlyInstances = trafficCurveRps.map((rps) =>
    computeRequiredInstances(
      rps,
      capacityPerInstanceRps,
      targetUtilization,
      minInstances
    )
  );
  const dailyInstanceHours = hourlyInstances.reduce((sum, n) => sum + n, 0);
  const peakInstances =
    hourlyInstances.length > 0 ? Math.max(...hourlyInstances) : minInstances;

  return {
    hourlyInstances,
    dailyInstanceHours,
    monthlyVariableInstanceHours:
      dailyInstanceHours * ABES_CLOUD_PRICING.daysPerMonth,
    peakInstances,
    monthlyFixedPeakInstanceHours:
      peakInstances * ABES_CLOUD_PRICING.hoursPerMonth,
  };
}

/** Storage cost = storageGb × Rs. 2 / GB-month */
export function calculateStorageCost(
  storageGb: number,
  ratePerGbMonth: number = ABES_CLOUD_PRICING.storagePerGbMonth
): number {
  return roundCurrency(Math.max(0, storageGb) * ratePerGbMonth);
}

/** Data transfer out cost = egressGbPerMonth × Rs. 5 / GB */
export function calculateDataTransferCost(
  egressGbPerMonth: number,
  ratePerGb: number = ABES_CLOUD_PRICING.egressPerGb
): number {
  return roundCurrency(Math.max(0, egressGbPerMonth) * ratePerGb);
}

function resolveOptions(options: CostCalculatorOptions = {}) {
  return {
    vmSize: options.vmSize ?? ABES_CLOUD_ASSUMPTIONS.defaultVmSize,
    billingMode:
      options.billingMode ?? ABES_CLOUD_ASSUMPTIONS.defaultBillingMode,
    targetUtilization:
      options.targetUtilization ??
      ABES_CLOUD_ASSUMPTIONS.sizingTargetUtilization,
    minInstances: options.minInstances ?? ABES_CLOUD_ASSUMPTIONS.minInstances,
    saasChargesStorage:
      options.saasChargesStorage ?? ABES_CLOUD_ASSUMPTIONS.saasChargesStorage,
    saasChargesEgress:
      options.saasChargesEgress ?? ABES_CLOUD_ASSUMPTIONS.saasChargesEgress,
    onPremChargesStorage:
      options.onPremChargesStorage ??
      ABES_CLOUD_ASSUMPTIONS.onPremChargesStorage,
    onPremChargesEgress:
      options.onPremChargesEgress ?? ABES_CLOUD_ASSUMPTIONS.onPremChargesEgress,
  };
}

/** 1. On-Demand IaaS */
export function calculateOnDemandIaas(
  workload: WorkloadModel,
  options: CostCalculatorOptions = {}
): CalculatedCostOption {
  const cfg = resolveOptions(options);
  const hourlyRate = ABES_CLOUD_PRICING.vmHourlyRates[cfg.vmSize];
  const capacityRps = ABES_CLOUD_ASSUMPTIONS.vmCapacityRps[cfg.vmSize];
  const stats = getHourlyInstanceStats(
    workload.trafficCurveRps,
    capacityRps,
    cfg.targetUtilization,
    cfg.minInstances
  );

  const billedHours =
    cfg.billingMode === "fixed_peak"
      ? stats.monthlyFixedPeakInstanceHours
      : stats.monthlyVariableInstanceHours;

  const rawCompute = billedHours * hourlyRate;
  const rawStorage =
    workload.storageGb * ABES_CLOUD_PRICING.storagePerGbMonth;
  const rawTransfer =
    workload.egressGbPerMonth * ABES_CLOUD_PRICING.egressPerGb;

  const compute = roundCurrency(rawCompute);
  const storage = roundCurrency(rawStorage);
  const dataTransfer = roundCurrency(rawTransfer);
  const totalMonthly = roundCurrency(rawCompute + rawStorage + rawTransfer);

  const vmLabel = cfg.vmSize.charAt(0).toUpperCase() + cfg.vmSize.slice(1);
  return {
    key: "onDemandIaas",
    label: `On-Demand IaaS (${vmLabel} VM)`,
    shortLabel: "On-Demand",
    compute,
    storage,
    dataTransfer,
    totalMonthly,
    details: {
      formulaSummary: `${billedHours} instance-hrs × ₹${hourlyRate}/hr`,
      unitsLabel:
        cfg.billingMode === "fixed_peak"
          ? `${stats.peakInstances} peak VMs × 720 hrs`
          : `${stats.dailyInstanceHours} VM-hrs/day × 30 days`,
      billedInstanceHours: billedHours,
      peakInstances: stats.peakInstances,
      effectiveHourlyRate: hourlyRate,
    },
  };
}

/** 2. Reserved IaaS (40% discount, charged for ALL 720 hours) */
export function calculateReservedIaas(
  workload: WorkloadModel,
  options: CostCalculatorOptions = {}
): CalculatedCostOption {
  const cfg = resolveOptions(options);
  const baseRate = ABES_CLOUD_PRICING.vmHourlyRates[cfg.vmSize];
  const discountedRate =
    baseRate * (1 - ABES_CLOUD_PRICING.reservedDiscountRate);
  const capacityRps = ABES_CLOUD_ASSUMPTIONS.vmCapacityRps[cfg.vmSize];
  const stats = getHourlyInstanceStats(
    workload.trafficCurveRps,
    capacityRps,
    cfg.targetUtilization,
    cfg.minInstances
  );

  // Reserved is always charged for all 720 hours across peak reserved instances
  const billedHours = stats.monthlyFixedPeakInstanceHours;
  const rawCompute = billedHours * discountedRate;
  const rawStorage =
    workload.storageGb * ABES_CLOUD_PRICING.storagePerGbMonth;
  const rawTransfer =
    workload.egressGbPerMonth * ABES_CLOUD_PRICING.egressPerGb;

  const compute = roundCurrency(rawCompute);
  const storage = roundCurrency(rawStorage);
  const dataTransfer = roundCurrency(rawTransfer);
  const totalMonthly = roundCurrency(rawCompute + rawStorage + rawTransfer);

  const vmLabel = cfg.vmSize.charAt(0).toUpperCase() + cfg.vmSize.slice(1);
  return {
    key: "reservedIaas",
    label: `Reserved IaaS (${vmLabel} VM · 40% off)`,
    shortLabel: "Reserved",
    compute,
    storage,
    dataTransfer,
    totalMonthly,
    details: {
      formulaSummary: `${stats.peakInstances} VMs × 720 hrs × ₹${roundCurrency(
        discountedRate
      )}/hr (₹${baseRate} − 40%)`,
      unitsLabel: `Always billed for all 720 hrs/month`,
      billedInstanceHours: billedHours,
      peakInstances: stats.peakInstances,
      effectiveHourlyRate: roundCurrency(discountedRate),
    },
  };
}

/** 3. PaaS (Rs. 6 / instance / hour) */
export function calculatePaas(
  workload: WorkloadModel,
  options: CostCalculatorOptions = {}
): CalculatedCostOption {
  const cfg = resolveOptions(options);
  const hourlyRate = ABES_CLOUD_PRICING.paasHourlyRate;
  const stats = getHourlyInstanceStats(
    workload.trafficCurveRps,
    ABES_CLOUD_ASSUMPTIONS.paasCapacityRps,
    cfg.targetUtilization,
    cfg.minInstances
  );

  const billedHours =
    cfg.billingMode === "fixed_peak"
      ? stats.monthlyFixedPeakInstanceHours
      : stats.monthlyVariableInstanceHours;

  const rawCompute = billedHours * hourlyRate;
  const rawStorage =
    workload.storageGb * ABES_CLOUD_PRICING.storagePerGbMonth;
  const rawTransfer =
    workload.egressGbPerMonth * ABES_CLOUD_PRICING.egressPerGb;

  const compute = roundCurrency(rawCompute);
  const storage = roundCurrency(rawStorage);
  const dataTransfer = roundCurrency(rawTransfer);
  const totalMonthly = roundCurrency(rawCompute + rawStorage + rawTransfer);

  return {
    key: "paas",
    label: "PaaS (Managed Platform)",
    shortLabel: "PaaS",
    compute,
    storage,
    dataTransfer,
    totalMonthly,
    details: {
      formulaSummary: `${billedHours} instance-hrs × ₹${hourlyRate}/hr`,
      unitsLabel:
        cfg.billingMode === "fixed_peak"
          ? `${stats.peakInstances} peak instances × 720 hrs`
          : `${stats.dailyInstanceHours} inst-hrs/day × 30 days`,
      billedInstanceHours: billedHours,
      peakInstances: stats.peakInstances,
      effectiveHourlyRate: hourlyRate,
    },
  };
}

/** 4. SaaS (Rs. 150 / user / month) */
export function calculateSaas(
  workload: WorkloadModel,
  options: CostCalculatorOptions = {}
): CalculatedCostOption {
  const cfg = resolveOptions(options);
  const rawCompute = workload.users * ABES_CLOUD_PRICING.saasPerUserMonthly;
  const rawStorage = cfg.saasChargesStorage
    ? workload.storageGb * ABES_CLOUD_PRICING.storagePerGbMonth
    : 0;
  const rawTransfer = cfg.saasChargesEgress
    ? workload.egressGbPerMonth * ABES_CLOUD_PRICING.egressPerGb
    : 0;

  const compute = roundCurrency(rawCompute);
  const storage = roundCurrency(rawStorage);
  const dataTransfer = roundCurrency(rawTransfer);
  const totalMonthly = roundCurrency(rawCompute + rawStorage + rawTransfer);

  return {
    key: "saas",
    label: "SaaS (Per-User Subscription)",
    shortLabel: "SaaS",
    compute,
    storage,
    dataTransfer,
    totalMonthly,
    details: {
      formulaSummary: `${workload.users} users × ₹${ABES_CLOUD_PRICING.saasPerUserMonthly}/user/mo`,
      unitsLabel:
        cfg.saasChargesStorage && cfg.saasChargesEgress
          ? "Plus storage & egress rates"
          : "Bundled storage/egress assumption",
    },
  };
}

/** 5. On-Premise (Rs. 240,000 / 36 months + Rs. 3,000 monthly power & upkeep) */
export function calculateOnPremise(
  workload: WorkloadModel,
  options: CostCalculatorOptions = {}
): CalculatedCostOption {
  const cfg = resolveOptions(options);
  const rawAmortized =
    ABES_CLOUD_PRICING.onPremOneTimePurchase /
    ABES_CLOUD_PRICING.onPremAmortizationMonths;
  const rawOpex = ABES_CLOUD_PRICING.onPremMonthlyPowerAndUpkeep;
  const rawCompute = rawAmortized + rawOpex;

  const rawStorage = cfg.onPremChargesStorage
    ? workload.storageGb * ABES_CLOUD_PRICING.storagePerGbMonth
    : 0;
  const rawTransfer = cfg.onPremChargesEgress
    ? workload.egressGbPerMonth * ABES_CLOUD_PRICING.egressPerGb
    : 0;

  const compute = roundCurrency(rawCompute);
  const storage = roundCurrency(rawStorage);
  const dataTransfer = roundCurrency(rawTransfer);
  const totalMonthly = roundCurrency(rawCompute + rawStorage + rawTransfer);

  return {
    key: "onPremise",
    label: "On-Premise (Campus Server)",
    shortLabel: "On-Premise",
    compute,
    storage,
    dataTransfer,
    totalMonthly,
    details: {
      formulaSummary: `(₹2,40,000 ÷ 36) + ₹3,000 power & upkeep`,
      unitsLabel: "Amortized over 36 months (3 years)",
      amortizedCapex: roundCurrency(rawAmortized),
      monthlyOpex: rawOpex,
    },
  };
}

/**
 * Calculates monthly costs for ALL 5 options and highlights the cheapest one.
 */
export function calculateMonthlyCosts(
  workload: WorkloadModel,
  options: CostCalculatorOptions = {}
): MonthlyCostReport {
  const cfg = resolveOptions(options);

  const allOptions: CalculatedCostOption[] = [
    calculateOnDemandIaas(workload, cfg),
    calculateReservedIaas(workload, cfg),
    calculatePaas(workload, cfg),
    calculateSaas(workload, cfg),
    calculateOnPremise(workload, cfg),
  ];

  const cheapestOption = allOptions.reduce((min, cur) =>
    cur.totalMonthly < min.totalMonthly ? cur : min
  );
  const highestOption = allOptions.reduce((max, cur) =>
    cur.totalMonthly > max.totalMonthly ? cur : max
  );

  return {
    monthDays: ABES_CLOUD_PRICING.daysPerMonth,
    monthHours: ABES_CLOUD_PRICING.hoursPerMonth,
    vmSize: cfg.vmSize,
    billingMode: cfg.billingMode,
    targetUtilization: cfg.targetUtilization,
    options: allOptions,
    cheapestOption,
    highestOption,
    monthlySpread: roundCurrency(
      highestOption.totalMonthly - cheapestOption.totalMonthly
    ),
  };
}
