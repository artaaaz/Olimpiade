import { z } from "zod";
import { getCurrentActor, STAFF_ROLES } from "@/server/auth/session";
import { db } from "@/server/db";
import { AppError, errorResponse } from "@/server/lib/errors";
import { reviewFreeRegistration } from "@/server/modules/registrations/service";
import { reviewPaymentProof } from "@/server/modules/payments/service";

const schema = z.object({
  type: z.enum(["FREE", "VIP"]),
  note: z.string().trim().max(500).optional(),
  /** Jika diisi, hanya pendaftaran berikut yang diproses (konfirmasi peserta terpilih). */
  registrationIds: z.array(z.string().uuid()).min(1).max(500).optional(),
  /** true = hanya hitung yang memenuhi syarat; tidak mengubah data apa pun. */
  dryRun: z.boolean().optional(),
});

const NOT_ELIGIBLE = "Tidak memenuhi syarat konfirmasi: bukti belum menunggu verifikasi, sudah dikonfirmasi, atau status sudah berubah.";

/**
 * Konfirmasi massal untuk peserta yang benar-benar siap (bukti sudah diunggah dan menunggu
 * verifikasi). Pendaftaran yang tidak memenuhi syarat tidak pernah masuk daftar proses.
 * Setiap perubahan memakai service review yang sudah ada (dengan audit log).
 */
export async function POST(request: Request) {
  const actor = await getCurrentActor();
  if (!actor) return Response.json({ error: { code: "UNAUTHENTICATED", message: "Silakan masuk terlebih dahulu." } }, { status: 401 });
  if (!STAFF_ROLES.includes(actor.role)) return Response.json({ error: { code: "FORBIDDEN", message: "Akses khusus admin." } }, { status: 403 });
  try {
    const input = schema.parse(await request.json());
    if (input.type === "VIP" && input.note && input.note.length < 5) throw new AppError("VALIDATION", "Catatan konfirmasi minimal 5 karakter.");
    const eligibleWhere = input.type === "FREE"
      ? { registrationType: "FREE" as const, status: "PENDING_REVIEW" as const }
      : { registrationType: "VIP" as const, status: "AWAITING_PAYMENT" as const, payments: { some: { purpose: "REGISTRATION" as const, status: "PENDING_VERIFICATION" as const, manualProofFileKey: { not: null }, manualProofUploadedAt: { not: null } } } };
    const rows = await db.registration.findMany({
      where: input.registrationIds ? { AND: [eligibleWhere, { id: { in: input.registrationIds } }] } : eligibleWhere,
      orderBy: { submittedAt: "asc" },
      select: { id: true, payments: { where: { purpose: "REGISTRATION", status: "PENDING_VERIFICATION", manualProofFileKey: { not: null }, manualProofUploadedAt: { not: null } }, orderBy: { createdAt: "desc" }, take: 1, select: { id: true } } },
    });

    if (input.dryRun) return Response.json({ eligible: rows.length, ids: rows.map((r) => r.id) });

    const eligibleIds = new Set(rows.map((r) => r.id));
    const skipped = (input.registrationIds ?? [])
      .filter((id) => !eligibleIds.has(id))
      .map((id) => ({ id, reason: NOT_ELIGIBLE }));

    const result = { confirmed: [] as string[], failed: [] as Array<{ id: string; reason: string }>, skipped };
    for (const row of rows) {
      try {
        if (input.type === "FREE") {
          await reviewFreeRegistration(actor, row.id, { decision: "APPROVE", note: input.note || "Dikonfirmasi massal" }, { approvePendingEvidence: true });
          const payment = row.payments[0];
          if (payment) {
            const paymentResult = await reviewPaymentProof(actor, payment.id, { decision: "APPROVE", note: input.note || "Bukti pembayaran tambahan disetujui pada verifikasi massal." });
            if (paymentResult.status === "ANOMALY") throw new AppError("INVALID_STATE", paymentResult.reason);
          }
        } else {
          const payment = row.payments[0];
          if (!payment) throw new AppError("INVALID_STATE", "Bukti pembayaran tidak lagi menunggu review.");
          await reviewPaymentProof(actor, payment.id, { decision: "APPROVE", note: input.note || "Bukti pembayaran disetujui pada verifikasi massal." });
        }
        result.confirmed.push(row.id);
      } catch (cause) {
        result.failed.push({ id: row.id, reason: cause instanceof AppError ? cause.message : "Status berubah atau gagal diproses; muat ulang untuk memeriksa." });
      }
    }
    return Response.json({ ...result, processed: rows.length, remaining: 0 });
  } catch (error) { return errorResponse(error); }
}
