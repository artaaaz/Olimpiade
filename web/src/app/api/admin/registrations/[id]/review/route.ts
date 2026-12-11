import { jsonSafe } from "@/server/lib/json-safe";
import { getCurrentActor, STAFF_ROLES } from "@/server/auth/session";
import { errorResponse } from "@/server/lib/errors";
import { reviewFreeRegistration } from "@/server/modules/registrations/service";

export async function POST(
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
  if (!STAFF_ROLES.includes(actor.role)) {
    return Response.json(
      { error: { code: "FORBIDDEN", message: "Akses khusus admin." } },
      { status: 403 },
    );
  }

  try {
    const { id } = await context.params;
    const input = await request.json();
    const registration = await reviewFreeRegistration(actor, id, input);
    return Response.json(jsonSafe({ registration }));
  } catch (error) {
    return errorResponse(error);
  }
}
