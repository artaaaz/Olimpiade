import type { Metadata } from "next";
import { CalendarManager } from "./calendar-manager";

export const metadata: Metadata = { title: "Kalender Agenda" };

export default function CalendarPage() {
  return <CalendarManager />;
}
