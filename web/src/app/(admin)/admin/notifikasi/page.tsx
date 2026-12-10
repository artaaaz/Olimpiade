import type { Metadata } from "next";
import { NotificationManager } from "./notification-manager";

export const metadata: Metadata = { title: "Notifikasi" };

export default function AdminNotificationPage() {
  return <NotificationManager />;
}
