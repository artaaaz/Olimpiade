// DATA DEMO — Competition Management & event-mapel (FSD C.5, UI-ADM-06).
// Belum terhubung ke API-COMP-04..08. Deterministik (tanpa Math.random/Date.now).

import { adminLevels, adminSubjects } from "./master";

export type EventStatus =
  | "DRAFT"
  | "PUBLISHED"
  | "REGISTRATION_CLOSED"
  | "ONGOING"
  | "COMPLETED"
  | "ARCHIVED";

export type FreeMode = "REVIEW" | "AUTO_APPROVE";
export type PackageStatus = "DRAFT" | "REVIEW" | "APPROVED" | "LOCKED";
export type WindowStatus = "SCHEDULED" | "OPEN" | "CLOSED";

export type CompetitionSubject = {
  id: string;
  subjectId: string;
  levelCode: string;
  levelName: string;
  subjectName: string;
  /** ISO +07:00; string kosong = belum dijadwalkan. */
  windowStart: string;
  startClose: string;
  windowEnd: string;
  duration: number;
  questionCount: number;
  packageStatus: PackageStatus;
  windowStatus: WindowStatus;
  registered: number;
  submitted: number;
};

export type AdminEvent = {
  id: string;
  name: string;
  slug: string;
  description: string;
  status: EventStatus;
  levels: string[];
  regOpen: string;
  regClose: string;
  vipPrice: number;
  /** Mapel yang sudah termasuk harga dasar VIP. */
  vipIncluded: number;
  /** Biaya per mapel tambahan (Rp). */
  vipExtra: number;
  /** Sub-event kisi-kisi gratis: kuota N pendaftar pertama, jatah VIP & Gratis, yang sudah dapat. */
  kisiQuota: number;
  kisiVip: number;
  kisiFree: number;
  kisiGranted: number;
  maxFree: number;
  maxVip: number;
  freeMode: FreeMode;
  guidebook: { name: string; sizeKb: number } | null;
  registrants: number;
  vip: number;
  freeRequirements: string[];
  noRequirement: boolean;
  scoringRuleOk: boolean;
  subjects: CompetitionSubject[];
  updatedAt: string;
};

/** Jam demo "sekarang" (simulasi) agar tampilan stabil saat SSR. */
export const DEMO_NOW = "2026-12-10T09:42:00+07:00";

const SLOTS = ["08:00", "10:30", "13:30", "16:00"];

const pad = (n: number) => String(n).padStart(2, "0");

/** Tambah menit pada jam "HH:MM" → "HH:MM". */
export function addMinutes(hhmm: string, minutes: number) {
  const [h, m] = hhmm.split(":").map(Number);
  const t = h * 60 + m + minutes;
  return `${pad(Math.floor(t / 60) % 24)}:${pad(t % 60)}`;
}

export const iso = (date: string, hhmm: string) => `${date}T${hhmm}:00+07:00`;

function levelName(code: string) {
  return adminLevels.find((l) => l.code === code)?.name ?? code;
}

/** Bangun event-mapel untuk semua mapel aktif jenjang terpilih pada tanggal-tanggal ujian. */
function scheduleFor(
  eventKey: string,
  levels: string[],
  dates: string[],
  opts: {
    packages?: (i: number) => PackageStatus;
    windowStatus?: WindowStatus;
    registered?: (i: number) => number;
    submittedRatio?: number;
    unscheduledEvery?: number;
  } = {},
): CompetitionSubject[] {
  const out: CompetitionSubject[] = [];
  let n = 0;
  for (const code of levels) {
    const level = adminLevels.find((l) => l.code === code);
    if (!level) continue;
    const subs = adminSubjects
      .filter((s) => s.levelId === level.id && s.active)
      .sort((a, b) => a.sortOrder - b.sortOrder);
    subs.forEach((s, i) => {
      const date = dates[i % dates.length];
      const start = SLOTS[Math.floor(i / dates.length) % SLOTS.length];
      const unscheduled = opts.unscheduledEvery ? (n + 1) % opts.unscheduledEvery === 0 : false;
      const registered = opts.registered ? opts.registered(n) : 0;
      out.push({
        id: `${eventKey}-${s.id}`,
        subjectId: s.id,
        levelCode: code,
        levelName: level.name,
        subjectName: s.name,
        windowStart: unscheduled ? "" : iso(date, start),
        startClose: unscheduled ? "" : iso(date, addMinutes(start, 15)),
        windowEnd: unscheduled ? "" : iso(date, addMinutes(start, 15 + s.duration)),
        duration: s.duration,
        questionCount: s.questionCount,
        packageStatus: opts.packages ? opts.packages(n) : "LOCKED",
        windowStatus: opts.windowStatus ?? "SCHEDULED",
        registered,
        submitted: Math.round(registered * (opts.submittedRatio ?? 0)),
      });
      n += 1;
    });
  }
  return out;
}

const ALL = ["SD", "SMP", "SMA", "PT"];

const defaultRequirements = [
  "Mengikuti akun Instagram @aksarachampion",
  "Membagikan poster event ke minimal 3 grup WhatsApp",
  "Mengunggah tangkapan layar bukti mengikuti & membagikan",
];

const desPackages = (i: number): PackageStatus =>
  i % 11 === 4 ? "REVIEW" : i % 9 === 7 ? "APPROVED" : i % 17 === 12 ? "DRAFT" : "LOCKED";

const gladiSubjects: CompetitionSubject[] = [
  {
    id: "evt-gladi-sub-sma-big",
    subjectId: "sub-sma-big",
    levelCode: "SMA",
    levelName: levelName("SMA"),
    subjectName: "Bahasa Inggris",
    windowStart: iso("2026-12-10", "07:00"),
    startClose: iso("2026-12-10", "07:15"),
    windowEnd: iso("2026-12-10", "09:15"),
    duration: 120,
    questionCount: 30,
    packageStatus: "LOCKED",
    windowStatus: "CLOSED",
    registered: 46,
    submitted: 41,
  },
  {
    id: "evt-gladi-sub-sma-mat",
    subjectId: "sub-sma-mat",
    levelCode: "SMA",
    levelName: levelName("SMA"),
    subjectName: "Matematika",
    windowStart: iso("2026-12-10", "09:00"),
    startClose: iso("2026-12-10", "09:15"),
    windowEnd: iso("2026-12-10", "11:15"),
    duration: 120,
    questionCount: 30,
    packageStatus: "LOCKED",
    windowStatus: "OPEN",
    registered: 48,
    submitted: 0,
  },
  {
    id: "evt-gladi-sub-smp-bin",
    subjectId: "sub-smp-bin",
    levelCode: "SMP",
    levelName: levelName("SMP"),
    subjectName: "Bahasa Indonesia",
    windowStart: iso("2026-12-10", "09:30"),
    startClose: iso("2026-12-10", "09:45"),
    windowEnd: iso("2026-12-10", "11:45"),
    duration: 120,
    questionCount: 30,
    packageStatus: "LOCKED",
    windowStatus: "OPEN",
    registered: 32,
    submitted: 0,
  },
  {
    id: "evt-gladi-sub-pt-pnl",
    subjectId: "sub-pt-pnl",
    levelCode: "PT",
    levelName: levelName("PT"),
    subjectName: "Penalaran",
    windowStart: iso("2026-12-10", "13:00"),
    startClose: iso("2026-12-10", "13:15"),
    windowEnd: iso("2026-12-10", "14:45"),
    duration: 90,
    questionCount: 30,
    packageStatus: "APPROVED",
    windowStatus: "SCHEDULED",
    registered: 21,
    submitted: 0,
  },
];

export const adminEvents: AdminEvent[] = [
  {
    id: "evt-des26",
    name: "Aksara Champion Desember 2026",
    slug: "aksara-champion-desember-2026",
    description:
      "Olimpiade online satu babak untuk SD/MI hingga Perguruan Tinggi dari seluruh Indonesia. 30 soal per mapel, maksimal 5 mapel per peserta.",
    status: "PUBLISHED",
    levels: ALL,
    regOpen: "2026-11-15T08:00:00+07:00",
    regClose: "2026-12-20T23:59:00+07:00",
    vipPrice: 30000,
    vipIncluded: 5,
    vipExtra: 10000,
    kisiQuota: 300,
    kisiVip: 2,
    kisiFree: 1,
    kisiGranted: 300,
    maxFree: 5,
    maxVip: 10,
    freeMode: "REVIEW",
    guidebook: { name: "Buku-Panduan-Aksara-Champion-Des-2026.pdf", sizeKb: 4820 },
    registrants: 6210,
    vip: 2484,
    freeRequirements: defaultRequirements,
    noRequirement: false,
    scoringRuleOk: true,
    subjects: scheduleFor("evt-des26", ALL, ["2026-12-27", "2026-12-28", "2026-12-29"], {
      packages: desPackages,
      registered: (i) => 120 + ((i * 53) % 410),
    }),
    updatedAt: "2026-12-08T14:20:00+07:00",
  },
  {
    id: "evt-gladi",
    name: "Gladi Bersih Sistem Ujian (Uji Coba)",
    slug: "gladi-bersih-sistem-ujian",
    description:
      "Uji coba terbatas mesin ujian bersama sekolah mitra sebelum event Desember. Tanpa peringkat publik.",
    status: "ONGOING",
    levels: ["SMP", "SMA", "PT"],
    regOpen: "2026-12-01T08:00:00+07:00",
    regClose: "2026-12-08T23:59:00+07:00",
    vipPrice: 0,
    vipIncluded: 5,
    vipExtra: 0,
    kisiQuota: 300,
    kisiVip: 2,
    kisiFree: 1,
    kisiGranted: 147,
    maxFree: 2,
    maxVip: 2,
    freeMode: "AUTO_APPROVE",
    guidebook: { name: "Panduan-Gladi-Bersih.pdf", sizeKb: 1260 },
    registrants: 147,
    vip: 0,
    freeRequirements: [],
    noRequirement: true,
    scoringRuleOk: true,
    subjects: gladiSubjects,
    updatedAt: "2026-12-10T06:55:00+07:00",
  },
  {
    id: "evt-jan27",
    name: "Aksara Champion Januari 2027",
    slug: "aksara-champion-januari-2027",
    description: "Event bulanan Januari. Jadwal sebagian mapel menunggu keputusan panitia (DEC-11).",
    status: "DRAFT",
    levels: ALL,
    regOpen: "2026-12-30T08:00:00+07:00",
    regClose: "2027-01-22T23:59:00+07:00",
    vipPrice: 30000,
    vipIncluded: 5,
    vipExtra: 10000,
    kisiQuota: 300,
    kisiVip: 2,
    kisiFree: 1,
    kisiGranted: 0,
    maxFree: 5,
    maxVip: 10,
    freeMode: "REVIEW",
    guidebook: null,
    registrants: 0,
    vip: 0,
    freeRequirements: [],
    noRequirement: false,
    scoringRuleOk: false,
    subjects: scheduleFor("evt-jan27", ALL, ["2027-01-29", "2027-01-30", "2027-01-31"], {
      packages: () => "DRAFT",
      unscheduledEvery: 4,
    }),
    updatedAt: "2026-12-09T10:05:00+07:00",
  },
  {
    id: "evt-ramadan27",
    name: "Aksara Champion Spesial Ramadan 2027",
    slug: "aksara-champion-spesial-ramadan-2027",
    description: "Konsep awal event tematik untuk SD/MI dan SMP/MTs.",
    status: "DRAFT",
    levels: ["SD", "SMP"],
    regOpen: "2027-02-01T08:00:00+07:00",
    regClose: "2027-02-25T23:59:00+07:00",
    vipPrice: 25000,
    vipIncluded: 5,
    vipExtra: 10000,
    kisiQuota: 300,
    kisiVip: 2,
    kisiFree: 1,
    kisiGranted: 0,
    maxFree: 3,
    maxVip: 10,
    freeMode: "AUTO_APPROVE",
    guidebook: null,
    registrants: 0,
    vip: 0,
    freeRequirements: ["Mengikuti akun Instagram @aksarachampion"],
    noRequirement: false,
    scoringRuleOk: true,
    subjects: [],
    updatedAt: "2026-12-02T16:40:00+07:00",
  },
  {
    id: "evt-nov26",
    name: "Aksara Champion November 2026",
    slug: "aksara-champion-november-2026",
    description: "Event bulanan November 2026.",
    status: "COMPLETED",
    levels: ALL,
    regOpen: "2026-10-10T08:00:00+07:00",
    regClose: "2026-11-20T23:59:00+07:00",
    vipPrice: 30000,
    vipIncluded: 5,
    vipExtra: 10000,
    kisiQuota: 300,
    kisiVip: 2,
    kisiFree: 1,
    kisiGranted: 300,
    maxFree: 5,
    maxVip: 10,
    freeMode: "REVIEW",
    guidebook: { name: "Buku-Panduan-Aksara-Champion-Nov-2026.pdf", sizeKb: 4510 },
    registrants: 4875,
    vip: 1730,
    freeRequirements: defaultRequirements,
    noRequirement: false,
    scoringRuleOk: true,
    subjects: scheduleFor("evt-nov26", ALL, ["2026-11-27", "2026-11-28", "2026-11-29"], {
      windowStatus: "CLOSED",
      registered: (i) => 90 + ((i * 41) % 320),
      submittedRatio: 0.93,
    }),
    updatedAt: "2026-11-30T19:10:00+07:00",
  },
  {
    id: "evt-okt26",
    name: "Aksara Champion Oktober 2026",
    slug: "aksara-champion-oktober-2026",
    description: "Event bulanan Oktober 2026.",
    status: "ARCHIVED",
    levels: ["SD", "SMP", "SMA"],
    regOpen: "2026-09-12T08:00:00+07:00",
    regClose: "2026-10-18T23:59:00+07:00",
    vipPrice: 30000,
    vipIncluded: 5,
    vipExtra: 10000,
    kisiQuota: 300,
    kisiVip: 2,
    kisiFree: 1,
    kisiGranted: 300,
    maxFree: 5,
    maxVip: 10,
    freeMode: "REVIEW",
    guidebook: { name: "Buku-Panduan-Okt-2026.pdf", sizeKb: 3980 },
    registrants: 3120,
    vip: 1046,
    freeRequirements: defaultRequirements,
    noRequirement: false,
    scoringRuleOk: true,
    subjects: scheduleFor("evt-okt26", ["SD", "SMP", "SMA"], ["2026-10-25", "2026-10-26", "2026-10-27"], {
      windowStatus: "CLOSED",
      registered: (i) => 70 + ((i * 29) % 260),
      submittedRatio: 0.91,
    }),
    updatedAt: "2026-11-05T09:00:00+07:00",
  },
  {
    id: "evt-sep26",
    name: "Aksara Champion September 2026",
    slug: "aksara-champion-september-2026",
    description: "Event perdana Aksara Champion.",
    status: "ARCHIVED",
    levels: ["SMP", "SMA"],
    regOpen: "2026-08-15T08:00:00+07:00",
    regClose: "2026-09-20T23:59:00+07:00",
    vipPrice: 30000,
    vipIncluded: 5,
    vipExtra: 10000,
    kisiQuota: 300,
    kisiVip: 2,
    kisiFree: 1,
    kisiGranted: 300,
    maxFree: 5,
    maxVip: 10,
    freeMode: "AUTO_APPROVE",
    guidebook: { name: "Buku-Panduan-Sep-2026.pdf", sizeKb: 3120 },
    registrants: 1890,
    vip: 512,
    freeRequirements: ["Mengikuti akun Instagram @aksarachampion"],
    noRequirement: false,
    scoringRuleOk: true,
    subjects: scheduleFor("evt-sep26", ["SMP", "SMA"], ["2026-09-26", "2026-09-27"], {
      windowStatus: "CLOSED",
      registered: (i) => 60 + ((i * 31) % 200),
      submittedRatio: 0.9,
    }),
    updatedAt: "2026-10-02T11:30:00+07:00",
  },
];

/** Aturan scoring bawaan (WV-18): 30 soal, nilai maks 102. */
export const defaultScoringRule = [
  { range: "1–8", level: "Mudah", count: 8, weight: 2 },
  { range: "9–16", level: "Sedang", count: 8, weight: 3 },
  { range: "17–24", level: "Sulit", count: 8, weight: 4 },
  { range: "25–30", level: "Sangat sulit", count: 6, weight: 5 },
];
