import type { Metadata } from "next";
import Link from "next/link";
import { PageTransition } from "@/components/motion/page-transition";
import { Icon } from "@/components/ui/icon";
import { VerificationFlow } from "./verification-flow";

export const metadata: Metadata = { title: "Kode verifikasi" };

/** Samarkan email: "superadmin@admin.com" → "su•••@admin.com". */
function maskEmail(email: string) {
  const [user, domain] = email.split("@");
  if (!user || !domain) return email;
  return `${user.slice(0, 2)}•••@${domain}`;
}

// Halaman publik (tanpa login): langkah verifikasi kode alur "Lupa password". DEMO.
export default async function VerifikasiPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string | string[] }>;
}) {
  const raw = (await searchParams).email;
  const email = (Array.isArray(raw) ? raw[0] : raw)?.trim().slice(0, 120) ?? "";
  const masked = email ? maskEmail(email) : "email yang kamu masukkan";

  return (
    <PageTransition selector="[data-anim]" className="flex min-h-screen flex-col lg:flex-row">
      {/* Panel brand: ringkas di HP, penuh di desktop (konsisten dengan halaman login). */}
      <section className="bg-hero-gradient relative flex flex-col justify-between gap-6 overflow-hidden px-6 py-7 text-white sm:px-10 lg:w-[46%] lg:p-12">
        <span aria-hidden="true" className="absolute -top-20 -right-16 size-72 rounded-full bg-white/12" />
        <span aria-hidden="true" className="absolute -bottom-24 left-24 size-56 rounded-full bg-white/10" />

        <Link href="/login" data-anim className="relative flex items-center gap-2.5 self-start">
          <span className="flex size-10 items-center justify-center rounded-xl bg-white text-[15px] font-semibold text-brand-blue">
            AC
          </span>
          <span className="flex flex-col leading-tight">
            <span className="text-base font-semibold">Aksara</span>
            <span className="text-[13px] font-semibold text-white/85">Champion</span>
          </span>
        </Link>

        <div data-anim className="relative flex max-w-md flex-col gap-3">
          <span className="self-start rounded-full bg-brand-lime px-3 py-1.5 text-xs font-bold text-brand-navy">
            Keamanan akun
          </span>
          <h1 className="text-2xl leading-tight font-semibold tracking-tight sm:text-4xl">
            Atur ulang password dengan aman.
          </h1>
          <p className="hidden text-[15px] leading-relaxed text-white/90 sm:block">
            Kode verifikasi memastikan hanya pemilik email yang dapat membuat password baru.
          </p>
        </div>

        <ul data-anim className="relative hidden flex-col gap-3 text-sm font-semibold lg:flex">
          {[
            "Kode berlaku sekali pakai",
            "Jangan bagikan kode kepada siapa pun",
            "Panitia tidak pernah meminta kode lewat WhatsApp",
          ].map((t) => (
            <li key={t} className="flex items-center gap-3">
              <span className="flex size-7 items-center justify-center rounded-full bg-white/15">
                <Icon name="check" size={16} className="text-brand-lime" />
              </span>
              {t}
            </li>
          ))}
        </ul>
      </section>

      <section className="flex flex-1 items-start justify-center px-5 py-10 sm:items-center sm:px-10">
        <div data-anim className="w-full max-w-[440px]">
          <VerificationFlow maskedEmail={masked} />
        </div>
      </section>
    </PageTransition>
  );
}
