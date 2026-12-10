/**
 * DATA DEMO — audit log (UI-ADM-20, FR-16-06/07). Append-only.
 * Dibangkitkan deterministik dari templat; tanpa Math.random/Date.now.
 */

export type AuditEntry = {
  id: string;
  at: string;
  actor: string;
  actorRole: "SUPER_ADMIN" | "PANITIA" | "EXAMINER" | "SYSTEM";
  action: string;
  entity: string;
  entityId: string;
  summary: string;
  reason: string | null;
  ip: string;
  userAgent: string;
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
};

/** "Sekarang" untuk demo (WIB). */
export const AUDIT_NOW = "2026-12-10T09:30:00+07:00";

export const ENTITY_LABEL: Record<string, string> = {
  registration: "Pendaftaran",
  payment: "Pembayaran",
  user: "Akun staf",
  participant: "Peserta",
  settings: "Pengaturan",
  exam_package: "Paket soal",
  exam_session: "Sesi ujian",
  competition: "Event",
  certificate: "Sertifikat",
  export_job: "Ekspor",
  auth: "Autentikasi",
  question: "Soal",
};

/** Aksi yang tergolong sensitif (wajib alasan). */
export const SENSITIVE_ACTIONS = new Set([
  "user.role_change",
  "user.deactivate",
  "user.mfa_reset",
  "participant.suspend",
  "payment.manual_verify",
  "exam_session.extend_time",
  "question.void",
  "certificate.revoke",
  "settings.update",
  "registration.reject",
]);

type Tpl = {
  action: string;
  entity: string;
  role: AuditEntry["actorRole"];
  make: (i: number) => {
    entityId: string;
    summary: string;
    reason: string | null;
    before: Record<string, unknown> | null;
    after: Record<string, unknown> | null;
  };
};

const names = [
  "Aulia Rahma", "Bima Sakti Nugraha", "Citra Lestari", "Daffa Alfarizi", "Elvira Situmorang", "Farhan Akbar",
  "Gita Puspitasari", "Hafiz Ramadhan", "Intan Nuraini", "Jonathan Wibisono", "Kirana Salsabila", "Luthfi Hakim",
];
const subjects = ["Matematika", "Fisika", "Kimia", "Biologi", "Bahasa Inggris", "Penalaran", "Bahasa Indonesia"];
const levels = ["SD/MI", "SMP/MTs", "SMA/SMK", "Perguruan Tinggi"];

const tpls: Tpl[] = [
  {
    action: "registration.approve",
    entity: "registration",
    role: "PANITIA",
    make: (i) => ({
      entityId: `REG-2612-${String(1040 + i * 7).padStart(5, "0")}`,
      summary: `Menyetujui pendaftaran gratis ${names[i % names.length]}`,
      reason: null,
      before: { status: "PENDING_REVIEW", type: "FREE", requirements_checked: false },
      after: { status: "ACTIVE", type: "FREE", requirements_checked: true },
    }),
  },
  {
    action: "payment.manual_verify",
    entity: "payment",
    role: "PANITIA",
    make: (i) => ({
      entityId: `PAY-QR-2612${String(3301 + i * 3)}`,
      summary: `Verifikasi manual pembayaran VIP ${names[(i + 3) % names.length]}`,
      reason: "Webhook QRIS tidak diterima; mutasi rekening Dana sudah dicocokkan.",
      before: { status: "PENDING", amount: 30000, provider_ref: null, verified_by: null },
      after: { status: "PAID", amount: 30000, provider_ref: `DANA${88120 + i}`, verified_by: "manual" },
    }),
  },
  {
    action: "registration.reject",
    entity: "registration",
    role: "PANITIA",
    make: (i) => ({
      entityId: `REG-2612-${String(1100 + i * 5).padStart(5, "0")}`,
      summary: `Menolak pendaftaran gratis ${names[(i + 5) % names.length]}`,
      reason: "Bukti persyaratan (unggah poster) tidak terbaca; peserta diminta mengunggah ulang.",
      before: { status: "PENDING_REVIEW", type: "FREE" },
      after: { status: "REJECTED", type: "FREE", rejection_note: "Bukti tidak terbaca" },
    }),
  },
  {
    action: "exam_package.lock",
    entity: "exam_package",
    role: "PANITIA",
    make: (i) => ({
      entityId: `PKG-2612-${subjects[i % subjects.length].slice(0, 3).toUpperCase()}-${levels[i % levels.length].slice(0, 2)}`,
      summary: `Mengunci paket soal ${subjects[i % subjects.length]} ${levels[i % levels.length]}`,
      reason: null,
      before: { status: "APPROVED", question_count: 30, locked_at: null },
      after: { status: "LOCKED", question_count: 30, locked_at: "2026-12-08T15:00:00+07:00" },
    }),
  },
  {
    action: "user.role_change",
    entity: "user",
    role: "SUPER_ADMIN",
    make: () => ({
      entityId: "stf-09",
      summary: "Mengubah peran Bagus Prasetyo",
      reason: "Dipindah ke tim monitoring ujian untuk hari-H 27–29 Desember.",
      before: { role: "EXAMINER" },
      after: { role: "PANITIA" },
    }),
  },
  {
    action: "settings.update",
    entity: "settings",
    role: "SUPER_ADMIN",
    make: (i) => ({
      entityId: i % 2 ? "exam.grace_period_seconds" : "payment.invoice_expiry_minutes",
      summary: i % 2 ? "Mengubah grace period ujian (DEC-33)" : "Mengubah masa berlaku tagihan QRIS",
      reason: i % 2 ? "Mengikuti keputusan DEC-33: 30 detik." : "Menyesuaikan rekomendasi provider QRIS Dana.",
      before: i % 2 ? { value: 0 } : { value: 30 },
      after: i % 2 ? { value: 30 } : { value: 60 },
    }),
  },
  {
    action: "auth.login",
    entity: "auth",
    role: "PANITIA",
    make: () => ({
      entityId: "session",
      summary: "Login panel admin (MFA berhasil)",
      reason: null,
      before: null,
      after: { mfa: "TOTP", result: "SUCCESS" },
    }),
  },
  {
    action: "auth.login_failed",
    entity: "auth",
    role: "SYSTEM",
    make: (i) => ({
      entityId: "session",
      summary: `Percobaan login gagal (${(i % 4) + 1}x) untuk akun staf`,
      reason: null,
      before: null,
      after: { result: "INVALID_PASSWORD", attempt: (i % 4) + 1, locked: (i % 4) + 1 >= 5 },
    }),
  },
  {
    action: "export.create",
    entity: "export_job",
    role: "PANITIA",
    make: (i) => ({
      entityId: `EXP-${String(220 + i).padStart(4, "0")}`,
      summary: "Membuat ekspor laporan pendaftaran (berisi data pribadi)",
      reason: null,
      before: null,
      after: { type: "REGISTRATIONS", format: i % 2 ? "XLSX" : "CSV", event: "Aksara Champion Desember 2026", contains_pii: true },
    }),
  },
  {
    action: "competition.update",
    entity: "competition",
    role: "PANITIA",
    make: () => ({
      entityId: "EVT-2612",
      summary: "Memperbarui jadwal event Aksara Champion Desember 2026",
      reason: null,
      before: { registration_close: "2026-12-22T23:59:00+07:00", exam_days: ["2026-12-27", "2026-12-28"] },
      after: { registration_close: "2026-12-24T23:59:00+07:00", exam_days: ["2026-12-27", "2026-12-28", "2026-12-29"] },
    }),
  },
  {
    action: "question.update",
    entity: "question",
    role: "EXAMINER",
    make: (i) => ({
      entityId: `Q-${subjects[i % subjects.length].slice(0, 3).toUpperCase()}-${String(400 + i * 11)}`,
      summary: `Merevisi soal ${subjects[i % subjects.length]} nomor ${(i % 30) + 1}`,
      reason: null,
      before: { difficulty: "MEDIUM", weight: 3, answer_key: "B", status: "REVIEW" },
      after: { difficulty: "HARD", weight: 4, answer_key: "B", status: "APPROVED" },
    }),
  },
  {
    action: "participant.suspend",
    entity: "participant",
    role: "PANITIA",
    make: (i) => ({
      entityId: `USR-${String(52010 + i * 13)}`,
      summary: `Menonaktifkan akun peserta ${names[(i + 7) % names.length]}`,
      reason: "Akun ganda terdeteksi (email dan nomor HP sama dengan akun lain).",
      before: { status: "ACTIVE" },
      after: { status: "SUSPENDED" },
    }),
  },
  {
    action: "user.invite",
    entity: "user",
    role: "SUPER_ADMIN",
    make: () => ({
      entityId: "stf-11",
      summary: "Mengundang staf baru Hendra Saputra",
      reason: null,
      before: null,
      after: { email: "hendra.s@aksarachampions.com", role: "PANITIA", status: "INVITED" },
    }),
  },
  {
    action: "certificate.revoke",
    entity: "certificate",
    role: "PANITIA",
    make: (i) => ({
      entityId: `AC-2610-${String(2210 + i).padStart(6, "0")}`,
      summary: "Mencabut sertifikat partisipasi (event Oktober 2026)",
      reason: "Nama pada sertifikat salah ketik; sertifikat diterbitkan ulang.",
      before: { status: "ISSUED", name: "Kirana Salsabilla" },
      after: { status: "REVOKED", replaced_by: `AC-2610-${String(2210 + i + 1).padStart(6, "0")}` },
    }),
  },
  {
    action: "user.mfa_reset",
    entity: "user",
    role: "SUPER_ADMIN",
    make: () => ({
      entityId: "stf-05",
      summary: "Reset MFA untuk Dimas Ardiansyah",
      reason: "Ponsel staf hilang; verifikasi identitas lewat video call.",
      before: { mfa: true, mfa_method: "TOTP" },
      after: { mfa: false, mfa_method: null, must_enroll_on_next_login: true },
    }),
  },
  {
    action: "payment.webhook_anomaly",
    entity: "payment",
    role: "SYSTEM",
    make: (i) => ({
      entityId: `PAY-QR-2612${String(3400 + i)}`,
      summary: "Webhook QRIS: nominal tidak cocok, ditandai anomali",
      reason: null,
      before: { status: "PENDING", amount: 30000 },
      after: { status: "ANOMALY", amount: 30000, received_amount: 3000 },
    }),
  },
];

const actorsByRole: Record<AuditEntry["actorRole"], string[]> = {
  SUPER_ADMIN: ["Artha Pratama", "Nadia Kusumawardani"],
  PANITIA: ["Rizky Firmansyah", "Siti Rahmawati", "Putri Ayuningtyas", "Fajar Nugroho", "Yusuf Hidayat", "La Ode Rahman"],
  EXAMINER: ["Dr. Ratna Sari Dewi", "Andi Wijaya, M.Pd.", "Indah Permatasari", "Nur Aini Lubis"],
  SYSTEM: ["Sistem"],
};

const ips = ["103.147.8.21", "36.72.215.4", "182.253.112.9", "114.124.198.33", "110.137.81.57", "180.244.163.12", "125.164.20.88"];
const agents = [
  "Chrome 131 · Windows 11",
  "Safari 18 · macOS 15",
  "Chrome 131 · Android 15",
  "Edge 131 · Windows 11",
  "Firefox 133 · Ubuntu 24.04",
];

const NOW_MS = Date.parse(AUDIT_NOW);
/** Ubah epoch ms menjadi ISO dengan offset +07:00. */
export function toWib(ms: number) {
  return new Date(ms + 7 * 3600_000).toISOString().slice(0, 19) + "+07:00";
}

export const auditLog: AuditEntry[] = Array.from({ length: 60 }, (_, i) => {
  const t = tpls[(i * 7 + (i >> 2)) % tpls.length];
  const m = t.make(i);
  const pool = actorsByRole[t.role];
  // jarak antar entri bertambah ke masa lalu: 0–~20 hari
  const minutesAgo = i * 11 + Math.floor((i * i) / 2) * 7;
  return {
    id: `AUD-${String(98760 - i)}`,
    at: toWib(NOW_MS - minutesAgo * 60_000),
    actor: pool[i % pool.length],
    actorRole: t.role,
    action: t.action,
    entity: t.entity,
    ...m,
    ip: t.role === "SYSTEM" ? (t.action === "auth.login_failed" ? "45.83.66.120" : "10.0.4.12") : ips[i % ips.length],
    userAgent: t.role === "SYSTEM" ? (t.action === "auth.login_failed" ? "python-requests/2.32" : "webhook/dana-qris") : agents[i % agents.length],
  };
});
