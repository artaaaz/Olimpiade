import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/server/db";
import { getCurrentActor } from "@/server/auth/session";
import { openEvent } from "@/lib/sample/event";
import { Breadcrumb } from "../steps";
import { RegistrationWizard } from "./registration-wizard";
import { getSetting } from "@/server/lib/settings";

export const metadata: Metadata = { title: "Pendaftaran" };

export default async function DaftarPage({ searchParams }: PageProps<"/event/daftar">) {
  const actor = await getCurrentActor();
  if (!actor || actor.role !== "PARTICIPANT") redirect("/event");

  const policyReadSessionId = (await cookies()).get("ac_policy_read")?.value;
  const policyVersion = await getSetting("privacy.policy_version");
  const consent = policyReadSessionId
    ? await db.policyReadSession.findFirst({
        where: {
          id: policyReadSessionId,
          userId: actor.id,
          documentVersion: policyVersion,
          completedAt: { not: null },
          consentedAt: { not: null },
          consumedAt: null,
          expiresAt: { gt: new Date() },
        },
        select: { id: true },
      })
    : null;

  if (!consent) redirect("/event");

  const { jenis } = await searchParams;
  const initialType = jenis === "gratis" ? "FREE" : "VIP";
  const twibbonUrl = await getSetting("registration.twibbon_url");

  return (
    <>
      <header className="flex flex-col gap-1">
        <Breadcrumb
          items={[
            { label: "Beranda", href: "/beranda" },
            { label: "Pilih Event", href: "/event" },
            { label: "Pendaftaran" },
          ]}
        />
        <h1 className="text-2xl font-semibold tracking-tight sm:text-[28px]">
          Daftar {openEvent.name}
        </h1>
      </header>

      <RegistrationWizard
        key={initialType}
        initialType={initialType}
        twibbonUrl={twibbonUrl}
      />
    </>
  );
}
