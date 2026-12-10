import type { Metadata } from "next";
import { openEvent } from "@/lib/sample/event";
import { Breadcrumb } from "../steps";
import { RegistrationWizard } from "./registration-wizard";

export const metadata: Metadata = { title: "Pendaftaran" };

export default function DaftarPage() {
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

      <RegistrationWizard />
    </>
  );
}
