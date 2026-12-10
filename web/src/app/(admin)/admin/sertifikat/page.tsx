import type { Metadata } from "next";
import { SertifikatClient } from "./sertifikat-client";

export const metadata: Metadata = { title: "Manajemen Sertifikat" };

/** UI-ADM-14 — Certificate Management (PANITIA, SUPER_ADMIN; cabut: SUPER_ADMIN). */
export default function SertifikatPage() {
  return <SertifikatClient />;
}
