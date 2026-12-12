import { randomUUID } from "node:crypto";
import { get, put } from "@vercel/blob";
import { getCurrentActor, STAFF_ROLES } from "@/server/auth/session";
import { db } from "@/server/db";
import { writeAudit } from "@/server/lib/audit";
import { canUploadPaymentProof, paymentStatusAfterProofSubmit, paymentStatusAfterProofUpload } from "@/server/modules/payments/policies";
import { isValidPaymentProofFile } from "@/lib/payment-proof";

export const runtime = "nodejs";
const MAX_SIZE = 4 * 1024 * 1024;
const allowedTypes = new Set(["image/jpeg", "image/png", "image/webp"]);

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
  const requestedKey = new URL(_request.url).searchParams.get("fileKey");
  let proofKey = result.payment.manualProofFileKey;
  if (requestedKey) {
    const histories = await db.paymentStatusHistory.findMany({ where: { paymentId: id }, select: { note: true } });
    const known = histories.some(({ note }) => {
      try {
        const entry = JSON.parse(note ?? "null") as { action?: string; fileKey?: string; previousFileKey?: string } | null;
        return entry?.action === "PROOF_UPLOADED" && (entry.fileKey === requestedKey || entry.previousFileKey === requestedKey);
      } catch { return false; }
    });
    if (!known || !requestedKey.startsWith(`payment-proofs/${result.payment.registration.userId}/${id}/`)) return Response.json({ error: "NOT_FOUND" }, { status: 404 });
    proofKey = requestedKey;
  }
  if (!proofKey) return Response.json({ error: "NOT_FOUND" }, { status: 404 });
  const blob = await get(proofKey, { access: "private" });
  if (!blob) return Response.json({ error: "NOT_FOUND" }, { status: 404 });
  return new Response(blob.stream, { headers: { "Content-Type": blob.blob.contentType ?? "application/octet-stream", "Content-Disposition": "inline", "X-Content-Type-Options": "nosniff", "Content-Security-Policy": "sandbox", "Cache-Control": "private, no-store" } });
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const actor = await getCurrentActor();
  if (!actor) return Response.json({ error: { code: "UNAUTHENTICATED", message: "Silakan masuk terlebih dahulu." } }, { status: 401 });
  if (actor.role !== "PARTICIPANT") return Response.json({ error: { code: "FORBIDDEN", message: "Hanya pemilik transaksi yang dapat mengelola bukti." } }, { status: 403 });
  const { id } = await context.params;
  const result = await authorizedPayment(id, actor);
  if (result.error) return result.error;

  const form = await request.formData().catch(() => null);
  const intent = form?.get("intent");
  if (intent !== "UPLOAD" && intent !== "SUBMIT") return Response.json({ error: { code: "VALIDATION", message: "Aksi bukti pembayaran tidak valid." } }, { status: 422 });

  if (intent === "UPLOAD") {
    const idempotencyKey = form?.get("idempotencyKey");
    if (typeof idempotencyKey !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(idempotencyKey)) return Response.json({ error: { code: "VALIDATION", message: "Kunci idempotensi upload tidak valid." } }, { status: 422 });
    const file = form?.get("file");
    if (!(file instanceof File) || !allowedTypes.has(file.type) || !(await isValidPaymentProofFile(file))) {
      return Response.json({ error: { code: "VALIDATION", message: "Bukti harus gambar JPEG, PNG, atau WebP yang valid dan maksimal 4 MB." } }, { status: 422 });
    }

    const type = file.type === "image/jpeg" ? "jpg" : file.type === "image/png" ? "png" : "webp";
    const pre = result.payment;
    if (pre.manualProofUploadKey === idempotencyKey && pre.manualProofFileKey) {
      return Response.json({ status: pre.status, uploaded: true, submitted: false, duplicate: true, message: "Bukti tersimpan. Tekan Submit Bukti Pembayaran untuk mengirimkannya ke panitia." });
    }
    if (!canUploadPaymentProof(pre.status, pre.expiresAt)) {
      return Response.json({ error: { code: "CONFLICT", message: "Status transaksi berubah. Muat ulang lalu coba lagi." } }, { status: 409 });
    }
    // Unggah file DI LUAR transaksi: upload lambat tidak boleh menahan kunci/koneksi DB (batas 5 detik).
    let uploaded;
    try {
      uploaded = await put(`payment-proofs/${actor.id}/${id}/${randomUUID()}.${type}`, file, { access: "private", addRandomSuffix: false, allowOverwrite: false, contentType: file.type, cacheControlMaxAge: 60 });
    } catch {
      return Response.json({ error: { code: "UPLOAD_FAILED", message: "Bukti gagal diunggah ke penyimpanan. Coba lagi beberapa saat." } }, { status: 503 });
    }
    try {
      const result = await db.$transaction(async (tx) => {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${id}, 552103))`;
        const current = await tx.payment.findUnique({ where: { id }, select: { status: true, expiresAt: true, manualProofFileKey: true, manualProofUploadedAt: true, manualProofUploadKey: true, registration: { select: { userId: true } } } });
        if (!current || current.registration.userId !== actor.id) throw new Error("payment-state-changed");
        if (current.manualProofUploadKey === idempotencyKey && current.manualProofFileKey) return { status: current.status, duplicate: true };
        if (!canUploadPaymentProof(current.status, current.expiresAt)) throw new Error("payment-state-changed");
        const blob = uploaded;
        const changed = await tx.payment.updateMany({ where: { id, status: current.status, ...(current.status === "REJECTED" ? {} : { expiresAt: { gt: new Date() } }) }, data: { manualProofFileKey: blob.pathname, manualProofUploadedAt: new Date(), manualProofUploadKey: idempotencyKey } });
        if (changed.count !== 1) throw new Error("payment-state-changed");
        await tx.paymentStatusHistory.create({
          data: {
            paymentId: id,
            actorUserId: actor.id,
            previous: current.status,
            status: current.status,
            method: "MANUAL",
            note: JSON.stringify({ action: "PROOF_UPLOADED", previousFileKey: current.manualProofFileKey, fileKey: blob.pathname, uploadedAt: new Date().toISOString() }),
          },
        });
        await writeAudit(tx, { actor, action: "PAYMENT.PROOF_UPLOAD", entityType: "payments", entityId: id, before: { status: current.status, proofPresent: Boolean(current.manualProofFileKey) }, after: { status: current.status, proofUploaded: true } });
        return { status: paymentStatusAfterProofUpload(current.status), duplicate: false };
      });
      return Response.json({ status: result.status, uploaded: true, submitted: false, duplicate: result.duplicate, message: "Bukti tersimpan. Tekan Submit Bukti Pembayaran untuk mengirimkannya ke panitia." });
    } catch {
      return Response.json({ error: { code: "CONFLICT", message: "Status transaksi berubah. Muat ulang lalu coba lagi." } }, { status: 409 });
    }
  }

  const payment = result.payment;
  if (payment.manualProofUploadedAt === null || !payment.manualProofFileKey) return Response.json({ error: { code: "VALIDATION", message: "Unggah bukti pembayaran yang valid sebelum submit." } }, { status: 422 });
  if (!payment.manualProofFileKey.startsWith(`payment-proofs/${actor.id}/${id}/`)) return Response.json({ error: { code: "VALIDATION", message: "File bukti tidak valid. Unggah ulang bukti pembayaran." } }, { status: 422 });

  const blob = await get(payment.manualProofFileKey, { access: "private" });
  if (!blob || !allowedTypes.has(blob.blob.contentType ?? "") || blob.blob.size === null || blob.blob.size < 1 || blob.blob.size > MAX_SIZE) return Response.json({ error: { code: "VALIDATION", message: "File bukti tidak tersedia atau tidak valid. Unggah ulang bukti pembayaran." } }, { status: 422 });
  const bytes = Buffer.from(await new Response(blob.stream).arrayBuffer());
  const proofFile = { type: blob.blob.contentType!, size: bytes.byteLength, arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer };
  if (!(await isValidPaymentProofFile(proofFile))) return Response.json({ error: { code: "VALIDATION", message: "Isi file bukti tidak valid. Unggah ulang bukti pembayaran." } }, { status: 422 });

  try {
    const status = await db.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${id}, 552103))`;
      const current = await tx.payment.findUnique({ where: { id }, select: { status: true, expiresAt: true, manualProofFileKey: true, manualProofUploadedAt: true, registration: { select: { userId: true } } } });
      if (!current || current.registration.userId !== actor.id) throw new Error("payment-owner-changed");
      if (current.status === "PENDING_VERIFICATION" && current.manualProofFileKey === payment.manualProofFileKey) return current.status;
      const submittedStatus = paymentStatusAfterProofSubmit(current.status, current.expiresAt, Boolean(current.manualProofUploadedAt));
      if (current.manualProofFileKey !== payment.manualProofFileKey || !current.manualProofUploadedAt || !submittedStatus) throw new Error("payment-proof-state-changed");
      const changed = await tx.payment.updateMany({ where: { id, status: current.status, manualProofFileKey: payment.manualProofFileKey, manualProofUploadedAt: { not: null } }, data: { status: submittedStatus } });
      if (changed.count !== 1) throw new Error("payment-proof-state-changed");
      await tx.paymentStatusHistory.create({ data: { paymentId: id, actorUserId: actor.id, previous: current.status, status: submittedStatus, method: "MANUAL", note: current.status === "REJECTED" ? "Bukti pembayaran baru disubmit ulang peserta." : "Peserta mensubmit bukti QRIS; menunggu verifikasi admin." } });
      await writeAudit(tx, { actor, action: "PAYMENT.PROOF_SUBMIT", entityType: "payments", entityId: id, before: { status: current.status }, after: { status: submittedStatus, proofPresent: true } });
      return submittedStatus;
    });
    return Response.json({ status, submitted: true, message: "Bukti terkirim dan menunggu verifikasi panitia." });
  } catch {
    return Response.json({ error: { code: "CONFLICT", message: "Status transaksi berubah. Muat ulang lalu coba lagi." } }, { status: 409 });
  }
}
