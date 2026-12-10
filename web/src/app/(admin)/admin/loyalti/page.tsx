import type { Metadata } from "next";
import { LoyaltyManager } from "./loyalty-manager";

export const metadata: Metadata = { title: "Poin Loyalti" };

export default function AdminLoyaltyPage() {
  return <LoyaltyManager />;
}
