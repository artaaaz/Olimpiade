import type { Metadata } from "next";
import { SoalClient } from "./soal-client";

export const metadata: Metadata = { title: "Kelola Soal" };

/** UI-ADM-10 — Question Management (editor soal & penyusun paket 30 nomor). */
export default async function SoalPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  return (
    <SoalClient
      initialTab={one(sp.tab) === "paket" ? "paket" : "soal"}
      initialPackageId={one(sp.paket)}
      initialLevel={one(sp.jenjang)}
      initialSubject={one(sp.mapel)}
    />
  );
}
