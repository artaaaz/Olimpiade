import { NextRequest } from "next/server";
import { getCurrentActor, STAFF_ROLES } from "@/server/auth/session";
import { errorResponse } from "@/server/lib/errors";
import { listPaymentsAdmin } from "@/server/modules/payments/service";

const jsonSafe = (value: unknown) => JSON.parse(JSON.stringify(value, (_key, item) => typeof item === "bigint" ? item.toString() : item)) as unknown;

export async function GET(request: NextRequest) {
  const actor = await getCurrentActor();
  if (!actor) return Response.json({ error: { code: "UNAUTHENTICATED", message: "Silakan masuk terlebih dahulu." } }, { status: 401 });
  if (!STAFF_ROLES.includes(actor.role)) return Response.json({ error: { code: "FORBIDDEN", message: "Akses khusus admin." } }, { status: 403 });
  try { return Response.json(jsonSafe(await listPaymentsAdmin(Object.fromEntries(request.nextUrl.searchParams.entries())))); }
  catch (error) { return errorResponse(error); }
}
