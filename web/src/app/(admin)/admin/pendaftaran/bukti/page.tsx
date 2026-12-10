import type { Metadata } from "next";
import { EvidenceBenefitManager } from "./evidence-benefit-manager";

export const metadata: Metadata = { title: "Verifikasi Bukti & Benefit VIP" };

export default function EvidenceBenefitPage() {
  return <EvidenceBenefitManager />;
}
