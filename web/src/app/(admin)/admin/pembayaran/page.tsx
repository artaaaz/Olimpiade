import type { Metadata } from "next";
import { PembayaranClient } from "./pembayaran-client";

export const metadata: Metadata = { title: "Manajemen Pembayaran" };

/** UI-ADM-08 — Payment Management (PANITIA, SUPER_ADMIN). Layout (admin) sudah memeriksa login admin. */
export default function PembayaranPage() {
  return <PembayaranClient />;
}
