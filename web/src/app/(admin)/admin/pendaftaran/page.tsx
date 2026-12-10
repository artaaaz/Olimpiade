import type { Metadata } from "next";
import { PendaftaranClient } from "./pendaftaran-client";

export const metadata: Metadata = { title: "Manajemen Pendaftaran" };

/** UI-ADM-07 — Registration Management (PANITIA, SUPER_ADMIN). Layout (admin) sudah memeriksa login admin. */
export default function PendaftaranPage() {
  return <PendaftaranClient />;
}
