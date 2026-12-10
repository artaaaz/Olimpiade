import type { NextRequest } from "next/server";
import { z } from "zod";
import { requireActor } from "@/server/auth/session";
import { errorResponse } from "@/server/lib/errors";
import { submitExam } from "@/server/modules/exams/service";

/** API-EXAM-07 Kirim jawaban. */
export async function POST(request: NextRequest, ctx: RouteContext<"/api/exam/sessions/[id]/submit">) {
  try {
    const actor = await requireActor("PARTICIPANT");
    const { id } = await ctx.params;
    const { clientId } = z.object({ clientId: z.string().min(8).max(100) }).parse(await request.json());
    return Response.json(await submitExam(actor, id, clientId));
  } catch (err) {
    return errorResponse(err);
  }
}
