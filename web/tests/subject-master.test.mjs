import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// Sumber kebenaran daftar mapel: VALUES pada migration master mapel per jenjang.
const sql = readFileSync(new URL("../prisma/migrations/20261212130000_subject_master_by_level/migration.sql", import.meta.url), "utf8");
// Hanya blok VALUES pertama (statement di migration memuat salinan daftar yang sama).
const firstValues = sql.match(/VALUES([\s\S]*?)\n\)/)[1];
const rows = [...firstValues.matchAll(/\('(SD|SMP|SMA|UNIVERSITAS)', 'AC-[A-Z]+-[A-Z]+', '([^']+)', (\d+)\)/g)].map((m) => ({ level: m[1], name: m[2], order: Number(m[3]) }));
const byLevel = (level) => rows.filter((r) => r.level === level).map((r) => r.name);

test("SD/MI memiliki tepat 6 mata pelajaran sesuai spesifikasi", () => {
  assert.deepEqual(byLevel("SD"), ["Bahasa Indonesia", "Bahasa Inggris", "IPA", "IPS", "Matematika", "Pendidikan Pancasila"]);
});

test("SMP/MTs memiliki tepat 6 mata pelajaran sesuai spesifikasi", () => {
  assert.deepEqual(byLevel("SMP"), ["Bahasa Indonesia", "Bahasa Inggris", "IPA", "IPS", "Matematika", "Pendidikan Pancasila"]);
});

test("SMA/SMK memiliki tepat 10 mata pelajaran sesuai spesifikasi", () => {
  assert.deepEqual(byLevel("SMA"), ["Bahasa Indonesia", "Bahasa Inggris", "Fisika", "Kimia", "Biologi", "Ekonomi", "Sosiologi", "Sejarah", "Geografi", "Matematika"]);
});

test("Perguruan Tinggi memiliki tepat 11 mata pelajaran sesuai spesifikasi", () => {
  assert.deepEqual(byLevel("UNIVERSITAS"), ["Bahasa Indonesia", "Bahasa Inggris", "Fisika", "Kimia", "Biologi", "Ekonomi", "Sosiologi", "Sejarah", "Geografi", "Penalaran Skolastik", "Matematika"]);
});

test("tidak ada mapel duplikat dalam satu jenjang dan urutan dimulai dari 1", () => {
  for (const level of ["SD", "SMP", "SMA", "UNIVERSITAS"]) {
    const names = byLevel(level);
    assert.equal(new Set(names).size, names.length, level);
    const orders = rows.filter((r) => r.level === level).map((r) => r.order);
    assert.deepEqual(orders, orders.map((_, i) => i + 1), level);
  }
});
