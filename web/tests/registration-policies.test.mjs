import test from "node:test";
import assert from "node:assert/strict";
import {
  hasRequiredEvidence,
  isVipEarlyEligible,
  isVipSubjectSelectionValid,
  nextVipOrdinal,
  VIP_EARLY_BENEFIT_LIMIT,
  VIP_INITIAL_LOYALTY_POINTS,
} from "../src/server/modules/registrations/policies.ts";

test("VIP must have exactly one distinct subject", () => {
  assert.equal(isVipSubjectSelectionValid(["math"]), true);
  assert.equal(isVipSubjectSelectionValid([]), false);
  assert.equal(isVipSubjectSelectionValid(["math", "physics"]), false);
  assert.equal(isVipSubjectSelectionValid(["math", "math"]), false);
});

test("the VIP early benefit is limited to ordinals 1 through 300", () => {
  assert.equal(VIP_EARLY_BENEFIT_LIMIT, 300);
  assert.equal(isVipEarlyEligible(1), true);
  assert.equal(isVipEarlyEligible(300), true);
  assert.equal(isVipEarlyEligible(301), false);
  assert.equal(isVipEarlyEligible(0), false);
});

test("VIP ordinal advances from allocation history, including inactive registrations", () => {
  assert.equal(nextVipOrdinal(null), 1);
  assert.equal(nextVipOrdinal(42), 43);
});

test("VIP welcome points are configured as two and required evidence honors file counts", () => {
  assert.equal(VIP_INITIAL_LOYALTY_POINTS, 2);
  assert.equal(hasRequiredEvidence(5, 5), true);
  assert.equal(hasRequiredEvidence(4, 5), false);
  assert.equal(hasRequiredEvidence(0, 1), false);
});
