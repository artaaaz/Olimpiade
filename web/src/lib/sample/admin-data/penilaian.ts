// DATA CONTOH Penilaian (M-10, UI-ADM-12). Deterministik.
// Mensimulasikan kondisi setelah ujian 27–29 Des 2026.

import {
  EVENT_SUBJECTS,
  SCORING_RULE,
  peopleFor,
  rng,
  type EventSubject,
} from "./event-mapel";

export type ResultStatus = "SCORED" | "PENDING" | "FAILED";

export type ExamResult = {
  id: string;
  sessionId: string;
  eventSubjectId: string;
  name: string;
  school: string;
  city: string;
  province: string;
  /** Benar per tingkat: [EASY, MEDIUM, HARD, VERY_HARD]. */
  correct: [number, number, number, number];
  answered: number;
  points: number;
  durationMs: number;
  tabSwitches: number;
  submitMode: "MANUAL" | "AUTO";
  submittedAt: string;
  scoringVersion: number;
  status: ResultStatus;
};

export type JobStatus = "DONE" | "RUNNING" | "QUEUED" | "FAILED";

export type ScoringJob = {
  eventSubjectId: string;
  status: JobStatus;
  scoringVersion: number;
  /** Sesi tertunda (belum dinilai) & gagal. */
  pending: number;
  failed: number;
  lastRunAt: string;
  /** Riwayat versi scoring. */
  versions: { version: number; at: string; by: string; note: string }[];
  annulled: { number: number; reason: string; at: string; by: string }[];
};

export const SCORING_JOBS: ScoringJob[] = [
  { eventSubjectId: "em-sd-mat", status: "DONE", scoringVersion: 1, pending: 0, failed: 0, lastRunAt: "2026-12-27T10:36:00+07:00", versions: [{ version: 1, at: "2026-12-27T10:36:00+07:00", by: "Sistem", note: "Penilaian otomatis setelah submit" }], annulled: [] },
  { eventSubjectId: "em-sd-ipa", status: "DONE", scoringVersion: 1, pending: 0, failed: 0, lastRunAt: "2026-12-27T15:34:00+07:00", versions: [{ version: 1, at: "2026-12-27T15:34:00+07:00", by: "Sistem", note: "Penilaian otomatis setelah submit" }], annulled: [] },
  {
    eventSubjectId: "em-smp-mat",
    status: "DONE",
    scoringVersion: 2,
    pending: 0,
    failed: 0,
    lastRunAt: "2026-12-29T09:12:00+07:00",
    versions: [
      { version: 2, at: "2026-12-29T09:12:00+07:00", by: "Hendra Gunawan (Super Admin)", note: "Rescore: anulir soal nomor 12" },
      { version: 1, at: "2026-12-28T10:34:00+07:00", by: "Sistem", note: "Penilaian otomatis setelah submit" },
    ],
    annulled: [{ number: 12, reason: "Opsi C dan D bernilai sama akibat salah ketik pada stem; diputuskan dianggap benar untuk semua peserta.", at: "2026-12-29T09:05:00+07:00", by: "Hendra Gunawan (Super Admin)" }],
  },
  { eventSubjectId: "em-smp-ipa", status: "FAILED", scoringVersion: 1, pending: 0, failed: 3, lastRunAt: "2026-12-28T15:40:00+07:00", versions: [{ version: 1, at: "2026-12-28T15:40:00+07:00", by: "Sistem", note: "3 job masuk dead-letter queue (DB timeout)" }], annulled: [] },
  { eventSubjectId: "em-sma-mat", status: "DONE", scoringVersion: 1, pending: 0, failed: 0, lastRunAt: "2026-12-27T10:38:00+07:00", versions: [{ version: 1, at: "2026-12-27T10:38:00+07:00", by: "Sistem", note: "Penilaian otomatis setelah submit" }], annulled: [] },
  { eventSubjectId: "em-sma-fis", status: "DONE", scoringVersion: 1, pending: 0, failed: 0, lastRunAt: "2026-12-27T15:37:00+07:00", versions: [{ version: 1, at: "2026-12-27T15:37:00+07:00", by: "Sistem", note: "Penilaian otomatis setelah submit" }], annulled: [] },
  { eventSubjectId: "em-sma-kim", status: "DONE", scoringVersion: 1, pending: 0, failed: 0, lastRunAt: "2026-12-28T10:35:00+07:00", versions: [{ version: 1, at: "2026-12-28T10:35:00+07:00", by: "Sistem", note: "Penilaian otomatis setelah submit" }], annulled: [] },
  { eventSubjectId: "em-sma-bio", status: "DONE", scoringVersion: 1, pending: 0, failed: 0, lastRunAt: "2026-12-28T15:33:00+07:00", versions: [{ version: 1, at: "2026-12-28T15:33:00+07:00", by: "Sistem", note: "Penilaian otomatis setelah submit" }], annulled: [] },
  { eventSubjectId: "em-sma-ing", status: "RUNNING", scoringVersion: 1, pending: 14, failed: 0, lastRunAt: "2026-12-30T08:55:00+07:00", versions: [{ version: 1, at: "2026-12-29T10:35:00+07:00", by: "Sistem", note: "Penilaian otomatis setelah submit" }], annulled: [] },
  { eventSubjectId: "em-pt-pnr", status: "QUEUED", scoringVersion: 1, pending: 48, failed: 0, lastRunAt: "2026-12-30T08:58:00+07:00", versions: [], annulled: [] },
];

function generate(es: EventSubject, job: ScoringJob): ExamResult[] {
  const r = rng(`result:${es.id}`);
  const people = peopleFor(es.id, es.level, es.submitted);
  const start = new Date(es.windowStart).getTime();
  const maxMs = es.durationMin * 60000;
  const list = people.map((p, i): ExamResult => {
    const ability = Math.min(0.98, Math.max(0.05, 0.2 + r() * 0.55 + (r() - 0.5) * 0.3));
    const rates = [ability + 0.28, ability + 0.12, ability - 0.05, ability - 0.22];
    const correct = SCORING_RULE.map((rule, k) => {
      let c = 0;
      for (let q = 0; q < rule.count; q++) if (r() < Math.max(0.03, Math.min(0.99, rates[k]))) c++;
      return c;
    }) as [number, number, number, number];
    const answered = Math.min(30, correct.reduce((s, x) => s + x, 0) + Math.floor(r() * 6));
    const points = correct.reduce((s, c, k) => s + c * SCORING_RULE[k].points, 0);
    const auto = r() < 0.18;
    const durationMs = auto ? maxMs : Math.round(maxMs * (0.45 + r() * 0.5) - ability * 600000) + Math.floor(r() * 59) * 1000;
    const entry = Math.floor(r() * 30) * 60000;
    return {
      id: `${es.id}-r${i + 1}`,
      sessionId: `SES-${es.code}-${String(i + 1).padStart(4, "0")}`,
      eventSubjectId: es.id,
      ...p,
      correct,
      answered,
      points,
      durationMs,
      tabSwitches: r() < 0.85 ? Math.floor(r() * 2) : 3 + Math.floor(r() * 9),
      submitMode: auto ? "AUTO" : "MANUAL",
      submittedAt: new Date(start + entry + durationMs + 7 * 3600000).toISOString().replace("Z", "+07:00").replace(/\.\d{3}/, ""),
      scoringVersion: job.scoringVersion,
      status: "SCORED",
    };
  });

  // Kasus uji (AC-11-1): dua peserta 90 poin, durasi berbeda.
  if (list.length > 6) {
    const set = (i: number, c: [number, number, number, number], ms: number) => {
      list[i] = { ...list[i], correct: c, answered: 30, points: c.reduce((s, x, k) => s + x * SCORING_RULE[k].points, 0), durationMs: ms, submitMode: "MANUAL" };
    };
    set(2, [8, 8, 7, 4], 50 * 60000 + 12000); // 16+24+28+20 = 88
    set(5, [8, 8, 7, 4], 55 * 60000 + 3000);
    // Seri penuh (poin & durasi identik) → peringkat sama (FRL-RNK-03).
    set(3, [8, 7, 6, 4], 61 * 60000 + 30000);
    set(6, [8, 7, 6, 4], 61 * 60000 + 30000);
    // Sesi tanpa jawaban (E2): total 0.
    list[list.length - 1] = { ...list[list.length - 1], correct: [0, 0, 0, 0], answered: 0, points: 0, durationMs: maxMs, submitMode: "AUTO", tabSwitches: 0 };
  }

  // Sesi tertunda / gagal sesuai status job.
  const mark = (n: number, status: ResultStatus) => {
    for (let k = 0; k < n; k++) {
      const idx = list.length - 2 - k;
      if (idx >= 0) list[idx] = { ...list[idx], status };
    }
  };
  mark(job.failed, "FAILED");
  mark(job.pending, "PENDING");
  return list;
}

const cache = new Map<string, ExamResult[]>();

/** Hasil ujian per event-mapel (dibuat sekali lalu disimpan). */
export function resultsFor(eventSubjectId: string): ExamResult[] {
  const hit = cache.get(eventSubjectId);
  if (hit) return hit;
  const es = EVENT_SUBJECTS.find((e) => e.id === eventSubjectId)!;
  const job = SCORING_JOBS.find((j) => j.eventSubjectId === eventSubjectId)!;
  const list = generate(es, job);
  cache.set(eventSubjectId, list);
  return list;
}

export type AnomalyKind = "ZERO" | "FAST_HIGH" | "TAB_SWITCH" | "JOB_FAILED";

export type Anomaly = {
  id: string;
  kind: AnomalyKind;
  result: ExamResult;
  note: string;
};

export const anomalyLabel: Record<AnomalyKind, string> = {
  ZERO: "Tanpa jawaban",
  FAST_HIGH: "Cepat & nilai tinggi",
  TAB_SWITCH: "Sering pindah tab",
  JOB_FAILED: "Job gagal",
};

/** Deteksi anomali sederhana untuk ditinjau panitia (tidak mengubah nilai — WV-26). */
export function anomaliesFor(eventSubjectId: string): Anomaly[] {
  const out: Anomaly[] = [];
  resultsFor(eventSubjectId).forEach((r) => {
    if (r.status === "FAILED") out.push({ id: `${r.id}-f`, kind: "JOB_FAILED", result: r, note: "Job score_session gagal 5× (DB timeout), masuk dead-letter queue." });
    else if (r.status === "SCORED" && r.answered === 0) out.push({ id: `${r.id}-z`, kind: "ZERO", result: r, note: "Sesi dikumpulkan otomatis tanpa satu pun jawaban; total 0 tetap tercatat." });
    else if (r.status === "SCORED" && r.points >= 78 && r.durationMs < 50 * 60000) out.push({ id: `${r.id}-q`, kind: "FAST_HIGH", result: r, note: "Nilai tinggi dengan durasi sangat singkat." });
    else if (r.tabSwitches >= 6) out.push({ id: `${r.id}-t`, kind: "TAB_SWITCH", result: r, note: `Tercatat ${r.tabSwitches}× keluar dari halaman ujian.` });
  });
  return out;
}
