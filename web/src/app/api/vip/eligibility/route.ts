import { getCurrentActor } from "@/server/auth/session";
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

export async function GET() {
  const actor = await getCurrentActor();
  if (!actor) {
    return Response.json(
      { error: { code: "UNAUTHENTICATED", message: "Silakan masuk terlebih dahulu." } },
      { status: 401 },
    );
  }
  if (actor.role !== "PARTICIPANT") {
    return Response.json(
      { error: { code: "FORBIDDEN", message: "Endpoint ini khusus peserta." } },
      { status: 403 },
    );
  }

  const [activeVipAccounts, registrations, benefit] = await Promise.all([
    db.registration.groupBy({
      by: ["userId"],
      where: { registrationType: "VIP", status: "ACTIVE" },
    }),
    db.registration.findMany({
      where: { userId: actor.id, registrationType: "VIP" },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        status: true,
        activatedAt: true,
        competition: { select: { id: true, name: true } },
        vipEarlyBenefit: {
          select: { ordinal: true, eligible: true, benefitType: true, accessStatus: true, grantedAt: true },
        },
      },
    }),
    db.vipEarlyBenefit.findFirst({
      where: { userId: actor.id },
      orderBy: { ordinal: "asc" },
      select: { ordinal: true, eligible: true, benefitType: true, accessStatus: true, grantedAt: true },
    }),
  ]);

  return Response.json({
    totalVip: activeVipAccounts.length,
    ...(await earlyQuota()),
    benefit,
    registrations,
  });
}
