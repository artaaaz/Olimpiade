import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser, homeFor } from "@/server/auth/session";
import { PageTransition } from "@/components/motion/page-transition";
import { LoginForm } from "./login-form";
import SplitText from "@/components/reactbits/SplitText";
import EtherFabric from "@/components/reactbits/EtherFabric";

export const metadata: Metadata = { title: "Masuk" };

export default async function LoginPage() {
  const current = await getCurrentUser();
  if (current) redirect(homeFor(current.role));

  return (
    <PageTransition selector="[data-anim]" className="relative flex min-h-screen flex-col overflow-hidden bg-brand-navy lg:flex-row">
      {/* Panel brand: di HP tampil ringkas di atas form. */}
      <section className="bg-hero-gradient relative flex min-h-[310px] flex-col justify-between gap-8 overflow-hidden px-6 py-8 text-white sm:px-10 lg:min-h-screen lg:w-[46%] lg:p-12">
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

        <div data-anim className="relative flex max-w-md flex-col gap-4 pb-12 lg:pb-0">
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
          <p className="hidden max-w-sm text-[15px] leading-relaxed text-white/90 sm:block">
            Daftar event, ikuti ujian dari mana saja, lalu lihat hasil dan unduh
            sertifikatmu di satu tempat.
          </p>
        </div>

      </section>

      <section aria-hidden="true" className="hidden flex-1 lg:block" />
      <div data-anim className="relative z-10 mx-auto -mt-16 w-[calc(100%-2rem)] max-w-[440px] rounded-[28px] bg-gradient-to-br from-violet-400 via-brand-blue to-brand-lime p-px shadow-[0_24px_80px_rgba(0,0,0,0.42)] lg:absolute lg:left-1/2 lg:top-1/2 lg:my-0 lg:-translate-x-1/2 lg:-translate-y-1/2">
        <div className="rounded-[27px] bg-[#171a32]/[0.98] px-6 py-7 text-white backdrop-blur-xl sm:px-8 sm:py-8">
          <LoginForm />
        </div>
      </div>
    </PageTransition>
  );
}
