import test from "node:test";
import assert from "node:assert/strict";
import { canConsentAfterPdfClose, registrationHandoffUrl } from "../src/lib/policy-reading.ts";

test("policy checkbox is enabled only after the opened PDF has been closed", () => {
  assert.equal(canConsentAfterPdfClose({ pdfOpened: false, pdfClosed: false }), false);
  assert.equal(canConsentAfterPdfClose({ pdfOpened: true, pdfClosed: false }), false);
  assert.equal(canConsentAfterPdfClose({ pdfOpened: true, pdfClosed: true }), true);
});

test("policy handoff preserves the selected event and package", () => {
  const url = new URL(registrationHandoffUrl("1d29d516-eaf4-49a8-b351-04bf560d9277", "FREE"), "https://example.test");
  assert.equal(url.searchParams.get("eventId"), "1d29d516-eaf4-49a8-b351-04bf560d9277");
  assert.equal(url.searchParams.get("jenis"), "gratis");
});

test("policy handoff retains event identity for VIP", () => {
  const url = new URL(registrationHandoffUrl("e69194b1-43d0-4a3e-bff8-17ad747dc677", "VIP"), "https://example.test");
  assert.equal(url.searchParams.get("eventId"), "e69194b1-43d0-4a3e-bff8-17ad747dc677");
  assert.equal(url.searchParams.get("jenis"), "vip");
});
