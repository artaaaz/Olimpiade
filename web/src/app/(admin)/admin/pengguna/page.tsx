import type { Metadata } from "next";
import { requireSuperAdmin } from "@/server/auth/session";
import { PenggunaClient } from "./pengguna-client";

export const metadata: Metadata = { title: "Manajemen Pengguna" };

/** UI-ADM-03 — User Management (khusus SUPER_ADMIN). */
export default async function PenggunaPage() {
  await requireSuperAdmin();
  return <PenggunaClient />;
}
