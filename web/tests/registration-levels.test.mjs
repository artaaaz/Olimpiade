import assert from "node:assert/strict";
import test from "node:test";
import { changeRegistrationLevel, getRegistrationLevelOption, getRegistrationLevelUpsertData, registrationLevelCodeSchema } from "../src/lib/registration-levels.ts";

for (const expected of [
  { code: "SD", label: "SD/MI", institutionLabel: "Asal Sekolah", kind: "school" },
  { code: "SMP", label: "SMP/MTs", institutionLabel: "Asal Sekolah", kind: "school" },
  { code: "SMA", label: "SMA/MA/SMK", institutionLabel: "Asal Sekolah", kind: "school" },
  { code: "UNIVERSITAS", label: "Universitas", institutionLabel: "Pilih Universitas", kind: "university" },
]) {
  test(`registration level ${expected.code} is valid and maps to ${expected.institutionLabel}`, () => {
    assert.equal(registrationLevelCodeSchema.parse(expected.code), expected.code);
    const option = getRegistrationLevelOption(expected.code);
    assert.equal(option.label, expected.label);
    assert.equal(option.institutionLabel, expected.institutionLabel);
    assert.equal(option.kind, expected.kind);
    assert.deepEqual(changeRegistrationLevel("Sekolah Sebelumnya", expected.code), { levelCode: expected.code, institutionName: "" });
    assert.deepEqual(getRegistrationLevelUpsertData(expected.code), {
      where: { code: expected.code },
      create: { code: expected.code, name: expected.label, sortOrder: option.sortOrder },
      update: { name: expected.label, sortOrder: option.sortOrder, isActive: true },
    });
  });
}

test("unknown registration levels are rejected", () => {
  assert.equal(registrationLevelCodeSchema.safeParse("TK").success, false);
});
