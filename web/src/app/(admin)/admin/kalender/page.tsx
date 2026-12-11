import type { Metadata } from "next";
import { requireStaff } from "@/server/auth/session";
import { CalendarManager } from "./calendar-manager";

export const metadata: Metadata = { title: "Kalender Agenda" };

export default async function CalendarPage() {
  await requireStaff();
  return <CalendarManager />;
}
