import { getCurrentActor, STAFF_ROLES } from "@/server/auth/session";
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
  if (!STAFF_ROLES.includes(actor.role)) {
    return Response.json(
      { error: { code: "FORBIDDEN", message: "Akses khusus admin." } },
      { status: 403 },
    );
  }

  const [totalVip, eligible] = await Promise.all([
    db.registration.count({ where: { registrationType: "VIP", status: "ACTIVE" } }),
    db.vipEarlyBenefit.findMany({
      where: { eligible: true },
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
      take: VIP_EARLY_LIMIT,
    }),
  ]);

  return Response.json({
    totalVip,
    quota: VIP_EARLY_LIMIT,
    remaining: Math.max(0, VIP_EARLY_LIMIT - totalVip),
    eligible,
  });
}
