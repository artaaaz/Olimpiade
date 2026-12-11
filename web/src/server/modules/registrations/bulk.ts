import "server-only";
import { z } from "zod";
import type { Actor } from "@/server/auth/session";
import { db } from "@/server/db";
import { AppError } from "@/server/lib/errors";
import { verifyManually } from "@/server/modules/payments/service";
import { reviewFreeRegistration } from "./service";

/**
 * Admin: "Konfirmasi terpilih / Konfirmasi semua" untuk pendaftar Gratis & VIP sekaligus.
 *  - Gratis menunggu tinjauan  → bukti yang masih menunggu ikut disetujui, lalu Aktif. Bukti yang
 *    ditolak / jumlah file kurang → dilewati (perlu ditinjau satu per satu di halaman Bukti).
 *  - VIP menunggu pembayaran   → verifikasi manual tagihannya (wajib alasan + referensi mutasi,
 *    dipakai untuk semua baris VIP) → lunas → Aktif. Tetap lewat jalur resmi markPaid, tercatat di audit.
 * Diproses satu per satu; yang tidak memenuhi syarat dilewati beserta alasannya (tidak menggagalkan yang lain).
 */
export const bulkConfirmSchema = z.object({
  registrationIds: z.array(z.string().uuid()).min(1).max(500),
  note: z.string().trim().max(500).optional(),
  /** Wajib bila ada VIP di pilihan. */
  vipReason: z.string().trim().min(10, "Alasan verifikasi VIP minimal 10 karakter").optional(),
  bankReference: z.string().trim().min(3, "Isi referensi mutasi").optional(),
});

export type BulkResult = { confirmed: string[]; skipped: { id: string; reason: string }[] };

export async function bulkConfirmRegistrations(actor: Actor, raw: unknown): Promise<BulkResult> {
  const input = bulkConfirmSchema.parse(raw);
  const ids = [...new Set(input.registrationIds)];
  const regs = await db.registration.findMany({
    where: { id: { in: ids } },
    select: {
      id: true,
      registrationType: true,
      status: true,
      payments: {
        // Termasuk yang sudah unggah bukti transfer (PENDING_VERIFICATION / REJECTED).
        where: { purpose: "REGISTRATION", status: { in: ["PENDING_VERIFICATION", "REJECTED", "PENDING", "PROCESSING", "EXPIRED"] } },
        orderBy: { createdAt: "desc" },
        select: { id: true, status: true },
      },
    },
  });
  const hasVip = regs.some((r) => r.registrationType === "VIP" && r.status === "AWAITING_PAYMENT");
  if (hasVip && (!input.vipReason || !input.bankReference)) {
    throw new AppError("VALIDATION", "Ada pendaftar VIP di pilihan: isi alasan verifikasi & referensi mutasi.", {
      vipReason: "Wajib untuk VIP",
    });
  }

  const result: BulkResult = { confirmed: [], skipped: [] };
  const byId = new Map(regs.map((r) => [r.id, r]));
  for (const id of ids) {
    const r = byId.get(id);
    if (!r) {
      result.skipped.push({ id, reason: "Tidak ditemukan" });
      continue;
    }
    try {
      if (r.registrationType === "FREE" && r.status === "PENDING_REVIEW") {
        await reviewFreeRegistration(
          actor,
          id,
          { decision: "APPROVE", note: input.note || "Dikonfirmasi massal" },
          { approvePendingEvidence: true },
        );
      } else if (r.registrationType === "VIP" && r.status === "AWAITING_PAYMENT") {
        // Utamakan tagihan yang buktinya sedang menunggu verifikasi, lalu yang terbaru.
        const pay = r.payments.find((p) => p.status === "PENDING_VERIFICATION") ?? r.payments[0];
        if (!pay) throw new AppError("INVALID_STATE", "Belum ada tagihan VIP");
        const res = await verifyManually(actor, pay.id, { reason: `${input.vipReason} (konfirmasi massal)`, bankReference: input.bankReference });
        if (!res.ok) throw new AppError("INVALID_STATE", res.anomaly);
      } else {
        throw new AppError("INVALID_STATE", `Status ${r.status} tidak perlu dikonfirmasi`);
      }
      result.confirmed.push(id);
    } catch (e) {
      result.skipped.push({ id, reason: e instanceof AppError ? e.message : "Gagal diproses" });
    }
  }
  return result;
}
