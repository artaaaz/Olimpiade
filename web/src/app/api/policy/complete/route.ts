import { cookies } from "next/headers";
import { db } from "@/server/db";
import { getSetting } from "@/server/lib/settings";
import { getCurrentActor } from "@/server/auth/session";

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin || origin !== new URL(request.url).origin) return Response.json({ error: "Origin tidak valid." }, { status: 403 });
  const actor = await getCurrentActor();
  if (!actor || actor.role !== "PARTICIPANT") return Response.json({ error: "Hanya peserta yang dapat menyelesaikan dokumen." }, { status: 403 });

  const sessionId = (await cookies()).get("ac_policy_read")?.value;
  if (!sessionId) return Response.json({ error: "Sesi dokumen tidak ditemukan." }, { status: 403 });
  const documentVersion = await getSetting("privacy.policy_version");
  const result = await db.policyReadSession.updateMany({
    where: { id: sessionId, userId: actor.id, documentVersion, completedAt: null, consentedAt: null, consumedAt: null, expiresAt: { gt: new Date() } },
    data: { completedAt: new Date() },
  });
  if (!result.count) {
    const completed = await db.policyReadSession.findFirst({
      where: { id: sessionId, userId: actor.id, documentVersion, completedAt: { not: null }, consumedAt: null, expiresAt: { gt: new Date() } },
      select: { id: true },
    });
    if (!completed) return Response.json({ error: "Sesi dokumen tidak valid atau sudah kedaluwarsa." }, { status: 403 });
  }
  return Response.json({ completed: true, documentVersion });
}
