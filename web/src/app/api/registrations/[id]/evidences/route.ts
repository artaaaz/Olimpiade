import { jsonSafe } from "@/server/lib/json-safe";
import { getCurrentActor } from "@/server/auth/session";
import { errorResponse } from "@/server/lib/errors";
import { resubmitRequirements } from "@/server/modules/registrations/service";

export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const actor = await getCurrentActor();
  if (!actor) {
    return Response.json(
      { error: { code: "UNAUTHENTICATED", message: "Silakan masuk terlebih dahulu." } },
      { status: 401 },
    );
  }
  if (actor.role !== "PARTICIPANT") {
    return Response.json(
      { error: { code: "FORBIDDEN", message: "Hanya peserta yang dapat mengirim ulang bukti." } },
      { status: 403 },
    );
  }

  try {
    const { id } = await context.params;
    const input = await request.json();
    return Response.json(jsonSafe({ registration: await resubmitRequirements(actor, id, input) }));
  } catch (error) {
    return errorResponse(error);
  }
}
