import { randomUUID } from "node:crypto";
import { get, put } from "@vercel/blob";
import { getCurrentActor, STAFF_ROLES } from "@/server/auth/session";
import { db } from "@/server/db";
import { writeAudit } from "@/server/lib/audit";
import { canUploadPaymentProof, isAllowedPaymentTransition } from "@/server/modules/payments/policies";

export const runtime = "nodejs";
const MAX_SIZE = 4 * 1024 * 1024;
const imageTypes = {
  "image/jpeg": { ext: "jpg", match: (b: Buffer) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  "image/png": { ext: "png", match: (b: Buffer) => b.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) },
  "image/webp": { ext: "webp", match: (b: Buffer) => b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP" },
} as const;

async function authorizedPayment(id: string, actor: NonNullable<Awaited<ReturnType<typeof getCurrentActor>>>) {
  const payment = await db.payment.findUnique({ where: { id }, include: { registration: { select: { userId: true } } } });
  if (!payment) return { error: new Response("Not found", { status: 404 }) };
  const owner = actor.role === "PARTICIPANT" && actor.id === payment.registration.userId;
  if (!owner && !STAFF_ROLES.includes(actor.role)) return { error: new Response("Forbidden", { status: 403 }) };
  return { payment };
}

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const actor = await getCurrentActor();
  if (!actor) return Response.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  const { id } = await context.params;
  const result = await authorizedPayment(id, actor);
  if (result.error) return result.error;
  if (!result.payment.manualProofFileKey) return Response.json({ error: "NOT_FOUND" }, { status: 404 });
  const blob = await get(result.payment.manualProofFileKey, { access: "private" });
  if (!blob) return Response.json({ error: "NOT_FOUND" }, { status: 404 });
  return new Response(blob.stream, { headers: { "Content-Type": blob.blob.contentType ?? "application/octet-stream", "Content-Disposition": "inline", "X-Content-Type-Options": "nosniff", "Content-Security-Policy": "sandbox", "Cache-Control": "private, no-store" } });
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const actor = await getCurrentActor();
  if (!actor) return Response.json({ error: { code: "UNAUTHENTICATED", message: "Silakan masuk terlebih dahulu." } }, { status: 401 });
  if (actor.role !== "PARTICIPANT") return Response.json({ error: { code: "FORBIDDEN", message: "Hanya pemilik transaksi yang dapat mengunggah bukti." } }, { status: 403 });
  const { id } = await context.params;
  const result = await authorizedPayment(id, actor);
  if (result.error) return result.error;
  const payment = result.payment;
  if (!canUploadPaymentProof(payment.status, payment.expiresAt) || !isAllowedPaymentTransition(payment.status, "AWAITING_VERIFICATION")) {
    return Response.json({ error: { code: "INVALID_STATE", message: "Transaksi ini tidak menerima bukti pembayaran saat ini." } }, { status: 409 });
  }
  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File) || file.size < 1 || file.size > MAX_SIZE) return Response.json({ error: { code: "VALIDATION", message: "Pilih gambar maksimal 4 MB." } }, { status: 422 });
  const type = imageTypes[file.type as keyof typeof imageTypes];
  const bytes = Buffer.from(await file.arrayBuffer());
  if (!type || !type.match(bytes)) return Response.json({ error: { code: "VALIDATION", message: "Format bukti harus JPEG, PNG, atau WebP yang valid." } }, { status: 422 });
  const pathname = `payment-proofs/${actor.id}/${id}/${randomUUID()}.${type.ext}`;
  const blob = await put(pathname, bytes, { access: "private", addRandomSuffix: true, allowOverwrite: false, contentType: file.type, cacheControlMaxAge: 60 });
  try {
    await db.$transaction(async (tx) => {
      const current = await tx.payment.findUnique({ where: { id }, select: { status: true, manualProofFileKey: true } });
      if (!current || !(current.status === "PENDING" || current.status === "PROCESSING" || current.status === "REJECTED")) throw new Error("payment-state-changed");
      await tx.payment.update({ where: { id }, data: { status: "AWAITING_VERIFICATION", manualProofFileKey: blob.pathname, failureReason: null } });
      await tx.paymentStatusHistory.create({ data: { paymentId: id, actorUserId: actor.id, previous: current.status, status: "AWAITING_VERIFICATION", method: "MANUAL", note: current.status === "REJECTED" ? "Bukti pembayaran diunggah ulang peserta." : "Bukti QRIS diunggah; menunggu verifikasi admin." } });
      await writeAudit(tx, { actor, action: "PAYMENT.PROOF_UPLOAD", entityType: "payments", entityId: id, before: { status: current.status, proofPresent: Boolean(current.manualProofFileKey) }, after: { status: "AWAITING_VERIFICATION", proofPresent: true } });
    });
    return Response.json({ status: "AWAITING_VERIFICATION", message: "Bukti terkirim dan menunggu verifikasi panitia." }, { status: 201 });
  } catch {
    return Response.json({ error: { code: "CONFLICT", message: "Status transaksi berubah. Muat ulang lalu coba lagi." } }, { status: 409 });
  }
}
