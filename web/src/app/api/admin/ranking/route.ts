import { z } from "zod";
import { getCurrentActor, STAFF_ROLES } from "@/server/auth/session";
import { errorResponse } from "@/server/lib/errors";
import { computeRanking, publishRanking } from "@/server/modules/ranking/service";
import { issueCertificates } from "@/server/modules/certificates/service";

const bodySchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("compute"), competitionSubjectId: z.string().uuid() }),
  z.object({ action: z.literal("publish"), rankingRunId: z.string().uuid(), reason: z.string().trim().max(500).optional() }),
  z.object({ action: z.literal("issue"), competitionSubjectId: z.string().uuid() }),
]);

const jsonSafe = (value: unknown) => JSON.parse(JSON.stringify(value, (_key, item) => (typeof item === "bigint" ? item.toString() : item))) as unknown;

/**
 * Aksi ranking & sertifikat untuk staf. Kategori medal selalu dihitung di backend;
 * frontend hanya mengirim perintah. Publikasi memakai prinsip empat mata (lihat service).
 */
export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin || origin !== new URL(request.url).origin) return Response.json({ error: { code: "FORBIDDEN", message: "Origin tidak valid." } }, { status: 403 });
  const actor = await getCurrentActor();
  if (!actor) return Response.json({ error: { code: "UNAUTHENTICATED", message: "Silakan masuk terlebih dahulu." } }, { status: 401 });
  if (!STAFF_ROLES.includes(actor.role)) return Response.json({ error: { code: "FORBIDDEN", message: "Akses khusus admin." } }, { status: 403 });

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: { code: "VALIDATION", message: "Permintaan tidak valid." } }, { status: 422 });

  try {
    const body = parsed.data;
    if (body.action === "compute") {
      const run = await computeRanking(actor, body.competitionSubjectId);
      return Response.json(jsonSafe({ run: { id: run.id, version: run.version, participantCount: run.participantCount, status: run.status } }));
    }
    if (body.action === "publish") {
      const run = await publishRanking(actor, body.rankingRunId, body.reason);
      return Response.json(jsonSafe({ run: { id: run.id, version: run.version, status: run.status } }));
    }
    const result = await issueCertificates(actor, body.competitionSubjectId);
    return Response.json(result);
  } catch (error) {
    return errorResponse(error);
  }
}
