import { adminEvents, addMinutes, type CompetitionSubject } from "@/lib/sample/admin-data/events";
import { toMin, type ExamSession } from "@/lib/sample/admin-data/exam-monitor";

export type ExamWindow = CompetitionSubject & { eventId: string; eventName: string };

/** Jendela ujian dari event yang sudah terbit (bukan draf/arsip). */
export const initialWindows: ExamWindow[] = adminEvents
  .filter((e) => e.status !== "DRAFT" && e.status !== "ARCHIVED")
  .flatMap((e) =>
    e.subjects.filter((s) => s.windowStart).map((s) => ({ ...s, eventId: e.id, eventName: e.name })),
  );

const hhmm = (isoStr: string) => isoStr.slice(11, 16);

/** Batas akhir sesi (HH:MM) = min(mulai + durasi, akhir jendela) + perpanjangan. */
export function deadline(s: ExamSession, w: ExamWindow) {
  if (!s.startedAt) return "";
  const byDuration = toMin(s.startedAt) + w.duration;
  const end = Math.min(byDuration, toMin(hhmm(w.windowEnd))) + s.extraMinutes;
  return addMinutes("00:00", end);
}

/** Sisa menit sesi berjalan relatif ke jam simulasi. */
export function remaining(s: ExamSession, w: ExamWindow, clock: string) {
  if (s.status !== "IN_PROGRESS") return null;
  return toMin(deadline(s, w)) - toMin(clock);
}

/**
 * Satu langkah simulasi pembaruan (≈ data polling 15 detik, dipercepat 1 menit).
 * Deterministik terhadap `tick` sehingga hasil dapat diulang.
 */
export function simulate(
  sessions: ExamSession[],
  windows: ExamWindow[],
  clock: string,
  tick: number,
): ExamSession[] {
  return sessions.map((s, i) => {
    const w = windows.find((x) => x.id === s.windowId);
    if (!w || w.windowStatus !== "OPEN") return s;
    if (s.status === "NOT_STARTED") {
      if (toMin(clock) > toMin(hhmm(w.startClose))) return { ...s, status: "ABSENT" };
      if ((i + tick) % 3 === 0)
        return { ...s, status: "IN_PROGRESS", startedAt: clock, lastSave: clock, answered: 0 };
      return s;
    }
    if (s.status !== "IN_PROGRESS") return s;
    const left = remaining(s, w, clock) ?? 0;
    if (left <= 0) return { ...s, status: "SUBMITTED", submitMode: "AUTO", submittedAt: clock, connection: "ONLINE" };
    let next: ExamSession = { ...s };
    if (s.connection === "OFFLINE" && (i + tick) % 4 === 0) next.connection = "UNSTABLE";
    else if (s.connection === "UNSTABLE" && (i + tick) % 3 === 0) next.connection = "ONLINE";
    else if (s.connection === "ONLINE" && (i * 7 + tick) % 41 === 0) {
      next.connection = "OFFLINE";
      next.offline += 1;
    }
    if (next.connection !== "OFFLINE" && (i + tick) % 2 === 0) {
      next = { ...next, answered: Math.min(30, next.answered + 1), lastSave: clock };
    }
    if ((i * 5 + tick) % 29 === 0) next.tabSwitches += 1;
    if (next.answered >= 30 && (i + tick) % 4 === 0)
      next = { ...next, status: "SUBMITTED", submitMode: "MANUAL", submittedAt: clock };
    return next;
  });
}
