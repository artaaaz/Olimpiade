// DATA CONTOH Sertifikat (UI-PAR-13) & Verifikasi publik (UI-PAR-14), belum terhubung ke backend.
// Nomor format AC/<tahun>/<kode event>/<urut>; kode verifikasi acak ≥ 16 karakter (FRL-CRT-03).
// Konsisten dengan src/lib/sample/hasil.ts: Raka Pratama, Juara 2 Matematika SMA/SMK Desember 2026.

export type CertType = "Juara" | "Partisipasi";
export type CertStatus = "VALID" | "REVOKED";

export type Certificate = {
  id: string;
  type: CertType;
  /** Mis. "Juara 2" untuk piagam juara. */
  title: string;
  holder: string;
  school: string;
  event: string;
  subject: string;
  level: string;
  number: string;
  /** Kode verifikasi (tanpa tanda hubung saat disimpan). */
  code: string;
  issuedLabel: string;
  status: CertStatus;
  /** Rute PDF demo (dibuat on-the-fly). */
  pdfHref: string;
  revokedReason?: string;
};

export const myCertificates: Certificate[] = [
  {
    id: "c1",
    type: "Juara",
    title: "Piagam Juara 2",
    holder: "Raka Pratama",
    school: "SMAN 1 Yogyakarta",
    event: "Aksara Champion Desember 2026",
    subject: "Matematika",
    level: "SMA/SMK",
    number: "AC/2026/DES26/000002",
    code: "K7QM2XWP9HDA4RTE",
    issuedLabel: "29 Des 2026",
    status: "VALID",
    pdfHref: "/demo/sertifikat/juara",
  },
  {
    id: "c2",
    type: "Partisipasi",
    title: "Sertifikat Partisipasi",
    holder: "Raka Pratama",
    school: "SMAN 1 Yogyakarta",
    event: "Aksara Champion Desember 2026",
    subject: "Matematika",
    level: "SMA/SMK",
    number: "AC/2026/DES26/001184",
    code: "P3VN8LZC5JWB2YQK",
    issuedLabel: "29 Des 2026",
    status: "VALID",
    pdfHref: "/demo/sertifikat/partisipasi",
  },
  {
    id: "c3",
    type: "Partisipasi",
    title: "Sertifikat Partisipasi",
    holder: "Raka Pratama",
    school: "SMAN 1 Yogyakarta",
    event: "Aksara Champion November 2026",
    subject: "Matematika",
    level: "SMA/SMK",
    number: "AC/2026/NOV26/000731",
    code: "M9TD4HRX7KCF3NAS",
    issuedLabel: "1 Des 2026",
    status: "VALID",
    pdfHref: "/demo/sertifikat/partisipasi",
  },
];

/** Sertifikat yang belum tersedia (hasil belum diumumkan / sedang diproses). */
export const pendingCertificates = [
  {
    id: "p1",
    subject: "Fisika",
    event: "Aksara Champion Desember 2026",
    status: "Menunggu pengumuman",
    note: "Sertifikat akan tersedia setelah hasil diumumkan.",
  },
  {
    id: "p2",
    subject: "Kimia",
    event: "Aksara Champion Desember 2026",
    status: "Sedang diproses",
    note: "Hasil sudah diumumkan. PDF sedang dibuat, biasanya selesai dalam beberapa menit.",
  },
] as const;

/** Basis data verifikasi publik (subset): termasuk contoh yang sudah dicabut. */
const registry: Certificate[] = [
  ...myCertificates,
  {
    id: "r1",
    type: "Partisipasi",
    title: "Sertifikat Partisipasi",
    holder: "Dimas Aditia",
    school: "SMKN 4 Medan",
    event: "Aksara Champion November 2026",
    subject: "Fisika",
    level: "SMA/SMK",
    number: "AC/2026/NOV26/000412",
    code: "R2EV6QWN8DXL5MUC",
    issuedLabel: "1 Des 2026",
    status: "REVOKED",
    pdfHref: "",
    revokedReason: "Diterbitkan ulang karena salah ketik nama.",
  },
];

/** Contoh kode untuk dicoba di halaman verifikasi. */
export const sampleCodes = {
  valid: formatCode("K7QM2XWP9HDA4RTE"),
  revoked: formatCode("R2EV6QWN8DXL5MUC"),
};

/** "K7QM2XWP9HDA4RTE" → "K7QM-2XWP-9HDA-4RTE". */
export function formatCode(code: string) {
  return code.match(/.{1,4}/g)?.join("-") ?? code;
}

export function normalizeCode(input: string) {
  return input.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

export function findCertificate(input: string): Certificate | null {
  const code = normalizeCode(input);
  return registry.find((c) => c.code === code) ?? null;
}

export function verifyPath(code: string) {
  return `/verifikasi-sertifikat?kode=${formatCode(code)}`;
}
