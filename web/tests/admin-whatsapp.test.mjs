import assert from "node:assert/strict";
import test from "node:test";
import { ADMIN_WHATSAPP_MESSAGE, createAdminWhatsAppHref, normalizeAdminWhatsAppNumber } from "../src/lib/admin-whatsapp.ts";

test("admin WhatsApp number is normalized to international 62 format", () => {
  assert.equal(normalizeAdminWhatsAppNumber("0812 3456-7890"), "6281234567890");
  assert.equal(normalizeAdminWhatsAppNumber("+62 812-3456-7890"), "6281234567890");
  assert.equal(normalizeAdminWhatsAppNumber("006281234567890"), "6281234567890");
});

test("admin WhatsApp link includes the required encoded message", () => {
  const href = createAdminWhatsAppHref("6281234567890");
  assert.ok(href?.startsWith("https://wa.me/6281234567890?text="));
  assert.equal(new URL(href).searchParams.get("text"), ADMIN_WHATSAPP_MESSAGE);
});

test("invalid or missing admin WhatsApp number does not create a fake chat link", () => {
  assert.equal(createAdminWhatsAppHref(undefined), null);
  assert.equal(createAdminWhatsAppHref("08abc"), null);
  assert.equal(createAdminWhatsAppHref("1234567890"), null);
});
