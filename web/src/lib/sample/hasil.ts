// DATA CONTOH halaman Hasil & Sertifikat (belum terhubung ke backend).

export const resultSubjects = [
  "Matematika",
  "Fisika",
  "Kimia",
  "Biologi",
  "Bahasa Inggris",
] as const;

export type ResultSubject = (typeof resultSubjects)[number];

/** Mapel yang hasilnya sudah diumumkan. */
export const publishedSubjects: ResultSubject[] = ["Matematika"];

export const myResult = {
  subject: "Matematika" as ResultSubject,
  level: "SMA/SMK",
  award: "JUARA 2",
  points: 86,
  rank: 2,
  duration: "1:32:10",
  announcedLabel: "Minggu, 28 Des 2026",
  school: "SMAN 1 Yogyakarta",
};

export const breakdown = [
  { label: "Easy · No. 1–8", correct: 8, total: 8, points: 16 },
  { label: "Medium · No. 9–16", correct: 7, total: 8, points: 21 },
  { label: "Hard · No. 17–24", correct: 6, total: 8, points: 24 },
  { label: "Very Hard · No. 25–30", correct: 5, total: 6, points: 25 },
];

export type BoardRow = {
  rank: number;
  name: string;
  school: string;
  points: number;
  duration: string;
  isMe?: boolean;
};

/** Baris peringkat 2 adalah peserta yang sedang login. */
export const leaderboard: BoardRow[] = [
  { rank: 1, name: "Nadia Putri", school: "SMAN 2 Makassar", points: 92, duration: "1:48:02" },
  { rank: 2, name: "", school: "SMAN 1 Yogyakarta", points: 86, duration: "1:32:10", isMe: true },
  { rank: 3, name: "Dimas Aditya", school: "SMKN 4 Medan", points: 86, duration: "1:41:05" },
  { rank: 4, name: "Siti Rahmawati", school: "MAN 1 Banjarmasin", points: 83, duration: "1:55:30" },
  { rank: 5, name: "Kevin Wijaya", school: "SMA Kristen 1 Kupang", points: 81, duration: "1:39:44" },
  { rank: 6, name: "Ayu Lestari", school: "SMAN 3 Denpasar", points: 79, duration: "1:58:12" },
];

export const certificates = [
  { title: "Piagam Juara 2", meta: "Matematika · PDF", highlight: true, href: "/demo/sertifikat/juara" },
  { title: "Sertifikat partisipasi", meta: "Matematika · PDF", highlight: false, href: "/demo/sertifikat/partisipasi" },
];
