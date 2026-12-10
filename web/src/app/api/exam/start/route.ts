import { requireActor } from "@/server/auth/session";
import { errorResponse } from "@/server/lib/errors";
import { startExam } from "@/server/modules/exams/service";

/** API-EXAM-03 Mulai ujian (idempoten). */
export async function POST(request: Request) {
  try {
    const actor = await requireActor("PARTICIPANT");
    const s = await startExam(actor, await request.json());
    return Response.json({ sessionId: s.id, deadlineAt: s.deadlineAt, serverNow: new Date() });
  } catch (err) {
    return errorResponse(err);
  }
}
