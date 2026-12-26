import test from "node:test";
import assert from "node:assert/strict";
import { getInfraProfile, simulateElasticity } from "../elasticity.ts";

test("getInfraProfile returns exact official capacities and hourly rates", () => {
  assert.equal(getInfraProfile("small").capacityRps, 100);
  assert.equal(getInfraProfile("small").hourlyRate, 4);
  assert.equal(getInfraProfile("small").effectiveCapacityRps, 70);

  assert.equal(getInfraProfile("medium").capacityRps, 200);
  assert.equal(getInfraProfile("medium").hourlyRate, 8);
  assert.equal(getInfraProfile("medium").effectiveCapacityRps, 140);

  assert.equal(getInfraProfile("large").capacityRps, 400);
  assert.equal(getInfraProfile("large").hourlyRate, 16);
  assert.equal(getInfraProfile("large").effectiveCapacityRps, 280);

  assert.equal(getInfraProfile("paas").capacityRps, 150);
  assert.equal(getInfraProfile("paas").hourlyRate, 6);
  assert.equal(getInfraProfile("paas").effectiveCapacityRps, 105);
});

test("Zero traffic: keeps min 1 instance all day with 0 waste, 0 savings, 0 breaches", () => {
  const zeroCurve = Array.from({ length: 24 }, () => 0);
  const res = simulateElasticity(zeroCurve, "small");

  assert.equal(res.fixedPeakInstances, 1);
  assert.equal(res.fixedInstanceHoursPerDay, 24);
  assert.equal(res.dynamicInstanceHoursPerDay, 24);
  assert.equal(res.overProvisioningWastePercent, 0);
  assert.equal(res.dailyMoneySaved, 0);
  assert.equal(res.monthlyMoneySaved, 0);
  assert.equal(res.slaBreachHours, 0);
  assert.equal(res.scaleUpEvents, 0);
  assert.equal(res.scaleDownEvents, 0);
  assert.ok(res.hourly.every((h) => h.actualInstances === 1));
});

test("Normal traffic: scales up and down cleanly and produces positive savings", () => {
  // Small VM (eff 70 RPS, cap 100 RPS, ₹4/hr)
  const normal = [
    15, 10, 10, 10, 15, 25, 40, 65,
    90, 130, 150, 145, 120, 135, 140, 150,
    130, 95, 70, 50, 40, 30, 20, 15,
  ];
  const res = simulateElasticity(normal, "small");

  // Peak = 150 -> ceil(150/70) = 3 instances
  assert.equal(res.fixedPeakInstances, 3);
  assert.equal(res.fixedInstanceHoursPerDay, 72);
  assert.ok(res.dynamicInstanceHoursPerDay < res.fixedInstanceHoursPerDay);
  assert.ok(res.overProvisioningWastePercent > 0);
  assert.ok(res.dailyMoneySaved > 0);
  assert.equal(
    res.monthlyMoneySaved,
    Math.round(res.dailyMoneySaved * 30 * 100) / 100
  );
  assert.ok(res.scaleUpEvents >= 1);
  assert.ok(res.scaleDownEvents >= 1);
});

test("Sudden traffic spike: newly requested instances ONLY serve starting NEXT hour", () => {
  // Small VM: cap 100 RPS, eff 70 RPS
  const spike = Array.from({ length: 24 }, () => 10);
  spike[10] = 250; // requires ceil(250/70) = 4
  spike[11] = 250; // still high

  const res = simulateElasticity(spike, "small");

  // Hour 9: steady at 1
  assert.equal(res.hourly[9].actualInstances, 1);
  assert.equal(res.hourly[9].slaBreach, false);

  // Hour 10: spike hits! Still ONLY 1 instance running (1-hour delay!) -> SLA breach!
  assert.equal(res.hourly[10].requiredInstances, 4);
  assert.equal(res.hourly[10].actualInstances, 1);
  assert.equal(res.hourly[10].availableCapacityRps, 100);
  assert.equal(res.hourly[10].slaBreach, true);
  assert.equal(res.hourly[10].event, "scale-up");
  assert.equal(res.hourly[10].requestedNextInstances, 4);

  // Hour 11: NOW all 4 instances serve traffic -> healthy!
  assert.equal(res.hourly[11].actualInstances, 4);
  assert.equal(res.hourly[11].availableCapacityRps, 400);
  assert.equal(res.hourly[11].slaBreach, false);

  // Hour 12: traffic back down to 10 -> still 4 at start of hr 12, scales down for hr 13
  assert.equal(res.hourly[12].requiredInstances, 1);
  assert.equal(res.hourly[12].actualInstances, 4);
  assert.equal(res.hourly[12].event, "scale-down");
  assert.equal(res.hourly[13].actualInstances, 1);
  assert.equal(res.slaBreachHours, 1);
});

test("Continuous high traffic: stabilizes after initial boot delay with small waste", () => {
  // Medium VM: cap 200 RPS, eff 140 RPS -> 350 RPS needs ceil(350/140) = 3
  const high = Array.from({ length: 24 }, () => 350);
  const res = simulateElasticity(high, "medium");

  assert.equal(res.fixedPeakInstances, 3);
  // Hour 0 starts at 1 -> breach at Hour 0 -> Hours 1..23 run 3
  assert.equal(res.hourly[0].actualInstances, 1);
  assert.equal(res.hourly[0].slaBreach, true);
  assert.equal(res.hourly[1].actualInstances, 3);
  assert.equal(res.hourly[1].slaBreach, false);
  assert.equal(res.slaBreachHours, 1);
  // Dynamic = 1 + 23*3 = 70 vs Fixed = 72
  assert.equal(res.dynamicInstanceHoursPerDay, 70);
  assert.equal(res.fixedInstanceHoursPerDay, 72);
  assert.equal(res.dailyMoneySaved, (72 - 70) * 8); // ₹16/day
  assert.equal(res.monthlyMoneySaved, 480); // ₹480/month
});

test("Traffic decrease: scales down gracefully down to minimum 1 instance", () => {
  // PaaS: cap 150 RPS, eff 105 RPS
  const drop = [
    ...Array.from({ length: 6 }, () => 300), // needs 3
    ...Array.from({ length: 6 }, () => 150), // needs 2
    ...Array.from({ length: 12 }, () => 20), // needs 1
  ];
  const res = simulateElasticity(drop, "paas");

  assert.equal(res.hourly[5].actualInstances, 3);
  assert.equal(res.hourly[6].requiredInstances, 2);
  assert.equal(res.hourly[6].event, "scale-down");
  assert.equal(res.hourly[7].actualInstances, 2);
  assert.equal(res.hourly[12].requiredInstances, 1);
  assert.equal(res.hourly[12].event, "scale-down");
  assert.equal(res.hourly[13].actualInstances, 1);
  assert.equal(res.hourly[23].actualInstances, 1);
});

test("First-hour scaling delay: Hour 0 spike starts with 1 instance and breaches", () => {
  // Large VM: cap 400 RPS, eff 280 RPS
  const firstHourSpike = [
    500, // req ceil(500/280) = 2, actual = 1, cap = 400 -> SLA breach!
    500, // req 2, actual = 2, cap = 800 -> healthy!
    ...Array.from({ length: 22 }, () => 50),
  ];
  const res = simulateElasticity(firstHourSpike, "large");

  assert.equal(res.hourly[0].requiredInstances, 2);
  assert.equal(res.hourly[0].actualInstances, 1);
  assert.equal(res.hourly[0].slaBreach, true);
  assert.equal(res.hourly[0].event, "scale-up");
  assert.equal(res.hourly[1].actualInstances, 2);
  assert.equal(res.hourly[1].slaBreach, false);
});

test("rejects non-24-hour traffic arrays", () => {
  assert.throws(() => simulateElasticity([10, 20, 30], "small"), /exactly 24/i);
});
