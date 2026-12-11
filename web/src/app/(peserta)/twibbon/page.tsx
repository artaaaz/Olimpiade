import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { requireParticipant } from "@/server/auth/session";
import { TwibbonMaker } from "./twibbon-maker";

export const metadata: Metadata = { title: "Twibbon" };

export default async function TwibbonPage() {
  const user = await requireParticipant();
  return (
    <>
      <PageHeader
        title="Twibbon Aksara Champion"
        subtitle="Pasang fotomu di bingkai resmi, unduh, lalu posting di Instagram. Ini syarat pertama jalur Gratis."
        showSearch={false}
      />
      <TwibbonMaker defaultName={user.name} />
    </>
  );
}
