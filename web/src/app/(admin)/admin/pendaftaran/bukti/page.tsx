import type { Metadata } from "next";
import { requireStaff } from "@/server/auth/session";
import { EvidenceBenefitManager } from "./evidence-benefit-manager";

export const metadata: Metadata = { title: "Verifikasi Bukti & Benefit VIP" };

export default async function EvidenceBenefitPage() {
  await requireStaff();
  return <EvidenceBenefitManager />;
}
