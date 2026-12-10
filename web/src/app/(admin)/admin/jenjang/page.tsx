import type { Metadata } from "next";
import { LevelManager } from "./level-manager";

export const metadata: Metadata = { title: "Jenjang Pendidikan" };

// UI-ADM-04 — Education Level Management (PANITIA, SUPER_ADMIN). Layout (admin) sudah mewajibkan login admin.
export default function JenjangPage() {
  return <LevelManager />;
}
