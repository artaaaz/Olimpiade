import type { Metadata } from "next";
import { AnnouncementManager } from "./announcement-manager";

export const metadata: Metadata = { title: "Pengumuman" };

export default function AdminAnnouncementPage() {
  return <AnnouncementManager />;
}
