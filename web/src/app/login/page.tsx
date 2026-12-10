import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser, homeFor } from "@/server/auth/session";
import { Icon } from "@/components/ui/icon";
import { PageTransition } from "@/components/motion/page-transition";
import { LoginForm } from "./login-form";
import SplitText from "@/components/reactbits/SplitText";
import EtherFabric from "@/components/reactbits/EtherFabric";

export const metadata: Metadata = { title: "Masuk" };

export default async function LoginPage() {
  const current = await getCurrentUser();
  if (current) redirect(homeFor(current.role));

  return (
    <PageTransition selector="[data-anim]" className="flex min-h-screen flex-col lg:flex-row">
      {/* Panel brand: di HP tampil ringkas di atas form. */}
      <section className="bg-hero-gradient relative flex flex-col justify-between gap-8 overflow-hidden px-6 py-8 text-white sm:px-10 lg:w-[46%] lg:p-12">
        {/* React Bits EtherFabric: latar kain cair warna brand. Gradien kelas di atas jadi cadangan tanpa WebGL. */}
        <div aria-hidden="true" className="absolute inset-0">
          <EtherFabric
            colors={["#161930", "#2F3FD9", "#33A4FA", "#E3FF3B"]}
            speed={0.45}
            bands={0.85}
            sheen={0.7}
            grain={0.35}
          />
        </div>
        {/* Lapisan gelap tipis agar teks putih tetap terbaca di atas warna terang. */}
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-b from-brand-navy/35 via-brand-navy/20 to-brand-navy/55" />

        <div data-anim className="relative flex items-center gap-2.5">
          <span className="flex size-10 items-center justify-center rounded-xl bg-white text-[15px] font-semibold text-brand-blue">
            AC
          </span>
          <span className="flex flex-col leading-tight">
            <span className="text-base font-semibold">Aksara</span>
            <span className="text-[13px] font-semibold text-white/85">Champion</span>
          </span>
        </div>

        <div data-anim className="relative flex max-w-md flex-col gap-4">
          <span className="self-start rounded-full bg-brand-lime px-3 py-1.5 text-xs font-bold text-brand-navy">
            Olimpiade online
          </span>
          <SplitText
            tag="h1"
            text="Uji kemampuanmu, raih juara."
            trigger="load"
            textAlign="left"
            splitType="chars"
            delay={35}
            className="text-3xl leading-tight font-semibold tracking-tight sm:text-4xl"
          />
          <p className="hidden text-[15px] leading-relaxed text-white/90 sm:block">
            Daftar event, ikuti ujian dari mana saja, lalu lihat hasil dan unduh
            sertifikatmu di satu tempat.
          </p>
        </div>

        <ul data-anim className="relative hidden flex-col gap-3 text-sm font-semibold lg:flex">
          {[
            "Jawaban tersimpan otomatis selama ujian",
            "Hasil & sertifikat diumumkan H+1",
            "Kumpulkan poin loyalti dari setiap event",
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
        <div data-anim className="w-full max-w-[420px]">
          <LoginForm />
        </div>
      </section>
    </PageTransition>
  );
}
