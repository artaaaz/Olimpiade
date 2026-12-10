import "server-only";
import { z } from "zod";
import type { Actor } from "@/server/auth/session";
import { db } from "@/server/db";
import { writeAudit } from "@/server/lib/audit";
import { sha256 } from "@/server/lib/codes";
import { AppError, invalidState, notFound } from "@/server/lib/errors";
import { getSetting } from "@/server/lib/settings";
import { notify } from "@/server/modules/notifications/service";

/**
 * M-11 Ranking per event-mapel (DEC-12).
 * Urutan: nilai tertinggi → waktu pengerjaan tercepat (tie-breaker DEC-13).
 * Masih sama setelah tie-breaker → peringkat sama & ditandai is_tied.
 * Setiap perhitungan = run baru (snapshot + checksum) sehingga bisa diaudit.
 */

export async function computeRanking(actor: Actor, competitionSubjectId: string) {
  const cs = await db.competitionSubject.findUnique({ where: { id: competitionSubjectId } });
  if (!cs) throw notFound("Jadwal mapel");
  const running = await db.examSession.count({ where: { competitionSubjectId, status: { in: ["IN_PROGRESS", "SUBMITTED"] } } });
  if (running) throw invalidState(`${running} sesi belum selesai dinilai. Tunggu ujian ditutup & penilaian selesai.`);

  const results = await db.examResult.findMany({
    where: { isCurrent: true, examSession: { competitionSubjectId, status: "SCORED" } },
    select: { id: true, totalPoints: true, durationMs: true, examSession: { select: { id: true, userId: true } } },
  });
  results.sort((a, b) => b.totalPoints - a.totalPoints || Number(a.durationMs - b.durationMs));

  const winners = await getSetting("ranking.winner_count");
  const rows: { examSessionId: string; userId: string; examResultId: string; rank: number; totalPoints: number; durationMs: bigint; isTied: boolean; awardCategory: string | null }[] = [];
  results.forEach((r, i) => {
    const prev = results[i - 1];
    const tiedWithPrev = !!prev && prev.totalPoints === r.totalPoints && prev.durationMs === r.durationMs;
    const rank = tiedWithPrev ? rows[i - 1]!.rank : i + 1;
    if (tiedWithPrev) rows[i - 1]!.isTied = true;
    rows.push({
      examSessionId: r.examSession.id,
      userId: r.examSession.userId,
      examResultId: r.id,
      rank,
      totalPoints: r.totalPoints,
      durationMs: r.durationMs,
      isTied: tiedWithPrev,
      awardCategory: rank <= winners ? `JUARA_${rank}` : null,
    });
  });

  const parameters = { order: ["total_points DESC", "duration_ms ASC"], winnerCount: winners, scope: "PER_SUBJECT" };
  const checksum = sha256(JSON.stringify(rows.map((r) => [r.examSessionId, r.rank, r.totalPoints, String(r.durationMs)])));

  return db.$transaction(async (tx) => {
    const last = await tx.rankingRun.findFirst({ where: { competitionSubjectId }, orderBy: { version: "desc" } });
    const run = await tx.rankingRun.create({
      data: { competitionSubjectId, version: (last?.version ?? 0) + 1, parameters, participantCount: rows.length, computedById: actor.id, checksum },
    });
    if (rows.length) await tx.rankingResult.createMany({ data: rows.map((r) => ({ ...r, rankingRunId: run.id })) });
    await tx.competitionSubject.update({ where: { id: competitionSubjectId }, data: { status: "RANKED" } });
    await writeAudit(tx, { actor, action: "RANKING.COMPUTE", entityType: "ranking_runs", entityId: run.id, after: { version: run.version, participants: rows.length, checksum } });
    return run;
  });
}

/**
 * Publikasi ranking. Four-eyes (DEC-39): orang yang menghitung tidak boleh
 * sekaligus mempublikasikan, kecuali setting "ranking.four_eyes" dimatikan.
 */
export async function publishRanking(actor: Actor, rankingRunId: string, reason?: string) {
  const fourEyes = await getSetting("ranking.four_eyes");
  return db.$transaction(async (tx) => {
    const run = await tx.rankingRun.findUnique({
      where: { id: rankingRunId },
      include: { competitionSubject: { include: { subject: true } }, results: { select: { userId: true } } },
    });
    if (!run) throw notFound("Ranking");
    if (run.status !== "DRAFT") throw invalidState("Ranking ini sudah dipublikasikan atau digantikan.");
    if (fourEyes && run.computedById === actor.id) {
      throw new AppError("FORBIDDEN", "Ranking harus dipublikasikan oleh staf lain (prinsip empat mata).");
    }
    await tx.rankingRun.updateMany({ where: { competitionSubjectId: run.competitionSubjectId, status: "PUBLISHED" }, data: { status: "SUPERSEDED" } });
    const published = await tx.rankingRun.update({ where: { id: run.id }, data: { status: "PUBLISHED", publishedAt: new Date(), publishedById: actor.id } });
    await tx.competitionSubject.update({ where: { id: run.competitionSubjectId }, data: { status: "PUBLISHED" } });
    await writeAudit(tx, { actor, action: "RANKING.PUBLISH", entityType: "ranking_runs", entityId: run.id, after: { version: run.version, checksum: run.checksum }, reason });
    for (const r of run.results) {
      await notify(tx, r.userId, "RESULT_PUBLISHED", `Nilai & peringkat ${run.competitionSubject.subject.name} sudah bisa dilihat.`, { email: true });
    }
    return published;
  });
}

export const leaderboardSchema = z.object({
  q: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

/** Leaderboard publik: hanya run PUBLISHED. Nama lengkap + sekolah (DEC-43, perlu persetujuan publikasi). */
export async function getLeaderboard(competitionSubjectId: string, raw: unknown) {
  const f = leaderboardSchema.parse(raw);
  const run = await db.rankingRun.findFirst({ where: { competitionSubjectId, status: "PUBLISHED" } });
  if (!run) return null;
  const where = {
    rankingRunId: run.id,
    ...(f.q
      ? {
          examSession: {
            registrationSubject: {
              registration: {
                OR: [
                  { fullNameSnapshot: { contains: f.q, mode: "insensitive" as const } },
                  { schoolNameSnapshot: { contains: f.q, mode: "insensitive" as const } },
                ],
              },
            },
          },
        }
      : {}),
  };
  const [total, rows] = await db.$transaction([
    db.rankingResult.count({ where }),
    db.rankingResult.findMany({
      where,
      orderBy: { rank: "asc" },
      skip: (f.page - 1) * f.pageSize,
      take: f.pageSize,
      select: {
        rank: true,
        totalPoints: true,
        durationMs: true,
        isTied: true,
        awardCategory: true,
        userId: true,
        examSession: { select: { registrationSubject: { select: { registration: { select: { fullNameSnapshot: true, schoolNameSnapshot: true } } } } } },
      },
    }),
  ]);
  return {
    publishedAt: run.publishedAt,
    total,
    page: f.page,
    rows: rows.map((r) => ({
      rank: r.rank,
      name: r.examSession.registrationSubject.registration.fullNameSnapshot,
      school: r.examSession.registrationSubject.registration.schoolNameSnapshot,
      totalPoints: r.totalPoints,
      durationMs: Number(r.durationMs),
      isTied: r.isTied,
      award: r.awardCategory,
      userId: r.userId,
    })),
  };
}

export function listRankingRuns(competitionSubjectId: string) {
  return db.rankingRun.findMany({
    where: { competitionSubjectId },
    orderBy: { version: "desc" },
    include: { computedBy: { select: { name: true } }, publishedBy: { select: { name: true } } },
  });
}
