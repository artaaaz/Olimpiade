import { getCurrentActor, STAFF_ROLES } from "@/server/auth/session";
import { errorResponse } from "@/server/lib/errors";
import { getPaymentDetail } from "@/server/modules/payments/service";

const jsonSafe = (value: unknown) => JSON.parse(JSON.stringify(value, (_key, item) => typeof item === "bigint" ? item.toString() : item)) as unknown;

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const actor = await getCurrentActor();
  if (!actor) return Response.json({ error: { code: "UNAUTHENTICATED", message: "Silakan masuk terlebih dahulu." } }, { status: 401 });
  if (!STAFF_ROLES.includes(actor.role)) return Response.json({ error: { code: "FORBIDDEN", message: "Akses khusus admin." } }, { status: 403 });
  try {
    const { id } = await context.params;
    const detail = await getPaymentDetail(id);
    const { manualProofFileKey, amount, ...payment } = detail;
    return Response.json(jsonSafe({ payment: { ...payment, amount: amount.toString(), proofUrl: manualProofFileKey ? `/api/payments/${id}/proof` : null, registration: { ...detail.registration, priceAmount: detail.registration.priceAmount.toString() } } }));
  } catch (error) { return errorResponse(error); }
}
