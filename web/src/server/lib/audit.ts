import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import type { Actor } from "@/server/auth/session";
import type { Tx } from "@/server/db";

/** Kunci yang selalu disamarkan sebelum masuk audit log (Database-Specification §5.31). */
const SECRET_KEYS = new Set(["passwordHash", "mfaSecretEncrypted", "isCorrect", "tokenHash", "qrPayload"]);

function redact(value: unknown): Prisma.InputJsonValue | undefined {
  if (value === undefined || value === null) return undefined;
  return JSON.parse(
    JSON.stringify(value, (key, v) => {
      if (SECRET_KEYS.has(key)) return "[disamarkan]";
      if (typeof v === "bigint") return v.toString();
      return v;
    }),
  );
}

export type AuditInput = {
  actor: Actor | null; // null = sistem / webhook
  action: string; // mis. PAYMENT.VERIFY_MANUAL
  entityType: string;
  entityId: string;
  before?: unknown;
  after?: unknown;
  reason?: string;
};

/**
 * Catat aksi ke audit_logs. Panggil di dalam transaksi yang sama dengan
 * perubahan datanya, supaya keduanya sukses/gagal bersamaan.
 */
export async function writeAudit(tx: Tx, input: AuditInput) {
  await tx.auditLog.create({
    data: {
      actorUserId: input.actor?.id,
      actorRole: input.actor?.role ?? "SYSTEM",
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId,
      beforeData: redact(input.before),
      afterData: redact(input.after),
      reason: input.reason,
      ipAddress: input.actor?.ip,
      userAgent: input.actor?.userAgent,
    },
  });
}
