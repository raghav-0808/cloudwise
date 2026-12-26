/**
 * CloudWise 24-Hour Elasticity Simulator Engine
 * ---------------------------------------------------------------------------
 * Pure TypeScript module (no React, no database, no randomness).
 *
 * Official System Parameters (from src/lib/config.ts):
 * - Target utilisation = 70%
 * - Minimum instances  = 1
 * - Scale-up delay     = 1 hour (newly requested instances ONLY serve traffic
 *                        starting from the NEXT hour)
 * - Capacities (100%):
 *     Small VM  = 100 RPS (Rs. 4/hr)
 *     Medium VM = 200 RPS (Rs. 8/hr)
 *     Large VM  = 400 RPS (Rs. 16/hr)
 *     PaaS      = 150 RPS (Rs. 6/hr)
 *
 * Scaling Policy:
 * - Hour 0 starts with `actualInstances = minInstances` (1).
 * - At every hour h:
 *     required(h) = max(1, ceil(traffic(h) / (capacity * 0.70)))
 *     availableCapacity(h) = actualInstances(h) * capacity
 *     slaBreach(h) = traffic(h) > availableCapacity(h)
 * - End of hour h -> transition to hour h+1:
 *     - Scale-UP   (required(h) > actual(h)): request extra instances; they
 *                  boot during hour h and become ready at hour h+1.
 *     - Scale-DOWN (required(h) < actual(h)): release excess instances at end
 *                  of hour h so hour h+1 runs max(minInstances, required(h)).
 *     - STEADY     (required(h) === actual(h)): no change.
 */

import {
  ABES_CLOUD_ASSUMPTIONS,
  ABES_CLOUD_PRICING,
  ELASTICITY_CONFIG,
  type InfraType,
} from "../config.ts";
import { computeRequiredInstances, roundCurrency } from "./cost.ts";

export type ScalingEvent = "scale-up" | "scale-down" | "steady";

export interface InfraProfile {
  id: InfraType;
  label: string;
  shortLabel: string;
  capacityRps: number;
  effectiveCapacityRps: number; // capacity * 0.70
  hourlyRate: number;
}

export interface ElasticityHourRow {
  hour: number;
  hourLabel: string;
  trafficRps: number;
  requiredInstances: number;
  actualInstances: number;
  fixedPeakInstances: number;
  availableCapacityRps: number;
  targetCapacityRps: number;
  utilizationPercent: number;
  aboveTargetUtilization: boolean;
  slaBreach: boolean;
  event: ScalingEvent;
  eventDelta: number; // +N for scale-up, -N for scale-down, 0 for steady
  requestedNextInstances: number;
  eventNote: string;
}

export interface ElasticitySimulationResult {
  infra: InfraProfile;
  targetUtilization: number;
  minInstances: number;
  scaleUpDelayHours: number;
  fixedPeakInstances: number;
  fixedInstanceHoursPerDay: number;
  dynamicInstanceHoursPerDay: number;
  requiredInstanceHoursPerDay: number;
  fixedDailyCost: number;
  dynamicDailyCost: number;
  dailyMoneySaved: number;
  monthlyMoneySaved: number;
  overProvisioningWastePercent: number;
  slaBreachHours: number;
  aboveTargetHours: number;
  scaleUpEvents: number;
  scaleDownEvents: number;
  hourly: ElasticityHourRow[];
}

export function getInfraProfile(infraType: InfraType): InfraProfile {
  const target = ELASTICITY_CONFIG.targetUtilization;
  if (infraType === "paas") {
    const cap = ABES_CLOUD_ASSUMPTIONS.paasCapacityRps;
    return {
      id: "paas",
      label: "PaaS Instance (150 RPS · ₹6/hr)",
      shortLabel: "PaaS",
      capacityRps: cap,
      effectiveCapacityRps: Math.round(cap * target * 100) / 100,
      hourlyRate: ABES_CLOUD_PRICING.paasHourlyRate,
    };
  }

  const cap = ABES_CLOUD_ASSUMPTIONS.vmCapacityRps[infraType];
  const rate = ABES_CLOUD_PRICING.vmHourlyRates[infraType];
  const name = infraType.charAt(0).toUpperCase() + infraType.slice(1);
  return {
    id: infraType,
    label: `${name} VM (${cap} RPS · ₹${rate}/hr)`,
    shortLabel: `${name} VM`,
    capacityRps: cap,
    effectiveCapacityRps: Math.round(cap * target * 100) / 100,
    hourlyRate: rate,
  };
}

export const ALL_INFRA_PROFILES: InfraProfile[] = [
  getInfraProfile("small"),
  getInfraProfile("medium"),
  getInfraProfile("large"),
  getInfraProfile("paas"),
];

function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/**
 * Runs the 24-hour elasticity simulation with strict 1-hour scale-up delay.
 */
export function simulateElasticity(
  trafficCurveRps: number[],
  infraType: InfraType = "medium"
): ElasticitySimulationResult {
  if (!Array.isArray(trafficCurveRps) || trafficCurveRps.length !== 24) {
    throw new Error(
      `Elasticity simulator requires exactly 24 hourly RPS values (received ${
        Array.isArray(trafficCurveRps) ? trafficCurveRps.length : "invalid"
      }).`
    );
  }

  const infra = getInfraProfile(infraType);
  const { targetUtilization, minInstances, scaleUpDelayHours } =
    ELASTICITY_CONFIG;

  // Step 1: Compute required instances for every hour
  const requiredPerHour = trafficCurveRps.map((rps) => {
    const safeRps = Math.max(0, Number.isFinite(rps) ? rps : 0);
    return computeRequiredInstances(
      safeRps,
      infra.capacityRps,
      targetUtilization,
      minInstances
    );
  });

  // Step 2: Fixed peak provisioning requirement across the 24-hour window
  const fixedPeakInstances = Math.max(minInstances, ...requiredPerHour);

  // Step 3: Simulate hour-by-hour with 1-hour scale-up delay
  let actualRunning = Math.max(
    minInstances,
    ELASTICITY_CONFIG.initialInstancesAtHour0
  );

  const hourly: ElasticityHourRow[] = [];
  let dynamicInstanceHoursPerDay = 0;
  let requiredInstanceHoursPerDay = 0;
  let slaBreachHours = 0;
  let aboveTargetHours = 0;
  let scaleUpEvents = 0;
  let scaleDownEvents = 0;

  for (let hour = 0; hour < 24; hour++) {
    const trafficRps = Math.max(0, Number.isFinite(trafficCurveRps[hour]) ? trafficCurveRps[hour] : 0);
    const requiredInstances = requiredPerHour[hour];
    const actualInstances = actualRunning;

    // Available capacity at this hour comes ONLY from currently running instances
    const availableCapacityRps = actualInstances * infra.capacityRps;
    const targetCapacityRps = round2(availableCapacityRps * targetUtilization);
    const utilizationPercent =
      availableCapacityRps > 0
        ? round2((trafficRps / availableCapacityRps) * 100)
        : 0;

    const slaBreach = trafficRps > availableCapacityRps;
    const aboveTargetUtilization =
      !slaBreach && trafficRps > targetCapacityRps;

    if (slaBreach) slaBreachHours += 1;
    if (aboveTargetUtilization) aboveTargetHours += 1;

    // Determine scaling decision triggered during this hour (effective NEXT hour)
    let event: ScalingEvent = "steady";
    let eventDelta = 0;
    let nextInstances = actualInstances;
    let eventNote = "Capacity matches demand";

    if (requiredInstances > actualInstances) {
      event = "scale-up";
      eventDelta = requiredInstances - actualInstances;
      nextInstances = requiredInstances;
      scaleUpEvents += 1;
      eventNote =
        hour < 23
          ? `Requested +${eventDelta} (ready at ${(hour + 1)
              .toString()
              .padStart(2, "0")}:00)`
          : `Requested +${eventDelta} (ready next cycle)`;
    } else if (requiredInstances < actualInstances) {
      event = "scale-down";
      eventDelta = requiredInstances - actualInstances; // negative number
      nextInstances = Math.max(minInstances, requiredInstances);
      scaleDownEvents += 1;
      eventNote =
        hour < 23
          ? `Scaled ${eventDelta} (effective ${(hour + 1)
              .toString()
              .padStart(2, "0")}:00)`
          : `Scaled ${eventDelta} (effective next cycle)`;
    }

    dynamicInstanceHoursPerDay += actualInstances;
    requiredInstanceHoursPerDay += requiredInstances;

    hourly.push({
      hour,
      hourLabel: `${hour.toString().padStart(2, "0")}:00`,
      trafficRps,
      requiredInstances,
      actualInstances,
      fixedPeakInstances,
      availableCapacityRps,
      targetCapacityRps,
      utilizationPercent,
      aboveTargetUtilization,
      slaBreach,
      event,
      eventDelta,
      requestedNextInstances: nextInstances,
      eventNote,
    });

    // Apply transition for the NEXT hour (enforcing 1-hour scale-up delay!)
    actualRunning = nextInstances;
  }

  const fixedInstanceHoursPerDay = fixedPeakInstances * 24;
  const rawWastePercent =
    fixedInstanceHoursPerDay > 0
      ? ((fixedInstanceHoursPerDay - dynamicInstanceHoursPerDay) /
          fixedInstanceHoursPerDay) *
        100
      : 0;
  const overProvisioningWastePercent = round2(Math.max(0, rawWastePercent));

  const fixedDailyCost = roundCurrency(
    fixedInstanceHoursPerDay * infra.hourlyRate
  );
  const dynamicDailyCost = roundCurrency(
    dynamicInstanceHoursPerDay * infra.hourlyRate
  );
  const dailyMoneySaved = roundCurrency(
    (fixedInstanceHoursPerDay - dynamicInstanceHoursPerDay) * infra.hourlyRate
  );
  const monthlyMoneySaved = roundCurrency(
    dailyMoneySaved * ABES_CLOUD_PRICING.daysPerMonth
  );

  return {
    infra,
    targetUtilization,
    minInstances,
    scaleUpDelayHours,
    fixedPeakInstances,
    fixedInstanceHoursPerDay,
    dynamicInstanceHoursPerDay,
    requiredInstanceHoursPerDay,
    fixedDailyCost,
    dynamicDailyCost,
    dailyMoneySaved,
    monthlyMoneySaved,
    overProvisioningWastePercent,
    slaBreachHours,
    aboveTargetHours,
    scaleUpEvents,
    scaleDownEvents,
    hourly,
  };
}
