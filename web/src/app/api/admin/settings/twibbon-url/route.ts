import { z } from "zod";
import { getCurrentActor } from "@/server/auth/session";
import { getSetting, setSetting } from "@/server/lib/settings";

const schema = z.object({
  url: z.string().trim().max(2048).refine((value) => {
    if (!value) return true;
    try { return new URL(value).protocol === "https:"; } catch { return false; }
  }, "Masukkan URL Twibbon HTTPS yang valid."),
  reason: z.string().trim().min(3).max(500),
});

export async function GET() {
  const actor = await getCurrentActor();
  if (!actor) return Response.json({ error: "Silakan masuk." }, { status: 401 });
  if (actor.role !== "SUPER_ADMIN") return Response.json({ error: "Akses khusus Super Admin." }, { status: 403 });
  return Response.json({ url: await getSetting("registration.twibbon_url") });
}

export async function PUT(request: Request) {
  const actor = await getCurrentActor();
  if (!actor) return Response.json({ error: "Silakan masuk." }, { status: 401 });
  if (actor.role !== "SUPER_ADMIN") return Response.json({ error: "Akses khusus Super Admin." }, { status: 403 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: parsed.error.issues[0]?.message ?? "URL tidak valid." }, { status: 422 });
  await setSetting(actor, "registration.twibbon_url", parsed.data.url, parsed.data.reason);
  return Response.json({ url: parsed.data.url });
}
