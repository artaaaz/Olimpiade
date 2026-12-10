// DATA CONTOH Sertifikat (M-12, UI-ADM-14). Deterministik.

import { EVENT_CODE, EVENT_SUBJECTS, rng } from "./event-mapel";
import { resultsFor } from "./penilaian";
import { DEFAULT_WINNERS, computeRanking } from "./ranking";

export type CertType = "PARTICIPATION" | "WINNER";
export const certTypeLabel: Record<CertType, string> = {
  PARTICIPATION: "Partisipasi",
  WINNER: "Piagam juara",
};

export type TemplateField = {
  key: "name" | "school" | "level" | "subject" | "event" | "rank" | "number" | "date" | "qr";
  label: string;
  /** Posisi dalam persen dari lebar/tinggi latar. */
  x: number;
  y: number;
  size: number;
  visible: boolean;
};

export type CertTemplate = {
  id: string;
  name: string;
  type: CertType;
  status: "ACTIVE" | "DRAFT";
  background: "navy" | "lime" | "putih";
  fields: TemplateField[];
  updatedAt: string;
  updatedBy: string;
};

const baseFields = (winner: boolean): TemplateField[] => [
  { key: "event", label: "Nama event", x: 50, y: 18, size: 14, visible: true },
  { key: "name", label: "Nama peserta", x: 50, y: 42, size: 30, visible: true },
  { key: "school", label: "Sekolah", x: 50, y: 53, size: 13, visible: true },
  { key: "subject", label: "Mapel & jenjang", x: 50, y: 61, size: 13, visible: true },
  { key: "rank", label: "Peringkat / kategori", x: 50, y: 30, size: 20, visible: winner },
  { key: "level", label: "Jenjang", x: 50, y: 67, size: 11, visible: false },
  { key: "number", label: "Nomor sertifikat", x: 18, y: 88, size: 10, visible: true },
  { key: "date", label: "Tanggal terbit", x: 50, y: 88, size: 10, visible: true },
  { key: "qr", label: "QR verifikasi", x: 84, y: 82, size: 14, visible: true },
];

export const TEMPLATES: CertTemplate[] = [
  { id: "tpl-part", name: "Sertifikat Partisipasi — Desember 2026", type: "PARTICIPATION", status: "ACTIVE", background: "putih", fields: baseFields(false), updatedAt: "2026-12-18T14:20:00+07:00", updatedBy: "Rina Kartika (Panitia)" },
  { id: "tpl-win", name: "Piagam Juara — Desember 2026", type: "WINNER", status: "ACTIVE", background: "navy", fields: baseFields(true), updatedAt: "2026-12-19T10:05:00+07:00", updatedBy: "Rina Kartika (Panitia)" },
  { id: "tpl-win-pt", name: "Piagam Juara Perguruan Tinggi (draf)", type: "WINNER", status: "DRAFT", background: "lime", fields: baseFields(true), updatedAt: "2026-12-21T16:45:00+07:00", updatedBy: "Yudi Hartono (Panitia)" },
];

export type CertStatus = "ISSUED" | "REVOKED";

export type Certificate = {
  id: string;
  number: string;
  code: string;
  type: CertType;
  eventSubjectId: string;
  name: string;
  school: string;
  category?: string;
  status: CertStatus;
  version: number;
  issuedAt: string;
  revokedReason?: string;
};

const ALPHA = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function verifyCode(seed: string) {
  const r = rng(`code:${seed}`);
  let s = "";
  for (let i = 0; i < 16; i++) s += ALPHA[Math.floor(r() * ALPHA.length)];
  return `${s.slice(0, 4)}-${s.slice(4, 8)}-${s.slice(8, 12)}-${s.slice(12)}`;
}

let seq = 0;
const certs: Certificate[] = [];
(["em-sma-mat", "em-sd-mat"] as const).forEach((esId) => {
  const rows = computeRanking(resultsFor(esId), DEFAULT_WINNERS);
  rows
    .filter((r) => r.category)
    .forEach((r) => {
      seq++;
      certs.push({
        id: `cert-${seq}`,
        number: `AC/2026/${EVENT_CODE}/${String(seq).padStart(5, "0")}`,
        code: verifyCode(`${esId}-${r.result.id}-W`),
        type: "WINNER",
        eventSubjectId: esId,
        name: r.result.name,
        school: r.result.school,
        category: r.category,
        status: "ISSUED",
        version: 1,
        issuedAt: "2026-12-28T15:20:00+07:00",
      });
    });
  rows.slice(0, 22).forEach((r) => {
    seq++;
    certs.push({
      id: `cert-${seq}`,
      number: `AC/2026/${EVENT_CODE}/${String(seq).padStart(5, "0")}`,
      code: verifyCode(`${esId}-${r.result.id}-P`),
      type: "PARTICIPATION",
      eventSubjectId: esId,
      name: r.result.name,
      school: r.result.school,
      status: "ISSUED",
      version: 1,
      issuedAt: "2026-12-28T15:45:00+07:00",
    });
  });
});
// Contoh: satu sertifikat dicabut & satu diterbitkan ulang (versi 2).
certs[15] = { ...certs[15], status: "REVOKED", revokedReason: "Nama peserta salah ketik; diganti versi baru." };
certs[16] = { ...certs[16], version: 2, issuedAt: "2026-12-29T11:10:00+07:00" };

export const CERTIFICATES: Certificate[] = certs;

export type GenJob = {
  id: string;
  scope: string;
  eventSubjectId: string;
  type: CertType;
  status: "QUEUED" | "RUNNING" | "DONE" | "FAILED";
  total: number;
  done: number;
  failed: number;
  startedAt: string;
  by: string;
};

const es = (id: string) => EVENT_SUBJECTS.find((e) => e.id === id)!;
const scope = (id: string) => `${es(id).subject} · ${es(id).level}`;

export const GEN_JOBS: GenJob[] = [
  { id: "GEN-0007", scope: scope("em-sd-mat"), eventSubjectId: "em-sd-mat", type: "PARTICIPATION", status: "DONE", total: 96, done: 96, failed: 0, startedAt: "2026-12-28T15:40:00+07:00", by: "Yudi Hartono (Panitia)" },
  { id: "GEN-0006", scope: scope("em-sd-mat"), eventSubjectId: "em-sd-mat", type: "WINNER", status: "DONE", total: 6, done: 6, failed: 0, startedAt: "2026-12-28T15:18:00+07:00", by: "Yudi Hartono (Panitia)" },
  { id: "GEN-0005", scope: scope("em-sma-mat"), eventSubjectId: "em-sma-mat", type: "PARTICIPATION", status: "FAILED", total: 164, done: 161, failed: 3, startedAt: "2026-12-28T15:42:00+07:00", by: "Rina Kartika (Panitia)" },
  { id: "GEN-0004", scope: scope("em-sma-mat"), eventSubjectId: "em-sma-mat", type: "WINNER", status: "DONE", total: 6, done: 6, failed: 0, startedAt: "2026-12-28T15:16:00+07:00", by: "Rina Kartika (Panitia)" },
];

/** Event-mapel yang ranking-nya sudah PUBLISHED (syarat piagam juara, FRL-CRT-04). */
export const PUBLISHED_EVENT_SUBJECTS = ["em-sma-mat", "em-sd-mat"];
