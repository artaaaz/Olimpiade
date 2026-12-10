import { SessionUserProvider } from "@/components/layout/session-user";
import { requireParticipant } from "@/server/auth/session";

// Ruang ujian: mode fokus tanpa sidebar, tetap wajib login.
export default async function UjianLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireParticipant();
  return (
    <SessionUserProvider user={user}>
      <div className="min-h-screen bg-canvas">{children}</div>
    </SessionUserProvider>
  );
}
