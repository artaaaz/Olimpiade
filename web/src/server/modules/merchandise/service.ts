import "server-only";
import { z } from "zod";
import type { Actor } from "@/server/auth/session";
import { db } from "@/server/db";
import { writeAudit } from "@/server/lib/audit";
import { slugify } from "@/server/lib/codes";

/** M-14 Katalog merchandise. Pembayaran & pesanan terjadi di Orderonline.id (DEC-20). */

/** Domain checkout yang diizinkan (DV-14). */
const CHECKOUT_DOMAINS = ["orderonline.id"];

export const productSchema = z.object({
  name: z.string().trim().min(3).max(150),
  description: z.string().trim().max(5000).optional(),
  displayPrice: z.coerce.bigint().min(BigInt(0)),
  imageFileKeys: z.array(z.string()).max(10).default([]),
  checkoutUrl: z
    .string()
    .url()
    .refine((u) => {
      const url = new URL(u);
      return url.protocol === "https:" && CHECKOUT_DOMAINS.some((d) => url.hostname === d || url.hostname.endsWith(`.${d}`));
    }, "Tautan checkout harus HTTPS dari Orderonline.id"),
  isFeaturedUpsell: z.boolean().default(false),
  status: z.enum(["DRAFT", "ACTIVE", "INACTIVE"]).default("DRAFT"),
  sortOrder: z.number().int().min(0).default(0),
});

export function listActiveProducts() {
  return db.merchandiseProduct.findMany({ where: { status: "ACTIVE", deletedAt: null }, orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }] });
}

export function listProductsAdmin() {
  return db.merchandiseProduct.findMany({ where: { deletedAt: null }, orderBy: { sortOrder: "asc" } });
}

export async function saveProduct(actor: Actor, raw: unknown, id?: string) {
  const data = productSchema.parse(raw);
  return db.$transaction(async (tx) => {
    const before = id ? await tx.merchandiseProduct.findUnique({ where: { id } }) : null;
    const row = id
      ? await tx.merchandiseProduct.update({ where: { id }, data: { ...data, updatedById: actor.id } })
      : await tx.merchandiseProduct.create({ data: { ...data, slug: slugify(data.name), createdById: actor.id, updatedById: actor.id } });
    await writeAudit(tx, { actor, action: id ? "MERCH.UPDATE" : "MERCH.CREATE", entityType: "merchandise_products", entityId: row.id, before, after: row });
    return row;
  });
}

/** Klik "Beli" → hitung klik lalu arahkan ke Orderonline.id. */
export async function trackClick(id: string) {
  const p = await db.merchandiseProduct.update({ where: { id }, data: { clickCount: { increment: 1 } }, select: { checkoutUrl: true } });
  return p.checkoutUrl;
}
