import { cookies } from "next/headers";
import { db } from "@/server/db";
import { getCurrentActor } from "@/server/auth/session";
import { getSetting } from "@/server/lib/settings";

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin || origin !== new URL(request.url).origin) return Response.json({ error: "Origin tidak valid." }, { status: 403 });
  const actor = await getCurrentActor();
  if (!actor || actor.role !== "PARTICIPANT") return Response.json({ error: "Hanya peserta yang dapat menyetujui kebijakan." }, { status: 403 });
  const sessionId = (await cookies()).get("ac_policy_read")?.value;
  if (!sessionId) return Response.json({ error: "Sesi dokumen tidak ditemukan." }, { status: 403 });
  const documentVersion = await getSetting("privacy.policy_version");
  const now = new Date();

  try {
    await db.$transaction(async (tx) => {
      const result = await tx.policyReadSession.updateMany({
        where: { id: sessionId, userId: actor.id, documentVersion, completedAt: { not: null }, consentedAt: null, consumedAt: null, expiresAt: { gt: now } },
        data: { consentedAt: now },
      });
      if (!result.count) {
        const existing = await tx.policyReadSession.findFirst({ where: { id: sessionId, userId: actor.id, documentVersion, consentedAt: { not: null }, consumedAt: null, expiresAt: { gt: now } }, select: { id: true } });
        if (!existing) throw new Error("POLICY_CONSENT_NOT_READY");
        return;
      }
      await tx.participantProfile.update({ where: { userId: actor.id }, data: { privacyConsentAt: now, privacyPolicyVersion: documentVersion } });
    });
    return Response.json({ consented: true, documentVersion });
  } catch (error) {
    if (error instanceof Error && error.message === "POLICY_CONSENT_NOT_READY") {
      return Response.json({ error: "Gulir buku panduan sampai bagian paling bawah terlebih dahulu." }, { status: 409 });
    }
    console.error("[policy-consent] failed", error);
    return Response.json({ error: "Persetujuan kebijakan belum berhasil disimpan." }, { status: 500 });
  }
}
