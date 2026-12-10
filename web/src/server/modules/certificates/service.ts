import "server-only";
import type { Actor } from "@/server/auth/session";
import { db } from "@/server/db";
import { writeAudit } from "@/server/lib/audit";
import { certificateNumber, verificationCode } from "@/server/lib/codes";
import { AppError, invalidState, notFound } from "@/server/lib/errors";
import { notify } from "@/server/modules/notifications/service";

/**
 * M-12 Sertifikat per mapel (rekomendasi DEC-25), hanya untuk peserta yang
 * mengirim jawaban & masuk ranking terpublikasi. File PDF dibuat terpisah (worker).
 */

export async function issueCertificates(actor: Actor, competitionSubjectId: string) {
  const run = await db.rankingRun.findFirst({
    where: { competitionSubjectId, status: "PUBLISHED" },
    include: {
      competitionSubject: { include: { subject: true } },
      results: {
        include: {
          examSession: { select: { registrationSubject: { select: { registration: { select: { fullNameSnapshot: true, schoolNameSnapshot: true } } } } } },
        },
      },
    },
  });
  if (!run) throw invalidState("Ranking mapel ini belum dipublikasikan.");
  const competitionId = run.competitionSubject.competitionId;
  const templates = await db.certificateTemplate.findMany({ where: { competitionId, isActive: true } });
  const tpl = { WINNER: templates.find((t) => t.type === "WINNER"), PARTICIPATION: templates.find((t) => t.type === "PARTICIPATION") };
  if (!tpl.PARTICIPATION) throw new AppError("VALIDATION", "Buat template sertifikat Partisipasi terlebih dahulu.");

  let issued = 0;
  for (const r of run.results) {
    const type = r.awardCategory && tpl.WINNER ? "WINNER" : "PARTICIPATION";
    const exists = await db.certificate.findFirst({
      where: { userId: r.userId, competitionSubjectId, type, status: { not: "REVOKED" } },
    });
    if (exists) continue;
    const reg = r.examSession.registrationSubject.registration;
    await db.$transaction(async (tx) => {
      await tx.certificate.create({
        data: {
          certificateNumber: certificateNumber(type === "WINNER" ? "WIN" : "PRT"),
          verificationCode: verificationCode(),
          userId: r.userId,
          competitionId,
          competitionSubjectId,
          certificateTemplateId: (type === "WINNER" ? tpl.WINNER : tpl.PARTICIPATION)!.id,
          type,
          rankingResultId: type === "WINNER" ? r.id : null,
          recipientName: reg.fullNameSnapshot,
          schoolName: reg.schoolNameSnapshot,
          status: "ISSUED",
          issuedAt: new Date(),
        },
      });
      await notify(tx, r.userId, "CERTIFICATE_ISSUED", `Sertifikat ${run.competitionSubject.subject.name} siap diunduh.`);
    });
    issued++;
  }
  await db.$transaction((tx) =>
    writeAudit(tx, { actor, action: "CERTIFICATE.ISSUE", entityType: "competition_subjects", entityId: competitionSubjectId, after: { issued } }),
  );
  return { issued };
}

/** Verifikasi publik lewat QR (F-036). Hanya data minimum yang ditampilkan. */
export async function verifyCertificate(code: string) {
  if (!/^[\w-]{8,64}$/.test(code)) return null;
  const c = await db.certificate.findUnique({
    where: { verificationCode: code },
    include: { competition: { select: { name: true } }, competitionSubject: { include: { subject: { select: { name: true } } } } },
  });
  if (!c) return null;
  return {
    valid: c.status === "ISSUED",
    status: c.status,
    number: c.certificateNumber,
    recipientName: c.recipientName,
    schoolName: c.schoolName,
    competition: c.competition.name,
    subject: c.competitionSubject?.subject.name ?? null,
    type: c.type,
    issuedAt: c.issuedAt,
    revokedReason: c.status === "REVOKED" ? c.revokedReason : null,
  };
}

export async function revokeCertificate(actor: Actor, id: string, reason: string) {
  if (reason.trim().length < 10) throw new AppError("VALIDATION", "Alasan minimal 10 karakter.");
  return db.$transaction(async (tx) => {
    const c = await tx.certificate.findUnique({ where: { id } });
    if (!c) throw notFound("Sertifikat");
    if (c.status === "REVOKED") throw invalidState("Sertifikat sudah dicabut.");
    const row = await tx.certificate.update({ where: { id }, data: { status: "REVOKED", revokedAt: new Date(), revokedReason: reason } });
    await writeAudit(tx, { actor, action: "CERTIFICATE.REVOKE", entityType: "certificates", entityId: id, before: { status: c.status }, after: { status: "REVOKED" }, reason });
    return row;
  });
}

export function listMyCertificates(userId: string) {
  return db.certificate.findMany({
    where: { userId, status: { in: ["ISSUED", "PENDING"] } },
    orderBy: { issuedAt: "desc" },
    include: { competition: { select: { name: true } }, competitionSubject: { include: { subject: { select: { name: true } } } } },
  });
}

/** Catat unduhan (dipanggil oleh route unduh PDF). */
export async function recordDownload(userId: string, id: string) {
  const res = await db.certificate.updateMany({ where: { id, userId, status: "ISSUED" }, data: { downloadCount: { increment: 1 } } });
  if (!res.count) throw notFound("Sertifikat");
}
