import { getCurrentActor } from "@/server/auth/session";
import { db } from "@/server/db";
import { errorResponse } from "@/server/lib/errors";
import { recheckWithProvider } from "@/server/modules/payments/service";

export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  const actor = await getCurrentActor();
  if (!actor) return Response.json({ error: { code: "UNAUTHENTICATED", message: "Silakan masuk terlebih dahulu." } }, { status: 401 });
  if (actor.role !== "PARTICIPANT") return Response.json({ error: { code: "FORBIDDEN", message: "Endpoint ini khusus peserta." } }, { status: 403 });
  try {
    const { id } = await context.params;
    const owned = await db.payment.findFirst({ where: { id, registration: { userId: actor.id } }, select: { id: true } });
    if (!owned) return Response.json({ error: { code: "NOT_FOUND", message: "Transaksi tidak ditemukan." } }, { status: 404 });
    return Response.json(await recheckWithProvider(actor, id));
  } catch (error) { return errorResponse(error); }
}
