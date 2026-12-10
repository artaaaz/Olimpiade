// DATA CONTOH Ranking (M-11, UI-ADM-13). Deterministik.

import type { ExamResult } from "./penilaian";

export type RunStatus = "DRAFT" | "PUBLISHED" | "SUPERSEDED";

export type RankingRun = {
  id: string;
  eventSubjectId: string;
  version: number;
  status: RunStatus;
  scoringVersion: number;
  participants: number;
  calculatedAt: string;
  calculatedBy: string;
  publishedAt?: string;
  publishedBy?: string;
  note?: string;
};

export const RANKING_RUNS: RankingRun[] = [
  { id: "run-sma-mat-1", eventSubjectId: "em-sma-mat", version: 1, status: "SUPERSEDED", scoringVersion: 1, participants: 164, calculatedAt: "2026-12-28T08:40:00+07:00", calculatedBy: "Rina Kartika (Panitia)", note: "Dihitung ulang setelah konfigurasi juara diubah" },
  { id: "run-sma-mat-2", eventSubjectId: "em-sma-mat", version: 2, status: "PUBLISHED", scoringVersion: 1, participants: 164, calculatedAt: "2026-12-28T09:15:00+07:00", calculatedBy: "Rina Kartika (Panitia)", publishedAt: "2026-12-28T15:00:00+07:00", publishedBy: "Rina Kartika (Panitia)" },
  { id: "run-sd-mat-1", eventSubjectId: "em-sd-mat", version: 1, status: "PUBLISHED", scoringVersion: 1, participants: 96, calculatedAt: "2026-12-28T09:02:00+07:00", calculatedBy: "Yudi Hartono (Panitia)", publishedAt: "2026-12-28T15:00:00+07:00", publishedBy: "Yudi Hartono (Panitia)" },
  { id: "run-sma-fis-1", eventSubjectId: "em-sma-fis", version: 1, status: "DRAFT", scoringVersion: 1, participants: 88, calculatedAt: "2026-12-28T10:20:00+07:00", calculatedBy: "Rina Kartika (Panitia)" },
  { id: "run-smp-mat-1", eventSubjectId: "em-smp-mat", version: 1, status: "SUPERSEDED", scoringVersion: 1, participants: 128, calculatedAt: "2026-12-28T16:10:00+07:00", calculatedBy: "Yudi Hartono (Panitia)", note: "Diganti karena rescore anulir soal no. 12" },
  { id: "run-smp-mat-2", eventSubjectId: "em-smp-mat", version: 2, status: "DRAFT", scoringVersion: 2, participants: 128, calculatedAt: "2026-12-29T09:30:00+07:00", calculatedBy: "Yudi Hartono (Panitia)" },
  { id: "run-sma-kim-1", eventSubjectId: "em-sma-kim", version: 1, status: "DRAFT", scoringVersion: 1, participants: 64, calculatedAt: "2026-12-29T08:45:00+07:00", calculatedBy: "Rina Kartika (Panitia)" },
];

/** Konfigurasi juara kerja (DEC-12 TBD): label untuk peringkat 1..n. */
export const DEFAULT_WINNERS = ["Juara 1", "Juara 2", "Juara 3", "Harapan 1", "Harapan 2", "Harapan 3"];

export type RankRow = {
  rank: number;
  tie: boolean;
  category?: string;
  result: ExamResult;
};

/**
 * Urutan FRL-RNK-01..03: poin menurun → durasi menaik → bila identik,
 * peringkat sama dengan lompatan (1, 2, 2, 4).
 */
export function computeRanking(results: ExamResult[], winners: string[]): RankRow[] {
  const scored = results
    .filter((r) => r.status === "SCORED")
    .sort((a, b) => b.points - a.points || a.durationMs - b.durationMs || a.sessionId.localeCompare(b.sessionId));
  const rows: RankRow[] = [];
  scored.forEach((r, i) => {
    const prev = scored[i - 1];
    const same = prev && prev.points === r.points && prev.durationMs === r.durationMs;
    const rank = same ? rows[i - 1].rank : i + 1;
    rows.push({ rank, tie: false, result: r });
    if (same) {
      rows[i - 1].tie = true;
      rows[i].tie = true;
    }
  });
  rows.forEach((row) => {
    if (row.rank <= winners.length) row.category = winners[row.rank - 1];
  });
  return rows;
}
