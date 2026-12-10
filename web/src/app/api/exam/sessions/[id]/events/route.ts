import type { NextRequest } from "next/server";
import { requireActor } from "@/server/auth/session";
import { errorResponse } from "@/server/lib/errors";
import { logExamEvents } from "@/server/modules/exams/service";

/** API-EXAM-06 Log aktivitas ujian (batch, sekaligus heartbeat). */
export async function POST(request: NextRequest, ctx: RouteContext<"/api/exam/sessions/[id]/events">) {
  try {
    const actor = await requireActor("PARTICIPANT");
    const { id } = await ctx.params;
    return Response.json(await logExamEvents(actor, id, await request.json()));
  } catch (err) {
    return errorResponse(err);
  }
}
