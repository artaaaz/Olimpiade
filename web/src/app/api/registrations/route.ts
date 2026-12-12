import { NextRequest } from "next/server";
import { cookies } from "next/headers";
import { getCurrentActor, STAFF_ROLES } from "@/server/auth/session";
import { errorResponse } from "@/server/lib/errors";
import {
  listMyRegistrations,
  listRegistrationsAdmin,
  register,
} from "@/server/modules/registrations/service";

const jsonSafe = <T>(value: T) =>
  JSON.parse(JSON.stringify(value, (_key, item) => typeof item === "bigint" ? item.toString() : item)) as T;

export async function POST(request: NextRequest) {
  const actor = await getCurrentActor();
  if (!actor) {
    return Response.json(
      { error: { code: "UNAUTHENTICATED", message: "Silakan masuk terlebih dahulu." } },
      { status: 401 },
    );
  }
  if (actor.role !== "PARTICIPANT") {
    return Response.json(
      { error: { code: "FORBIDDEN", message: "Hanya peserta yang dapat mendaftar." } },
      { status: 403 },
    );
  }

  try {
    const input = await request.json();
    const cookieStore = await cookies();
    const policyReadSessionId = cookieStore.get("ac_policy_read")?.value;
    const consentCompetitionId = cookieStore.get("ac_policy_event")?.value;
    const registration = await register(actor, input, policyReadSessionId, consentCompetitionId);
    return Response.json({ registration: jsonSafe(registration) }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function GET(request: NextRequest) {
  const actor = await getCurrentActor();
  if (!actor) {
    return Response.json(
      { error: { code: "UNAUTHENTICATED", message: "Silakan masuk terlebih dahulu." } },
      { status: 401 },
    );
  }

  try {
    if (STAFF_ROLES.includes(actor.role)) {
      const filters = Object.fromEntries(request.nextUrl.searchParams.entries());
      return Response.json(jsonSafe(await listRegistrationsAdmin(filters)));
    }
    if (actor.role === "PARTICIPANT") {
      return Response.json(jsonSafe({ registrations: await listMyRegistrations(actor.id) }));
    }
    return Response.json(
      { error: { code: "FORBIDDEN", message: "Anda tidak memiliki akses ke pendaftaran." } },
      { status: 403 },
    );
  } catch (error) {
    return errorResponse(error);
  }
}
