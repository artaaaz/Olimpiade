// DATA CONTOH ruang ujian (belum terhubung ke backend).
// Paket soal asli dikirim server sekali per sesi TANPA kunci jawaban.

export type ExamQuestion = { text: string; options: string[] };

export type ExamPackage = {
  code: string;
  subject: string;
  level: string;
  eventName: string;
  durationMinutes: number;
  questions: ExamQuestion[];
};

const bank: ExamQuestion[] = [
  {
    text: "Jika f(x) = 2x² − 3x + 1, nilai f(3) adalah …",
    options: ["8", "10", "12", "14", "16"],
  },
  {
    text: "Akar-akar persamaan x² − 5x + 6 = 0 adalah …",
    options: ["1 dan 6", "2 dan 3", "−2 dan −3", "1 dan 5", "−1 dan 6"],
  },
  {
    text: "Nilai dari ²log 32 adalah …",
    options: ["4", "5", "6", "8", "16"],
  },
];

const subjects: Record<string, string> = {
  mat: "Matematika",
  fis: "Fisika",
  kim: "Kimia",
  bio: "Biologi",
  ing: "Bahasa Inggris",
};

export function getSampleExam(code: string): ExamPackage | null {
  const subject = subjects[code.toLowerCase()];
  if (!subject) return null;
  return {
    code: code.toLowerCase(),
    subject,
    level: "SMA/SMK",
    eventName: "Aksara Champion Desember 2026",
    durationMinutes: 120,
    // 30 soal contoh: teks diulang dari bank di atas.
    questions: Array.from({ length: 30 }, (_, i) => bank[i % bank.length]!),
  };
}

/** Tingkat kesulitan & bobot per nomor (komposisi 8/8/8/6). */
export function levelOf(n: number): { level: string; points: number } {
  if (n <= 8) return { level: "Easy", points: 2 };
  if (n <= 16) return { level: "Medium", points: 3 };
  if (n <= 24) return { level: "Hard", points: 4 };
  return { level: "Very Hard", points: 5 };
}
