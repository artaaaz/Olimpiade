// DATA CONTOH halaman Pilih Event & Pendaftaran (belum terhubung ke backend).

export const openEvent = {
  name: "Aksara Champion Desember 2026",
  shortName: "Aksara Champion Des 2026",
  tagline:
    "Olimpiade online satu babak untuk SD/MI hingga Perguruan Tinggi, dari seluruh Indonesia.",
  facts: [
    { label: "Jadwal ujian", value: "27–29 Des 2026" },
    { label: "Pendaftaran ditutup", value: "20 Des 2026" },
    { label: "Per mapel", value: "30 soal · 120 menit" },
    { label: "Maksimal", value: "Gratis 5 · VIP 10 mapel" },
  ],
  vipPrice: 30000, // sudah termasuk 5 mapel
  vipIncluded: 5,
  vipExtra: 10000, // per mapel tambahan (mapel ke-6 dst.)
  maxSubjects: 5, // jalur Gratis
  maxSubjectsVip: 10,
  guideUrl: "/demo/buku-panduan", // DEMO; file resmi buku panduan: TBD panitia
};

/** Syarat jalur Gratis (sama dengan seed free_requirements). minFiles = jumlah bukti minimal. */
export const freeRequirements = [
  {
    id: "twibbon",
    title: "Pasang twibbon Aksara Champion",
    desc: "Pasang twibbon resmi di Instagram, lalu unggah tangkapan layar postingannya.",
    minFiles: 1,
  },
  {
    id: "story",
    title: "Bagikan ke Instagram Story",
    desc: "Bagikan poster/twibbon ke Instagram Story, lalu unggah tangkapan layar story-nya.",
    minFiles: 1,
  },
  {
    id: "tag",
    title: "Tag minimal 5 teman di kolom komentar",
    desc: "Komentar di postingan resmi dengan menandai (tag) minimal 5 teman, lalu unggah tangkapan layarnya.",
    minFiles: 1,
  },
  {
    id: "grup",
    title: "Share ke minimal 5 grup",
    desc: "Bagikan info lomba ke minimal 5 grup (WhatsApp/Telegram/dll.). Unggah 1 tangkapan layar per grup.",
    minFiles: 5,
  },
];

export const guideTopics = [
  "Aturan ujian, jadwal, dan durasi tiap mapel",
  "Sistem penilaian per tingkat kesulitan",
  "Ketentuan peringkat dan sertifikat",
  "Persiapan perangkat dan koneksi",
];

export type LevelKey = "SD" | "SMP" | "SMA" | "PT";

export const levels: { key: LevelKey; label: string }[] = [
  { key: "SD", label: "SD/MI" },
  { key: "SMP", label: "SMP/MTs" },
  { key: "SMA", label: "SMA/SMK" },
  { key: "PT", label: "Perguruan Tinggi" },
];

const dasar = ["Bahasa Indonesia", "Bahasa Inggris", "Matematika", "IPA", "IPS", "Pancasila"];
const menengah = [
  "Bahasa Indonesia",
  "Bahasa Inggris",
  "Matematika",
  "Fisika",
  "Kimia",
  "Biologi",
  "Ekonomi",
  "Sejarah",
  "Geografi",
  "Sosiologi",
];

export const subjectsByLevel: Record<LevelKey, string[]> = {
  SD: dasar,
  SMP: dasar,
  SMA: menengah,
  PT: [...menengah, "Penalaran"],
};

/** Durasi per mapel: Penalaran 90 menit, lainnya 120 menit. */
export const subjectDuration = (name: string) => (name === "Penalaran" ? 90 : 120);

/** Jenjang peserta contoh untuk wizard pendaftaran. */
export const participantLevel: LevelKey = "SMA";

export function formatRupiah(n: number) {
  return "Rp" + new Intl.NumberFormat("id-ID").format(n);
}
