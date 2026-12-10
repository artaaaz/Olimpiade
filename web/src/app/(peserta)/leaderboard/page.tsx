import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { boards } from "@/lib/sample/leaderboard";
import { requireParticipant } from "@/server/auth/session";
import { LeaderboardView } from "./leaderboard-view";

export const metadata: Metadata = { title: "Leaderboard" };

// UI-PAR-11: leaderboard nilai olimpiade per event-mapel (terpisah dari loyalti).
export default async function LeaderboardPage() {
  const user = await requireParticipant();
  // Baris "Kamu" memakai nama akun yang sedang login.
  const data = boards.map((b) => ({
    ...b,
    rows: b.rows.map((r) => (r.isMe ? { ...r, name: user.name } : r)),
  }));

  return (
    <>
      <PageHeader
        title="Leaderboard"
        subtitle="Peringkat nilai olimpiade per event dan mata pelajaran"
      />
      <LeaderboardView boards={data} />
    </>
  );
}
