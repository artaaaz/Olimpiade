import type { Metadata } from "next";
import { PaymentReviewManager } from "./payment-review-manager";

export const metadata: Metadata = { title: "Manajemen Pembayaran" };

/** UI-ADM-08 — Payment management; staff authorization is enforced by the Admin layout and APIs. */
export default function PembayaranPage() {
  return <PaymentReviewManager />;
}
