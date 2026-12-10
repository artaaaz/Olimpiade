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
    { label: "Maksimal", value: "5 mapel" },
  ],
  vipPrice: 30000,
  maxSubjects: 5,
  guideUrl: "/demo/buku-panduan", // DEMO; file resmi buku panduan: TBD panitia
};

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
