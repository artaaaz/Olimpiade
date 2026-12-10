// DATA DEMO — Master jenjang & mapel (FSD C.4, WV-03/WV-04/WV-16/WV-17).
// Belum terhubung ke API-SUBJ-01..05.

export type LevelUnit = "Kelas" | "Semester";

export type AdminLevel = {
  id: string;
  code: string;
  name: string;
  sortOrder: number;
  unit: LevelUnit;
  from: number;
  to: number;
  active: boolean;
  /** Peserta terdaftar pada jenjang ini (referensi, mencegah hapus). */
  participants: number;
  description: string;
};

export const adminLevels: AdminLevel[] = [
  {
    id: "lvl-sd",
    code: "SD",
    name: "SD/MI",
    sortOrder: 1,
    unit: "Kelas",
    from: 1,
    to: 6,
    active: true,
    participants: 1284,
    description: "Sekolah Dasar dan Madrasah Ibtidaiyah.",
  },
  {
    id: "lvl-smp",
    code: "SMP",
    name: "SMP/MTs",
    sortOrder: 2,
    unit: "Kelas",
    from: 7,
    to: 9,
    active: true,
    participants: 1876,
    description: "Sekolah Menengah Pertama dan Madrasah Tsanawiyah.",
  },
  {
    id: "lvl-sma",
    code: "SMA",
    name: "SMA/SMK",
    sortOrder: 3,
    unit: "Kelas",
    from: 10,
    to: 12,
    active: true,
    participants: 2412,
    description: "SMA, SMK, dan Madrasah Aliyah.",
  },
  {
    id: "lvl-pt",
    code: "PT",
    name: "Perguruan Tinggi",
    sortOrder: 4,
    unit: "Semester",
    from: 1,
    to: 8,
    active: true,
    participants: 638,
    description: "Mahasiswa D3, D4, dan S1.",
  },
  {
    id: "lvl-kes",
    code: "KSTR",
    name: "Kesetaraan (Paket A/B/C)",
    sortOrder: 5,
    unit: "Kelas",
    from: 1,
    to: 12,
    active: false,
    participants: 0,
    description: "Usulan jenjang tambahan; belum dibuka untuk event.",
  },
];

export type AdminSubject = {
  id: string;
  levelId: string;
  code: string;
  name: string;
  sortOrder: number;
  duration: number;
  questionCount: number;
  active: boolean;
  /** Jumlah event yang memakai mapel ini. */
  usedInEvents: number;
  /** Jumlah butir di bank soal. */
  bankItems: number;
};

const dasar: [string, string][] = [
  ["BIN", "Bahasa Indonesia"],
  ["BIG", "Bahasa Inggris"],
  ["MAT", "Matematika"],
  ["IPA", "IPA"],
  ["IPS", "IPS"],
  ["PPKN", "Pancasila"],
];
const menengah: [string, string][] = [
  ["BIN", "Bahasa Indonesia"],
  ["BIG", "Bahasa Inggris"],
  ["MAT", "Matematika"],
  ["FIS", "Fisika"],
  ["KIM", "Kimia"],
  ["BIO", "Biologi"],
  ["EKO", "Ekonomi"],
  ["SEJ", "Sejarah"],
  ["GEO", "Geografi"],
  ["SOS", "Sosiologi"],
];

function build(levelId: string, prefix: string, list: [string, string][]): AdminSubject[] {
  return list.map(([code, name], i) => ({
    id: `sub-${prefix.toLowerCase()}-${code.toLowerCase()}`,
    levelId,
    code: `${prefix}-${code}`,
    name,
    sortOrder: i + 1,
    duration: name === "Penalaran" ? 90 : 120,
    questionCount: 30,
    active: true,
    usedInEvents: name === "Penalaran" ? 2 : 3 + ((i * 7) % 3),
    bankItems: 60 + ((i * 37 + prefix.length * 11) % 95),
  }));
}

export const adminSubjects: AdminSubject[] = [
  ...build("lvl-sd", "SD", dasar),
  ...build("lvl-smp", "SMP", dasar),
  ...build("lvl-sma", "SMA", menengah),
  ...build("lvl-pt", "PT", [...menengah, ["PNL", "Penalaran"]]),
  // Contoh mapel nonaktif yang belum pernah dipakai.
  {
    id: "sub-sma-inf",
    levelId: "lvl-sma",
    code: "SMA-INF",
    name: "Informatika",
    sortOrder: 11,
    duration: 120,
    questionCount: 30,
    active: false,
    usedInEvents: 0,
    bankItems: 18,
  },
];
