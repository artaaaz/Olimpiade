import type { Metadata } from "next";
import { PenilaianClient } from "./penilaian-client";

export const metadata: Metadata = { title: "Manajemen Penilaian" };

/** UI-ADM-12 — Scoring Management (PANITIA lihat, SUPER_ADMIN anulir/rescore). */
export default function PenilaianPage() {
  return <PenilaianClient />;
}
