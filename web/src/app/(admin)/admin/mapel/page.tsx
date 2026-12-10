import type { Metadata } from "next";
import { SubjectManager } from "./subject-manager";

export const metadata: Metadata = { title: "Mata Pelajaran" };

// UI-ADM-05 — Subject Management (PANITIA, SUPER_ADMIN).
export default function MapelPage() {
  return <SubjectManager />;
}
