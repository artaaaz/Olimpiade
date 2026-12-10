import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { requireParticipant } from "@/server/auth/session";
import { sampleConsent } from "@/lib/sample/profil";
import { AccountSettings } from "./account-settings";

export const metadata: Metadata = { title: "Pengaturan Akun" };

export default async function PengaturanPage() {
  const user = await requireParticipant();

  return (
    <>
      <PageHeader
        title="Pengaturan Akun"
        subtitle="Kelola password, sesi login, dan persetujuan data."
      />
      <AccountSettings email={user.email} name={user.name} consent={sampleConsent} />
    </>
  );
}
