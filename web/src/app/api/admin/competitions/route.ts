import { getCurrentActor, STAFF_ROLES } from "@/server/auth/session";
import { db } from "@/server/db";
import { errorResponse } from "@/server/lib/errors";
import { saveCompetition } from "@/server/modules/competitions/service";
import { FREE_EVIDENCE_RULES } from "@/server/modules/registrations/policies";

const jsonSafe = <T,>(value: T) => JSON.parse(JSON.stringify(value, (_key, item) => typeof item === "bigint" ? item.toString() : item)) as T;

const FREE_COPY = [
  "Ikuti akun Instagram resmi penyelenggara, tulis username, lalu unggah screenshot bukti follow.",
  "Buka tautan Twibbon event, gunakan pada foto, lalu unggah hasilnya.",
  "Komentari postingan resmi dan tag minimal lima teman. Unggah screenshot komentar.",
  "Bagikan poster event ke Instagram Story dan unggah screenshot Story.",
  "Bagikan poster ke tiga grup dan unggah bukti masing-masing grup.",
];

export async function GET() {
  const actor = await getCurrentActor();
  if (!actor) return Response.json({ error: { code: "UNAUTHENTICATED", message: "Silakan masuk terlebih dahulu." } }, { status: 401 });
  if (!STAFF_ROLES.includes(actor.role)) return Response.json({ error: { code: "FORBIDDEN", message: "Akses khusus admin." } }, { status: 403 });
  try {
    const competitions = await db.competition.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        _count: { select: { registrations: true } },
        subjects: { include: { subject: { include: { educationLevel: true } } }, orderBy: { windowStartAt: "asc" } },
        freeRequirements: { where: { isActive: true, isRequired: true }, orderBy: { sortOrder: "asc" } },
      },
    });
    return Response.json(jsonSafe({ competitions }));
  } catch (error) { return errorResponse(error); }
}

export async function POST(request: Request) {
  const actor = await getCurrentActor();
  if (!actor) return Response.json({ error: { code: "UNAUTHENTICATED", message: "Silakan masuk terlebih dahulu." } }, { status: 401 });
  if (!STAFF_ROLES.includes(actor.role)) return Response.json({ error: { code: "FORBIDDEN", message: "Akses khusus admin." } }, { status: 403 });
  try {
    const competition = await saveCompetition(actor, await request.json(), undefined, async (tx, competitionId) => {
      await tx.freeRequirement.createMany({
        data: FREE_EVIDENCE_RULES.map((rule, index) => ({
          competitionId,
          title: rule.title,
          description: FREE_COPY[index],
          inputType: "FILE_UPLOAD",
          minFiles: rule.minFiles,
          isRequired: true,
          sortOrder: index + 1,
          isActive: true,
        })),
      });
    });
    return Response.json(jsonSafe({ competition }), { status: 201 });
  } catch (error) { return errorResponse(error); }
}
