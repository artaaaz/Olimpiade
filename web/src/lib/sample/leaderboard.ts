// DATA CONTOH Leaderboard nilai olimpiade (UI-PAR-11), belum terhubung ke backend.
// Terpisah sepenuhnya dari leaderboard poin loyalti (FLW-24).
// Urutan (C.11): total poin menurun → durasi menaik → jika masih sama, peringkat
// sama dengan lompatan (mis. 1, 2, 2, 4) sampai tie-breaker kedua ditetapkan (DEC-13).
// Konsisten dengan src/lib/sample/hasil.ts: Matematika Desember 2026, Raka peringkat 2.

export const ME_NAME = "Raka Pratama";

export type RankedRow = {
  rank: number;
  name: string;
  school: string;
  points: number;
  /** Durasi pengerjaan dalam detik (waktu server). */
  durationSec: number;
  isMe: boolean;
  /** Peringkat sama dengan peserta lain (menunggu keputusan panitia). */
  shared: boolean;
};

export type BoardKey = "des26-mat" | "des26-fis" | "des26-kim" | "nov26-mat";

export type BoardMeta = {
  key: BoardKey;
  event: string;
  subject: string;
  level: string;
  /** Label pendek untuk pill pemilih. */
  short: string;
  publishedLabel?: string;
  rows: RankedRow[];
};

type RawRow = Omit<RankedRow, "rank" | "isMe" | "shared"> & { isMe?: boolean };

const FIRST = [
  "Nadia", "Dimas", "Siti", "Kevin", "Ayu", "Bagas", "Citra", "Fajar", "Gita", "Hendra",
  "Intan", "Joko", "Kirana", "Lutfi", "Maya", "Naufal", "Oktavia", "Putra", "Rani", "Satria",
  "Tiara", "Umar", "Vina", "Wahyu", "Yoga", "Zahra", "Arif", "Bella", "Cahya", "Dewi",
  "Eka", "Farhan", "Galih", "Hana", "Ilham", "Jihan", "Kurnia", "Laras", "Mega",
];
const LAST = [
  "Putri", "Aditya", "Rahmawati", "Wijaya", "Lestari", "Saputra", "Anggraini", "Nugroho",
  "Permata", "Gunawan", "Kusuma", "Santoso", "Maharani", "Hakim", "Sari", "Ramadhan",
];
const SCHOOLS = [
  "SMAN 2 Makassar", "SMKN 4 Medan", "MAN 1 Banjarmasin", "SMA Kristen 1 Kupang",
  "SMAN 3 Denpasar", "SMAN 8 Jakarta", "SMAN 1 Malang", "SMKN 2 Bandung",
  "SMAN 5 Surabaya", "MAN 2 Padang", "SMAN 1 Pontianak", "SMAN 3 Semarang",
];

/** Generator deterministik (tanpa Math.random) agar render server & klien sama. */
function makeRows(
  seed: number,
  count: number,
  top: number,
  fixed: RawRow[],
): RawRow[] {
  const rows: RawRow[] = [...fixed];
  for (let i = 0; rows.length < count; i++) {
    const n = seed * 7 + i;
    rows.push({
      name: `${FIRST[(n * 5) % FIRST.length]} ${LAST[(n * 3 + seed) % LAST.length]}`,
      school: SCHOOLS[(n * 7) % SCHOOLS.length],
      points: Math.max(18, top - 3 - Math.floor(i * 1.7) - (n % 3)),
      durationSec: 4800 + ((n * 977) % 2400),
    });
  }
  return rows;
}

/** Urutkan & beri peringkat sesuai aturan C.11 (dense ranking dengan lompatan). */
function rank(rows: RawRow[]): RankedRow[] {
  const sorted = [...rows].sort(
    (a, b) => b.points - a.points || a.durationSec - b.durationSec,
  );
  return sorted.map((r, i) => {
    const prev = sorted[i - 1];
    const next = sorted[i + 1];
    const tiedPrev = !!prev && prev.points === r.points && prev.durationSec === r.durationSec;
    const tiedNext = !!next && next.points === r.points && next.durationSec === r.durationSec;
    let rankNo = i + 1;
    if (tiedPrev) {
      let j = i;
      while (j > 0 && sorted[j - 1].points === r.points && sorted[j - 1].durationSec === r.durationSec) j--;
      rankNo = j + 1;
    }
    return { ...r, rank: rankNo, isMe: !!r.isMe, shared: tiedPrev || tiedNext };
  });
}

const desMat = rank(
  makeRows(1, 46, 86, [
    { name: "Nadia Putri", school: "SMAN 2 Makassar", points: 92, durationSec: 6482 },
    { name: ME_NAME, school: "SMAN 1 Yogyakarta", points: 86, durationSec: 5530, isMe: true },
    { name: "Dimas Aditya", school: "SMKN 4 Medan", points: 86, durationSec: 6065 },
    { name: "Siti Rahmawati", school: "MAN 1 Banjarmasin", points: 83, durationSec: 6930 },
    { name: "Kevin Wijaya", school: "SMA Kristen 1 Kupang", points: 81, durationSec: 5984 },
    { name: "Ayu Lestari", school: "SMAN 3 Denpasar", points: 79, durationSec: 7092 },
    // Contoh peringkat sama: poin & durasi identik.
    { name: "Bagas Saputra", school: "SMAN 8 Jakarta", points: 77, durationSec: 6600 },
    { name: "Citra Anggraini", school: "SMAN 1 Malang", points: 77, durationSec: 6600 },
  ]),
);

const novMat = rank(
  makeRows(4, 52, 94, [
    { name: "Fajar Nugroho", school: "SMAN 5 Surabaya", points: 94, durationSec: 5711 },
    { name: "Gita Permata", school: "SMAN 8 Jakarta", points: 91, durationSec: 6120 },
    { name: "Hendra Gunawan", school: "SMKN 2 Bandung", points: 90, durationSec: 5402 },
    { name: ME_NAME, school: "SMAN 1 Yogyakarta", points: 68, durationSec: 6214, isMe: true },
  ]),
);

export const boards: BoardMeta[] = [
  {
    key: "des26-mat",
    event: "Aksara Champion Desember 2026",
    subject: "Matematika",
    level: "SMA/SMK",
    short: "Des 2026 · Matematika",
    publishedLabel: "Minggu, 28 Des 2026",
    rows: desMat,
  },
  {
    key: "des26-fis",
    event: "Aksara Champion Desember 2026",
    subject: "Fisika",
    level: "SMA/SMK",
    short: "Des 2026 · Fisika",
    rows: [],
  },
  {
    key: "des26-kim",
    event: "Aksara Champion Desember 2026",
    subject: "Kimia",
    level: "SMA/SMK",
    short: "Des 2026 · Kimia",
    rows: [],
  },
  {
    key: "nov26-mat",
    event: "Aksara Champion November 2026",
    subject: "Matematika",
    level: "SMA/SMK",
    short: "Nov 2026 · Matematika",
    publishedLabel: "Minggu, 30 Nov 2026",
    rows: novMat,
  },
];

/** Samarkan nama untuk privasi: "Raka Pratama" → "Rak** P.". */
export function maskName(full: string) {
  const [first = "", ...rest] = full.trim().split(/\s+/);
  const head = first.length <= 3 ? first.slice(0, 1) : first.slice(0, 3);
  const last = rest.at(-1);
  return `${head}**${last ? ` ${last[0]}.` : ""}`;
}

/** 5530 → "1:32:10". */
export function formatDuration(sec: number) {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}
