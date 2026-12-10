import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/server/auth/session";
import { db } from "@/server/db";
import { RegisterForm } from "./register-form";

export const metadata: Metadata = { title: "Daftar Peserta" };

export default async function RegisterPage() {
  if (await getCurrentUser()) redirect("/beranda");
  const levels = await db.educationLevel.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" }, select: { id: true, name: true } });

  return (
    <main className="relative flex min-h-screen flex-col overflow-hidden bg-brand-navy text-white lg:flex-row">
      <section className="bg-hero-gradient relative flex min-h-[280px] flex-col justify-between gap-8 overflow-hidden px-6 py-8 sm:px-10 lg:min-h-screen lg:w-[46%] lg:p-12">
        <div aria-hidden className="absolute inset-0 bg-gradient-to-b from-brand-navy/35 via-brand-navy/20 to-brand-navy/55" />
        <div className="relative flex items-center gap-2.5">
          <span className="flex size-10 items-center justify-center rounded-xl bg-white text-[15px] font-semibold text-brand-blue">AC</span>
          <span className="flex flex-col leading-tight"><span className="text-base font-semibold">Aksara</span><span className="text-[13px] font-semibold text-white/85">Champion</span></span>
        </div>
        <div className="relative flex max-w-md flex-col gap-3 pb-10 lg:pb-0">
          <span className="self-start rounded-full bg-brand-lime px-3 py-1.5 text-xs font-bold text-brand-navy">Mulai dari sini</span>
          <h1 className="text-3xl leading-tight font-semibold tracking-tight sm:text-4xl">Siapkan langkahmu menjadi juara.</h1>
          <p className="hidden max-w-sm text-[15px] leading-relaxed text-white/85 sm:block">Buat akun Aksara Champion untuk mendaftar event, mengikuti ujian, dan melihat hasilmu.</p>
        </div>
      </section>
      <section aria-hidden className="hidden flex-1 lg:block" />
      <div className="relative z-10 mx-auto -mt-14 w-[calc(100%-2rem)] max-w-[520px] rounded-[28px] bg-gradient-to-br from-violet-400 via-brand-blue to-brand-lime p-px shadow-[0_24px_80px_rgba(0,0,0,0.42)] lg:absolute lg:left-1/2 lg:top-1/2 lg:my-0 lg:-translate-x-1/2 lg:-translate-y-1/2">
        <div className="max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-[27px] bg-[#171a32]/[0.98] px-6 py-7 backdrop-blur-xl sm:px-8 sm:py-8">
          <RegisterForm levels={levels} />
          <p className="mt-5 text-center text-sm text-white/65">Sudah punya akun? <Link href="/login" className="font-bold text-brand-lime hover:text-white">Masuk</Link></p>
        </div>
      </div>
    </main>
  );
}
