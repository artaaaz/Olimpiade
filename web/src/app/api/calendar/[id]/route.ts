import { z } from "zod";
import { getCurrentActor, STAFF_ROLES } from "@/server/auth/session";
import { db } from "@/server/db";
import { errorResponse } from "@/server/lib/errors";
import { writeAudit } from "@/server/lib/audit";
import { AppError } from "@/server/lib/errors";
import { isValidAgendaRange } from "@/server/modules/calendar/policies";

const inputSchema = z.object({
  title: z.string().trim().min(3).max(180),
  category: z.enum(["REGISTRATION_OPENING", "REGISTRATION_CLOSING", "PAYMENT_PERIOD", "SUBJECT_SELECTION", "PARTICIPANT_ANNOUNCEMENT", "COMPETITION_EXAM", "RESULT_ANNOUNCEMENT", "CERTIFICATE_DISTRIBUTION", "OTHER"]),
  startAt: z.iso.datetime({ offset: true }),
  endAt: z.iso.datetime({ offset: true }),
  description: z.string().trim().max(3000).optional().nullable(),
  status: z.enum(["SCHEDULED", "IN_PROGRESS", "COMPLETED", "CANCELLED"]),
  audience: z.enum(["INTERNAL", "PARTICIPANTS"]),
  note: z.string().trim().max(1000).optional().nullable(),
});

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const actor = await getCurrentActor();
  if (!actor) return Response.json({ error: { code: "UNAUTHENTICATED", message: "Silakan masuk terlebih dahulu." } }, { status: 401 });
  if (!STAFF_ROLES.includes(actor.role)) return Response.json({ error: { code: "FORBIDDEN", message: "Akses khusus admin." } }, { status: 403 });
  try {
    const { id } = await context.params;
    const input = inputSchema.parse(await request.json());
    const startAt = new Date(input.startAt); const endAt = new Date(input.endAt);
    if (!isValidAgendaRange(startAt, endAt)) return Response.json({ error: { code: "VALIDATION", message: "Tanggal atau waktu agenda tidak valid." } }, { status: 422 });
    const result = await db.$transaction(async (tx) => {
      const before = await tx.calendarAgenda.findUnique({ where: { id } });
      if (!before) return null;
      const lockKey = `${input.category}:${input.title.toLowerCase()}:${startAt.toISOString()}:${endAt.toISOString()}`;
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${lockKey}, 568121))`;
      const duplicate = await tx.calendarAgenda.findFirst({ where: { id: { not: id }, title: { equals: input.title, mode: "insensitive" }, category: input.category, startAt, endAt, status: { not: "CANCELLED" } }, select: { id: true } });
      if (duplicate) throw new AppError("CONFLICT", "Agenda serupa pada waktu tersebut sudah ada.");
      const agenda = await tx.calendarAgenda.update({ where: { id }, data: { ...input, startAt, endAt, timezone: "Asia/Jakarta", updatedById: actor.id } });
      await writeAudit(tx, { actor, action: "CALENDAR.UPDATE", entityType: "calendar_agendas", entityId: id, before, after: agenda });
      return agenda;
    });
    if (!result) return Response.json({ error: { code: "NOT_FOUND", message: "Agenda tidak ditemukan." } }, { status: 404 });
    return Response.json({ agenda: result });
  } catch (error) { return errorResponse(error); }
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  const actor = await getCurrentActor();
  if (!actor) return Response.json({ error: { code: "UNAUTHENTICATED", message: "Silakan masuk terlebih dahulu." } }, { status: 401 });
  if (!STAFF_ROLES.includes(actor.role)) return Response.json({ error: { code: "FORBIDDEN", message: "Akses khusus admin." } }, { status: 403 });
  try {
    const { id } = await context.params;
    const deleted = await db.$transaction(async (tx) => {
      const before = await tx.calendarAgenda.findUnique({ where: { id } });
      if (!before) return false;
      await tx.calendarAgenda.delete({ where: { id } });
      await writeAudit(tx, { actor, action: "CALENDAR.DELETE", entityType: "calendar_agendas", entityId: id, before });
      return true;
    });
    return deleted ? Response.json({ deleted: true }) : Response.json({ error: { code: "NOT_FOUND", message: "Agenda tidak ditemukan." } }, { status: 404 });
  } catch (error) { return errorResponse(error); }
}
