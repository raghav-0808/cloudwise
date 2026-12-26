import test from "node:test";
import assert from "node:assert/strict";
import {
  computeFullEstimate,
  parseEstimateOptions,
  validateRawWorkload,
} from "../api-helpers.ts";

const VALID_PAYLOAD = {
  applicationName: "API Test Portal",
  applicationType: "College ERP",
  users: 500,
  trafficCurveRps: Array.from({ length: 24 }, () => 60),
  storageGb: 200,
  egressGbPerMonth: 150,
  osControlRequired: false,
  dataOnCampus: false,
};

test("validateRawWorkload accepts valid payload and supports aliases", () => {
  const res = validateRawWorkload(VALID_PAYLOAD);
  assert.equal(res.valid, true);
  assert.ok(res.model);
  assert.equal(res.model.users, 500);
  assert.equal(res.model.trafficCurveRps.length, 24);

  const aliased = validateRawWorkload({
    applicationName: "Alias App",
    applicationType: "Web Portal",
    users: 100,
    trafficCurve: Array.from({ length: 24 }, () => 25),
    storageGb: 50,
    egressGb: 20,
    osControlRequired: true,
    dataOnCampus: false,
  });
  assert.equal(aliased.valid, true);
  assert.equal(aliased.model?.egressGbPerMonth, 20);
});

test("validateRawWorkload rejects missing fields, negative values, and non-24 curves", () => {
  const missing = validateRawWorkload({});
  assert.equal(missing.valid, false);
  assert.ok(missing.messages.length >= 5);

  const badCurve = validateRawWorkload({
    ...VALID_PAYLOAD,
    trafficCurveRps: [10, 20, 30],
    users: -5,
    storageGb: -10,
  });
  assert.equal(badCurve.valid, false);
  assert.ok(badCurve.messages.some((m) => /users/i.test(m)));
  assert.ok(badCurve.messages.some((m) => /24 hourly/i.test(m)));
  assert.ok(badCurve.messages.some((m) => /storage/i.test(m)));
});

test("parseEstimateOptions applies defaults and rejects invalid enum values", () => {
  const defaults = parseEstimateOptions({});
  assert.equal(defaults.valid, true);
  assert.equal(defaults.options.vmSize, "medium");
  assert.equal(defaults.options.billingMode, "variable_hourly");
  assert.equal(defaults.options.infraType, "medium");

  const invalid = parseEstimateOptions({
    vmSize: "mega",
    billingMode: "free",
    infraType: "quantum",
  });
  assert.equal(invalid.valid, false);
  assert.equal(invalid.errors.length, 3);
});

test("computeFullEstimate returns complete recommendation, 5-option cost, and elasticity", () => {
  const check = validateRawWorkload(VALID_PAYLOAD);
  assert.ok(check.valid && check.model);

  const opts = parseEstimateOptions({ vmSize: "small", infraType: "small" });
  const result = computeFullEstimate(check.model, opts.options);

  assert.equal(result.recommendation.serviceModel, "SaaS");
  assert.equal(result.recommendation.deploymentModel, "Public");
  assert.equal(result.costComparison.options.length, 5);
  assert.ok(result.costComparison.cheapestOption.totalMonthly > 0);
  assert.equal(result.elasticity.hourly.length, 24);
  assert.equal(result.elasticity.fixedPeakInstances, 1);
  assert.equal(result.elasticity.slaBreachHours, 0);
});
