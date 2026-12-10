import { NextRequest } from "next/server";
import { z } from "zod";
import { getCurrentActor, STAFF_ROLES } from "@/server/auth/session";
import { db } from "@/server/db";
import { errorResponse } from "@/server/lib/errors";

const querySchema = z.object({
  status: z.enum(["SUBMITTED", "APPROVED", "REJECTED"]).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});

export async function GET(request: NextRequest) {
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

  try {
    const filters = querySchema.parse(Object.fromEntries(request.nextUrl.searchParams.entries()));
    const where = filters.status ? { status: filters.status } : {};
    const [total, evidences] = await db.$transaction([
      db.registrationRequirementSubmission.count({ where }),
      db.registrationRequirementSubmission.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (filters.page - 1) * filters.pageSize,
        take: filters.pageSize,
        include: {
          freeRequirement: true,
          registration: {
            select: {
              id: true,
              status: true,
              registrationType: true,
              fullNameSnapshot: true,
              competition: { select: { id: true, name: true } },
              user: { select: { id: true, email: true } },
            },
          },
        },
      }),
    ]);
    return Response.json({ total, page: filters.page, pageSize: filters.pageSize, evidences });
  } catch (error) {
    return errorResponse(error);
  }
}
