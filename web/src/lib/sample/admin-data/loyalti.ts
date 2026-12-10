// DATA CONTOH panel admin — Loyalty Point Management (UI-ADM-16, M-15).
// Mekanisme perolehan poin masih TBD (DEC-15); transaksi otomatis di bawah
// berlabel "simulasi". Saldo = jumlah delta ledger (FRL-LOY-02).

export type LoyaltySource =
  | "MANUAL_ADJUSTMENT"
  | "REGISTRATION_ACTIVE"
  | "EXAM_SUBMITTED"
  | "MERCH_PURCHASE"
  | "REFERRAL";

export const sourceLabel: Record<LoyaltySource, string> = {
  MANUAL_ADJUSTMENT: "Penyesuaian manual",
  REGISTRATION_ACTIVE: "Pendaftaran aktif",
  EXAM_SUBMITTED: "Ujian dikumpulkan",
  MERCH_PURCHASE: "Pembelian merchandise",
  REFERRAL: "Ajak teman",
};

export type Jenjang = "SD/MI" | "SMP/MTs" | "SMA/SMK" | "Perguruan Tinggi";

export type LoyaltyParticipant = {
  id: string;
  name: string;
  school: string;
  city: string;
  jenjang: Jenjang;
  phone: string;
  email: string;
};

export type LoyaltyTransaction = {
  id: string;
  participantId: string;
  source: LoyaltySource;
  delta: number;
  reference: string;
  reason: string;
  actor: string;
  at: string;
};

export type LoyaltyRule = {
  key: Exclude<LoyaltySource, "MANUAL_ADJUSTMENT">;
  label: string;
  points: number;
  enabled: boolean;
  note: string;
};

const people: [string, string, string, Jenjang][] = [
  ["Raka Pratama", "SMAN 2 Makassar", "Makassar", "SMA/SMK"],
  ["Ayu Lestari", "SMAN 3 Denpasar", "Denpasar", "SMA/SMK"],
  ["Kevin Wijaya", "SMA Kristen 1 Kupang", "Kupang", "SMA/SMK"],
  ["Nadia Putri Ramadhani", "SMPN 1 Yogyakarta", "Yogyakarta", "SMP/MTs"],
  ["Muhammad Fadhil", "MAN 1 Banda Aceh", "Banda Aceh", "SMA/SMK"],
  ["Siti Nurhaliza", "MTsN 2 Bandung", "Bandung", "SMP/MTs"],
  ["Bima Aditya", "SDN Menteng 01", "Jakarta Pusat", "SD/MI"],
  ["Clara Natalia", "SMAK St. Louis 1", "Surabaya", "SMA/SMK"],
  ["Arif Hidayat", "SMKN 4 Malang", "Malang", "SMA/SMK"],
  ["Putu Ayu Wulandari", "SDN 1 Ubud", "Gianyar", "SD/MI"],
  ["Daffa Ramadhan", "SMPN 5 Pekanbaru", "Pekanbaru", "SMP/MTs"],
  ["Intan Permatasari", "Universitas Gadjah Mada", "Sleman", "Perguruan Tinggi"],
  ["Yohanes Lukas", "SMA Negeri 1 Jayapura", "Jayapura", "SMA/SMK"],
  ["Aisyah Zahra", "MI Al-Hikmah Semarang", "Semarang", "SD/MI"],
  ["Rangga Saputra", "SMPN 2 Palembang", "Palembang", "SMP/MTs"],
  ["Fitriani Lubis", "SMAN 1 Medan", "Medan", "SMA/SMK"],
  ["Gilang Ramadhan", "Institut Teknologi Bandung", "Bandung", "Perguruan Tinggi"],
  ["Nur Aini", "MTs Negeri 1 Lombok Timur", "Lombok Timur", "SMP/MTs"],
  ["Hendra Gunawan", "SMA Negeri 3 Pontianak", "Pontianak", "SMA/SMK"],
  ["Larasati Dewi", "SDN Ungaran 1", "Yogyakarta", "SD/MI"],
  ["Rizal Fauzan", "SMKN 1 Cimahi", "Cimahi", "SMA/SMK"],
  ["Maria Goreti", "SMPK Frateran Maumere", "Maumere", "SMP/MTs"],
  ["Andi Tenri", "SMPN 6 Makassar", "Makassar", "SMP/MTs"],
  ["Salsabila Azzahra", "SDIT Nurul Fikri", "Depok", "SD/MI"],
  ["Teguh Prasetyo", "Universitas Diponegoro", "Semarang", "Perguruan Tinggi"],
  ["Ketut Arya", "SMAN 1 Singaraja", "Buleleng", "SMA/SMK"],
  ["Fauziah Hasibuan", "MAN 2 Padang Sidempuan", "Padang Sidempuan", "SMA/SMK"],
  ["Rafael Simanjuntak", "SMP Methodist 2 Medan", "Medan", "SMP/MTs"],
  ["Dinda Kirana", "SDN 060 Balikpapan", "Balikpapan", "SD/MI"],
  ["Yusuf Maulana", "SMAN 1 Banjarmasin", "Banjarmasin", "SMA/SMK"],
  ["Citra Anggraeni", "SMPN 1 Kediri", "Kediri", "SMP/MTs"],
  ["Ilham Akbar", "SMAN 5 Samarinda", "Samarinda", "SMA/SMK"],
  ["Rahma Wati", "MIN 1 Palu", "Palu", "SD/MI"],
  ["Stefanus Marpaung", "Universitas Sumatera Utara", "Medan", "Perguruan Tinggi"],
  ["Wulan Sari", "SMPN 3 Mataram", "Mataram", "SMP/MTs"],
  ["Farhan Hakim", "SMAN 8 Jakarta", "Jakarta Selatan", "SMA/SMK"],
  ["Nabila Khairunnisa", "SDN Cibubur 03", "Jakarta Timur", "SD/MI"],
  ["Agung Wicaksono", "SMKN 2 Surakarta", "Surakarta", "SMA/SMK"],
  ["Melati Puspita", "SMPN 1 Bogor", "Bogor", "SMP/MTs"],
  ["Rendi Kurniawan", "SMAN 1 Jambi", "Jambi", "SMA/SMK"],
  ["Yuliana Rumbiak", "SMPN 2 Manokwari", "Manokwari", "SMP/MTs"],
  ["Zaki Abdillah", "MTsN 1 Tangerang", "Tangerang", "SMP/MTs"],
  ["Anisa Rahmawati", "Universitas Airlangga", "Surabaya", "Perguruan Tinggi"],
  ["Bagas Saputra", "SDN Kertajaya 2", "Surabaya", "SD/MI"],
  ["Elisabeth Wenda", "SMA YPPK Teruna Bakti", "Jayapura", "SMA/SMK"],
  ["Hafiz Ramadhani", "SMAN 1 Bukittinggi", "Bukittinggi", "SMA/SMK"],
  ["Indah Pertiwi", "SMPN 4 Kendari", "Kendari", "SMP/MTs"],
  ["Joko Susilo", "SMKN 1 Madiun", "Madiun", "SMA/SMK"],
  ["Kartika Sari", "SDN Lowokwaru 3", "Malang", "SD/MI"],
  ["Lukman Hakim", "SMAN 1 Ternate", "Ternate", "SMA/SMK"],
];

const pad = (n: number, w = 2) => String(n).padStart(w, "0");

export const loyaltyParticipants: LoyaltyParticipant[] = people.map(([name, school, city, jenjang], i) => ({
  id: `usr-${pad(i + 1, 3)}`,
  name,
  school,
  city,
  jenjang,
  phone: `08${pad(11 + (i % 9))}${pad((i * 37) % 100)}${pad((i * 53 + 17) % 100)}${pad((i * 71 + 3) % 100)}${pad((i * 29 + 11) % 100)}`,
  email: `${name.toLowerCase().split(" ")[0]}.${pad(i + 1)}@contoh.id`,
}));

/** Generator deterministik (LCG) — tidak memakai Math.random. */
function lcg(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

const staff = ["Dewi Anggraini", "Rizky Maulana", "Sri Wahyuni"];

function buildTransactions(): LoyaltyTransaction[] {
  const rnd = lcg(20261227);
  const out: LoyaltyTransaction[] = [];
  let seq = 1;
  loyaltyParticipants.forEach((p, i) => {
    const day = 1 + (i % 9);
    // Pendaftaran aktif (simulasi DEC-15)
    out.push({
      id: `ltx-${pad(seq++, 4)}`,
      participantId: p.id,
      source: "REGISTRATION_ACTIVE",
      delta: 500,
      reference: `REG-DES26-${pad(i + 101, 4)}`,
      reason: "Simulasi: pendaftaran Aksara Champion Desember 2026 berstatus ACTIVE",
      actor: "SYSTEM",
      at: `2026-11-${pad(10 + (i % 18))}T${pad(8 + (i % 12))}:${pad((i * 7) % 60)}:00+07:00`,
    });
    // Ujian edisi Juli (simulasi) — 70% peserta
    if (rnd() < 0.7) {
      const n = 1 + Math.floor(rnd() * 4);
      out.push({
        id: `ltx-${pad(seq++, 4)}`,
        participantId: p.id,
        source: "EXAM_SUBMITTED",
        delta: n * 300,
        reference: `EXM-JUL26-${pad(i + 1, 3)}`,
        reason: `Simulasi: ${n} mapel ujian Juli 2026 dikumpulkan`,
        actor: "SYSTEM",
        at: `2026-07-${pad(20 + (i % 8))}T${pad(9 + (i % 8))}:30:00+07:00`,
      });
    }
    if (rnd() < 0.45) {
      out.push({
        id: `ltx-${pad(seq++, 4)}`,
        participantId: p.id,
        source: "MERCH_PURCHASE",
        delta: 200 + Math.floor(rnd() * 5) * 100,
        reference: `OO-${pad(48200 + i * 13, 6)}`,
        reason: "Simulasi: pembelian merchandise dikonfirmasi panitia dari Orderonline.id",
        actor: staff[i % 3],
        at: `2026-12-0${day}T${pad(10 + (i % 9))}:15:00+07:00`,
      });
    }
    if (rnd() < 0.3) {
      out.push({
        id: `ltx-${pad(seq++, 4)}`,
        participantId: p.id,
        source: "REFERRAL",
        delta: 250,
        reference: `REF-${pad(i + 1, 3)}`,
        reason: "Simulasi: teman yang diajak menyelesaikan pendaftaran",
        actor: "SYSTEM",
        at: `2026-11-${pad(20 + (i % 9))}T19:${pad((i * 11) % 60)}:00+07:00`,
      });
    }
  });
  // Beberapa penyesuaian manual (termasuk koreksi negatif)
  const manual: [number, number, string, string][] = [
    [0, 400, "Bonus juara 1 tryout daring November sesuai keputusan rapat panitia", "2026-12-02T15:00:00+07:00"],
    [3, 150, "Kompensasi gangguan server saat tryout 30 November 2026", "2026-12-01T11:20:00+07:00"],
    [8, -250, "Koreksi transaksi ganda referral REF-009 (dobel input)", "2026-12-03T09:45:00+07:00"],
    [12, 300, "Hadiah kuis Instagram @aksarachampion edisi November", "2026-11-29T20:10:00+07:00"],
    [17, 150, "Kompensasi gangguan server saat tryout 30 November 2026", "2026-12-01T11:24:00+07:00"],
    [21, 200, "Juara favorit lomba poster Hari Guru (keputusan juri)", "2026-11-26T16:00:00+07:00"],
    [30, -100, "Koreksi salah input poin pembelian merchandise OO-048590", "2026-12-04T10:05:00+07:00"],
    [41, 350, "Duta sekolah: mengajak 7 siswa mendaftar (verifikasi manual)", "2026-12-06T13:30:00+07:00"],
  ];
  manual.forEach(([idx, delta, reason, at], k) => {
    out.push({
      id: `ltx-${pad(seq++, 4)}`,
      participantId: loyaltyParticipants[idx].id,
      source: "MANUAL_ADJUSTMENT",
      delta,
      reference: `ADJ-${pad(k + 1, 4)}`,
      reason,
      actor: staff[k % 3],
      at,
    });
  });
  return out.sort((a, b) => (a.at < b.at ? 1 : -1));
}

export const loyaltyTransactions: LoyaltyTransaction[] = buildTransactions();

export const loyaltyRules: LoyaltyRule[] = [
  { key: "REGISTRATION_ACTIVE", label: "Pendaftaran berstatus ACTIVE", points: 500, enabled: false, note: "Per event, sekali per peserta" },
  { key: "EXAM_SUBMITTED", label: "Ujian mapel dikumpulkan", points: 300, enabled: false, note: "Per mapel (maks. 5 mapel)" },
  { key: "MERCH_PURCHASE", label: "Pembelian merchandise", points: 300, enabled: false, note: "Perlu konfirmasi pesanan Orderonline.id (DEC-20)" },
  { key: "REFERRAL", label: "Ajak teman mendaftar", points: 250, enabled: false, note: "Teman wajib menyelesaikan pendaftaran" },
];

/** Batas absolut delta per transaksi manual (configurable). */
export const MAX_ABS_DELTA = 5000;
