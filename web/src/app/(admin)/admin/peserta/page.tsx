import type { Metadata } from "next";
import { PesertaClient } from "./peserta-client";

export const metadata: Metadata = { title: "Manajemen Peserta" };

/** UI-ADM-02 — Participant Management (PANITIA, SUPER_ADMIN). Layout (admin) sudah memeriksa login admin. */
export default function PesertaPage() {
  return <PesertaClient />;
}
