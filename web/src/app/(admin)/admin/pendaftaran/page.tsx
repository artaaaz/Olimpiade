import type { Metadata } from "next";
import { requireStaff } from "@/server/auth/session";
import { RegistrationReviewManager } from "./registration-review-manager";

export const metadata: Metadata = { title: "Manajemen Pendaftaran" };

/** UI-ADM-07 — Registration Management (PANITIA, SUPER_ADMIN). Layout (admin) sudah memeriksa login admin. */
export default async function PendaftaranPage() {
  await requireStaff();
  return <RegistrationReviewManager />;
}
