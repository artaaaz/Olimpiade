import { createHash, timingSafeEqual } from "node:crypto";

export type MidtransStatus = "PROCESSING" | "PAID" | "FAILED" | "EXPIRED" | "PENDING";

export function midtransSignature(orderId: string, statusCode: string, grossAmount: string, serverKey: string) {
  return createHash("sha512").update(`${orderId}${statusCode}${grossAmount}${serverKey}`).digest("hex");
}

export function verifyMidtransSignature(supplied: string, orderId: string, statusCode: string, grossAmount: string, serverKey: string) {
  const normalized = supplied.toLowerCase();
  if (!/^[a-f0-9]{128}$/.test(normalized)) return false;
  const actual = Buffer.from(normalized, "hex");
  const expected = Buffer.from(midtransSignature(orderId, statusCode, grossAmount, serverKey), "hex");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export function normalizeMidtransStatus(value: unknown): MidtransStatus {
  if (value === "settlement" || value === "capture") return "PAID";
  if (value === "expire") return "EXPIRED";
  if (value === "deny" || value === "cancel" || value === "failure") return "FAILED";
  if (value === "pending") return "PENDING";
  return "PROCESSING";
}

export function parseMidtransAmount(value: unknown) {
  if (typeof value !== "string" && typeof value !== "number") return undefined;
  const numeric = Number(value);
  return Number.isSafeInteger(numeric) && numeric >= 0 ? BigInt(numeric) : undefined;
}
