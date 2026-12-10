import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { requireParticipant } from "@/server/auth/session";
import { sampleMemberSince, sampleProfile } from "@/lib/sample/profil";
import { ProfileForm } from "./profile-form";

export const metadata: Metadata = { title: "Profil" };

export default async function ProfilPage() {
  const user = await requireParticipant();

  return (
    <>
      <PageHeader
        title="Profil"
        subtitle="Lengkapi data diri agar pendaftaran event dan sertifikat sesuai."
      />
      <ProfileForm
        email={user.email}
        role={user.role}
        memberSince={sampleMemberSince}
        initial={{ ...sampleProfile, fullName: user.name }}
      />
    </>
  );
}
