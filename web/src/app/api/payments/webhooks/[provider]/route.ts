import type { NextRequest } from "next/server";
import { errorResponse } from "@/server/lib/errors";
import { handleWebhook } from "@/server/modules/payments/service";

/**
 * API-PAY-03 Callback provider pembayaran. Tanpa login — keasliannya dibuktikan
 * lewat tanda tangan (signature) + inquiry ulang ke provider.
 */
export async function POST(request: NextRequest, ctx: RouteContext<"/api/payments/webhooks/[provider]">) {
  const { provider } = await ctx.params;
  try {
    const rawBody = await request.text();
    if (rawBody.length > 64_000) return Response.json({ error: "payload terlalu besar" }, { status: 413 });
    const result = await handleWebhook(provider.toUpperCase(), request.headers, rawBody);
    // Signature salah → 401 agar terlihat di dashboard provider; selain itu 200 supaya tidak dikirim ulang terus.
    return Response.json(result, { status: result.status === "INVALID" ? 401 : 200 });
  } catch (err) {
    return errorResponse(err);
  }
}
