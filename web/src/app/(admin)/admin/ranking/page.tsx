import type { Metadata } from "next";
import { RankingClient } from "./ranking-client";

export const metadata: Metadata = { title: "Manajemen Ranking" };

/** UI-ADM-13 — Ranking Management (PANITIA, SUPER_ADMIN). */
export default function RankingPage() {
  return <RankingClient />;
}
