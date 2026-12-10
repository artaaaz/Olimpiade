import { getCurrentActor } from "@/server/auth/session";

export async function GET() {
  const actor = await getCurrentActor();
  if (!actor) {
    return Response.json(
      { error: { code: "UNAUTHENTICATED", message: "Silakan masuk terlebih dahulu." } },
      { status: 401 },
    );
  }
  return Response.json({ user: { id: actor.id, role: actor.role } });
}
