import { getCurrentActor, STAFF_ROLES } from "@/server/auth/session";
import { db } from "@/server/db";
import { errorResponse } from "@/server/lib/errors";

export async function GET() {
  const actor = await getCurrentActor();
  if (!actor) return Response.json({ error: { code: "UNAUTHENTICATED", message: "Silakan masuk terlebih dahulu." } }, { status: 401 });
  if (!STAFF_ROLES.includes(actor.role)) return Response.json({ error: { code: "FORBIDDEN", message: "Akses khusus admin." } }, { status: 403 });

  try {
    const subjects = await db.subject.findMany({
      where: { isActive: true, educationLevel: { isActive: true } },
      select: { id: true, code: true, name: true, description: true, educationLevel: { select: { code: true, name: true } } },
      orderBy: [{ educationLevel: { sortOrder: "asc" } }, { sortOrder: "asc" }, { name: "asc" }],
    });
    return Response.json({ subjects });
  } catch (error) {
    return errorResponse(error);
  }
}
