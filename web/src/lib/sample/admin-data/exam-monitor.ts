// DATA DEMO — Exam Management / monitor ujian live (FSD C.9, UI-ADM-11).
// Sesi dibangkitkan dengan generator deterministik (seed tetap), bukan Math.random.

import { addMinutes, DEMO_NOW } from "./events";

export type SessionStatus = "NOT_STARTED" | "IN_PROGRESS" | "SUBMITTED" | "ABSENT" | "VOID";
export type Connection = "ONLINE" | "UNSTABLE" | "OFFLINE";

export type ExamSession = {
  id: string;
  windowId: string;
  participantNo: string;
  name: string;
  school: string;
  city: string;
  status: SessionStatus;
  submitMode?: "MANUAL" | "AUTO";
  /** "HH:MM" WIB pada tanggal jendela; kosong jika belum mulai. */
  startedAt: string;
  submittedAt: string;
  answered: number;
  lastSave: string;
  tabSwitches: number;
  offline: number;
  deviceChanges: number;
  connection: Connection;
  extraMinutes: number;
  device: string;
  voidReason?: string;
};

/** Jam simulasi monitor (sinkron dengan DEMO_NOW). */
export const MONITOR_CLOCK = DEMO_NOW.slice(11, 16); // "09:42"

function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s / 2147483648;
  };
}

const firstNames = [
  "Aisyah", "Rizky", "Nabila", "Fajar", "Putri", "Dimas", "Salsabila", "Bagas", "Keisha", "Raka",
  "Alya", "Farhan", "Zahra", "Ilham", "Nadia", "Arief", "Citra", "Yoga", "Anisa", "Gilang",
  "Laras", "Hafiz", "Intan", "Kevin", "Melati", "Reza", "Tiara", "Wahyu", "Sekar", "Daffa",
];
const lastNames = [
  "Pratama", "Saputri", "Nugroho", "Rahmawati", "Siregar", "Hidayat", "Lestari", "Wibowo", "Nasution",
  "Kurniawan", "Simanjuntak", "Putra", "Maharani", "Setiawan", "Harahap", "Purnomo", "Wulandari",
  "Tanjung", "Ramadhan", "Manurung", "Sihombing", "Yulianti", "Firmansyah", "Pangestu", "Halim",
];
const smaSchools: [string, string][] = [
  ["SMAN 3 Bandung", "Bandung"],
  ["SMAN 8 Jakarta", "Jakarta Selatan"],
  ["SMA Taruna Nusantara", "Magelang"],
  ["SMAN 1 Denpasar", "Denpasar"],
  ["SMKN 2 Surabaya", "Surabaya"],
  ["MAN 2 Kota Malang", "Malang"],
  ["SMAN 1 Medan", "Medan"],
  ["SMAN 5 Makassar", "Makassar"],
  ["SMA Kolese Loyola", "Semarang"],
  ["SMAN 1 Padang", "Padang"],
  ["SMKN 1 Balikpapan", "Balikpapan"],
  ["SMAN 2 Pontianak", "Pontianak"],
  ["SMAN 1 Yogyakarta", "Yogyakarta"],
  ["SMAN 4 Palembang", "Palembang"],
  ["SMAN 1 Kupang", "Kupang"],
];
const smpSchools: [string, string][] = [
  ["SMPN 1 Bogor", "Bogor"],
  ["SMPN 5 Yogyakarta", "Yogyakarta"],
  ["MTsN 1 Banda Aceh", "Banda Aceh"],
  ["SMPN 2 Manado", "Manado"],
  ["SMP Al-Azhar Kelapa Gading", "Jakarta Utara"],
  ["SMPN 3 Mataram", "Mataram"],
  ["SMPN 1 Pekanbaru", "Pekanbaru"],
  ["MTsN 2 Sleman", "Sleman"],
  ["SMPN 6 Jambi", "Jambi"],
  ["SMPN 1 Ambon", "Ambon"],
  ["SMPN 4 Banjarmasin", "Banjarmasin"],
  ["SMPN 2 Jayapura", "Jayapura"],
];
const devices = ["Chrome · Android", "Chrome · Windows", "Safari · iPhone", "Edge · Windows", "Chrome · ChromeOS"];

function generate(
  windowId: string,
  count: number,
  seed: number,
  schools: [string, string][],
  opts: { windowStart: string; startClose: string; prefix: string },
): ExamSession[] {
  const r = rng(seed);
  const clockMin = toMin(MONITOR_CLOCK);
  const closeMin = toMin(opts.startClose);
  const startMin = toMin(opts.windowStart);
  const list: ExamSession[] = [];
  for (let i = 0; i < count; i++) {
    const name = `${firstNames[(i * 7 + seed) % firstNames.length]} ${lastNames[(i * 11 + seed * 3) % lastNames.length]}`;
    const [school, city] = schools[(i * 5 + seed) % schools.length];
    const roll = r();
    let status: SessionStatus;
    if (roll < 0.08) status = clockMin > closeMin ? "ABSENT" : "NOT_STARTED";
    else if (roll < 0.14 && clockMin <= closeMin) status = "NOT_STARTED";
    else if (roll < 0.2) status = "SUBMITTED";
    else status = "IN_PROGRESS";

    const started =
      status === "NOT_STARTED" || status === "ABSENT"
        ? ""
        : addMinutes(opts.windowStart, Math.min(Math.floor(r() * 15), Math.max(0, clockMin - startMin - 1)));
    const elapsed = started ? clockMin - toMin(started) : 0;
    const answered =
      status === "SUBMITTED" ? 26 + Math.floor(r() * 5) : started ? Math.min(30, Math.floor(elapsed / 2.2 + r() * 5)) : 0;
    const connRoll = r();
    const connection: Connection =
      status !== "IN_PROGRESS" ? "ONLINE" : connRoll < 0.07 ? "OFFLINE" : connRoll < 0.18 ? "UNSTABLE" : "ONLINE";
    const offline = connection === "ONLINE" ? (r() < 0.15 ? 1 : 0) : 1 + Math.floor(r() * 3);
    const tabSwitches = started ? (r() < 0.7 ? 0 : 1 + Math.floor(r() * 6)) : 0;
    const deviceChanges = started && r() < 0.06 ? 1 : 0;
    const lastSaveLag = connection === "OFFLINE" ? 4 + Math.floor(r() * 6) : connection === "UNSTABLE" ? 1 + Math.floor(r() * 2) : 0;
    list.push({
      id: `${opts.prefix}-${String(i + 1).padStart(3, "0")}`,
      windowId,
      participantNo: `AC26-${opts.prefix.toUpperCase()}-${String(1000 + i * 17 + seed).slice(-4)}`,
      name,
      school,
      city,
      status,
      submitMode: status === "SUBMITTED" ? "MANUAL" : undefined,
      startedAt: started,
      submittedAt: status === "SUBMITTED" ? addMinutes(MONITOR_CLOCK, -Math.floor(r() * 10) - 1) : "",
      answered,
      lastSave: started ? addMinutes(MONITOR_CLOCK, -lastSaveLag) : "",
      tabSwitches,
      offline,
      deviceChanges,
      connection,
      extraMinutes: 0,
      device: devices[(i * 3 + seed) % devices.length],
    });
  }
  return list;
}

export function toMin(hhmm: string) {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

export const examSessions: ExamSession[] = [
  ...generate("evt-gladi-sub-sma-mat", 48, 7, smaSchools, {
    windowStart: "09:00",
    startClose: "09:15",
    prefix: "mat",
  }),
  ...generate("evt-gladi-sub-smp-bin", 32, 13, smpSchools, {
    windowStart: "09:30",
    startClose: "09:45",
    prefix: "bin",
  }),
];

/** Autosave & galat per menit (30 menit terakhir) per jendela. */
export function autosaveSeries(windowId: string) {
  const r = rng(windowId.length * 31 + 5);
  const base = windowId.includes("mat") ? 38 : 22;
  return Array.from({ length: 30 }, (_, i) => {
    const warm = Math.min(1, (i + 4) / 12);
    const saves = Math.round(base * warm + r() * 9);
    const errors = r() < 0.2 ? 1 + Math.floor(r() * 3) : 0;
    return { minute: addMinutes(MONITOR_CLOCK, i - 29), saves, errors };
  });
}

export type TimelineItem = { at: string; text: string; tone: "default" | "warning" | "danger" | "success" };

/** Linimasa event aktivitas sesi (exam_events), diturunkan dari ringkasan sesi. */
export function sessionTimeline(s: ExamSession): TimelineItem[] {
  if (!s.startedAt) {
    return [
      {
        at: MONITOR_CLOCK,
        text: s.status === "ABSENT" ? "Tidak masuk hingga batas mulai — ditandai tidak hadir" : "Belum masuk ruang ujian",
        tone: s.status === "ABSENT" ? "danger" : "default",
      },
    ];
  }
  const items: TimelineItem[] = [
    { at: addMinutes(s.startedAt, -1), text: `Masuk ruang ujian (${s.device})`, tone: "default" },
    { at: s.startedAt, text: "Mulai mengerjakan — timer server berjalan", tone: "success" },
  ];
  let t = s.startedAt;
  for (let i = 0; i < s.tabSwitches; i++) {
    t = addMinutes(t, 3 + i * 2);
    items.push({ at: t, text: "Berpindah tab / jendela browser", tone: "warning" });
  }
  for (let i = 0; i < s.offline; i++) {
    const at = addMinutes(s.startedAt, 9 + i * 7);
    items.push({ at, text: "Koneksi terputus — jawaban disimpan lokal", tone: "danger" });
    if (s.connection !== "OFFLINE" || i < s.offline - 1)
      items.push({ at: addMinutes(at, 1), text: "Tersambung kembali — sinkronisasi jawaban berhasil", tone: "success" });
  }
  if (s.deviceChanges) items.push({ at: addMinutes(s.startedAt, 14), text: "Sesi dilanjutkan dari perangkat lain", tone: "warning" });
  if (s.lastSave) items.push({ at: s.lastSave, text: `Autosave terakhir · ${s.answered}/30 terjawab`, tone: "default" });
  if (s.extraMinutes) items.push({ at: MONITOR_CLOCK, text: `Waktu diperpanjang +${s.extraMinutes} menit`, tone: "warning" });
  if (s.status === "SUBMITTED")
    items.push({
      at: s.submittedAt,
      text: s.submitMode === "AUTO" ? "Dikumpulkan otomatis (waktu habis)" : "Dikumpulkan manual oleh peserta",
      tone: "success",
    });
  if (s.status === "VOID") items.push({ at: MONITOR_CLOCK, text: `Sesi dibatalkan panitia: ${s.voidReason ?? "-"}`, tone: "danger" });
  return items.sort((a, b) => a.at.localeCompare(b.at));
}
