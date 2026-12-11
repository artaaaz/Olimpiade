import { randomUUID } from "node:crypto";
import { db } from "@/server/db";
import { getSetting } from "@/server/lib/settings";
import { getCurrentActor } from "@/server/auth/session";
import { PdfPage, pdfResponse } from "@/server/demo/simple-pdf";

// DEMO: buku panduan event. File resmi disediakan panitia (TBD).
export async function GET() {
  const actor = await getCurrentActor();
  if (!actor) return new Response("Silakan masuk terlebih dahulu.", { status: 401 });
  if (actor.role !== "PARTICIPANT") return new Response("Dokumen ini hanya untuk peserta.", { status: 403 });
  const documentVersion = await getSetting("privacy.policy_version");
  const readSessionId = randomUUID();
  await db.policyReadSession.create({ data: { id: readSessionId, userId: actor.id, documentVersion, expiresAt: new Date(Date.now() + 30 * 60 * 1000) } });

  const p = new PdfPage(595, 842); // A4 portrait
  p.rect(0, 762, 595, 80, "#3A4EFB")
    .text("AKSARA CHAMPION", 40, 805, 20, { bold: true, color: "#FFFFFF" })
    .text("Buku Panduan Event - Desember 2026 (DEMO)", 40, 782, 12, { color: "#FFFFFF" });

  const sections: Array<[string, string[]]> = [
    ["1. Pendaftaran", [
      "Pilih maksimal 5 mata pelajaran dalam satu pendaftaran.",
      "Jenis pendaftaran: Gratis (memenuhi syarat panitia) atau VIP Rp30.000 via QRIS.",
    ]],
    ["2. Pelaksanaan ujian", [
      "Setiap mapel terdiri dari 30 soal pilihan ganda.",
      "Durasi 120 menit (Penalaran 90 menit), dikerjakan sesuai jadwal.",
      "Jawaban tersimpan otomatis. Jika koneksi terputus, buka kembali halaman ujian.",
    ]],
    ["3. Tata tertib", [
      "Dilarang meninggalkan tab ujian; setiap kejadian dicatat sistem.",
      "Satu akun hanya boleh dipakai di satu perangkat saat ujian.",
    ]],
    ["4. Penilaian & hasil", [
      "Bobot soal sesuai tingkat kesulitan: Easy, Medium, Hard, Very Hard.",
      "Nilai sama diurutkan berdasarkan waktu pengerjaan tercepat.",
      "Hasil dan sertifikat diumumkan H+1 di menu Hasil & Sertifikat.",
    ]],
  ];

  let y = 720;
  for (const [title, lines] of sections) {
    p.text(title, 40, y, 15, { bold: true });
    y -= 24;
    for (const l of lines) {
      p.text(`-  ${l}`, 52, y, 11.5, { color: "#5B6075" });
      y -= 19;
    }
    y -= 18;
  }
  p.text("Isi final buku panduan ditetapkan oleh panitia.", 40, 60, 10, { color: "#C62828" });

  const response = pdfResponse(p.toBuffer(), "buku-panduan-aksara-champion-demo.pdf", "inline");
  response.headers.append("Set-Cookie", `ac_policy_read=${readSessionId}; Path=/; HttpOnly; SameSite=Lax; Max-Age=1800${process.env.NODE_ENV === "production" ? "; Secure" : ""}`);
  response.headers.set("X-Policy-Document-Version", documentVersion);
  return response;
}
