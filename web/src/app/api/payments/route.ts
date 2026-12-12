import { z } from "zod";
import { getCurrentActor } from "@/server/auth/session";
import { db } from "@/server/db";
import { errorResponse } from "@/server/lib/errors";
import { createPayment, listMyPayments } from "@/server/modules/payments/service";

export async function GET() {
  const actor = await getCurrentActor();
  if (!actor) return Response.json({ error: { code: "UNAUTHENTICATED", message: "Silakan masuk terlebih dahulu." } }, { status: 401 });
  if (actor.role !== "PARTICIPANT") return Response.json({ error: { code: "FORBIDDEN", message: "Endpoint ini khusus peserta." } }, { status: 403 });
  const payments = await listMyPayments(actor.id);
  const registrations = await db.registration.findMany({ where: { userId: actor.id, OR: [{ registrationType: "VIP", status: "AWAITING_PAYMENT" }, { registrationType: "FREE", status: "PENDING_REVIEW", priceAmount: { gt: BigInt(0) } }], payments: { none: { purpose: "REGISTRATION", OR: [{ status: "PENDING_VERIFICATION" }, { status: { in: ["PENDING", "PROCESSING", "REJECTED"] }, expiresAt: { gt: new Date() } }] } } }, select: { id: true, priceAmount: true, competition: { select: { name: true } } } });
  return Response.json({ registrations: registrations.map(({ priceAmount, ...registration }) => ({ ...registration, amount: priceAmount.toString() })), payments: payments.map(({ manualProofFileKey, manualProofUploadedAt, amount, provider, ...payment }) => ({ ...payment, qrPayload: provider === "STATIC_MANUAL" ? "/api/payments/qris" : payment.qrPayload, hasProof: Boolean(manualProofFileKey), hasUploadedProof: Boolean(manualProofUploadedAt), amount: amount.toString(), proofUrl: manualProofFileKey ? `/api/payments/${payment.id}/proof` : null })) });
}

export async function POST(request: Request) {
  const actor = await getCurrentActor();
  if (!actor) return Response.json({ error: { code: "UNAUTHENTICATED", message: "Silakan masuk terlebih dahulu." } }, { status: 401 });
  if (actor.role !== "PARTICIPANT") return Response.json({ error: { code: "FORBIDDEN", message: "Endpoint ini khusus peserta." } }, { status: 403 });
  try {
    const body = z.object({ registrationId: z.string().uuid(), idempotencyKey: z.string().regex(/^[\w-]{8,100}$/) }).parse(await request.json());
    const payment = await createPayment(actor, body.registrationId, body.idempotencyKey);
    return Response.json({ payment: { id: payment.id, invoiceNumber: payment.invoiceNumber, reference: payment.reference, amount: payment.amount.toString(), status: payment.status, expiresAt: payment.expiresAt, qrPayload: payment.provider === "STATIC_MANUAL" ? "/api/payments/qris" : payment.qrPayload, hasProof: Boolean(payment.manualProofFileKey), hasUploadedProof: Boolean(payment.manualProofUploadedAt) } }, { status: 201 });
  } catch (error) { return errorResponse(error); }
}
