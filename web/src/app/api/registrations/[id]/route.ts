import { getCurrentActor, STAFF_ROLES } from "@/server/auth/session";
import { db } from "@/server/db";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const actor = await getCurrentActor();
  if (!actor) return Response.json({ error: "UNAUTHENTICATED" }, { status: 401 });

  const { id } = await context.params;
  const registration = await db.registration.findUnique({
    where: { id },
    include: {
      user: { select: { id: true, name: true, email: true } },
      competition: { select: { id: true, name: true } },
      educationLevel: { select: { code: true, name: true } },
      subjects: {
        include: { competitionSubject: { include: { subject: { select: { id: true, code: true, name: true } } } } },
      },
      submissions: { include: { freeRequirement: true } },
      payments: {
        select: { id: true, reference: true, invoiceNumber: true, amount: true, status: true, expiresAt: true, paidAt: true },
        orderBy: { createdAt: "desc" },
      },
      vipEarlyBenefit: { select: { ordinal: true, eligible: true, benefitType: true, grantedAt: true } },
    },
  });
  if (!registration) return Response.json({ error: "NOT_FOUND" }, { status: 404 });
  const isOwner = actor.role === "PARTICIPANT" && actor.id === registration.userId;
  const isStaff = STAFF_ROLES.includes(actor.role);
  if (!isOwner && !isStaff) return Response.json({ error: "FORBIDDEN" }, { status: 403 });

  const { user, submissions, payments, priceAmount, ...safeRegistration } = registration;
  return Response.json({
    registration: {
      ...safeRegistration,
      priceAmount: priceAmount.toString(),
      ...(isStaff ? { user } : {}),
      payments: payments.map((payment) => ({ ...payment, amount: payment.amount.toString() })),
      submissions: submissions.map(({ fileKey, fileKeys, ...submission }) => ({
        ...submission,
        fileCount: fileKeys.length || (fileKey ? 1 : 0),
        fileUrls: Array.from({ length: fileKeys.length || (fileKey ? 1 : 0) }, (_, index) => `/api/evidences/${submission.id}/file?index=${index}`),
      })),
    },
  });
}
