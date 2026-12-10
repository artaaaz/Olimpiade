/**
 * DATA DEMO — akun staf panel admin (UI-ADM-03, M-16).
 * Peran staf sesuai FSD C.16: SUPER_ADMIN, PANITIA, EXAMINER.
 */

export type StaffRole = "SUPER_ADMIN" | "PANITIA" | "EXAMINER";
export type StaffStatus = "ACTIVE" | "INVITED" | "SUSPENDED";

export type Staff = {
  id: string;
  name: string;
  email: string;
  role: StaffRole;
  status: StaffStatus;
  mfa: boolean;
  /** null = belum pernah login (undangan belum diterima). */
  lastLogin: string | null;
  lastIp: string | null;
  createdAt: string;
  invitedBy: string;
  unit: string;
  suspendReason?: string;
};

export const STAFF_ROLE_LABEL: Record<StaffRole, string> = {
  SUPER_ADMIN: "Super Admin",
  PANITIA: "Panitia",
  EXAMINER: "Examiner",
};

export const STAFF_ROLE_DESC: Record<StaffRole, string> = {
  SUPER_ADMIN: "Akses penuh: staf & peran, pengaturan sistem, audit log, serta semua modul operasional.",
  PANITIA: "Operasional event: master data, pendaftaran, pembayaran, monitoring ujian, ranking, sertifikat, laporan.",
  EXAMINER: "Bank soal & paket (termasuk kunci jawaban); laporan terbatas pada statistik soal.",
};

/** Matriks izin ringkas (FSD C.16). */
export const PERMISSIONS: { label: string; roles: StaffRole[] }[] = [
  { label: "Kelola staf & peran", roles: ["SUPER_ADMIN"] },
  { label: "Pengaturan sistem & audit log", roles: ["SUPER_ADMIN"] },
  { label: "Master data, event, pendaftaran, pembayaran", roles: ["SUPER_ADMIN", "PANITIA"] },
  { label: "Bank soal & paket (kunci jawaban)", roles: ["SUPER_ADMIN", "EXAMINER"] },
  { label: "Kunci paket soal", roles: ["SUPER_ADMIN", "PANITIA"] },
  { label: "Monitoring ujian", roles: ["SUPER_ADMIN", "PANITIA"] },
  { label: "Perpanjangan waktu, anulir soal, rescore", roles: ["SUPER_ADMIN"] },
  { label: "Ranking, sertifikat, pengumuman, merchandise, loyalti", roles: ["SUPER_ADMIN", "PANITIA"] },
  { label: "Laporan & ekspor", roles: ["SUPER_ADMIN", "PANITIA", "EXAMINER"] },
];

/** Akun yang sedang login di demo (tidak boleh mengubah perannya sendiri). */
export const CURRENT_STAFF_ID = "stf-01";

type Seed = [string, string, StaffRole, StaffStatus, boolean, string | null, string, string];

// [nama, email lokal, peran, status, mfa, login terakhir, unit, dibuat]
const seeds: Seed[] = [
  ["Artha Pratama", "artha", "SUPER_ADMIN", "ACTIVE", true, "2026-12-10T08:12:00+07:00", "Pengurus inti", "2026-05-02T09:00:00+07:00"],
  ["Nadia Kusumawardani", "nadia.k", "SUPER_ADMIN", "ACTIVE", true, "2026-12-09T21:40:00+07:00", "Pengurus inti", "2026-05-02T09:15:00+07:00"],
  ["Rizky Firmansyah", "rizky.f", "PANITIA", "ACTIVE", true, "2026-12-10T07:55:00+07:00", "Pendaftaran", "2026-06-11T10:20:00+07:00"],
  ["Siti Rahmawati", "siti.r", "PANITIA", "ACTIVE", true, "2026-12-10T09:02:00+07:00", "Pembayaran", "2026-06-11T10:24:00+07:00"],
  ["Dimas Ardiansyah", "dimas.a", "PANITIA", "ACTIVE", false, "2026-12-08T16:31:00+07:00", "Monitoring ujian", "2026-06-12T13:05:00+07:00"],
  ["Putri Ayuningtyas", "putri.a", "PANITIA", "ACTIVE", true, "2026-12-09T14:18:00+07:00", "Humas & pengumuman", "2026-06-15T08:40:00+07:00"],
  ["Fajar Nugroho", "fajar.n", "PANITIA", "ACTIVE", true, "2026-12-07T19:47:00+07:00", "Sertifikat", "2026-06-20T11:11:00+07:00"],
  ["Lestari Handayani", "lestari.h", "PANITIA", "SUSPENDED", false, "2026-10-30T10:05:00+07:00", "Pendaftaran", "2026-06-20T11:30:00+07:00"],
  ["Bagus Prasetyo", "bagus.p", "PANITIA", "ACTIVE", true, "2026-12-10T06:48:00+07:00", "Monitoring ujian", "2026-07-01T09:00:00+07:00"],
  ["Ayu Wulandari", "ayu.w", "PANITIA", "ACTIVE", false, "2026-12-05T12:22:00+07:00", "Merchandise", "2026-07-03T15:10:00+07:00"],
  ["Hendra Saputra", "hendra.s", "PANITIA", "INVITED", false, null, "Monitoring ujian", "2026-12-08T10:00:00+07:00"],
  ["Maya Anggraini", "maya.a", "PANITIA", "ACTIVE", true, "2026-12-09T09:35:00+07:00", "Loyalti", "2026-07-10T09:45:00+07:00"],
  ["Yusuf Hidayat", "yusuf.h", "PANITIA", "ACTIVE", true, "2026-12-06T20:14:00+07:00", "Pembayaran", "2026-07-18T14:00:00+07:00"],
  ["Dr. Ratna Sari Dewi", "ratna.sd", "EXAMINER", "ACTIVE", true, "2026-12-09T22:03:00+07:00", "Matematika", "2026-06-05T08:00:00+07:00"],
  ["Andi Wijaya, M.Pd.", "andi.w", "EXAMINER", "ACTIVE", true, "2026-12-10T05:58:00+07:00", "Fisika", "2026-06-05T08:20:00+07:00"],
  ["Rina Marlina, S.Si.", "rina.m", "EXAMINER", "ACTIVE", true, "2026-12-08T13:27:00+07:00", "Kimia", "2026-06-06T09:12:00+07:00"],
  ["Teguh Santoso", "teguh.s", "EXAMINER", "ACTIVE", false, "2026-12-04T17:50:00+07:00", "Biologi", "2026-06-06T09:30:00+07:00"],
  ["Indah Permatasari", "indah.p", "EXAMINER", "ACTIVE", true, "2026-12-09T11:44:00+07:00", "Bahasa Indonesia", "2026-06-08T10:00:00+07:00"],
  ["Michael Tanoto", "michael.t", "EXAMINER", "ACTIVE", true, "2026-12-03T08:16:00+07:00", "Bahasa Inggris", "2026-06-08T10:30:00+07:00"],
  ["Nur Aini Lubis", "nuraini.l", "EXAMINER", "ACTIVE", true, "2026-12-09T15:09:00+07:00", "Penalaran", "2026-06-09T13:00:00+07:00"],
  ["Gede Wiryawan", "gede.w", "EXAMINER", "INVITED", false, null, "Ekonomi", "2026-12-07T09:30:00+07:00"],
  ["Sri Wahyuni", "sri.w", "EXAMINER", "ACTIVE", false, "2026-11-28T19:21:00+07:00", "Geografi", "2026-06-12T08:45:00+07:00"],
  ["Ahmad Fauzi", "ahmad.f", "EXAMINER", "ACTIVE", true, "2026-12-08T20:40:00+07:00", "IPA SD", "2026-06-14T09:00:00+07:00"],
  ["Kevin Halim", "kevin.h", "EXAMINER", "SUSPENDED", true, "2026-09-14T09:12:00+07:00", "Informatika", "2026-06-14T09:20:00+07:00"],
  ["Desi Ratnasari", "desi.r", "PANITIA", "ACTIVE", true, "2026-12-09T18:26:00+07:00", "Humas & pengumuman", "2026-08-01T10:00:00+07:00"],
  ["Ilham Maulana", "ilham.m", "PANITIA", "INVITED", false, null, "Pendaftaran", "2026-12-09T16:45:00+07:00"],
  ["Yohana Simanjuntak", "yohana.s", "EXAMINER", "ACTIVE", true, "2026-12-07T10:52:00+07:00", "Sejarah", "2026-08-05T14:15:00+07:00"],
  ["La Ode Rahman", "laode.r", "PANITIA", "ACTIVE", true, "2026-12-10T08:40:00+07:00", "Monitoring ujian", "2026-08-10T09:00:00+07:00"],
];

const ips = ["103.147.8.21", "36.72.215.4", "182.253.112.9", "114.124.198.33", "110.137.81.57", "180.244.163.12", "125.164.20.88", "202.67.40.19"];

export const staffList: Staff[] = seeds.map(([name, local, role, status, mfa, lastLogin, unit, createdAt], i) => ({
  id: `stf-${String(i + 1).padStart(2, "0")}`,
  name,
  email: `${local}@aksarachampions.com`,
  role,
  status,
  mfa,
  lastLogin,
  lastIp: lastLogin ? ips[i % ips.length] : null,
  createdAt,
  invitedBy: i < 2 ? "Sistem (akun awal)" : i % 3 === 0 ? "Nadia Kusumawardani" : "Artha Pratama",
  unit,
  suspendReason:
    status === "SUSPENDED"
      ? i === 7
        ? "Tidak lagi bertugas sebagai panitia periode Desember 2026."
        : "Kontrak examiner berakhir; akses ditangguhkan sementara."
      : undefined,
}));
