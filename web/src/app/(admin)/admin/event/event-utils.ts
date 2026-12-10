import {
  addMinutes,
  iso,
  type AdminEvent,
  type CompetitionSubject,
  type EventStatus,
} from "@/lib/sample/admin-data/events";

export const statusTabs: { value: "ALL" | EventStatus; label: string }[] = [
  { value: "ALL", label: "Semua" },
  { value: "DRAFT", label: "Draf" },
  { value: "PUBLISHED", label: "Terbit" },
  { value: "REGISTRATION_CLOSED", label: "Pendaftaran ditutup" },
  { value: "ONGOING", label: "Berlangsung" },
  { value: "COMPLETED", label: "Selesai" },
  { value: "ARCHIVED", label: "Diarsipkan" },
];

/** Status event yang tidak boleh lagi mengubah jadwal/durasi (FSD C.5 E2). */
export const scheduleLocked = (s: EventStatus) => s === "ONGOING" || s === "COMPLETED" || s === "ARCHIVED";

export const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");

/** ISO +07:00 → nilai input datetime-local. */
export const toLocalInput = (v: string) => (v ? v.slice(0, 16) : "");
/** Nilai datetime-local → ISO +07:00. */
export const fromLocalInput = (v: string) => (v ? `${v}:00+07:00` : "");

/** Ubah tanggal/jam/durasi satu event-mapel; batas mulai = mulai + 15 menit (mode serentak). */
export function reschedule(
  cs: CompetitionSubject,
  patch: { date?: string; time?: string; duration?: number; questionCount?: number },
): CompetitionSubject {
  const date = patch.date ?? cs.windowStart.slice(0, 10);
  const time = patch.time ?? (cs.windowStart.slice(11, 16) || "08:00");
  const duration = patch.duration ?? cs.duration;
  const questionCount = patch.questionCount ?? cs.questionCount;
  if (!date) return { ...cs, duration, questionCount };
  return {
    ...cs,
    duration,
    questionCount,
    windowStart: iso(date, time),
    startClose: iso(date, addMinutes(time, 15)),
    windowEnd: iso(date, addMinutes(time, 15 + duration)),
  };
}

export type Check = { label: string; ok: boolean; detail: string; blocking: boolean };

/** Pemeriksaan kelayakan publikasi (FSD C.5 Validation Rules). */
export function publishChecks(e: AdminEvent): Check[] {
  const unscheduled = e.subjects.filter((s) => !s.windowStart || !s.duration);
  const starts = e.subjects.filter((s) => s.windowStart).map((s) => s.windowStart).sort();
  const firstStart = starts[0];
  const wrongCount = e.subjects.filter((s) => s.questionCount !== 30);
  return [
    {
      label: "Minimal satu mapel ditambahkan ke event",
      ok: e.subjects.length > 0,
      detail: e.subjects.length ? `${e.subjects.length} event-mapel` : "Belum ada mapel",
      blocking: true,
    },
    {
      label: "Setiap mapel memiliki jadwal dan durasi lengkap",
      ok: e.subjects.length > 0 && unscheduled.length === 0,
      detail: unscheduled.length
        ? `${unscheduled.length} mapel belum dijadwalkan: ${unscheduled
            .slice(0, 3)
            .map((s) => `${s.subjectName} ${s.levelCode}`)
            .join(", ")}${unscheduled.length > 3 ? ", …" : ""}`
        : e.subjects.length
          ? "Semua mapel terjadwal"
          : "Belum ada mapel",
      blocking: true,
    },
    {
      label: "Pendaftaran ditutup sebelum ujian pertama dimulai",
      ok: !!firstStart && e.regClose < firstStart,
      detail: firstStart ? `Tutup ${e.regClose.slice(0, 10)} · ujian pertama ${firstStart.slice(0, 10)}` : "Jadwal ujian belum ada",
      blocking: true,
    },
    {
      label: "Aturan scoring tersedia dan konsisten dengan jumlah soal",
      ok: e.scoringRuleOk && wrongCount.length === 0,
      detail: !e.scoringRuleOk
        ? "Aturan scoring belum diterapkan"
        : wrongCount.length
          ? `${wrongCount.length} mapel jumlah soalnya ≠ 30`
          : "30 soal · nilai maksimum 102",
      blocking: true,
    },
    {
      label: "Syarat pendaftaran Gratis terdefinisi",
      ok: e.freeRequirements.length > 0 || e.noRequirement,
      detail: e.noRequirement ? "Dinyatakan tanpa syarat" : `${e.freeRequirements.length} syarat`,
      blocking: true,
    },
    {
      label: "Buku panduan event diunggah (disarankan)",
      ok: !!e.guidebook,
      detail: e.guidebook ? e.guidebook.name : "Belum ada PDF buku panduan",
      blocking: false,
    },
  ];
}

export function examRange(e: AdminEvent) {
  const starts = e.subjects.filter((s) => s.windowStart).map((s) => s.windowStart).sort();
  if (!starts.length) return null;
  return { first: starts[0], last: starts[starts.length - 1] };
}

export const freeModeLabel = { REVIEW: "Ditinjau panitia", AUTO_APPROVE: "Otomatis disetujui" } as const;
