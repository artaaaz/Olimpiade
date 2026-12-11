import { getCurrentActor } from "@/server/auth/session";
import { db } from "@/server/db";
import { isCurrentFreeEvidenceConfiguration } from "@/server/modules/registrations/policies";

export async function GET() {
  const actor = await getCurrentActor();
  if (!actor) return Response.json({ error: "Silakan masuk terlebih dahulu." }, { status: 401 });
  if (actor.role !== "PARTICIPANT") return Response.json({ error: "Khusus akun peserta." }, { status: 403 });

  const now = new Date();
  const competition = await db.competition.findFirst({
    where: {
      status: "PUBLISHED",
      freeRegistrationEnabled: true,
      registrationOpenAt: { lte: now },
      registrationCloseAt: { gt: now },
    },
    orderBy: { registrationOpenAt: "asc" },
    include: {
      freeRequirements: {
        where: { isActive: true, isRequired: true, inputType: "FILE_UPLOAD" },
        orderBy: { sortOrder: "asc" },
        select: { id: true, title: true, description: true, minFiles: true, sortOrder: true },
      },
      subjects: {
        where: { status: "SCHEDULED" },
        orderBy: { windowStartAt: "asc" },
        select: {
          id: true,
          subject: { select: { name: true, educationLevelId: true } },
        },
      },
    },
  });
  if (!competition) return Response.json({ config: null });

  if (!isCurrentFreeEvidenceConfiguration(competition.freeRequirements)) {
    return Response.json({ config: null, error: "Persyaratan event belum dikonfigurasi sesuai aturan terbaru. Hubungi Admin." }, { status: 409 });
  }

  const profile = await db.participantProfile.findUnique({ where: { userId: actor.id }, select: { educationLevelId: true } });
  const existing = await db.registration.findFirst({
    where: { userId: actor.id, competitionId: competition.id, status: { not: "CANCELLED" } },
    select: {
      id: true,
      status: true,
      registrationType: true,
      submissions: { select: { freeRequirementId: true, status: true, reviewNote: true } },
    },
  });
  return Response.json({
    config: {
      competition: { id: competition.id, name: competition.name },
      requirements: competition.freeRequirements,
      existingRegistration: existing,
      subjects: competition.subjects
        .filter((subject) => subject.subject.educationLevelId === profile?.educationLevelId)
        .map(({ id, subject }) => ({ id, name: subject.name })),
    },
  });
}
