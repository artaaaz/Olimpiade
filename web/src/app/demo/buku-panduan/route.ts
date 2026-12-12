import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { db } from "@/server/db";
import { getSetting } from "@/server/lib/settings";
import { getCurrentActor } from "@/server/auth/session";
import { PdfPage, pdfResponse, pdfPagesBuffer } from "@/server/demo/simple-pdf";
import { GUIDEBOOK_CONFIG } from "@/lib/guidebook-demo";

function attachPolicyCookies(response: Response, sessionId: string, competitionId: string, documentVersion: string) {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  response.headers.append("Set-Cookie", `ac_policy_read=${sessionId}; Path=/; HttpOnly; SameSite=Lax; Max-Age=1800${secure}`);
  response.headers.append("Set-Cookie", `ac_policy_open_event=${competitionId}; Path=/; HttpOnly; SameSite=Lax; Max-Age=1800${secure}`);
  response.headers.set("X-Policy-Document-Version", documentVersion);
  return response;
}

// DEMO: konten dan versi dokumen dikelola terpusat di lib/guidebook-demo.ts.
export async function GET(request: Request) {
  const actor = await getCurrentActor();
  if (!actor) return new Response("Silakan masuk terlebih dahulu.", { status: 401 });
  if (actor.role !== "PARTICIPANT") return new Response("Dokumen ini hanya untuk peserta.", { status: 403 });
  const now = new Date();
  const competitionId = new URL(request.url).searchParams.get("eventId") ?? "";
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(competitionId)) return new Response("Pilih event aktif sebelum membuka buku panduan.", { status: 400 });
  const competition = await db.competition.findFirst({
    where: { id: competitionId, status: "PUBLISHED", registrationOpenAt: { lte: now }, registrationCloseAt: { gt: now } },
    select: { id: true },
  });
  if (!competition) return new Response("Event yang dipilih sudah tidak aktif atau pendaftarannya ditutup.", { status: 409 });
  const documentVersion = await getSetting("privacy.policy_version");
  const reusableSession = await db.policyReadSession.findFirst({
    where: { userId: actor.id, documentVersion, consumedAt: null, expiresAt: { gt: now } },
    orderBy: { openedAt: "desc" },
    select: { id: true },
  });
  const readSessionId = reusableSession?.id ?? randomUUID();
  if (!reusableSession) await db.policyReadSession.create({ data: { id: readSessionId, userId: actor.id, documentVersion, expiresAt: new Date(now.getTime() + 30 * 60 * 1000) } });

  const download = new URL(request.url).searchParams.get("download") === "1";
  const disposition = download ? "attachment" : "inline";
  if (GUIDEBOOK_CONFIG.source !== "generated-demo") {
    if (!/^[a-zA-Z0-9._-]+\.pdf$/.test(GUIDEBOOK_CONFIG.source)) return new Response("Konfigurasi file PDF tidak valid.", { status: 500 });
    try {
      const file = await readFile(path.join(process.cwd(), "public", GUIDEBOOK_CONFIG.source));
      return attachPolicyCookies(pdfResponse(file, GUIDEBOOK_CONFIG.source, disposition), readSessionId, competition.id, documentVersion);
    } catch {
      return new Response("File PDF panduan final belum tersedia.", { status: 503 });
    }
  }

  const cover = new PdfPage(595, 842);
  cover.rect(0, 0, 595, 842, "#10194E")
    .rect(0, 0, 595, 18, "#45D8D0")
    .rect(54, 584, 487, 2, "#45D8D0")
    .text("AKSARA CHAMPION", 54, 710, 18, { bold: true, color: "#55DED7" })
    .text("BUKU PANDUAN", 54, 640, 34, { bold: true, color: "#FFFFFF" })
    .text("KOMPETISI AKADEMIK DARING", 54, 606, 14, { color: "#FFFFFF" })
    .text("EDISI DEMO · DESEMBER 2026", 54, 552, 11, { color: "#B9C7FF" })
    .text("Informasi final mengikuti pengumuman resmi panitia.", 54, 72, 10, { color: "#FFFFFF" });
  const pages = [cover];

  for (let index = 0; index < GUIDEBOOK_CONFIG.pages.length; index += 1) {
    const section = GUIDEBOOK_CONFIG.pages[index];
    const page = new PdfPage(595, 842);
    page.rect(0, 772, 595, 70, "#10194E")
      .rect(0, 772, 595, 5, "#45D8D0")
      .text("AKSARA CHAMPION · PANDUAN DEMO", 38, 807, 12, { bold: true, color: "#FFFFFF" })
      .text(section.title, 40, 720, 23, { bold: true, color: "#10194E" });
    let y = 676;
    for (const paragraph of section.lines) {
      const words = paragraph.split(/\s+/);
      let line = "";
      const wrapped: string[] = [];
      for (const word of words) {
        const candidate = line ? `${line} ${word}` : word;
        if (candidate.length > 74 && line) { wrapped.push(line); line = word; }
        else line = candidate;
      }
      if (line) wrapped.push(line);
      for (const text of wrapped) {
        page.text(text, 42, y, 12, { color: "#343A52" });
        y -= 20;
      }
      y -= 18;
    }
    page.rect(40, 58, 515, 1, "#D8DDED")
      .text(`DEMO · ${GUIDEBOOK_CONFIG.version}`, 40, 38, 9, { color: "#69718B" })
      .text(`HALAMAN ${index + 2} DARI ${GUIDEBOOK_CONFIG.pages.length + 1}`, "center", 38, 9, { color: "#69718B" });
    pages.push(page);
  }

  return attachPolicyCookies(pdfResponse(pdfPagesBuffer(pages), "buku-panduan-aksara-champion-demo.pdf", disposition), readSessionId, competition.id, documentVersion);
}
