import test from "node:test";
import assert from "node:assert/strict";
import {
  calculateDataTransferCost,
  calculateMonthlyCosts,
  calculateOnDemandIaas,
  calculateOnPremise,
  calculatePaas,
  calculateReservedIaas,
  calculateSaas,
  calculateStorageCost,
  computeRequiredInstances,
  roundCurrency,
} from "../cost.ts";
import type { WorkloadModel } from "../../workload.ts";

function makeWorkload(overrides: Partial<WorkloadModel> = {}): WorkloadModel {
  return {
    applicationName: "Cost Test App",
    applicationType: "College ERP",
    users: 100,
    trafficTemplate: "custom",
    // Flat 120 RPS for all 24 hours
    trafficCurveRps: Array.from({ length: 24 }, () => 120),
    storageGb: 100,
    egressGbPerMonth: 50,
    osControlRequired: false,
    dataOnCampus: false,
    ...overrides,
  };
}

test("roundCurrency handles floating-point decimals accurately", () => {
  assert.equal(roundCurrency(240000 / 36), 6666.67);
  assert.equal(roundCurrency(1.005), 1.01);
  assert.equal(roundCurrency(0.1 + 0.2), 0.3);
});

test("computeRequiredInstances enforces 70% target utilization and min 1 instance", () => {
  // Zero traffic keeps minimum 1 instance
  assert.equal(computeRequiredInstances(0, 200, 0.7, 1), 1);
  // Small VM (cap 100 * 0.7 = 70): 70 -> 1, 71 -> 2
  assert.equal(computeRequiredInstances(70, 100, 0.7, 1), 1);
  assert.equal(computeRequiredInstances(71, 100, 0.7, 1), 2);
  // Medium VM (cap 200 * 0.7 = 140): 120 -> 1, 141 -> 2
  assert.equal(computeRequiredInstances(120, 200, 0.7, 1), 1);
  assert.equal(computeRequiredInstances(141, 200, 0.7, 1), 2);
  // Large VM (cap 400 * 0.7 = 280): 280 -> 1, 281 -> 2
  assert.equal(computeRequiredInstances(280, 400, 0.7, 1), 1);
  assert.equal(computeRequiredInstances(281, 400, 0.7, 1), 2);
});

test("storage and data transfer cost functions handle integers and decimals", () => {
  assert.equal(calculateStorageCost(0), 0);
  assert.equal(calculateStorageCost(100), 200);
  assert.equal(calculateStorageCost(12.55), 25.1);

  assert.equal(calculateDataTransferCost(0), 0);
  assert.equal(calculateDataTransferCost(50), 250);
  assert.equal(calculateDataTransferCost(3.33), 16.65);
});

test("On-Demand IaaS calculates Small, Medium, and Large VM rates with official capacities", () => {
  const wl = makeWorkload(); // 120 RPS flat, 100 GB storage (₹200), 50 GB egress (₹250)

  // Small VM (100 * 0.7 = 70): ceil(120/70) = 2 VMs -> 2 * 720 = 1440 hrs * ₹4 = ₹5760
  const small = calculateOnDemandIaas(wl, {
    vmSize: "small",
    billingMode: "fixed_peak",
  });
  assert.equal(small.compute, 5760);
  assert.equal(small.storage, 200);
  assert.equal(small.dataTransfer, 250);
  assert.equal(small.totalMonthly, 6210);

  // Medium VM (200 * 0.7 = 140): ceil(120/140) = 1 VM -> 720 hrs * ₹8 = ₹5760
  const medium = calculateOnDemandIaas(wl, {
    vmSize: "medium",
    billingMode: "fixed_peak",
  });
  assert.equal(medium.compute, 5760);
  assert.equal(medium.totalMonthly, 6210);

  // Large VM (400 * 0.7 = 280): ceil(120/280) = 1 VM -> 720 hrs * ₹16 = ₹11520
  const large = calculateOnDemandIaas(wl, {
    vmSize: "large",
    billingMode: "fixed_peak",
  });
  assert.equal(large.compute, 11520);
  assert.equal(large.totalMonthly, 11970);
});

test("On-Demand variable_hourly charges only active hourly instances × 30 days", () => {
  // 20 hrs at 20 RPS (1 Medium VM), 4 hrs at 220 RPS (eff 140 -> 2 Medium VMs)
  const curve = [
    ...Array.from({ length: 20 }, () => 20),
    ...Array.from({ length: 4 }, () => 220),
  ];
  const wl = makeWorkload({ trafficCurveRps: curve });

  const variable = calculateOnDemandIaas(wl, {
    vmSize: "medium",
    billingMode: "variable_hourly",
  });
  // Daily = 20*1 + 4*2 = 28 VM-hrs; Monthly = 28*30 = 840 hrs * ₹8 = ₹6720
  assert.equal(variable.details.billedInstanceHours, 840);
  assert.equal(variable.compute, 6720);
  assert.equal(variable.totalMonthly, 6720 + 200 + 250);

  const fixed = calculateOnDemandIaas(wl, {
    vmSize: "medium",
    billingMode: "fixed_peak",
  });
  assert.equal(fixed.details.billedInstanceHours, 1440);
  assert.equal(fixed.compute, 11520);
});

test("Reserved IaaS applies exact 40% discount across ALL 720 hours", () => {
  const wl = makeWorkload(); // 120 RPS on Medium VM -> 1 VM -> 720 hrs
  // Base ₹8/hr -> 40% discount -> ₹4.80/hr -> 720 * 4.80 = ₹3456
  const res = calculateReservedIaas(wl, { vmSize: "medium" });
  assert.equal(res.details.effectiveHourlyRate, 4.8);
  assert.equal(res.details.billedInstanceHours, 720);
  assert.equal(res.compute, 3456);
  assert.equal(res.storage, 200);
  assert.equal(res.dataTransfer, 250);
  assert.equal(res.totalMonthly, 3906);
});

test("PaaS charges Rs. 6/hour per instance with official 150 RPS capacity", () => {
  // 120 RPS on PaaS (150 * 0.7 = 105) -> ceil(120/105) = 2 instances -> 1440 * ₹6 = ₹8640
  const wl = makeWorkload();
  const paas = calculatePaas(wl, { billingMode: "fixed_peak" });
  assert.equal(paas.compute, 8640);
  assert.equal(paas.storage, 200);
  assert.equal(paas.dataTransfer, 250);
  assert.equal(paas.totalMonthly, 9090);
});

test("SaaS charges Rs. 150/user/month and respects configurable storage/egress flag", () => {
  const wl = makeWorkload({ users: 100, storageGb: 100, egressGbPerMonth: 50 });

  const withInfra = calculateSaas(wl, {
    saasChargesStorage: true,
    saasChargesEgress: true,
  });
  assert.equal(withInfra.compute, 15000);
  assert.equal(withInfra.storage, 200);
  assert.equal(withInfra.dataTransfer, 250);
  assert.equal(withInfra.totalMonthly, 15450);

  const bundled = calculateSaas(wl, {
    saasChargesStorage: false,
    saasChargesEgress: false,
  });
  assert.equal(bundled.compute, 15000);
  assert.equal(bundled.storage, 0);
  assert.equal(bundled.dataTransfer, 0);
  assert.equal(bundled.totalMonthly, 15000);
});

test("On-Premise amortizes Rs. 240,000 over 36 months + Rs. 3,000 power/upkeep", () => {
  const wl = makeWorkload();
  const onPrem = calculateOnPremise(wl);
  assert.equal(onPrem.details.amortizedCapex, 6666.67);
  assert.equal(onPrem.details.monthlyOpex, 3000);
  assert.equal(onPrem.compute, 9666.67);
  assert.equal(onPrem.storage, 0);
  assert.equal(onPrem.dataTransfer, 0);
  assert.equal(onPrem.totalMonthly, 9666.67);

  const withEgress = calculateOnPremise(wl, { onPremChargesEgress: true });
  assert.equal(withEgress.dataTransfer, 250);
  assert.equal(withEgress.totalMonthly, 9916.67);
});

test("calculateMonthlyCosts returns all 5 options, decimals, and cheapest pick", () => {
  const wl = makeWorkload({
    users: 100,
    storageGb: 100.5, // ₹201.00
    egressGbPerMonth: 50.25, // ₹251.25
  });

  const report = calculateMonthlyCosts(wl, {
    vmSize: "medium",
    billingMode: "variable_hourly",
  });

  assert.equal(report.monthDays, 30);
  assert.equal(report.monthHours, 720);
  assert.equal(report.options.length, 5);

  assert.equal(report.cheapestOption.key, "reservedIaas");
  assert.equal(report.cheapestOption.totalMonthly, 3908.25);

  assert.equal(report.highestOption.key, "saas");
  assert.equal(report.highestOption.totalMonthly, 15452.25);
  assert.equal(report.monthlySpread, 11544);
});
