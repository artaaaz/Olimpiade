// DATA CONTOH Bank Soal & Paket Soal (M-08, UI-ADM-09/10). Deterministik.
// Soal Matematika dibuat dari templat berparameter; mapel lain ditulis manual.

import {
  DIFFICULTIES,
  EVENT_SUBJECTS,
  SUBJECTS_BY_LEVEL,
  LEVELS,
  QUESTION_COUNT,
  difficultyForNumber,
  levelShort,
  rng,
  type Difficulty,
  type Level,
} from "./event-mapel";

export type QuestionStatus = "DRAFT" | "REVIEW" | "APPROVED" | "ARCHIVED";

export type QuestionVersion = { version: number; at: string; by: string; note: string };

export type Question = {
  id: string;
  code: string;
  level: Level;
  subject: string;
  difficulty: Difficulty;
  stem: string;
  options: string[];
  /** Indeks opsi benar (tepat satu). */
  correct: number;
  explanation: string;
  status: QuestionStatus;
  version: number;
  author: string;
  updatedAt: string;
  history: QuestionVersion[];
};

export const AUTHORS = ["Dra. Sri Handayani", "Bayu Prasetyo, M.Pd.", "Dr. Lina Marlina", "Agus Salim, S.Si.", "Ni Kadek Ayu, M.Sc."];

const SUBJ_CODE: Record<string, string> = {
  Matematika: "MAT",
  IPA: "IPA",
  IPS: "IPS",
  Fisika: "FIS",
  Kimia: "KIM",
  Biologi: "BIO",
  "Bahasa Inggris": "ING",
  "Bahasa Indonesia": "IND",
  Penalaran: "PNR",
  Pancasila: "PKN",
  Ekonomi: "EKO",
  Sejarah: "SEJ",
  Geografi: "GEO",
  Sosiologi: "SOS",
};
export const subjectCode = (s: string) => SUBJ_CODE[s] ?? s.slice(0, 3).toUpperCase();

const fmt = (n: number) => new Intl.NumberFormat("id-ID").format(n);

/** Susun 4 opsi unik; jawaban benar ditempatkan di `slot`. */
function makeOptions(answer: string, distractors: string[], slot: number) {
  const uniq = distractors.filter((d, i) => d !== answer && distractors.indexOf(d) === i).slice(0, 3);
  let k = 1;
  while (uniq.length < 3) {
    const extra = `${answer}${"′".repeat(k++)}`;
    uniq.push(extra);
  }
  const opts = [...uniq];
  opts.splice(slot, 0, answer);
  return { options: opts, correct: slot };
}

type Gen = { stem: string; answer: number | string; wrong: (number | string)[]; explanation: string };

const MATH: Record<"SD/MI" | "SMP/MTs" | "SMA/SMK", Record<Difficulty, (i: number) => Gen>> = {
  "SD/MI": {
    EASY: (i) => {
      const a = 12 + i * 3, b = 4 + (i % 5), c = 3 + (i % 4);
      return { stem: `Hasil dari ${a} + ${b} × ${c} adalah …`, answer: a + b * c, wrong: [(a + b) * c, a + b + c, a * b + c], explanation: `Perkalian dikerjakan lebih dulu: ${b} × ${c} = ${b * c}, lalu ${a} + ${b * c} = ${a + b * c}.` };
    },
    MEDIUM: (i) => {
      const kg = 2 + (i % 4), p = 12000 + (i % 5) * 1000, u = 100000;
      return { stem: `Ibu membeli ${kg} kg beras seharga Rp${fmt(p)} per kg. Jika Ibu membayar dengan uang Rp${fmt(u)}, kembalian yang diterima adalah …`, answer: `Rp${fmt(u - kg * p)}`, wrong: [`Rp${fmt(u - p)}`, `Rp${fmt(kg * p)}`, `Rp${fmt(u - kg * p - 1000)}`], explanation: `Total belanja ${kg} × Rp${fmt(p)} = Rp${fmt(kg * p)}; kembalian Rp${fmt(u)} − Rp${fmt(kg * p)}.` };
    },
    HARD: (i) => {
      const pairs = [[4, 6], [6, 8], [8, 12], [9, 12], [10, 15], [12, 18], [14, 21], [15, 20], [16, 24], [18, 24]];
      const [a, b] = pairs[i % pairs.length];
      const g = (x: number, y: number): number => (y === 0 ? x : g(y, x % y));
      const l = (a * b) / g(a, b);
      return { stem: `KPK dari ${a} dan ${b} adalah …`, answer: l, wrong: [a * b, g(a, b), l * 2], explanation: `Faktorkan kedua bilangan lalu ambil pangkat tertinggi: KPK = ${l}.` };
    },
    VERY_HARD: (i) => {
      const p = 4 + i, l = 2 + (i % 2), t = 1 + (i % 2);
      const vol = p * l * t * 1000;
      return { stem: `Sebuah kolam berbentuk balok berukuran ${p} m × ${l} m × ${t} m. Jika kolam diisi air hingga ¾ bagiannya, volume air di kolam adalah … liter.`, answer: fmt((vol * 3) / 4), wrong: [fmt(vol), fmt(vol / 2), fmt((vol * 3) / 4 / 10)], explanation: `Volume balok ${p * l * t} m³ = ${fmt(vol)} liter; ¾ × ${fmt(vol)} = ${fmt((vol * 3) / 4)} liter.` };
    },
  },
  "SMP/MTs": {
    EASY: (i) => {
      const a = 2 + (i % 5), x = 3 + i, b = 5 + (i % 7), c = a * x + b;
      return { stem: `Nilai x yang memenuhi persamaan ${a}x + ${b} = ${c} adalah …`, answer: x, wrong: [x + 1, x - 1, x + 2], explanation: `${a}x = ${c} − ${b} = ${a * x}, sehingga x = ${x}.` };
    },
    MEDIUM: (i) => {
      const x1 = 1 + (i % 3), y1 = 2 + i, m = (i % 4) + 1, dx = 2 + (i % 3);
      const x2 = x1 + dx, y2 = y1 + m * dx;
      return { stem: `Gradien garis yang melalui titik (${x1}, ${y1}) dan (${x2}, ${y2}) adalah …`, answer: m, wrong: [-m, m + 1, `1/${m === 1 ? 2 : m}`], explanation: `m = (${y2} − ${y1}) / (${x2} − ${x1}) = ${m * dx}/${dx} = ${m}.` };
    },
    HARD: (i) => {
      const tr = [[3, 4, 5], [5, 12, 13], [6, 8, 10], [8, 15, 17], [9, 12, 15], [7, 24, 25], [12, 16, 20], [15, 20, 25], [10, 24, 26], [20, 21, 29]];
      const [a, b, c] = tr[i % tr.length];
      return { stem: `Sebuah segitiga siku-siku memiliki sisi siku-siku ${a} cm dan ${b} cm. Panjang sisi miringnya adalah …`, answer: `${c} cm`, wrong: [`${a + b} cm`, `${c + 1} cm`, `${c - 2} cm`], explanation: `Teorema Pythagoras: √(${a}² + ${b}²) = √${a * a + b * b} = ${c}.` };
    },
    VERY_HARD: (i) => {
      const a = 3 + (i % 4), d = 2 + (i % 3), n = 10 + 2 * (i % 5);
      const s = (n / 2) * (2 * a + (n - 1) * d);
      return { stem: `Jumlah ${n} suku pertama deret aritmetika ${a} + ${a + d} + ${a + 2 * d} + … adalah …`, answer: s, wrong: [s - d * n, s + a, (n / 2) * (a + (n - 1) * d)], explanation: `Sₙ = n/2 (2a + (n − 1)b) = ${n}/2 (${2 * a} + ${(n - 1) * d}) = ${s}.` };
    },
  },
  "SMA/SMK": {
    EASY: (i) => {
      const a = 2 + (i % 6), b = 3 + i, c = 2 + (i % 5);
      return { stem: `Jika f(x) = ${a}x + ${b}, nilai f(${c}) adalah …`, answer: a * c + b, wrong: [a + b + c, a * (c + b), a * c - b], explanation: `f(${c}) = ${a}·${c} + ${b} = ${a * c + b}.` };
    },
    MEDIUM: (i) => {
      const x1 = 1 + (i % 4), x2 = 2 + (i % 5) + (i % 2);
      const s = x1 + x2, p = x1 * x2;
      return { stem: `Akar-akar persamaan x² − ${s}x + ${p} = 0 adalah x₁ dan x₂. Nilai x₁² + x₂² adalah …`, answer: s * s - 2 * p, wrong: [s * s, s * s + 2 * p, s * s - p], explanation: `x₁² + x₂² = (x₁ + x₂)² − 2x₁x₂ = ${s}² − 2·${p} = ${s * s - 2 * p}.` };
    },
    HARD: (i) => {
      const a = 2 + i;
      return { stem: `Nilai dari lim(x→${a}) (x² − ${a * a}) / (x − ${a}) adalah …`, answer: 2 * a, wrong: [a, a * a, 0], explanation: `Faktorkan: (x − ${a})(x + ${a}) / (x − ${a}) = x + ${a}; limit = ${2 * a}.` };
    },
    VERY_HARD: (i) => {
      const a = 1 + (i % 3), b = 2 + (i % 4), c = 3 + i, d = 1 + (i % 3);
      const v = 3 * a * d * d - 2 * b * d + c;
      return { stem: `Turunan pertama f(x) = ${a}x³ − ${b}x² + ${c}x di titik x = ${d} adalah …`, answer: v, wrong: [v + 2 * b * d, a * d ** 3 - b * d * d + c * d, v - c], explanation: `f′(x) = ${3 * a}x² − ${2 * b}x + ${c}; f′(${d}) = ${v}.` };
    },
  },
};

const PER_DIFF: Record<keyof typeof MATH, number> = { "SD/MI": 9, "SMP/MTs": 10, "SMA/SMK": 12 };

function statusFor(seq: number, diffIdx: number): QuestionStatus {
  // sebagian besar disetujui; beberapa masih draf/ditinjau/diarsipkan
  if (seq === 10) return "DRAFT";
  if (seq === 11) return "REVIEW";
  if (seq === 9 && diffIdx === 2) return "REVIEW";
  if (seq === 8 && diffIdx === 0) return "ARCHIVED";
  return "APPROVED";
}

function dateFor(seed: number) {
  const day = 1 + (seed % 26);
  const hour = 8 + (seed % 10);
  const min = (seed * 7) % 60;
  return `2026-11-${String(day).padStart(2, "0")}T${String(hour).padStart(2, "0")}:${String(min).padStart(2, "0")}:00+07:00`;
}

function historyFor(version: number, author: string, created: string): QuestionVersion[] {
  const h: QuestionVersion[] = [{ version: 1, at: created, by: author, note: "Soal dibuat" }];
  if (version >= 2) h.push({ version: 2, at: created.replace("2026-11-", "2026-12-").replace(/T\d\d/, "T10"), by: "Dr. Lina Marlina", note: "Perbaikan redaksi stem & opsi" });
  return h.reverse();
}

const generated: Question[] = [];
(Object.keys(MATH) as (keyof typeof MATH)[]).forEach((level) => {
  DIFFICULTIES.forEach((diff, di) => {
    for (let i = 0; i < PER_DIFF[level]; i++) {
      const g = MATH[level][diff](i);
      const n = generated.filter((q) => q.level === level).length + 1;
      const { options, correct } = makeOptions(String(g.answer), g.wrong.map(String), (i + di) % 4);
      const seed = n * 13 + di * 5;
      const author = AUTHORS[(n + di) % AUTHORS.length];
      const version = i % 5 === 3 ? 2 : 1;
      const at = dateFor(seed);
      generated.push({
        id: `q-${levelShort[level].toLowerCase()}-mat-${n}`,
        code: `MAT-${levelShort[level]}-${String(n).padStart(3, "0")}`,
        level,
        subject: "Matematika",
        difficulty: diff,
        stem: g.stem,
        options,
        correct,
        explanation: g.explanation,
        status: statusFor(i, di),
        version,
        author,
        updatedAt: at,
        history: historyFor(version, author, at),
      });
    }
  });
});

type Manual = [Level, string, Difficulty, string, string[], number, QuestionStatus?];

const MANUAL: Manual[] = [
  ["SMA/SMK", "Fisika", "EASY", "Sebuah mobil bergerak lurus dengan kecepatan tetap 72 km/jam. Kecepatan mobil tersebut dalam satuan m/s adalah …", ["10 m/s", "20 m/s", "36 m/s", "72 m/s"], 1],
  ["SMA/SMK", "Fisika", "EASY", "Besaran berikut yang termasuk besaran vektor adalah …", ["Massa", "Suhu", "Gaya", "Energi"], 2],
  ["SMA/SMK", "Fisika", "MEDIUM", "Benda bermassa 2 kg didorong dengan gaya 10 N di lantai licin. Percepatan benda adalah …", ["2 m/s²", "5 m/s²", "10 m/s²", "20 m/s²"], 1],
  ["SMA/SMK", "Fisika", "MEDIUM", "Sebuah bola dijatuhkan dari ketinggian 20 m (g = 10 m/s²). Waktu yang diperlukan untuk mencapai tanah adalah …", ["1 s", "2 s", "4 s", "√2 s"], 1],
  ["SMA/SMK", "Fisika", "HARD", "Dua hambatan 6 Ω dan 3 Ω dirangkai paralel lalu dihubungkan ke baterai 12 V. Arus total yang mengalir adalah …", ["1,33 A", "4 A", "6 A", "2 A"], 2],
  ["SMA/SMK", "Fisika", "VERY_HARD", "Sebuah satelit mengorbit Bumi pada ketinggian sama dengan jari-jari Bumi. Percepatan gravitasi pada orbit tersebut adalah … kali percepatan gravitasi di permukaan.", ["½", "¼", "2", "⅛"], 1, "REVIEW"],
  ["SMA/SMK", "Kimia", "EASY", "Lambang unsur natrium dalam tabel periodik adalah …", ["N", "Na", "Nt", "Ne"], 1],
  ["SMA/SMK", "Kimia", "MEDIUM", "Jumlah mol dari 4,4 gram CO₂ (Mr = 44) adalah …", ["0,01 mol", "0,1 mol", "1 mol", "10 mol"], 1],
  ["SMA/SMK", "Kimia", "HARD", "pH larutan HCl 0,01 M adalah …", ["1", "2", "12", "13"], 1],
  ["SMA/SMK", "Kimia", "VERY_HARD", "Pada reaksi kesetimbangan N₂ + 3H₂ ⇌ 2NH₃ (eksoterm), kenaikan suhu akan menyebabkan …", ["Kesetimbangan bergeser ke kanan", "Kesetimbangan bergeser ke kiri", "Tidak terjadi pergeseran", "Nilai Kc bertambah"], 1, "DRAFT"],
  ["SMA/SMK", "Biologi", "EASY", "Organel sel yang berfungsi sebagai tempat respirasi sel adalah …", ["Ribosom", "Mitokondria", "Lisosom", "Badan Golgi"], 1],
  ["SMA/SMK", "Biologi", "MEDIUM", "Persilangan kacang ercis bulat heterozigot (Bb) dengan sesamanya menghasilkan perbandingan fenotipe …", ["1 : 1", "3 : 1", "1 : 2 : 1", "9 : 3 : 3 : 1"], 1],
  ["SMA/SMK", "Biologi", "HARD", "Hormon yang merangsang ovulasi pada siklus menstruasi adalah …", ["FSH", "LH", "Estrogen", "Progesteron"], 1],
  ["SMA/SMK", "Bahasa Inggris", "EASY", "Choose the correct sentence.", ["She go to school every day.", "She goes to school every day.", "She going to school every day.", "She gone to school every day."], 1],
  ["SMA/SMK", "Bahasa Inggris", "EASY", "\"The meeting was postponed.\" The word \"postponed\" is closest in meaning to …", ["cancelled", "delayed", "started", "finished"], 1],
  ["SMA/SMK", "Bahasa Inggris", "MEDIUM", "If I ___ enough money, I would buy a new laptop.", ["have", "had", "has", "will have"], 1],
  ["SMA/SMK", "Bahasa Inggris", "HARD", "Neither the teacher nor the students ___ aware of the schedule change.", ["was", "were", "is", "has been"], 1],
  ["SMA/SMK", "Bahasa Inggris", "VERY_HARD", "Had the committee reviewed the proposal earlier, the project ___ on time.", ["would finish", "would have finished", "will have finished", "had finished"], 1, "REVIEW"],
  ["SMP/MTs", "IPA", "EASY", "Perubahan wujud dari padat menjadi gas disebut …", ["Mencair", "Menyublim", "Membeku", "Mengembun"], 1],
  ["SMP/MTs", "IPA", "EASY", "Alat untuk mengukur suhu badan adalah …", ["Barometer", "Termometer klinis", "Higrometer", "Anemometer"], 1],
  ["SMP/MTs", "IPA", "MEDIUM", "Sebuah benda bermassa 500 g memiliki volume 250 cm³. Massa jenis benda tersebut adalah …", ["0,5 g/cm³", "2 g/cm³", "125 g/cm³", "250 g/cm³"], 1],
  ["SMP/MTs", "IPA", "HARD", "Pada sistem pencernaan manusia, penyerapan sari-sari makanan terutama terjadi di …", ["Lambung", "Usus halus", "Usus besar", "Kerongkongan"], 1],
  ["SMP/MTs", "IPA", "VERY_HARD", "Lensa cembung berfokus 10 cm. Benda diletakkan 15 cm di depan lensa. Jarak bayangan yang terbentuk adalah …", ["6 cm", "30 cm", "25 cm", "15 cm"], 1],
  ["SD/MI", "IPA", "EASY", "Hewan yang berkembang biak dengan cara bertelur disebut …", ["Vivipar", "Ovipar", "Ovovivipar", "Herbivor"], 1],
  ["SD/MI", "IPA", "MEDIUM", "Bagian tumbuhan yang berfungsi sebagai tempat fotosintesis adalah …", ["Akar", "Batang", "Daun", "Bunga"], 2],
  ["SD/MI", "IPA", "HARD", "Planet yang memiliki cincin paling jelas terlihat adalah …", ["Mars", "Jupiter", "Saturnus", "Merkurius"], 2],
  ["SD/MI", "Bahasa Indonesia", "EASY", "Lawan kata dari \"rajin\" adalah …", ["Pandai", "Malas", "Tekun", "Giat"], 1],
  ["SD/MI", "Bahasa Indonesia", "MEDIUM", "Kalimat yang menggunakan tanda baca dengan benar adalah …", ["Adik membeli buku, pensil, dan penghapus.", "Adik membeli buku pensil, dan penghapus.", "Adik, membeli buku pensil dan penghapus.", "Adik membeli, buku, pensil dan penghapus"], 0],
  ["SMP/MTs", "IPS", "EASY", "Garis khayal yang membagi bumi menjadi belahan utara dan selatan adalah …", ["Garis bujur", "Khatulistiwa", "Garis balik utara", "Meridian"], 1],
  ["SMP/MTs", "Pancasila", "MEDIUM", "Sikap yang mencerminkan sila ketiga Pancasila adalah …", ["Beribadah tepat waktu", "Mengutamakan persatuan bangsa", "Musyawarah untuk mufakat", "Berlaku adil"], 1],
  ["Perguruan Tinggi", "Penalaran", "EASY", "Semua mahasiswa rajin membaca. Andi mahasiswa. Kesimpulan yang tepat adalah …", ["Andi tidak rajin membaca", "Andi rajin membaca", "Andi mungkin rajin membaca", "Tidak dapat disimpulkan"], 1],
  ["Perguruan Tinggi", "Penalaran", "EASY", "Lanjutan pola 2, 6, 12, 20, 30, … adalah …", ["40", "42", "44", "36"], 1],
  ["Perguruan Tinggi", "Penalaran", "MEDIUM", "Jika hari ini Rabu, maka 100 hari lagi adalah hari …", ["Kamis", "Jumat", "Sabtu", "Minggu"], 1],
  ["Perguruan Tinggi", "Penalaran", "HARD", "Lima orang duduk berjajar. Budi di sebelah kiri Cici, Dedi paling kanan, Ani di antara Budi dan Eko. Jika Eko paling kiri, siapa di tengah?", ["Ani", "Budi", "Cici", "Eko"], 1],
  ["Perguruan Tinggi", "Penalaran", "VERY_HARD", "Jika sebagian A adalah B dan semua B adalah C, pernyataan yang pasti benar adalah …", ["Semua A adalah C", "Sebagian A adalah C", "Semua C adalah A", "Tidak ada A yang C"], 1, "DRAFT"],
  ["SMA/SMK", "Ekonomi", "MEDIUM", "Ketika harga naik dan jumlah barang yang diminta turun, hal ini sesuai dengan …", ["Hukum penawaran", "Hukum permintaan", "Hukum Gossen", "Hukum Say"], 1],
  ["SMA/SMK", "Sejarah", "EASY", "Proklamasi kemerdekaan Indonesia dibacakan pada tanggal …", ["17 Agustus 1945", "18 Agustus 1945", "28 Oktober 1928", "1 Juni 1945"], 0],
  ["SMA/SMK", "Geografi", "MEDIUM", "Lapisan atmosfer tempat terjadinya peristiwa cuaca adalah …", ["Stratosfer", "Troposfer", "Mesosfer", "Termosfer"], 1],
];

const manual: Question[] = MANUAL.map(([level, subject, difficulty, stem, options, correct, status], i) => {
  const code = subjectCode(subject);
  const n = MANUAL.slice(0, i).filter((m) => m[0] === level && m[1] === subject).length + 1;
  const author = AUTHORS[i % AUTHORS.length];
  const at = dateFor(i * 11 + 3);
  return {
    id: `q-${levelShort[level].toLowerCase()}-${code.toLowerCase()}-${n}`,
    code: `${code}-${levelShort[level]}-${String(n).padStart(3, "0")}`,
    level,
    subject,
    difficulty,
    stem,
    options,
    correct,
    explanation: "",
    status: status ?? "APPROVED",
    version: 1,
    author,
    updatedAt: at,
    history: historyFor(1, author, at),
  };
});

export const QUESTIONS: Question[] = [...generated, ...manual];

/* ------------------------------------------------------------------ */
/* Paket soal per event-mapel                                          */
/* ------------------------------------------------------------------ */

export type PackageStatus = "DRAFT" | "REVIEW" | "APPROVED" | "LOCKED";

export type ExamPackage = {
  id: string;
  code: string;
  eventSubjectId: string;
  level: Level;
  subject: string;
  /** 30 slot: id soal atau null. */
  slots: (string | null)[];
  status: PackageStatus;
  updatedAt: string;
  updatedBy: string;
  lockedAt?: string;
  lockedBy?: string;
};

const approvedOf = (level: Level, subject: string, d: Difficulty) =>
  QUESTIONS.filter((q) => q.level === level && q.subject === subject && q.difficulty === d && q.status === "APPROVED").map((q) => q.id);

/** Isi slot kosong sesuai rentang kesulitan dari soal disetujui (offset untuk variasi). */
export function autoCompose(level: Level, subject: string, offset = 0, base?: (string | null)[]) {
  const slots: (string | null)[] = base ? [...base] : Array<string | null>(QUESTION_COUNT).fill(null);
  const used = new Set(slots.filter(Boolean) as string[]);
  const pools: Record<Difficulty, string[]> = {
    EASY: approvedOf(level, subject, "EASY"),
    MEDIUM: approvedOf(level, subject, "MEDIUM"),
    HARD: approvedOf(level, subject, "HARD"),
    VERY_HARD: approvedOf(level, subject, "VERY_HARD"),
  };
  const cursor: Record<Difficulty, number> = { EASY: offset, MEDIUM: offset, HARD: offset, VERY_HARD: offset };
  for (let i = 0; i < QUESTION_COUNT; i++) {
    if (slots[i]) continue;
    const d = difficultyForNumber(i + 1);
    const pool = pools[d];
    let tries = 0;
    while (tries < pool.length) {
      const id = pool[cursor[d] % pool.length];
      cursor[d]++;
      tries++;
      if (!used.has(id)) {
        slots[i] = id;
        used.add(id);
        break;
      }
    }
  }
  return slots;
}

const smpMath = autoCompose("SMP/MTs", "Matematika");
// Contoh galat validasi: soal HARD di nomor 5 (AC-08-1) & nomor 30 kosong (AC-08-2: 29 soal).
smpMath[4] = QUESTIONS.find((q) => q.level === "SMP/MTs" && q.subject === "Matematika" && q.difficulty === "HARD" && q.status === "APPROVED" && !smpMath.includes(q.id))!.id;
smpMath[29] = null;

const ES = (id: string) => EVENT_SUBJECTS.find((e) => e.id === id)!;

function pkg(id: string, esId: string, slots: (string | null)[], status: PackageStatus, updatedAt: string, updatedBy: string, lock?: [string, string], suffix = "01"): ExamPackage {
  const e = ES(esId);
  return {
    id,
    code: `PKT-${e.code}-${suffix}`,
    eventSubjectId: esId,
    level: e.level,
    subject: e.subject,
    slots,
    status,
    updatedAt,
    updatedBy,
    ...(lock ? { lockedAt: lock[0], lockedBy: lock[1] } : {}),
  };
}

export const PACKAGES: ExamPackage[] = [
  pkg("p-sma-mat", "em-sma-mat", autoCompose("SMA/SMK", "Matematika"), "LOCKED", "2026-12-20T14:05:00+07:00", "Bayu Prasetyo, M.Pd.", ["2026-12-22T09:30:00+07:00", "Rina Kartika (Panitia)"]),
  pkg("p-sma-mat-2", "em-sma-mat", autoCompose("SMA/SMK", "Matematika", 3), "APPROVED", "2026-12-19T16:40:00+07:00", "Dr. Lina Marlina", undefined, "02"),
  pkg("p-sd-mat", "em-sd-mat", autoCompose("SD/MI", "Matematika"), "REVIEW", "2026-12-18T11:15:00+07:00", "Dra. Sri Handayani"),
  pkg("p-smp-mat", "em-smp-mat", smpMath, "DRAFT", "2026-12-17T20:12:00+07:00", "Agus Salim, S.Si."),
  pkg("p-sma-fis", "em-sma-fis", autoCompose("SMA/SMK", "Fisika"), "DRAFT", "2026-12-16T09:48:00+07:00", "Ni Kadek Ayu, M.Sc."),
  pkg("p-sma-ing", "em-sma-ing", autoCompose("SMA/SMK", "Bahasa Inggris"), "DRAFT", "2026-12-15T13:22:00+07:00", "Dr. Lina Marlina"),
  pkg("p-smp-ipa", "em-smp-ipa", autoCompose("SMP/MTs", "IPA"), "DRAFT", "2026-12-14T15:02:00+07:00", "Agus Salim, S.Si."),
  pkg("p-pt-pnr", "em-pt-pnr", autoCompose("Perguruan Tinggi", "Penalaran"), "DRAFT", "2026-12-12T10:30:00+07:00", "Bayu Prasetyo, M.Pd."),
];

/* ------------------------------------------------------------------ */
/* Ringkasan bank per mapel-jenjang (jumlah total di server)           */
/* ------------------------------------------------------------------ */

export type BankSummary = {
  id: string;
  level: Level;
  subject: string;
  /** Jumlah soal disetujui (READY) per tingkat. */
  approved: Record<Difficulty, number>;
  draft: number;
  review: number;
  archived: number;
  updatedAt: string;
};

export const BANKS: BankSummary[] = LEVELS.flatMap((level) =>
  SUBJECTS_BY_LEVEL[level].map((subject, i) => {
    const r = rng(`bank:${level}:${subject}`);
    const local = QUESTIONS.filter((q) => q.level === level && q.subject === subject);
    const hasEvent = EVENT_SUBJECTS.some((e) => e.level === level && e.subject === subject);
    // Mapel yang dilombakan memiliki bank lebih besar; sisanya baru mulai diisi.
    const scale = hasEvent ? 1 : r() < 0.35 ? 0 : 0.4;
    const n = (base: number) => Math.round(base * scale * (0.7 + r() * 0.8));
    const loc = (d: Difficulty) => local.filter((q) => q.difficulty === d && q.status === "APPROVED").length;
    return {
      id: `bank-${levelShort[level]}-${subjectCode(subject)}`.toLowerCase(),
      level,
      subject,
      approved: {
        EASY: loc("EASY") + n(22),
        MEDIUM: loc("MEDIUM") + n(20),
        HARD: loc("HARD") + n(16),
        VERY_HARD: loc("VERY_HARD") + n(11),
      },
      draft: local.filter((q) => q.status === "DRAFT").length + n(6),
      review: local.filter((q) => q.status === "REVIEW").length + n(4),
      archived: local.filter((q) => q.status === "ARCHIVED").length + n(2),
      updatedAt: dateFor(i * 17 + level.length),
    };
  }),
);

/** Baris contoh untuk berkas template impor (CSV). */
export const IMPORT_TEMPLATE_CSV = [
  "jenjang,mapel,kesulitan,stem,opsi_a,opsi_b,opsi_c,opsi_d,opsi_e,jawaban_benar,pembahasan",
  'SMA/SMK,Matematika,EASY,"Jika f(x) = 2x + 3, nilai f(4) adalah …",8,11,14,10,,B,"f(4) = 2·4 + 3 = 11"',
].join("\n");
