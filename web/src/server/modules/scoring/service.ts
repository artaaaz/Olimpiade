import "server-only";
import type { Difficulty } from "@/generated/prisma/client";
import type { Actor } from "@/server/auth/session";
import { db } from "@/server/db";
import { writeAudit } from "@/server/lib/audit";
import { invalidState } from "@/server/lib/errors";

/**
 * M-10 Penilaian otomatis.
 * - Benar = opsi terpilih adalah kunci; poin dari points_snapshot paket (terkunci).
 * - Salah/kosong = 0 (WV-20, tanpa nilai negatif).
 * - Soal dianulir dikeluarkan dari perhitungan (rekomendasi DEC-37).
 * - Setiap penilaian ulang membuat versi baru (exam_results.scoring_version); yang lama tetap tersimpan.
 */

type Breakdown = Record<Difficulty, { total: number; correct: number; points: number }>;

export async function scoreSession(sessionId: string, opts: { job?: string } = {}) {
  const s = await db.examSession.findUniqueOrThrow({
    where: { id: sessionId },
    include: { answers: { select: { questionNumber: true, selectedOptionId: true } } },
  });
  if (!["SUBMITTED", "SCORED"].includes(s.status) || !s.submittedAt) {
    throw invalidState("Sesi belum dikirim, belum bisa dinilai.");
  }

  const pkg = await db.competitionSubjectQuestion.findMany({
    where: { competitionSubjectId: s.competitionSubjectId },
    select: {
      questionNumber: true,
      pointsSnapshot: true,
      difficultySnapshot: true,
      question: { select: { isAnnulled: true, options: { where: { isCorrect: true }, select: { id: true } } } },
    },
  });

  const answerBy = new Map(s.answers.map((a) => [a.questionNumber, a.selectedOptionId]));
  const breakdown: Breakdown = {
    EASY: { total: 0, correct: 0, points: 0 },
    MEDIUM: { total: 0, correct: 0, points: 0 },
    HARD: { total: 0, correct: 0, points: 0 },
    VERY_HARD: { total: 0, correct: 0, points: 0 },
  };
  let total = 0, max = 0, correct = 0, wrong = 0, blank = 0;

  for (const p of pkg) {
    if (p.question.isAnnulled) continue;
    const b = breakdown[p.difficultySnapshot];
    b.total++;
    max += p.pointsSnapshot;
    const chosen = answerBy.get(p.questionNumber);
    if (!chosen) blank++;
    else if (chosen === p.question.options[0]?.id) {
      correct++;
      total += p.pointsSnapshot;
      b.correct++;
      b.points += p.pointsSnapshot;
    } else wrong++;
  }

  const durationMs = BigInt(s.submittedAt.getTime() - s.startedAt.getTime());
  return db.$transaction(async (tx) => {
    const last = await tx.examResult.findFirst({ where: { examSessionId: s.id }, orderBy: { scoringVersion: "desc" } });
    await tx.examResult.updateMany({ where: { examSessionId: s.id, isCurrent: true }, data: { isCurrent: false } });
    const result = await tx.examResult.create({
      data: {
        examSessionId: s.id,
        scoringVersion: (last?.scoringVersion ?? 0) + 1,
        totalPoints: total,
        maxPoints: max,
        correctCount: correct,
        wrongCount: wrong,
        blankCount: blank,
        breakdown,
        durationMs,
        scoredByJob: opts.job,
      },
    });
    await tx.examSession.update({ where: { id: s.id }, data: { status: "SCORED" } });
    return result;
  });
}

/** Nilai semua sesi yang sudah dikirim pada satu mapel (setelah ujian ditutup). */
export async function scoreCompetitionSubject(competitionSubjectId: string) {
  const pending = await db.examSession.findMany({ where: { competitionSubjectId, status: "SUBMITTED" }, select: { id: true } });
  for (const s of pending) await scoreSession(s.id, { job: "batch" });
  return pending.length;
}

/** Penilaian ulang setelah anulir soal (F-051). Wajib alasan, tercatat. */
export async function rescoreCompetitionSubject(actor: Actor, competitionSubjectId: string, reason: string) {
  const published = await db.rankingRun.count({ where: { competitionSubjectId, status: "PUBLISHED" } });
  const sessions = await db.examSession.findMany({ where: { competitionSubjectId, status: { in: ["SUBMITTED", "SCORED"] } }, select: { id: true } });
  for (const s of sessions) await scoreSession(s.id, { job: "rescore" });
  await db.$transaction((tx) =>
    writeAudit(tx, { actor, action: "SCORING.RESCORE", entityType: "competition_subjects", entityId: competitionSubjectId, after: { sessions: sessions.length, rankingWasPublished: published > 0 }, reason }),
  );
  return { rescored: sessions.length, needsNewRanking: published > 0 };
}

/** Hasil milik peserta (UI-PAR hasil): hanya yang ranking-nya sudah dipublikasikan. */
export async function listMyResults(userId: string) {
  return db.examSession.findMany({
    where: { userId, status: "SCORED", competitionSubject: { rankingRuns: { some: { status: "PUBLISHED" } } } },
    include: {
      competitionSubject: { include: { subject: true, competition: { select: { name: true } } } },
      results: { where: { isCurrent: true } },
      rankings: { where: { rankingRun: { status: "PUBLISHED" } }, select: { rank: true, awardCategory: true, isTied: true } },
    },
    orderBy: { startedAt: "asc" },
  });
}
