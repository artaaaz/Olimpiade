import { getCurrentActor } from "@/server/auth/session";
import { errorResponse } from "@/server/lib/errors";
import { requestSubjectAddon } from "@/server/modules/payments/service";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const actor = await getCurrentActor();
  if (!actor) return Response.json({ error: { code: "UNAUTHENTICATED", message: "Silakan masuk terlebih dahulu." } }, { status: 401 });
  if (actor.role !== "PARTICIPANT") return Response.json({ error: { code: "FORBIDDEN", message: "Hanya peserta yang dapat menambah mata pelajaran." } }, { status: 403 });
  try {
    const { id } = await context.params;
    const body = await request.json();
    const result = await requestSubjectAddon(actor, { ...body, registrationId: id });
    return Response.json({
      added: result.added,
      payment: result.payment ? {
        id: result.payment.id,
        invoiceNumber: result.payment.invoiceNumber,
        amount: result.payment.amount.toString(),
        status: result.payment.status,
        expiresAt: result.payment.expiresAt,
        qrPayload: result.payment.qrPayload,
        hasProof: Boolean(result.payment.manualProofFileKey),
        hasUploadedProof: Boolean(result.payment.manualProofUploadedAt),
      } : null,
    }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
