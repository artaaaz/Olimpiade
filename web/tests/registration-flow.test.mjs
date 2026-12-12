import test from "node:test";
import assert from "node:assert/strict";
import { canContinueWithRegistrationPackage, consentMatchesEvent, hasSubjectsForCheckout, hasValidSubjectCount, isSubjectForEducationLevel, retainSelectedSubjects, subjectsForEducationLevel } from "../src/lib/registration-flow.ts";

const subjects = [
  { id: "sd-1", educationLevelId: "SD" },
  { id: "smp-1", educationLevelId: "SMP" },
  { id: "sma-1", educationLevelId: "SMA" },
  { id: "pt-1", educationLevelId: "UNIVERSITAS" },
];

test("participants only receive event subjects for their profile education level", () => {
  for (const level of ["SD", "SMP", "SMA", "UNIVERSITAS"]) {
    assert.deepEqual(subjectsForEducationLevel(subjects, level).map((subject) => subject.educationLevelId), [level]);
  }
  assert.equal(isSubjectForEducationLevel("SMA", "SD"), false);
});

test("switching package keeps the participant's valid selected subjects", () => {
  assert.deepEqual(retainSelectedSubjects(["Matematika", "Fisika"], ["Matematika", "Fisika", "Kimia"]), ["Matematika", "Fisika"]);
  assert.deepEqual(retainSelectedSubjects([], ["Matematika"]), []);
});

test("checkout requires at least one selected subject", () => {
  assert.equal(hasSubjectsForCheckout([]), false);
  assert.equal(hasSubjectsForCheckout(["subject-id"]), true);
});

test("the subject-to-summary step requires at least one subject and enforces the selected package maximum", () => {
  assert.equal(hasValidSubjectCount([], 5), false);
  assert.equal(hasValidSubjectCount(["a"], 5), true);
  assert.equal(hasValidSubjectCount(["a", "b", "c", "d", "e"], 5), true);
  assert.equal(hasValidSubjectCount(["a", "b", "c", "d", "e", "f"], 5), false);
});

test("package selection only continues when that package is available for the registration state", () => {
  const available = { freeEnabled: true, vipEnabled: true, existingRegistration: null };
  assert.equal(canContinueWithRegistrationPackage("FREE", available), true);
  assert.equal(canContinueWithRegistrationPackage("VIP", available), true);
  assert.equal(canContinueWithRegistrationPackage("FREE", { ...available, freeEnabled: false }), false);
  assert.equal(canContinueWithRegistrationPackage("VIP", { ...available, existingRegistration: { registrationType: "FREE", status: "REJECTED" } }), false);
  assert.equal(canContinueWithRegistrationPackage("FREE", { ...available, existingRegistration: { registrationType: "FREE", status: "REJECTED" } }), true);
  assert.equal(canContinueWithRegistrationPackage("VIP", { ...available, existingRegistration: { registrationType: "VIP", status: "AWAITING_PAYMENT" } }), true);
});

test("registration consent is bound to the selected event ID", () => {
  const eventId = "1d29d516-eaf4-49a8-b351-04bf560d9277";
  assert.equal(consentMatchesEvent(eventId, eventId), true);
  assert.equal(consentMatchesEvent("e69194b1-43d0-4a3e-bff8-17ad747dc677", eventId), false);
  assert.equal(consentMatchesEvent(undefined, eventId), false);
});
