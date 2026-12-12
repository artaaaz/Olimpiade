import "server-only";
import { z } from "zod";
import type { Actor } from "@/server/auth/session";
import { db } from "@/server/db";
import { writeAudit } from "@/server/lib/audit";
import { sha256 } from "@/server/lib/codes";
import { AppError, invalidState, notFound } from "@/server/lib/errors";
import { getSetting } from "@/server/lib/settings";
import { notify } from "@/server/modules/notifications/service";
import { MEDAL_CATEGORIES, MEDAL_INFO, compareRankEntries, medalCutoffs, medalForPosition, resolveMedal, type MedalCategory } from "@/lib/medal";

/**
 * M-11 Ranking per event-mapel.
 * Urutan: nilai tertinggi → durasi tercepat → id sesi (lihat compareRankEntries).
 * Medal dihitung per mata pelajaran dari jumlah peserta yang memenuhi syarat (lib/medal).
 * Setiap perhitungan = run baru (snapshot + checksum) sehingga bisa diaudit.
 */

const METHOD = "MEDAL_PERCENT_V1";

export async function computeRanking(actor: Actor, competitionSubjectId: string) {
  const cs = await db.competitionSubject.findUnique({ where: { id: competitionSubjectId } });
  if (!cs) throw notFound("Jadwal mapel");
  const running = await db.examSession.count({ where: { competitionSubjectId, status: { in: ["IN_PROGRESS", "SUBMITTED"] } } });
  if (running) throw invalidState(`${running} sesi belum selesai dinilai. Tunggu ujian ditutup & penilaian selesai.`);

  // Hanya hasil final (isCurrent & sesi SCORED). Satu sesi = satu peserta = satu baris.
  const results = await db.examResult.findMany({
    where: { isCurrent: true, examSession: { competitionSubjectId, status: "SCORED" } },
    select: { id: true, totalPoints: true, durationMs: true, examSession: { select: { id: true, userId: true } } },
  });
  const ordered = results
    .map((r) => ({ examSessionId: r.examSession.id, userId: r.examSession.userId, examResultId: r.id, totalPoints: r.totalPoints, durationMs: r.durationMs }))
    .sort(compareRankEntries);

  const n = ordered.length;
  const rows: { examSessionId: string; userId: string; examResultId: string; rank: number; totalPoints: number; durationMs: bigint; isTied: boolean; awardCategory: MedalCategory | null }[] = [];
  ordered.forEach((r, i) => {
    const prev = ordered[i - 1];
    const tiedWithPrev = !!prev && prev.totalPoints === r.totalPoints && prev.durationMs === r.durationMs;
    const rank = tiedWithPrev ? rows[i - 1]!.rank : i + 1;
    if (tiedWithPrev) rows[i - 1]!.isTied = true;
    rows.push({
      examSessionId: r.examSessionId,
      userId: r.userId,
      examResultId: r.examResultId,
      rank,
      totalPoints: r.totalPoints,
      durationMs: r.durationMs,
      isTied: tiedWithPrev,
      awardCategory: medalForPosition(i + 1, n),
    });
  });

  const parameters = { method: METHOD, order: ["total_points DESC", "duration_ms ASC", "exam_session_id ASC"], participants: n, cutoffs: medalCutoffs(n), scope: "PER_SUBJECT" };
  const checksum = sha256(JSON.stringify(rows.map((r) => [r.examSessionId, r.rank, r.totalPoints, String(r.durationMs), r.awardCategory])));

  return db.$transaction(async (tx) => {
    const last = await tx.rankingRun.findFirst({ where: { competitionSubjectId }, orderBy: { version: "desc" } });
    const run = await tx.rankingRun.create({
      data: { competitionSubjectId, version: (last?.version ?? 0) + 1, parameters, participantCount: rows.length, computedById: actor.id, checksum },
    });
    if (rows.length) await tx.rankingResult.createMany({ data: rows.map((r) => ({ ...r, awardCategory: r.awardCategory, rankingRunId: run.id })) });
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
  eventId: z.string().uuid().optional(),
  level: z.enum(["SD", "SMP", "SMA", "UNIVERSITAS"]).optional(),
  subjectId: z.string().uuid().optional(),
  medal: z.enum(MEDAL_CATEGORIES).optional(),
  q: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

/**
 * Leaderboard publik: hanya run PUBLISHED. Tidak pernah mengembalikan skor, durasi,
 * atau total poin. Hanya nama, sekolah, predikat, dan nilai (lihat lib/medal).
 * `currentUserId` hanya dipakai untuk menandai baris milik peserta yang sedang login.
 */
export async function listPublicLeaderboard(raw: unknown, currentUserId?: string) {
  const f = leaderboardSchema.parse(raw);
  const subjectFilter = {
    ...(f.eventId ? { competitionId: f.eventId } : {}),
    ...(f.subjectId ? { subjectId: f.subjectId } : {}),
    ...(f.level ? { subject: { educationLevel: { code: f.level } } } : {}),
  };
  const where = {
    rankingRun: { status: "PUBLISHED" as const, competitionSubject: subjectFilter },
    ...(f.medal ? { awardCategory: f.medal } : {}),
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
      // Urutan rank lalu id: id insert mengikuti urutan final, sehingga baris pertama = posisi 1.
      orderBy: [{ rank: "asc" }, { id: "asc" }],
      skip: (f.page - 1) * f.pageSize,
      take: f.pageSize,
      select: {
        id: true,
        rank: true,
        isTied: true,
        awardCategory: true,
        userId: true,
        rankingRun: {
          select: {
            participantCount: true,
            competitionSubject: {
              select: {
                competition: { select: { name: true } },
                subject: { select: { name: true, educationLevel: { select: { code: true, name: true } } } },
              },
            },
          },
        },
        examSession: { select: { registrationSubject: { select: { registration: { select: { fullNameSnapshot: true, schoolNameSnapshot: true } } } } } },
      },
    }),
  ]);
  return {
    total,
    page: f.page,
    pageSize: f.pageSize,
    rows: rows.map((r) => {
      const medal = resolveMedal(r.awardCategory, r.rank, r.rankingRun.participantCount)!;
      const reg = r.examSession.registrationSubject.registration;
      return {
        rank: r.rank,
        name: reg.fullNameSnapshot,
        school: reg.schoolNameSnapshot,
        event: r.rankingRun.competitionSubject.competition.name,
        subject: r.rankingRun.competitionSubject.subject.name,
        level: r.rankingRun.competitionSubject.subject.educationLevel.code,
        medal,
        medalLabel: MEDAL_INFO[medal].label,
        predikat: MEDAL_INFO[medal].predikat,
        nilai: MEDAL_INFO[medal].nilai,
        isTied: r.isTied,
        isMe: !!currentUserId && r.userId === currentUserId,
      };
    }),
  };
}

export function listRankingRuns(competitionSubjectId: string) {
  return db.rankingRun.findMany({
    where: { competitionSubjectId },
    orderBy: { version: "desc" },
    include: { computedBy: { select: { name: true } }, publishedBy: { select: { name: true } } },
  });
}


/** Distribusi medal per mata pelajaran dari run yang terpublikasi (read-only; tidak ada ubah medal manual). */
export async function getMedalDistribution() {
  const runs = await db.rankingRun.findMany({
    where: { status: "PUBLISHED" },
    orderBy: { publishedAt: "desc" },
    include: {
      competitionSubject: { include: { subject: { select: { name: true, educationLevel: { select: { name: true } } } }, competition: { select: { name: true } } } },
      results: { select: { rank: true, awardCategory: true } },
    },
  });
  return runs.map((run) => {
    const counts: Record<MedalCategory, number> = { GOLD: 0, SILVER: 0, BRONZE: 0, PESERTA_AKTIF: 0 };
    for (const r of run.results) {
      const medal = resolveMedal(r.awardCategory, r.rank, run.participantCount);
      if (medal) counts[medal] += 1;
    }
    return {
      runId: run.id,
      version: run.version,
      publishedAt: run.publishedAt,
      event: run.competitionSubject.competition.name,
      subject: run.competitionSubject.subject.name,
      level: run.competitionSubject.subject.educationLevel.name,
      participants: run.participantCount,
      counts,
    };
  });
}
