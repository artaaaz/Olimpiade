import { SessionUserProvider } from "@/components/layout/session-user";
import { AdminShell } from "@/components/admin/admin-shell";
import { requireAdmin } from "@/server/auth/session";

// Shell khusus panel admin, terpisah dari area peserta.
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin();

  return (
    <SessionUserProvider user={user}>
      <AdminShell>{children}</AdminShell>
    </SessionUserProvider>
  );
}
