import type { NextRequest } from "next/server";
import { requireActor } from "@/server/auth/session";
import { errorResponse } from "@/server/lib/errors";
import { saveAnswer } from "@/server/modules/exams/service";

/** API-EXAM-05 Autosave jawaban (dipanggil setiap peserta memilih jawaban). */
export async function POST(request: NextRequest, ctx: RouteContext<"/api/exam/sessions/[id]/answers">) {
  try {
    const actor = await requireActor("PARTICIPANT");
    const { id } = await ctx.params;
    return Response.json(await saveAnswer(actor, id, await request.json()));
  } catch (err) {
    return errorResponse(err);
  }
}
