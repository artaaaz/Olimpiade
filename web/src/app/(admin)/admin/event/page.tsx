import type { Metadata } from "next";
import { EventManager } from "./event-manager";

export const metadata: Metadata = { title: "Kelola Event" };

// UI-ADM-06 — Competition Management (PANITIA, SUPER_ADMIN).
export default function EventPage() {
  return <EventManager />;
}
