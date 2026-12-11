import type { Metadata } from "next";
import { openEvent } from "@/lib/sample/event";
import { Breadcrumb } from "../steps";
import { RegistrationWizard } from "./registration-wizard";
import { getSetting } from "@/server/lib/settings";

export const metadata: Metadata = { title: "Pendaftaran" };

export default async function DaftarPage({ searchParams }: PageProps<"/event/daftar">) {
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

      <RegistrationWizard key={initialType} initialType={initialType} twibbonUrl={twibbonUrl} />
    </>
  );
}
