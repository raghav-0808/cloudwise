import test from "node:test";
import assert from "node:assert/strict";
import {
  DatabaseError,
  isValidUuid,
  validateScenarioName,
} from "../types.ts";

test("isValidUuid accepts standard UUIDs and rejects invalid strings", () => {
  assert.equal(isValidUuid("550e8400-e29b-41d4-a716-446655440000"), true);
  assert.equal(isValidUuid(" 550E8400-E29B-41D4-A716-446655440000 "), true);
  assert.equal(isValidUuid("not-a-uuid"), false);
  assert.equal(isValidUuid(""), false);
  assert.equal(isValidUuid("12345"), false);
});

test("validateScenarioName trims valid names and rejects blank/too-long/non-strings", () => {
  const ok = validateScenarioName("  Campus Exam Peak  ");
  assert.equal(ok.valid, true);
  assert.equal(ok.trimmed, "Campus Exam Peak");

  assert.equal(validateScenarioName("").valid, false);
  assert.equal(validateScenarioName("   ").valid, false);
  assert.equal(validateScenarioName(123).valid, false);
  assert.equal(validateScenarioName("a".repeat(121)).valid, false);
  assert.equal(validateScenarioName("a".repeat(120)).valid, true);
});

test("DatabaseError carries statusCode and optional PostgreSQL code", () => {
  const err = new DatabaseError("Table missing", 500, "42P01");
  assert.equal(err.name, "DatabaseError");
  assert.equal(err.message, "Table missing");
  assert.equal(err.statusCode, 500);
  assert.equal(err.code, "42P01");
});
