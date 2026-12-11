import { getCurrentActor } from "@/server/auth/session";
import { db } from "@/server/db";

const VIP_EARLY_LIMIT = 300;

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
    quota: VIP_EARLY_LIMIT,
    remaining: Math.max(0, VIP_EARLY_LIMIT - activeVipAccounts.length),
    benefit,
    registrations,
  });
}
