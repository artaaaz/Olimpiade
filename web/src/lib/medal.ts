/**
 * Aturan medal per mata pelajaran (sumber tunggal; dipakai backend, sertifikat, dan tampilan).
 *
 * Pembagian berdasarkan posisi (1-based) dari N peserta yang memenuhi syarat pada satu
 * mata pelajaran, dengan batas kumulatif memakai aritmetika bilangan bulat:
 *   Gold   : posisi 1 .. ceil(10% × N)
 *   Silver : sampai ceil(30% × N)
 *   Bronze : sampai ceil(60% × N)
 *   Peserta Aktif: sisanya sampai N
 */

export const MEDAL_CATEGORIES = ["GOLD", "SILVER", "BRONZE", "PESERTA_AKTIF"] as const;
export type MedalCategory = (typeof MEDAL_CATEGORIES)[number];

export const MEDAL_INFO: Record<MedalCategory, { label: string; predikat: string; nilai: "A+" | "A" | "B+" | "B" }> = {
  GOLD: { label: "Gold Medal", predikat: "Gold", nilai: "A+" },
  SILVER: { label: "Silver Medal", predikat: "Silver", nilai: "A" },
  BRONZE: { label: "Bronze Medal", predikat: "Bronze", nilai: "B+" },
  PESERTA_AKTIF: { label: "Peserta Aktif", predikat: "Peserta Aktif", nilai: "B" },
};

/** ceil(percent × n / 100) memakai bilangan bulat agar tidak ada galat pembulatan float. */
export function ceilPercent(n: number, percent: number) {
  return Math.floor((n * percent + 99) / 100);
}

export function medalCutoffs(n: number) {
  return {
    gold: ceilPercent(n, 10),
    silver: ceilPercent(n, 30),
    bronze: ceilPercent(n, 60),
    total: n,
  };
}

/** Medal untuk posisi (1-based) di antara n peserta yang memenuhi syarat; null bila di luar rentang. */
export function medalForPosition(position: number, n: number): MedalCategory | null {
  if (!Number.isInteger(position) || !Number.isInteger(n) || position < 1 || position > n) return null;
  const c = medalCutoffs(n);
  if (position <= c.gold) return "GOLD";
  if (position <= c.silver) return "SILVER";
  if (position <= c.bronze) return "BRONZE";
  return "PESERTA_AKTIF";
}

export function isMedalCategory(value: unknown): value is MedalCategory {
  return typeof value === "string" && (MEDAL_CATEGORIES as readonly string[]).includes(value);
}

/**
 * Kategori tersimpan dipakai bila sudah berupa medal baru. Data ranking lama (JUARA_n)
 * tidak diubah; kategorinya dihitung ulang dari peringkat dengan aturan yang sama.
 */
export function resolveMedal(stored: string | null | undefined, rank: number, participantCount: number): MedalCategory | null {
  if (isMedalCategory(stored)) return stored;
  return medalForPosition(rank, participantCount);
}

/**
 * Urutan final: nilai tertinggi → durasi tercepat → id sesi (deterministik).
 * Tie-break terakhir memastikan setiap peserta menempati posisi unik sehingga
 * pembagian medal tidak tumpang tindih. Tidak ada nilai asli yang ditampilkan.
 */
export function compareRankEntries(
  a: { totalPoints: number; durationMs: bigint | number; examSessionId: string },
  b: { totalPoints: number; durationMs: bigint | number; examSessionId: string },
) {
  if (a.totalPoints !== b.totalPoints) return b.totalPoints - a.totalPoints;
  const da = BigInt(a.durationMs);
  const db = BigInt(b.durationMs);
  if (da !== db) return da < db ? -1 : 1;
  return a.examSessionId < b.examSessionId ? -1 : a.examSessionId > b.examSessionId ? 1 : 0;
}
