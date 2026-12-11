import "server-only";
import { z } from "zod";
import { Prisma, type PaymentStatus, type PaymentVerificationMethod } from "@/generated/prisma/client";
import type { Actor } from "@/server/auth/session";
import { db, type Tx } from "@/server/db";
import { writeAudit } from "@/server/lib/audit";
import { invoiceNumber, paymentReference } from "@/server/lib/codes";
import { AppError, invalidState, notFound } from "@/server/lib/errors";
import { notify } from "@/server/modules/notifications/service";
import { vipAddonPrice } from "@/lib/pricing";
import { isRegistrationOpen } from "@/server/modules/competitions/service";
import { activateRegistration, pricingOf } from "@/server/modules/registrations/service";
import { getProvider } from "./provider";

/**
 * M-07 Pembayaran VIP.
 * ATURAN UTAMA (BRL-PAY-05): status PAID hanya dari
 *   (a) webhook bertanda tangan valid + konfirmasi inquiry ke provider, atau
 *   (b) verifikasi manual staf dengan alasan (tercatat di audit log).
 * Redirect browser / screenshot / klaim peserta tidak pernah mengubah status.
 */

const OPEN: PaymentStatus[] = ["PENDING", "PROCESSING"];

/** Buat (atau pakai ulang) tagihan QRIS untuk pendaftaran VIP. Idempoten per idempotencyKey. */
export async function createPayment(actor: Actor, registrationId: string, idempotencyKey: string) {
  if (!/^[\w-]{8,100}$/.test(idempotencyKey)) throw new AppError("VALIDATION", "Idempotency key tidak valid.");

  const reg = await db.registration.findFirst({
    where: { id: registrationId, userId: actor.id },
    include: { competition: true, user: true },
  });
  if (!reg) throw notFound("Pendaftaran");
  if (reg.registrationType !== "VIP" || reg.status !== "AWAITING_PAYMENT") {
    throw invalidState("Pendaftaran ini tidak sedang menunggu pembayaran.");
  }

  const same = await db.payment.findUnique({ where: { idempotencyKey } });
  if (same) {
    if (same.registrationId !== registrationId) throw new AppError("CONFLICT", "Idempotency key sudah dipakai.");
    return same;
  }
  const now = new Date();
  const open = await db.payment.findFirst({
    where: { registrationId, purpose: "REGISTRATION", status: { in: OPEN }, expiresAt: { gt: now } },
    orderBy: { createdAt: "desc" },
  });
  if (open) return open; // tagihan aktif dipakai ulang, tidak membuat dobel

  const provider = getProvider();
  const expiresAt = new Date(now.getTime() + reg.competition.paymentExpiryMinutes * 60_000);
  const payment = await db.payment.create({
    data: {
      registrationId,
      reference: paymentReference(),
      invoiceNumber: invoiceNumber(),
      provider: provider.code,
      amount: reg.priceAmount,
      expiresAt,
      idempotencyKey,
    },
  });

  return issueCharge(payment, { name: reg.fullNameSnapshot, email: reg.user.email });
}

/** Minta QRIS ke provider untuk tagihan yang baru dibuat. Gagal → tagihan ditandai FAILED. */
async function issueCharge(payment: { id: string; reference: string; amount: bigint; expiresAt: Date; provider: string }, customer: { name: string; email: string }) {
  try {
    const charge = await getProvider(payment.provider).createCharge({
      reference: payment.reference,
      amount: payment.amount,
      expiresAt: payment.expiresAt,
      customerName: customer.name,
      customerEmail: customer.email,
    });
    return await db.payment.update({
      where: { id: payment.id },
      data: { qrPayload: charge.qrPayload, providerTransactionId: charge.providerTransactionId },
    });
  } catch (err) {
    await db.payment.update({ where: { id: payment.id }, data: { status: "FAILED", failureReason: "Gagal membuat QRIS di provider" } });
    throw err instanceof AppError ? err : new AppError("PROVIDER_ERROR", "Gagal membuat tagihan. Coba lagi.");
  }
}

export const subjectAddonSchema = z.object({
  registrationId: z.string().uuid(),
  competitionSubjectIds: z.array(z.string().uuid()).min(1, "Pilih minimal satu mapel tambahan"),
  idempotencyKey: z.string().regex(/^[\w-]{8,100}$/, "Idempotency key tidak valid."),
});

/**
 * Tambah mapel setelah pendaftaran aktif (VIP maupun Gratis). Biaya = selisih harga
 * (lib/pricing → vipAddonPrice): selama masih di dalam kuota "termasuk" (5 mapel) langsung aktif
 * tanpa biaya; di atasnya +Rp10.000/mapel lewat tagihan QRIS dan mapel aktif otomatis saat lunas.
 * Hanya selama pendaftaran event masih dibuka.
 */
export async function requestSubjectAddon(actor: Actor, raw: unknown) {
  const input = subjectAddonSchema.parse(raw);
  const ids = [...new Set(input.competitionSubjectIds)].sort();

  const same = await db.payment.findUnique({ where: { idempotencyKey: input.idempotencyKey } });
  if (same) {
    if (same.registrationId !== input.registrationId) throw new AppError("CONFLICT", "Idempotency key sudah dipakai.");
    return { added: false as const, payment: same };
  }

  const result = await db.$transaction(async (tx) => {
    const reg = await tx.registration.findFirst({
      where: { id: input.registrationId, userId: actor.id },
      include: {
        competition: { include: { subjects: { include: { subject: true } } } },
        subjects: { select: { competitionSubjectId: true } },
        user: { select: { email: true } },
      },
    });
    if (!reg) throw notFound("Pendaftaran");
    const c = reg.competition;
    if (reg.status !== "ACTIVE") throw invalidState("Tambah mapel bisa dilakukan setelah pendaftaranmu aktif.");
    if (!isRegistrationOpen(c)) throw new AppError("WINDOW_CLOSED", "Tambah mapel hanya bisa selama pendaftaran event dibuka.");

    const owned = new Set(reg.subjects.map((s) => s.competitionSubjectId));
    const byId = new Map(c.subjects.map((s) => [s.id, s]));
    for (const id of ids) {
      const cs = byId.get(id);
      if (!cs) throw new AppError("VALIDATION", "Mata pelajaran tidak tersedia di event ini.");
      if (cs.subject.educationLevelId !== reg.educationLevelId) throw new AppError("VALIDATION", `${cs.subject.name} tidak sesuai jenjangmu.`);
      if (owned.has(id)) throw new AppError("CONFLICT", `${cs.subject.name} sudah ada di pendaftaranmu.`);
    }
    if (owned.size + ids.length > c.maxSubjectsVip) {
      throw new AppError("VALIDATION", `Maksimal ${c.maxSubjectsVip} mapel. Kamu sudah punya ${owned.size}.`);
    }

    const amount = BigInt(vipAddonPrice(owned.size, ids.length, pricingOf(c, reg.registrationType)));
    const names = ids.map((id) => byId.get(id)!.subject.name).join(", ");

    // Masih dalam kuota mapel yang termasuk harga VIP → langsung ditambahkan tanpa tagihan.
    if (amount === BigInt(0)) {
      await tx.registrationSubject.createMany({ data: ids.map((competitionSubjectId) => ({ registrationId: reg.id, competitionSubjectId })) });
      await writeAudit(tx, { actor, action: "REGISTRATION.ADD_SUBJECTS", entityType: "registrations", entityId: reg.id, after: { added: ids, amount: 0 } });
      await notify(tx, actor.id, "REGISTRATION_ACTIVE", `Mapel ${names} sudah ditambahkan ke pendaftaranmu.`);
      return { added: true as const, payment: null, reg };
    }

    // Tagihan tambah mapel yang masih terbuka: pilihan sama → pakai ulang, beda → batalkan yang lama.
    const now = new Date();
    const openAddons = await tx.payment.findMany({
      where: { registrationId: reg.id, purpose: "SUBJECT_ADDON", status: { in: OPEN }, expiresAt: { gt: now } },
    });
    const reuse = openAddons.find((p) => [...p.addonSubjectIds].sort().join() === ids.join() && p.amount === amount);
    if (reuse) return { added: false as const, payment: reuse, reg, reused: true };
    if (openAddons.length) {
      await tx.payment.updateMany({
        where: { id: { in: openAddons.map((p) => p.id) }, status: { in: OPEN } },
        data: { status: "CANCELLED", failureReason: "Diganti tagihan tambah mapel yang baru" },
      });
    }

    const payment = await tx.payment.create({
      data: {
        registrationId: reg.id,
        purpose: "SUBJECT_ADDON",
        addonSubjectIds: ids,
        reference: paymentReference(),
        invoiceNumber: invoiceNumber(),
        provider: getProvider().code,
        amount,
        expiresAt: new Date(now.getTime() + c.paymentExpiryMinutes * 60_000),
        idempotencyKey: input.idempotencyKey,
      },
    });
    await writeAudit(tx, { actor, action: "PAYMENT.ADDON_CREATE", entityType: "payments", entityId: payment.id, after: { subjects: ids, amount } });
    return { added: false as const, payment, reg };
  });

  if (!result.payment || ("reused" in result && result.reused)) return { added: result.added, payment: result.payment };
  const payment = await issueCharge(result.payment, { name: result.reg.fullNameSnapshot, email: result.reg.user.email });
  return { added: false as const, payment };
}

/**
 * Tandai lunas + aktifkan pendaftaran (status VIP). Satu-satunya jalan ke PAID.
 * Mengembalikan false bila pembayaran sudah final (dipanggil ulang = aman).
 */
async function markPaid(
  tx: Tx,
  paymentId: string,
  opts: { method: PaymentVerificationMethod; paidAt: Date; verifiedBy?: Actor; proofFileKey?: string; feeAmount?: bigint; reason?: string },
) {
  const p = await tx.payment.findUnique({ where: { id: paymentId }, include: { registration: { include: { competition: true } } } });
  if (!p) throw notFound("Pembayaran");
  if (p.status === "PAID") return false;
  if (p.status === "CANCELLED" || p.status === "FAILED") {
    // Uang masuk untuk tagihan yang sudah ditutup → catat sebagai anomali, jangan diam-diam diaktifkan.
    await tx.payment.update({ where: { id: p.id }, data: { failureReason: `ANOMALI: dana diterima pada tagihan ${p.status}` } });
    return false;
  }

  if (p.purpose === "SUBJECT_ADDON") return markAddonPaid(tx, p, opts);

  const alreadyPaid = await tx.payment.findFirst({ where: { registrationId: p.registrationId, purpose: "REGISTRATION", status: "PAID" } });
  if (alreadyPaid) {
    await tx.payment.update({ where: { id: p.id }, data: { failureReason: "ANOMALI: pembayaran ganda, perlu refund" } });
    return false;
  }

  await tx.payment.update({
    where: { id: p.id },
    data: {
      status: "PAID",
      paidAt: opts.paidAt,
      verificationMethod: opts.method,
      verifiedById: opts.verifiedBy?.id,
      manualProofFileKey: opts.proofFileKey,
      feeAmount: opts.feeAmount,
      failureReason: null,
    },
  });
  const activated = await activateRegistration(tx, p.registrationId, opts.paidAt);
  if (!activated) {
    // Mis. pendaftaran sudah dibatalkan peserta sebelum dana masuk → panitia tindak lanjuti (refund/aktivasi).
    await tx.payment.update({
      where: { id: p.id },
      data: { failureReason: `ANOMALI: dana diterima tapi pendaftaran berstatus ${p.registration.status}` },
    });
  }
  await writeAudit(tx, {
    actor: opts.verifiedBy ?? null,
    action: opts.method === "MANUAL" ? "PAYMENT.VERIFY_MANUAL" : "PAYMENT.PAID",
    entityType: "payments",
    entityId: p.id,
    before: { status: p.status },
    after: { status: "PAID", method: opts.method },
    reason: opts.reason,
  });
  if (activated) await notify(tx, p.registration.userId, "PAYMENT_PAID", `Pembayaran ${p.invoiceNumber} diterima. Kamu resmi peserta VIP ${p.registration.competition.name}.`, { email: true });
  return true;
}

type MarkPaidOpts = Parameters<typeof markPaid>[2];

/** Lunas untuk tagihan tambah mapel → mapel baru ditambahkan ke pendaftaran. */
async function markAddonPaid(
  tx: Tx,
  p: Prisma.PaymentGetPayload<{ include: { registration: { include: { competition: true } } } }>,
  opts: MarkPaidOpts,
) {
  await tx.payment.update({
    where: { id: p.id },
    data: {
      status: "PAID",
      paidAt: opts.paidAt,
      verificationMethod: opts.method,
      verifiedById: opts.verifiedBy?.id,
      manualProofFileKey: opts.proofFileKey,
      feeAmount: opts.feeAmount,
      failureReason: null,
    },
  });

  const reg = p.registration;
  const owned = await tx.registrationSubject.findMany({ where: { registrationId: reg.id }, select: { competitionSubjectId: true } });
  const have = new Set(owned.map((s) => s.competitionSubjectId));
  const toAdd = p.addonSubjectIds.filter((id) => !have.has(id));

  let anomaly: string | null = null;
  if (reg.status !== "ACTIVE") anomaly = `dana diterima tapi pendaftaran berstatus ${reg.status}`;
  else if (toAdd.length === 0) anomaly = "mapel sudah terdaftar semua (pembayaran ganda), perlu refund";
  else if (have.size + toAdd.length > reg.competition.maxSubjectsVip) anomaly = "melebihi batas mapel VIP, perlu ditinjau";

  if (anomaly) {
    await tx.payment.update({ where: { id: p.id }, data: { failureReason: `ANOMALI: ${anomaly}` } });
  } else {
    await tx.registrationSubject.createMany({
      data: toAdd.map((competitionSubjectId) => ({ registrationId: reg.id, competitionSubjectId, addedByPaymentId: p.id })),
      skipDuplicates: true,
    });
    await tx.registration.update({ where: { id: reg.id }, data: { priceAmount: { increment: p.amount } } });
  }

  await writeAudit(tx, {
    actor: opts.verifiedBy ?? null,
    action: opts.method === "MANUAL" ? "PAYMENT.VERIFY_MANUAL" : "PAYMENT.PAID",
    entityType: "payments",
    entityId: p.id,
    before: { status: p.status },
    after: { status: "PAID", method: opts.method, purpose: "SUBJECT_ADDON", added: anomaly ? [] : toAdd },
    reason: opts.reason,
  });
  if (!anomaly) {
    await notify(tx, reg.userId, "PAYMENT_PAID", `Pembayaran ${p.invoiceNumber} diterima. ${toAdd.length} mapel tambahan sudah aktif di ${reg.competition.name}.`, { email: true });
  }
  return true;
}

/** API-PAY-03: terima webhook provider. Selalu simpan log mentah dulu. */
export async function handleWebhook(providerCode: string, headers: Headers, rawBody: string) {
  const provider = getProvider(providerCode);
  let parsed;
  try {
    parsed = await provider.parseWebhook(headers, rawBody);
  } catch {
    parsed = { signatureValid: false } as Awaited<ReturnType<typeof provider.parseWebhook>>;
  }

  let payload: Prisma.InputJsonValue;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    payload = { raw: rawBody.slice(0, 5000) };
  }
  const safeHeaders = { "content-type": headers.get("content-type"), "user-agent": headers.get("user-agent") };

  let log;
  try {
    log = await db.paymentWebhook.create({
      data: { provider: provider.code, providerEventId: parsed.eventId, headers: safeHeaders, payload, signatureValid: parsed.signatureValid },
    });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      return { status: "IGNORED_DUPLICATE" as const };
    }
    throw err;
  }

  const finish = (processingStatus: "PROCESSED" | "INVALID" | "ERROR", paymentId?: string, errorMessage?: string) =>
    db.paymentWebhook.update({ where: { id: log.id }, data: { processingStatus, paymentId, errorMessage, processedAt: new Date() } });

  if (!parsed.signatureValid) {
    await finish("INVALID", undefined, "Signature tidak valid — status tidak diubah");
    return { status: "INVALID" as const };
  }
  const payment = parsed.reference ? await db.payment.findUnique({ where: { reference: parsed.reference } }) : null;
  if (!payment) {
    await finish("ERROR", undefined, "Referensi tidak dikenal");
    return { status: "ERROR" as const };
  }

  if (parsed.status === "PAID") {
    // Konfirmasi kedua: tanya langsung ke provider sebelum menandai lunas.
    const check = await provider.inquiry(payment.reference);
    if (check.status !== "PAID") {
      await finish("ERROR", payment.id, `Inquiry tidak membenarkan status PAID (${check.status})`);
      return { status: "ERROR" as const };
    }
    await db.$transaction((tx) =>
      markPaid(tx, payment.id, { method: "WEBHOOK", paidAt: parsed.paidAt ?? check.paidAt ?? new Date(), feeAmount: parsed.feeAmount }),
    );
  } else if (parsed.status === "PROCESSING") {
    await db.payment.updateMany({ where: { id: payment.id, status: "PENDING" }, data: { status: "PROCESSING" } });
  } else if (parsed.status === "FAILED" || parsed.status === "EXPIRED") {
    await db.payment.updateMany({ where: { id: payment.id, status: { in: OPEN } }, data: { status: parsed.status } });
  }
  await finish("PROCESSED", payment.id);
  return { status: "PROCESSED" as const };
}

/** Job: tagihan lewat batas waktu → EXPIRED (dijalankan berkala). */
export async function expireOverduePayments(now = new Date()) {
  const overdue = await db.payment.findMany({
    where: { status: "PENDING", expiresAt: { lt: now } },
    select: { id: true, invoiceNumber: true, registration: { select: { userId: true } } },
    take: 500,
  });
  for (const p of overdue) {
    await db.$transaction(async (tx) => {
      const res = await tx.payment.updateMany({ where: { id: p.id, status: "PENDING" }, data: { status: "EXPIRED" } });
      if (res.count) {
        await notify(tx, p.registration.userId, "PAYMENT_EXPIRED", `Tagihan ${p.invoiceNumber} kedaluwarsa. Buat tagihan baru dari halaman pendaftaran.`);
      }
    });
  }
  return overdue.length;
}

export const manualVerifySchema = z.object({
  reason: z.string().trim().min(10, "Alasan minimal 10 karakter"),
  bankReference: z.string().trim().min(3, "Isi referensi mutasi"),
  proofFileKey: z.string().optional(),
});

/** UI-ADM-04 Verifikasi manual (cadangan bila gateway gangguan). Wajib alasan & bukti mutasi. */
export async function verifyManually(actor: Actor, paymentId: string, raw: unknown) {
  const input = manualVerifySchema.parse(raw);
  return db.$transaction(async (tx) => {
    const ok = await markPaid(tx, paymentId, {
      method: "MANUAL",
      paidAt: new Date(),
      verifiedBy: actor,
      proofFileKey: input.proofFileKey,
      reason: `${input.reason} · ref mutasi ${input.bankReference}`,
    });
    if (!ok) throw invalidState("Pembayaran ini tidak bisa diverifikasi (sudah final atau ganda).");
    return true;
  });
}

/** Cek ulang status ke provider (tombol "Cek ulang ke gateway"). */
export async function recheckWithProvider(actor: Actor, paymentId: string) {
  const p = await db.payment.findUnique({ where: { id: paymentId } });
  if (!p) throw notFound("Pembayaran");
  if (!OPEN.includes(p.status) && p.status !== "EXPIRED") return { status: p.status, changed: false };
  const check = await getProvider(p.provider).inquiry(p.reference);
  if (check.status === "PAID") {
    const changed = await db.$transaction((tx) => markPaid(tx, p.id, { method: "INQUIRY", paidAt: check.paidAt ?? new Date(), verifiedBy: actor, reason: "Inquiry ulang oleh panitia" }));
    return { status: "PAID" as const, changed };
  }
  return { status: p.status, changed: false };
}

export const paymentListSchema = z.object({
  tab: z.enum(["ALL", "WAITING", "PAID", "ANOMALY", "FAILED", "CANCELLED"]).default("ALL"),
  method: z.enum(["WEBHOOK", "INQUIRY", "MANUAL"]).optional(),
  q: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(200).default(25),
});

/** UI-ADM-04 Tabel pembayaran: Menunggu · Lunas · Anomali · Gagal · Dibatalkan. */
export async function listPaymentsAdmin(raw: unknown) {
  const f = paymentListSchema.parse(raw);
  const byTab: Record<typeof f.tab, Prisma.PaymentWhereInput> = {
    ALL: {},
    WAITING: { status: { in: OPEN } },
    PAID: { status: "PAID" },
    ANOMALY: { failureReason: { startsWith: "ANOMALI" } },
    FAILED: { status: { in: ["FAILED", "EXPIRED"] } },
    CANCELLED: { status: "CANCELLED" },
  };
  const where: Prisma.PaymentWhereInput = {
    ...byTab[f.tab],
    ...(f.method ? { verificationMethod: f.method } : {}),
    ...(f.q
      ? {
          OR: [
            { reference: { contains: f.q, mode: "insensitive" } },
            { invoiceNumber: { contains: f.q, mode: "insensitive" } },
            { registration: { fullNameSnapshot: { contains: f.q, mode: "insensitive" } } },
          ],
        }
      : {}),
  };
  const [total, rows, summary] = await db.$transaction([
    db.payment.count({ where }),
    db.payment.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (f.page - 1) * f.pageSize,
      take: f.pageSize,
      include: { registration: { select: { fullNameSnapshot: true, schoolNameSnapshot: true, user: { select: { email: true } } } } },
    }),
    db.payment.groupBy({ by: ["status"], orderBy: { status: "asc" }, _count: { _all: true }, _sum: { amount: true } }),
  ]);
  return { total, page: f.page, pageSize: f.pageSize, rows, summary };
}

export async function getPaymentDetail(paymentId: string) {
  const p = await db.payment.findUnique({
    where: { id: paymentId },
    include: {
      registration: { include: { user: { select: { email: true } }, competition: { select: { name: true } } } },
      webhooks: { orderBy: { receivedAt: "asc" } },
      verifiedBy: { select: { name: true } },
    },
  });
  if (!p) throw notFound("Pembayaran");
  const audit = await db.auditLog.findMany({ where: { entityType: "payments", entityId: paymentId }, orderBy: { createdAt: "asc" } });
  return { ...p, audit };
}

/** Riwayat pembayaran milik peserta (untuk halaman "Pembayaran saya"). */
export function listMyPayments(userId: string) {
  return db.payment.findMany({
    where: { registration: { userId } },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      invoiceNumber: true,
      purpose: true,
      addonSubjectIds: true,
      amount: true,
      status: true,
      expiresAt: true,
      paidAt: true,
      qrPayload: true,
      createdAt: true,
      registration: { select: { id: true, competition: { select: { name: true } } } },
    },
  });
}
