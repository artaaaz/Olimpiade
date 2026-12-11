import assert from "node:assert/strict";
import test from "node:test";
import { isEmailAlreadyRegisteredError, registerSchema } from "../src/lib/registration-validation.ts";

const validForm = {
  name: "Peserta Uji",
  email: "Peserta.Uji@example.com",
  password: "Password123",
  confirmPassword: "Password123",
  address: "Jl. Contoh nomor 12, Jakarta",
  whatsappNumber: "081234567890",
  placeOfBirth: "Jakarta",
  birthDate: "2005-04-23",
  schoolName: "Sekolah Contoh",
  educationLevelCode: "SD",
};

test("registration transforms email and Indonesian phone into stored canonical values", () => {
  const parsed = registerSchema.parse(validForm);
  assert.equal(parsed.email, "peserta.uji@example.com");
  assert.equal(parsed.whatsappNumber, "+6281234567890");
  assert.equal(parsed.placeOfBirth, "Jakarta");
  assert.equal(parsed.address, validForm.address);
});

for (const code of ["SD", "SMP", "SMA", "UNIVERSITAS"]) {
  test(`registration schema accepts education level ${code}`, () => {
    assert.equal(registerSchema.parse({ ...validForm, educationLevelCode: code }).educationLevelCode, code);
  });
}

test("registration rejects missing address and place of birth", () => {
  assert.equal(registerSchema.safeParse({ ...validForm, address: "" }).success, false);
  assert.equal(registerSchema.safeParse({ ...validForm, placeOfBirth: undefined }).success, false);
});

test("registration rejects malformed phone, weak password, and mismatched confirmation", () => {
  assert.equal(registerSchema.safeParse({ ...validForm, whatsappNumber: "nomor-invalid" }).success, false);
  assert.equal(registerSchema.safeParse({ ...validForm, password: "password123" }).success, false);
  assert.equal(registerSchema.safeParse({ ...validForm, confirmPassword: "Password321" }).success, false);
});

test("duplicate-email database errors are identified without masking other unique conflicts", () => {
  assert.equal(isEmailAlreadyRegisteredError({ code: "P2002", meta: { target: ["email"] } }), true);
  assert.equal(isEmailAlreadyRegisteredError({ code: "P2002", meta: { target: "users_email_key" } }), true);
  assert.equal(isEmailAlreadyRegisteredError({ code: "P2002", meta: { target: ["education_levels_code_key"] } }), false);
  assert.equal(isEmailAlreadyRegisteredError({ code: "P2022" }), false);
});
