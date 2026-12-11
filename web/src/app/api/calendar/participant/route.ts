import { getCurrentActor } from "@/server/auth/session";
import { db } from "@/server/db";

export async function GET() {
  const actor = await getCurrentActor();
  if (!actor) return Response.json({ error: { code: "UNAUTHENTICATED", message: "Silakan masuk terlebih dahulu." } }, { status: 401 });
  if (actor.role !== "PARTICIPANT") return Response.json({ error: { code: "FORBIDDEN", message: "Endpoint ini khusus peserta." } }, { status: 403 });
  const agendas = await db.calendarAgenda.findMany({
    where: { audience: "PARTICIPANTS", status: { in: ["SCHEDULED", "IN_PROGRESS"] }, endAt: { gte: new Date() } },
    select: { id: true, title: true, category: true, startAt: true, endAt: true, description: true, status: true },
    orderBy: { startAt: "asc" },
    take: 100,
  });
  return Response.json({ agendas });
}
