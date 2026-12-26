import test from "node:test";
import assert from "node:assert/strict";
import {
  APPLICATION_TYPES,
  HOURS_IN_DAY,
  TRAFFIC_TEMPLATES,
  createEmptyWorkloadDraft,
  createInitialWorkloadDraft,
  getTrafficInputStats,
  parseStrictNumber,
  parseTrafficBulkInput,
  validateWorkload,
} from "../workload.ts";

test("all 5 predefined templates exist and have exactly 24 non-negative RPS values", () => {
  const expectedIds = [
    "college-erp",
    "food-delivery",
    "e-commerce",
    "educational-platform",
    "custom",
  ];
  assert.deepEqual(
    TRAFFIC_TEMPLATES.map((t) => t.id),
    expectedIds
  );

  for (const template of TRAFFIC_TEMPLATES) {
    assert.equal(
      template.hourlyRps.length,
      HOURS_IN_DAY,
      `Template ${template.name} must have 24 hourly values`
    );
    for (const val of template.hourlyRps) {
      assert.equal(typeof val, "number");
      assert.equal(Number.isFinite(val), true);
      assert.ok(val >= 0, `Template ${template.name} has negative value ${val}`);
    }
    assert.ok(APPLICATION_TYPES.includes(template.suggestedAppType));
  }
});

test("default workload draft passes validation and produces a clean WorkloadModel", () => {
  const draft = createInitialWorkloadDraft();
  const result = validateWorkload(draft);

  assert.equal(result.valid, true);
  assert.equal(result.errorCount, 0);
  assert.ok(result.model);
  assert.equal(result.model.applicationName, "ABES Campus ERP");
  assert.equal(result.model.users, 1200);
  assert.equal(result.model.trafficCurveRps.length, 24);
  assert.equal(result.model.storageGb, 500);
  assert.equal(result.model.egressGbPerMonth, 850);
  assert.equal(result.model.osControlRequired, false);
  assert.equal(result.model.dataOnCampus, false);
});

test("empty workload draft reports clear errors for every section", () => {
  const result = validateWorkload(createEmptyWorkloadDraft());

  assert.equal(result.valid, false);
  assert.ok(result.errors.applicationName);
  assert.ok(result.errors.applicationType);
  assert.ok(result.errors.users);
  assert.ok(result.errors.trafficCurveSummary);
  assert.equal(Object.keys(result.errors.trafficCurveHours).length, 24);
  assert.ok(result.errors.storageGb);
  assert.ok(result.errors.egressGbPerMonth);
  assert.ok(result.errors.osControlRequired);
  assert.ok(result.errors.dataOnCampus);
  assert.equal(result.model, undefined);
});

test("Section 1 rejects invalid application name, type, and users", () => {
  const shortName = { ...createInitialWorkloadDraft(), applicationName: "A" };
  assert.match(
    validateWorkload(shortName).errors.applicationName ?? "",
    /at least 2/i
  );

  const badType = { ...createInitialWorkloadDraft(), applicationType: "UnknownApp" };
  assert.match(
    validateWorkload(badType).errors.applicationType ?? "",
    /invalid/i
  );

  const negUsers = { ...createInitialWorkloadDraft(), users: "-10" };
  assert.match(validateWorkload(negUsers).errors.users ?? "", /negative/i);

  const zeroUsers = { ...createInitialWorkloadDraft(), users: "0" };
  assert.match(validateWorkload(zeroUsers).errors.users ?? "", /at least 1/i);

  const decimalUsers = { ...createInitialWorkloadDraft(), users: "12.5" };
  assert.match(
    validateWorkload(decimalUsers).errors.users ?? "",
    /whole number/i
  );

  const textUsers = { ...createInitialWorkloadDraft(), users: "many" };
  assert.match(validateWorkload(textUsers).errors.users ?? "", /valid whole/i);
});

test("Section 2 rejects non-24 length, negative, blank, and non-numeric traffic values", () => {
  const curve23 = {
    ...createInitialWorkloadDraft(),
    trafficCurveRps: Array.from({ length: 23 }, () => "10"),
  };
  assert.match(
    validateWorkload(curve23).errors.trafficCurveSummary ?? "",
    /found 23/i
  );

  const curve25 = {
    ...createInitialWorkloadDraft(),
    trafficCurveRps: Array.from({ length: 25 }, () => "10"),
  };
  assert.match(
    validateWorkload(curve25).errors.trafficCurveSummary ?? "",
    /found 25/i
  );

  const badHoursDraft = createInitialWorkloadDraft();
  badHoursDraft.trafficCurveRps[3] = "-5";
  badHoursDraft.trafficCurveRps[10] = "abc";
  badHoursDraft.trafficCurveRps[20] = "";

  const res = validateWorkload(badHoursDraft);
  assert.equal(res.valid, false);
  assert.match(res.errors.trafficCurveHours[3] ?? "", /negative/i);
  assert.match(res.errors.trafficCurveHours[10] ?? "", /not a valid number/i);
  assert.match(res.errors.trafficCurveHours[20] ?? "", /enter a value/i);
  assert.match(res.errors.trafficCurveSummary ?? "", /3 invalid hourly/i);
});

test("Section 2 allows zero and decimal RPS values", () => {
  const draft = createInitialWorkloadDraft();
  draft.trafficCurveRps[0] = "0";
  draft.trafficCurveRps[1] = "12.5";
  const res = validateWorkload(draft);
  assert.equal(res.valid, true);
  assert.equal(res.model?.trafficCurveRps[0], 0);
  assert.equal(res.model?.trafficCurveRps[1], 12.5);
});

test("Section 3 rejects negative and invalid storage/egress values while allowing 0", () => {
  const neg = {
    ...createInitialWorkloadDraft(),
    storageGb: "-50",
    egressGbPerMonth: "-1",
  };
  const negRes = validateWorkload(neg);
  assert.match(negRes.errors.storageGb ?? "", /negative/i);
  assert.match(negRes.errors.egressGbPerMonth ?? "", /negative/i);

  const text = {
    ...createInitialWorkloadDraft(),
    storageGb: "100GB",
    egressGbPerMonth: "NaN",
  };
  const textRes = validateWorkload(text);
  assert.match(textRes.errors.storageGb ?? "", /valid number/i);
  assert.match(textRes.errors.egressGbPerMonth ?? "", /valid number/i);

  const zero = {
    ...createInitialWorkloadDraft(),
    storageGb: "0",
    egressGbPerMonth: "0",
  };
  const zeroRes = validateWorkload(zero);
  assert.equal(zeroRes.valid, true);
  assert.equal(zeroRes.model?.storageGb, 0);
  assert.equal(zeroRes.model?.egressGbPerMonth, 0);
});

test("Section 4 accepts explicit Yes (true) and No (false) booleans", () => {
  const draft = {
    ...createInitialWorkloadDraft(),
    osControlRequired: true,
    dataOnCampus: true,
  };
  const res = validateWorkload(draft);
  assert.equal(res.valid, true);
  assert.equal(res.model?.osControlRequired, true);
  assert.equal(res.model?.dataOnCampus, true);
});

test("parseTrafficBulkInput enforces exact count of 24 valid non-negative values", () => {
  const ok = parseTrafficBulkInput(
    "1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24"
  );
  assert.equal(ok.valid, true);
  assert.equal(ok.values?.length, 24);

  const tooFew = parseTrafficBulkInput("1, 2, 3");
  assert.equal(tooFew.valid, false);
  assert.match(tooFew.error ?? "", /received 3/i);

  const negative = parseTrafficBulkInput(
    "1,2,-3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24"
  );
  assert.equal(negative.valid, false);
  assert.match(negative.error ?? "", /negative/i);

  const invalidToken = parseTrafficBulkInput(
    "1,2,foo,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24"
  );
  assert.equal(invalidToken.valid, false);
  assert.match(invalidToken.error ?? "", /invalid traffic value/i);
});

test("parseStrictNumber rejects scientific notation and alphanumeric junk", () => {
  assert.equal(parseStrictNumber("42"), 42);
  assert.equal(parseStrictNumber("12.75"), 12.75);
  assert.equal(parseStrictNumber("-4"), -4);
  assert.equal(parseStrictNumber("1e5"), null);
  assert.equal(parseStrictNumber("12abc"), null);
  assert.equal(parseStrictNumber("Infinity"), null);
  assert.equal(parseStrictNumber("   "), null);
});

test("getTrafficInputStats computes descriptive input stats cleanly", () => {
  const stats = getTrafficInputStats(["10", "20", "-5", "abc", "30"]);
  assert.equal(stats.validCount, 3);
  assert.equal(stats.invalidCount, 2);
  assert.equal(stats.minRps, 10);
  assert.equal(stats.peakRps, 30);
  assert.equal(stats.avgRps, 20);
});
