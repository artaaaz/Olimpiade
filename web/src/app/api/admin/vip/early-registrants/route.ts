import { NextRequest } from "next/server";
import { z } from "zod";
import { getCurrentActor, STAFF_ROLES } from "@/server/auth/session";
import { db } from "@/server/db";

import { getSetting } from "@/server/lib/settings";
import { VIP_EARLY_BENEFIT_LIMIT } from "@/server/modules/registrations/policies";

/** Kuota & sisa dihitung dari alokasi benefit yang sebenarnya (setting admin, maks. 300). */
async function earlyQuota() {
  const configured = Number(await getSetting("vip.early_benefit_limit"));
  const quota = Math.min(Number.isInteger(configured) && configured > 0 ? configured : VIP_EARLY_BENEFIT_LIMIT, VIP_EARLY_BENEFIT_LIMIT);
  const granted = await db.vipEarlyBenefit.count({ where: { eligible: true } });
  return { quota, remaining: Math.max(0, quota - granted) };
}

const querySchema = z.object({
  eligible: z.enum(["true", "false"]).default("true"),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
  q: z.string().trim().max(100).optional(),
});

export async function GET(request: NextRequest) {
  const actor = await getCurrentActor();
  if (!actor) {
    return Response.json(
      { error: { code: "UNAUTHENTICATED", message: "Silakan masuk terlebih dahulu." } },
      { status: 401 },
    );
  }
  if (!STAFF_ROLES.includes(actor.role)) {
    return Response.json(
      { error: { code: "FORBIDDEN", message: "Akses khusus admin." } },
      { status: 403 },
    );
  }

  try {
  const filters = querySchema.parse(Object.fromEntries(request.nextUrl.searchParams.entries()));
  const [activeVipAccounts, total, rows, competitions] = await Promise.all([
    db.registration.groupBy({
      by: ["userId"],
      where: { registrationType: "VIP", status: "ACTIVE" },
    }),
    db.vipEarlyBenefit.count({
      where: {
        eligible: filters.eligible === "true",
        ...(filters.q ? { user: { OR: [
          { name: { contains: filters.q, mode: "insensitive" } },
          { email: { contains: filters.q, mode: "insensitive" } },
        ] } } : {}),
      },
    }),
    db.vipEarlyBenefit.findMany({
      where: {
        eligible: filters.eligible === "true",
        ...(filters.q ? { user: { OR: [
          { name: { contains: filters.q, mode: "insensitive" } },
          { email: { contains: filters.q, mode: "insensitive" } },
        ] } } : {}),
      },
      orderBy: { ordinal: "asc" },
      include: {
        user: { select: { id: true, name: true, email: true } },
        registration: {
          select: {
            id: true,
            activatedAt: true,
            competition: { select: { id: true, name: true } },
          },
        },
      },
      skip: (filters.page - 1) * filters.pageSize,
      take: filters.pageSize,
    }),
    db.competition.findMany({
      where: { vipRegistrationEnabled: true },
      orderBy: [{ status: "asc" }, { name: "asc" }],
      select: { id: true, name: true, vipMaterialFileKey: true },
    }),
  ]);

  return Response.json({
    totalVip: activeVipAccounts.length,
    ...(await earlyQuota()),
    eligible: filters.eligible === "true",
    total,
    page: filters.page,
    pageSize: filters.pageSize,
    rows,
    competitions,
  });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return Response.json({ error: { code: "VALIDATION", message: "Filter VIP tidak valid." } }, { status: 422 });
    }
    return Response.json({ error: { code: "INTERNAL", message: "Gagal memuat daftar benefit VIP." } }, { status: 500 });
  }
}
