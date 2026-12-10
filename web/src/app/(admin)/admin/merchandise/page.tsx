import type { Metadata } from "next";
import { MerchandiseManager } from "./merchandise-manager";

export const metadata: Metadata = { title: "Merchandise" };

export default function AdminMerchandisePage() {
  return <MerchandiseManager />;
}
