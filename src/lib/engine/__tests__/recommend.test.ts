import test from "node:test";
import assert from "node:assert/strict";
import { analyzeTraffic, recommendCloud } from "../recommend.ts";
import type { WorkloadModel } from "../../workload.ts";

const STEADY_CURVE = Array.from({ length: 24 }, () => 50); // ratio = 1.0
const MODERATE_CURVE = [
  ...Array.from({ length: 12 }, () => 30),
  ...Array.from({ length: 12 }, () => 60),
]; // avg = 45, peak = 60, ratio = 1.33 -> bump one to 70 (avg~45.4, ratio~1.54)
MODERATE_CURVE[18] = 75;

const SPIKY_CURVE = [
  ...Array.from({ length: 20 }, () => 10),
  60,
  80,
  120,
  40,
]; // avg = 20.83, peak = 120, ratio = 5.76

function makeWorkload(overrides: Partial<WorkloadModel> = {}): WorkloadModel {
  return {
    applicationName: "Test Workload",
    applicationType: "Web Portal",
    users: 800,
    trafficTemplate: "custom",
    trafficCurveRps: STEADY_CURVE,
    storageGb: 400,
    egressGbPerMonth: 300,
    osControlRequired: false,
    dataOnCampus: false,
    ...overrides,
  };
}

test("analyzeTraffic classifies zero, steady, moderate, and highly spiky curves", () => {
  const zero = analyzeTraffic(Array.from({ length: 24 }, () => 0));
  assert.equal(zero.pattern, "Zero / Idle");
  assert.equal(zero.peakRps, 0);

  const steady = analyzeTraffic(STEADY_CURVE);
  assert.equal(steady.pattern, "Steady");
  assert.equal(steady.peakToAvgRatio, 1);

  const moderate = analyzeTraffic(MODERATE_CURVE);
  assert.equal(moderate.pattern, "Moderate / Variable");
  assert.ok(moderate.peakToAvgRatio >= 1.4 && moderate.peakToAvgRatio < 2.2);

  const spiky = analyzeTraffic(SPIKY_CURVE);
  assert.equal(spiky.pattern, "Highly Spiky");
  assert.ok(spiky.peakToAvgRatio >= 2.2);
});

test("Rule S1: OS-level control always recommends IaaS even with small workload", () => {
  const res = recommendCloud(
    makeWorkload({
      applicationType: "College ERP",
      users: 100,
      storageGb: 50,
      osControlRequired: true,
      dataOnCampus: false,
    })
  );
  assert.equal(res.service.model, "IaaS");
  assert.equal(res.service.ruleId, "S1");
  assert.equal(res.deployment.model, "Public");
  assert.equal(res.deployment.ruleId, "D4");
});

test("Rule S2: high storage (>= 2000 GB) or high peak RPS (>= 250) recommends IaaS", () => {
  const highStorage = recommendCloud(
    makeWorkload({ storageGb: 2500, osControlRequired: false })
  );
  assert.equal(highStorage.service.model, "IaaS");
  assert.equal(highStorage.service.ruleId, "S2");

  const highPeak = recommendCloud(
    makeWorkload({
      storageGb: 200,
      trafficCurveRps: Array.from({ length: 24 }, (_, i) => (i === 10 ? 300 : 100)),
      osControlRequired: false,
    })
  );
  assert.equal(highPeak.service.model, "IaaS");
  assert.equal(highPeak.service.ruleId, "S2");
});

test("Rule S3: small steady institutional workload with flexible data recommends SaaS", () => {
  const res = recommendCloud(
    makeWorkload({
      applicationType: "College ERP",
      users: 300,
      storageGb: 250,
      trafficCurveRps: STEADY_CURVE,
      osControlRequired: false,
      dataOnCampus: false,
    })
  );
  assert.equal(res.service.model, "SaaS");
  assert.equal(res.service.ruleId, "S3");
  assert.equal(res.deployment.model, "Public");
  assert.equal(res.deployment.ruleId, "D4");
});

test("Rule S4: spiky or larger non-OS workloads default to PaaS", () => {
  const res = recommendCloud(
    makeWorkload({
      applicationType: "Food Delivery",
      users: 1500,
      storageGb: 400,
      trafficCurveRps: SPIKY_CURVE,
      osControlRequired: false,
      dataOnCampus: false,
    })
  );
  assert.equal(res.service.model, "PaaS");
  assert.equal(res.service.ruleId, "S4");
  assert.equal(res.deployment.model, "Public");
});

test("Rule D1: on-campus data + highly spiky traffic OR high egress recommends Hybrid", () => {
  const spiky = recommendCloud(
    makeWorkload({
      dataOnCampus: true,
      osControlRequired: true,
      trafficCurveRps: SPIKY_CURVE,
      egressGbPerMonth: 200,
    })
  );
  assert.equal(spiky.service.model, "IaaS");
  assert.equal(spiky.deployment.model, "Hybrid");
  assert.equal(spiky.deployment.ruleId, "D1");

  const highEgress = recommendCloud(
    makeWorkload({
      dataOnCampus: true,
      applicationType: "College ERP",
      trafficCurveRps: STEADY_CURVE,
      egressGbPerMonth: 1500,
    })
  );
  assert.equal(highEgress.deployment.model, "Hybrid");
  assert.equal(highEgress.deployment.ruleId, "D1");
});

test("Rule D2: on-campus institutional app with no OS control and moderate load recommends Community", () => {
  const res = recommendCloud(
    makeWorkload({
      applicationType: "Educational Platform",
      dataOnCampus: true,
      osControlRequired: false,
      trafficCurveRps: STEADY_CURVE,
      egressGbPerMonth: 400,
    })
  );
  assert.equal(res.service.model, "PaaS");
  assert.equal(res.deployment.model, "Community");
  assert.equal(res.deployment.ruleId, "D2");
});

test("Rule D3: on-campus data with OS control (steady load) recommends Private", () => {
  const res = recommendCloud(
    makeWorkload({
      applicationType: "College ERP",
      dataOnCampus: true,
      osControlRequired: true,
      trafficCurveRps: STEADY_CURVE,
      egressGbPerMonth: 200,
    })
  );
  assert.equal(res.service.model, "IaaS");
  assert.equal(res.deployment.model, "Private");
  assert.equal(res.deployment.ruleId, "D3");
});

test("output always includes reasons, factors, pros, cons, and all non-selected alternatives", () => {
  const res = recommendCloud(makeWorkload({ trafficCurveRps: SPIKY_CURVE }));

  assert.ok(res.service.reasons.length >= 1);
  assert.ok(res.service.advantages.length >= 2);
  assert.ok(res.service.disadvantages.length >= 2);
  assert.equal(res.service.alternatives.length, 2);

  assert.ok(res.deployment.reasons.length >= 1);
  assert.ok(res.deployment.advantages.length >= 2);
  assert.ok(res.deployment.disadvantages.length >= 2);
  assert.equal(res.deployment.alternatives.length, 3);

  assert.equal(res.factorsConsidered.length, 7);
});

test("engine is 100% deterministic (identical inputs produce identical results)", () => {
  const input = makeWorkload({
    applicationType: "E-commerce",
    trafficCurveRps: SPIKY_CURVE,
    users: 2200,
    storageGb: 750,
    egressGbPerMonth: 1100,
    dataOnCampus: true,
  });

  const first = recommendCloud(input);
  const second = recommendCloud(input);
  assert.deepEqual(first, second);
});
