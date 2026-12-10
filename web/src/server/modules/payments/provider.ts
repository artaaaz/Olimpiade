import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { env } from "@/lib/env";
import { AppError } from "@/server/lib/errors";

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
};

export interface PaymentProvider {
  readonly code: string;
  createCharge(input: { reference: string; amount: bigint; expiresAt: Date; customerName: string; customerEmail: string }): Promise<ChargeResult>;
  /** Verifikasi tanda tangan + baca isi notifikasi. Jangan percaya isi bila signatureValid = false. */
  parseWebhook(headers: Headers, rawBody: string): Promise<WebhookResult>;
  /** Tanya status langsung ke provider (konfirmasi kedua sebelum menandai PAID). */
  inquiry(reference: string): Promise<{ status: ProviderStatus | "PENDING"; paidAt?: Date }>;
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
  async inquiry() {
    // Simulasi: provider membenarkan status dari webhook yang sudah lolos signature.
    return { status: "PAID", paidAt: new Date() };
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
  return notImplemented(selected);
}

/** Dipakai skrip uji untuk menandatangani webhook simulasi. */
export const signMockWebhook = hmac;
