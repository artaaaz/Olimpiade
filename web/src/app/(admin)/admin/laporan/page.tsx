import type { Metadata } from "next";
import { LaporanClient } from "./laporan-client";

export const metadata: Metadata = { title: "Laporan & Ekspor" };

/** UI-ADM-19 — Reports & Export (PANITIA, SUPER_ADMIN). Layout (admin) sudah menegakkan login admin. */
export default function LaporanPage() {
  return <LaporanClient />;
}
