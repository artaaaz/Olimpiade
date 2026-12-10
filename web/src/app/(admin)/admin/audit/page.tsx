import type { Metadata } from "next";
import { requireSuperAdmin } from "@/server/auth/session";
import { AuditClient } from "./audit-client";

export const metadata: Metadata = { title: "Audit Log" };

/** UI-ADM-20 — Audit Logs (khusus SUPER_ADMIN). */
export default async function AuditPage() {
  await requireSuperAdmin();
  return <AuditClient />;
}
