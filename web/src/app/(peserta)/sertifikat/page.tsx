import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { Icon } from "@/components/ui/icon";
import { Note } from "@/components/ui/primitives";
import { myCertificates, pendingCertificates } from "@/lib/sample/sertifikat";
import { requireParticipant } from "@/server/auth/session";
import { CertificateList } from "./certificate-list";

export const metadata: Metadata = { title: "Sertifikat" };

// UI-PAR-13: daftar sertifikat & piagam; setelah unduh → UI-PAR-19 (FC-09).
export default async function SertifikatPage() {
  await requireParticipant();
  const certificates = myCertificates;

  return (
    <>
      <PageHeader
        title="Sertifikat"
        subtitle="Unduh sertifikat partisipasi dan piagam juaramu"
      />
      <CertificateList certificates={certificates} pending={pendingCertificates} />
      <Note className="flex items-start gap-3">
        <Icon name="shield" size={18} className="mt-0.5 flex-none text-brand-blue" />
        <span>
          Setiap sertifikat memiliki nomor unik dan kode verifikasi. Siapa pun dapat
          memeriksa keasliannya lewat kode QR atau di halaman{" "}
          <Link href="/verifikasi-sertifikat" className="font-semibold text-brand-blue-deep hover:underline">
            Verifikasi Sertifikat
          </Link>
          .
        </span>
      </Note>
    </>
  );
}
