import test from "node:test";
import assert from "node:assert/strict";
import { compareRankEntries, medalCutoffs, medalForPosition, resolveMedal } from "../src/lib/medal.ts";

function distribution(n) {
  const counts = { GOLD: 0, SILVER: 0, BRONZE: 0, PESERTA_AKTIF: 0 };
  for (let p = 1; p <= n; p += 1) counts[medalForPosition(p, n)] += 1;
  return counts;
}

test("1.000 peserta: 100 Gold, 200 Silver, 300 Bronze, 400 Peserta Aktif", () => {
  assert.deepEqual(distribution(1000), { GOLD: 100, SILVER: 200, BRONZE: 300, PESERTA_AKTIF: 400 });
  assert.equal(medalForPosition(100, 1000), "GOLD");
  assert.equal(medalForPosition(101, 1000), "SILVER");
  assert.equal(medalForPosition(300, 1000), "SILVER");
  assert.equal(medalForPosition(301, 1000), "BRONZE");
  assert.equal(medalForPosition(600, 1000), "BRONZE");
  assert.equal(medalForPosition(601, 1000), "PESERTA_AKTIF");
});

test("500 peserta: 50 Gold, 100 Silver, 150 Bronze, 200 Peserta Aktif", () => {
  assert.deepEqual(distribution(500), { GOLD: 50, SILVER: 100, BRONZE: 150, PESERTA_AKTIF: 200 });
});

test("jumlah tidak bulat: setiap peserta tepat satu kategori dan tidak ada yang hilang", () => {
  for (const n of [1, 7, 11, 99, 101, 1001]) {
    const d = distribution(n);
    const total = Object.values(d).reduce((sum, value) => sum + value, 0);
    assert.equal(total, n, `N=${n}`);
    for (let p = 1; p <= n; p += 1) assert.notEqual(medalForPosition(p, n), null, `N=${n} pos=${p}`);
  }
});

test("pembulatan kumulatif sesuai aturan ceil", () => {
  assert.deepEqual(medalCutoffs(1), { gold: 1, silver: 1, bronze: 1, total: 1 });
  assert.deepEqual(medalCutoffs(7), { gold: 1, silver: 3, bronze: 5, total: 7 });
  assert.deepEqual(medalCutoffs(11), { gold: 2, silver: 4, bronze: 7, total: 11 });
  assert.deepEqual(medalCutoffs(99), { gold: 10, silver: 30, bronze: 60, total: 99 });
  assert.deepEqual(medalCutoffs(101), { gold: 11, silver: 31, bronze: 61, total: 101 });
  assert.deepEqual(medalCutoffs(1001), { gold: 101, silver: 301, bronze: 601, total: 1001 });
});

test("posisi di luar rentang atau N tidak valid tidak menghasilkan medal", () => {
  assert.equal(medalForPosition(0, 10), null);
  assert.equal(medalForPosition(11, 10), null);
  assert.equal(medalForPosition(1, 0), null);
  assert.equal(medalForPosition(1.5, 10), null);
});

test("data ranking lama (JUARA_n) dihitung ulang dengan aturan baru; medal baru dipakai apa adanya", () => {
  assert.equal(resolveMedal("GOLD", 999, 1000), "GOLD");
  assert.equal(resolveMedal("JUARA_1", 1, 1000), "GOLD");
  assert.equal(resolveMedal(null, 650, 1000), "PESERTA_AKTIF");
});

test("urutan tie-break: nilai, lalu durasi, lalu id sesi (deterministik)", () => {
  const a = { totalPoints: 90, durationMs: 1000n, examSessionId: "b" };
  const b = { totalPoints: 90, durationMs: 1000n, examSessionId: "a" };
  const c = { totalPoints: 90, durationMs: 900n, examSessionId: "z" };
  const d = { totalPoints: 95, durationMs: 5000n, examSessionId: "y" };
  const sorted = [a, b, c, d].sort(compareRankEntries).map((x) => x.examSessionId);
  assert.deepEqual(sorted, ["y", "z", "a", "b"]);
});
