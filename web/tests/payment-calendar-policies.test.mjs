import test from "node:test";
import assert from "node:assert/strict";
import { canReviewUploadedProof, canUploadPaymentProof, isAllowedPaymentTransition } from "../src/server/modules/payments/policies.ts";
import { isValidAgendaRange, overlapsAgendaRange } from "../src/server/modules/calendar/policies.ts";
import { midtransSignature, normalizeMidtransStatus, parseMidtransAmount, verifyMidtransSignature } from "../src/server/modules/payments/midtrans-policy.ts";

test("payment screenshot upload does not settle a payment and only rejected evidence can be replaced", () => {
  const future = new Date("2027-01-01T00:00:00Z");
  const now = new Date("2026-12-11T00:00:00Z");
  assert.equal(canUploadPaymentProof("PENDING", future, now), true);
  assert.equal(canUploadPaymentProof("REJECTED", future, now), true);
  assert.equal(canUploadPaymentProof("AWAITING_VERIFICATION", future, now), false);
  assert.equal(canUploadPaymentProof("PAID", future, now), false);
  assert.equal(canUploadPaymentProof("PENDING", now, now), false);
});

test("admin review requires proof and approval/rejection have explicit transitions", () => {
  assert.equal(canReviewUploadedProof("AWAITING_VERIFICATION", true), true);
  assert.equal(canReviewUploadedProof("AWAITING_VERIFICATION", false), false);
  assert.equal(canReviewUploadedProof("PENDING", true), false);
  assert.equal(isAllowedPaymentTransition("AWAITING_VERIFICATION", "PAID"), true);
  assert.equal(isAllowedPaymentTransition("AWAITING_VERIFICATION", "REJECTED"), true);
  assert.equal(isAllowedPaymentTransition("PAID", "REJECTED"), false);
});

test("calendar agenda ranges allow same-time events and reject reversed or invalid times", () => {
  const start = new Date("2026-12-11T02:00:00Z");
  const end = new Date("2026-12-11T03:00:00Z");
  assert.equal(isValidAgendaRange(start, end), true);
  assert.equal(isValidAgendaRange(start, start), true);
  assert.equal(isValidAgendaRange(end, start), false);
  assert.equal(isValidAgendaRange(new Date("invalid"), end), false);
});

test("calendar range includes agendas spanning into or across the requested period", () => {
  assert.equal(overlapsAgendaRange(new Date("2026-12-10T00:00:00Z"), new Date("2026-12-12T00:00:00Z"), new Date("2026-12-11T00:00:00Z"), new Date("2026-12-11T23:00:00Z")), true);
  assert.equal(overlapsAgendaRange(new Date("2026-12-09T00:00:00Z"), new Date("2026-12-10T00:00:00Z"), new Date("2026-12-11T00:00:00Z"), new Date("2026-12-12T00:00:00Z")), false);
});

test("Midtrans signature binds order, status code, amount, and server key", () => {
  const signature = midtransSignature("INV-42", "200", "150000.00", "server-key");
  assert.equal(verifyMidtransSignature(signature, "INV-42", "200", "150000.00", "server-key"), true);
  assert.equal(verifyMidtransSignature(signature, "INV-42", "201", "150000.00", "server-key"), false);
  assert.equal(verifyMidtransSignature(signature, "INV-42", "200", "150001.00", "server-key"), false);
  assert.equal(normalizeMidtransStatus("settlement"), "PAID");
  assert.equal(normalizeMidtransStatus("pending"), "PENDING");
  assert.equal(normalizeMidtransStatus("expire"), "EXPIRED");
  assert.equal(parseMidtransAmount("150000.00"), 150000n);
  assert.equal(parseMidtransAmount("not-money"), undefined);
});
