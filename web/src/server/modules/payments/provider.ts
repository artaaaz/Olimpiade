import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { env } from "@/lib/env";
import { AppError } from "@/server/lib/errors";
import { db } from "@/server/db";
import { normalizeMidtransStatus, parseMidtransAmount, verifyMidtransSignature } from "./midtrans-policy";

/**
 * Adapter payment gateway. Provider asli (Midtrans / Xendit / DANA) cukup
 * mengimplementasikan interface ini — logika bisnis di service.ts tidak berubah.
 * Pilihan provider menunggu DEC-06.
 */

export type ProviderStatus = "PROCESSING" | "PAID" | "FAILED" | "EXPIRED";

export type ChargeResult = {
  qrPayload: string;
  providerTransactionId?: string;
};

export type WebhookResult = {
  signatureValid: boolean;
  eventId?: string;
  reference?: string;
  status?: ProviderStatus;
  paidAt?: Date;
  providerTransactionId?: string;
  feeAmount?: bigint;
  amount?: bigint;
};

export interface PaymentProvider {
  readonly code: string;
  createCharge(input: { reference: string; amount: bigint; expiresAt: Date; customerName: string; customerEmail: string }): Promise<ChargeResult>;
  /** Verifikasi tanda tangan + baca isi notifikasi. Jangan percaya isi bila signatureValid = false. */
  parseWebhook(headers: Headers, rawBody: string): Promise<WebhookResult>;
  /** Tanya status langsung ke provider (konfirmasi kedua sebelum menandai PAID). */
  inquiry(reference: string, expectedAmount?: bigint): Promise<{ status: ProviderStatus | "PENDING"; paidAt?: Date; amount?: bigint }>;
}

function hmac(body: string) {
  if (!env.PAYMENT_WEBHOOK_SECRET) throw new AppError("PROVIDER_ERROR", "PAYMENT_WEBHOOK_SECRET belum diatur.");
  return createHmac("sha256", env.PAYMENT_WEBHOOK_SECRET).update(body).digest("hex");
}

function safeEqualHex(a: string, b: string) {
  const ab = Buffer.from(a, "hex");
  const bb = Buffer.from(b, "hex");
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

/**
 * Provider simulasi untuk pengembangan lokal. Webhook ditandatangani HMAC-SHA256
 * (header `x-signature`) dengan PAYMENT_WEBHOOK_SECRET.
 * Body: { "event_id", "reference", "status": "PAID"|"FAILED"|"EXPIRED", "paid_at" }
 */
const mockProvider: PaymentProvider = {
  code: "MOCK",
  async createCharge({ reference, amount }) {
    return { qrPayload: `MOCKQRIS|${reference}|${amount}`, providerTransactionId: `mock_${reference}` };
  },
  async parseWebhook(headers, rawBody) {
    const signature = headers.get("x-signature") ?? "";
    let valid = false;
    try {
      valid = /^[0-9a-f]{64}$/.test(signature) && safeEqualHex(signature, hmac(rawBody));
    } catch {
      valid = false;
    }
    const body = JSON.parse(rawBody) as { event_id?: string; reference?: string; status?: ProviderStatus; paid_at?: string };
    return {
      signatureValid: valid,
      eventId: body.event_id,
      reference: body.reference,
      status: body.status,
      paidAt: body.paid_at ? new Date(body.paid_at) : undefined,
      providerTransactionId: body.reference ? `mock_${body.reference}` : undefined,
    };
  },
  async inquiry(reference) {
    // Simulasi: provider hanya membenarkan PAID bila sudah ada webhook PAID bertanda tangan sah
    // untuk referensi ini (tombol "cek status" tidak boleh melunasi tagihan yang belum dibayar).
    const paid = await db.paymentWebhook.findFirst({
      where: {
        provider: "MOCK",
        signatureValid: true,
        AND: [{ payload: { path: ["reference"], equals: reference } }, { payload: { path: ["status"], equals: "PAID" } }],
      },
      select: { receivedAt: true },
    });
    return paid ? { status: "PAID" as const, paidAt: paid.receivedAt } : { status: "PENDING" as const };
  },
};

function midtransServerKey() {
  if (!env.PAYMENT_SERVER_KEY) throw new AppError("PROVIDER_ERROR", "PAYMENT_SERVER_KEY belum diatur untuk Midtrans.");
  return env.PAYMENT_SERVER_KEY;
}

function midtransBaseUrl() {
  return midtransServerKey().startsWith("SB-") ? "https://api.sandbox.midtrans.com" : "https://api.midtrans.com";
}

function midtransAuth() { return `Basic ${Buffer.from(`${midtransServerKey()}:`).toString("base64")}`; }

async function midtransRequest(path: string, init?: RequestInit) {
  const response = await fetch(`${midtransBaseUrl()}${path}`, {
    ...init,
    headers: { Authorization: midtransAuth(), Accept: "application/json", "Content-Type": "application/json", ...init?.headers },
    cache: "no-store",
  });
  const body = await response.json().catch(() => null) as Record<string, unknown> | null;
  if (!response.ok || !body) throw new AppError("PROVIDER_ERROR", "Midtrans tidak dapat memproses transaksi saat ini.");
  return body;
}

const midtransProvider: PaymentProvider = {
  code: "MIDTRANS",
  async createCharge(input) {
    const names = input.customerName.trim().split(/\s+/);
    const body = await midtransRequest("/v2/charge", {
      method: "POST",
      body: JSON.stringify({
        payment_type: "qris",
        transaction_details: { order_id: input.reference, gross_amount: Number(input.amount) },
        customer_details: { first_name: names[0] ?? "Peserta", last_name: names.slice(1).join(" "), email: input.customerEmail },
        qris: { acquirer: "gopay" },
        custom_expiry: { expiry_duration: Math.max(1, Math.floor((input.expiresAt.getTime() - Date.now()) / 60_000)), unit: "minute" },
      }),
    });
    const actions = Array.isArray(body.actions) ? body.actions as Array<{ name?: string; url?: string }> : [];
    const qrPayload = actions.find((action) => action.name === "generate-qr-code")?.url;
    if (typeof qrPayload !== "string" || !qrPayload.startsWith("https://")) throw new AppError("PROVIDER_ERROR", "Midtrans tidak mengembalikan gambar QRIS.");
    return { qrPayload, providerTransactionId: typeof body.transaction_id === "string" ? body.transaction_id : undefined };
  },
  async parseWebhook(_headers, rawBody) {
    const body = JSON.parse(rawBody) as Record<string, unknown>;
    const key = midtransServerKey();
    const supplied = typeof body.signature_key === "string" ? body.signature_key.toLowerCase() : "";
    const signatureValid = verifyMidtransSignature(supplied, String(body.order_id ?? ""), String(body.status_code ?? ""), String(body.gross_amount ?? ""), key);
    const transactionStatus = body.transaction_status;
    const normalizedStatus = normalizeMidtransStatus(transactionStatus);
    return {
      signatureValid,
      eventId: typeof body.transaction_id === "string" ? `${body.transaction_id}:${String(transactionStatus ?? "")}:${String(body.settlement_time ?? body.transaction_time ?? "")}` : undefined,
      reference: typeof body.order_id === "string" ? body.order_id : undefined,
      status: normalizedStatus === "PENDING" ? "PROCESSING" : normalizedStatus,
      paidAt: typeof body.settlement_time === "string" ? new Date(body.settlement_time.replace(" ", "T") + "+07:00") : undefined,
      providerTransactionId: typeof body.transaction_id === "string" ? body.transaction_id : undefined,
      amount: parseMidtransAmount(body.gross_amount),
    };
  },
  async inquiry(reference) {
    const body = await midtransRequest(`/v2/${encodeURIComponent(reference)}/status`, { method: "GET" });
    const amount = parseMidtransAmount(body.gross_amount);
    return { status: normalizeMidtransStatus(body.transaction_status), paidAt: typeof body.settlement_time === "string" ? new Date(body.settlement_time.replace(" ", "T") + "+07:00") : undefined, amount };
  },
};

const notImplemented = (code: string): PaymentProvider => ({
  code,
  createCharge: () => Promise.reject(new AppError("PROVIDER_ERROR", `Adapter ${code} belum dibuat (menunggu DEC-06).`)),
  parseWebhook: () => Promise.reject(new AppError("PROVIDER_ERROR", `Adapter ${code} belum dibuat.`)),
  inquiry: () => Promise.reject(new AppError("PROVIDER_ERROR", `Adapter ${code} belum dibuat.`)),
});

export function getProvider(code?: string): PaymentProvider {
  const selected = code ?? env.PAYMENT_PROVIDER ?? (env.NODE_ENV === "production" ? undefined : "MOCK");
  if (!selected) {
    throw new AppError("PROVIDER_ERROR", "PAYMENT_PROVIDER belum dikonfigurasi; operasi pembayaran dinonaktifkan.");
  }
  if (selected === "MOCK") return mockProvider;
  if (selected === "MIDTRANS") return midtransProvider;
  return notImplemented(selected);
}

/** Dipakai skrip uji untuk menandatangani webhook simulasi. */
export const signMockWebhook = hmac;
