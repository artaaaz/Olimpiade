import { getCurrentActor } from "@/server/auth/session";
import { PdfPage, pdfResponse } from "@/server/demo/simple-pdf";
import { getOwnedCertificatePdfData, recordDownload } from "@/server/modules/certificates/service";

export const runtime = "nodejs";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const safeFile = (s: string) => s.replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80) || "sertifikat";

/**
 * Unduh PDF sertifikat. Hanya pemilik yang boleh mengunduh, dan hanya untuk status ISSUED.
 * Data diambil dari database (medal hasil ranking), bukan dari pilihan frontend.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const actor = await getCurrentActor();
  if (!actor) return Response.json({ error: "Silakan masuk terlebih dahulu." }, { status: 401 });
  if (actor.role !== "PARTICIPANT") return Response.json({ error: "Sertifikat hanya untuk peserta." }, { status: 403 });

  const { id } = await params;
  if (!UUID.test(id)) return Response.json({ error: "Sertifikat tidak ditemukan." }, { status: 404 });

  const data = await getOwnedCertificatePdfData(actor.id, id);
  if (!data) return Response.json({ error: "Sertifikat tidak ditemukan atau belum tersedia." }, { status: 404 });

  const page = new PdfPage(842, 595);
  page.rect(0, 0, 842, 595, "#10194E")
    .rect(0, 560, 842, 35, "#45D8D0")
    .text("AKSARA CHAMPION", 60, 510, 16, { bold: true, color: "#55DED7" })
    .text(data.medalLabel.toUpperCase(), 60, 440, 34, { bold: true, color: "#FFFFFF" })
    .text(`Mata pelajaran: ${data.subject}`, 60, 395, 16, { color: "#FFFFFF" })
    .text("Diberikan kepada", 60, 350, 13, { color: "#B9C7FF" })
    .text(data.recipientName, 60, 318, 26, { bold: true, color: "#FFFFFF" })
    .text(`Asal sekolah/universitas: ${data.schoolName}`, 60, 290, 13, { color: "#FFFFFF" })
    .text(`Event: ${data.event}`, 60, 262, 13, { color: "#FFFFFF" })
    .text(`Predikat: ${data.predikat}    Nilai: ${data.nilai}`, 60, 226, 15, { bold: true, color: "#55DED7" })
    .text(`No. sertifikat: ${data.number}`, 60, 80, 10, { color: "#B9C7FF" })
    .text(`Kode verifikasi: ${data.verificationCode}`, 60, 64, 10, { color: "#B9C7FF" })
    .text(`Diterbitkan: ${data.issuedAt.toISOString().slice(0, 10)}`, 60, 48, 10, { color: "#B9C7FF" });

  const buffer = page.toBuffer();
  await recordDownload(actor.id, id);
  const file = `sertifikat-${safeFile(data.subject)}-${safeFile(data.predikat)}-${safeFile(data.number)}.pdf`;
  return pdfResponse(buffer, file, "attachment");
}
