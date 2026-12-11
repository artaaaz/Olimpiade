"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import { landingCopy, landingPhoneMockup } from "@/lib/landing-config";

function RocketIcon() {
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="size-5"><path d="M14.2 5.1c2.3-2.3 5.8-2.2 5.8-2.2s.1 3.5-2.2 5.8l-5.1 5.1-3.6-3.6 5.1-5.1Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"/><path d="m8.7 9.2-3.5.7-2 2 4.8 1.1m7.8 1.4-.7 3.5-2 2-1.1-4.8M6.1 17.9c-1.6.1-2.4.9-2.5 2.5 1.6-.1 2.4-.9 2.5-2.5Z" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/><circle cx="16.1" cy="7.9" r="1.15" fill="currentColor"/></svg>;
}

function UserPlusIcon() {
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="size-5"><path d="M15 19v-1.2a4.3 4.3 0 0 0-4.3-4.3H7.3A4.3 4.3 0 0 0 3 17.8V19h12Zm-5.5-9.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm9-3v6m-3-3h6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>;
}

function LoginIcon() {
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="size-5"><path d="M14 4h5a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-5M10 16l4-4-4-4m4 4H3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>;
}

function ArrowRightIcon() {
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="size-5"><path d="M5 12h14m-6-6 6 6-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>;
}

function SubjectIcon({ name }: { name: string }) {
  const common = { fill: "none", stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  if (name === "leaf") return <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6" {...common}><path d="M20.5 3.5C12 3 5.3 5.4 4 11c-.7 3 1.3 5.5 4.2 5.5 5.6 0 9.5-6.4 12.3-13Z"/><path d="M3.5 21c2.3-5 6.2-8 11.5-10"/></svg>;
  if (name === "flask") return <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6" {...common}><path d="M9 3h6m-1 0v6l5.4 9.1a1.9 1.9 0 0 1-1.6 2.9H6.2a1.9 1.9 0 0 1-1.6-2.9L10 9V3m-4 12h12"/></svg>;
  if (name === "atom") return <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6" {...common}><ellipse cx="12" cy="12" rx="9" ry="3.7"/><ellipse cx="12" cy="12" rx="9" ry="3.7" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="9" ry="3.7" transform="rotate(120 12 12)"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/></svg>;
  return <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6" {...common}><rect x="4" y="3" width="16" height="18" rx="2.5"/><path d="M8 7h8M8 11h2m4 0h2m-8 4h2m4 0h2m-8 3h2m4 0h2"/></svg>;
}

function CheckIcon() {
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="size-4"><path d="m5 12.5 4.2 4.2L19 7" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"/></svg>;
}

function PhoneMockup({ reduceMotion }: { reduceMotion: boolean }) {
  const [selected, setSelected] = useState<string>("biologi");
  const [previewed, setPreviewed] = useState(false);

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 32, rotate: 4 }}
      animate={reduceMotion ? { opacity: 1, rotate: 5 } : { opacity: 1, y: [0, -9, 0], rotate: [5, 6.5, 5] }}
      transition={reduceMotion ? { duration: 0.2 } : { opacity: { duration: 0.8 }, y: { duration: 5, repeat: Infinity, ease: "easeInOut" }, rotate: { duration: 8, repeat: Infinity, ease: "easeInOut" } }}
      className="relative z-10 w-[min(86vw,310px)] min-w-[260px] shrink-0"
    >
      <div aria-hidden="true" className="absolute -right-[10px] top-[27%] z-20 h-16 w-[5px] rounded-r-full bg-gradient-to-b from-slate-300 via-slate-500 to-slate-700 shadow" />
      <div aria-hidden="true" className="absolute -left-[8px] top-[21%] z-20 h-10 w-[4px] rounded-l-full bg-slate-500" />
      <div className="relative aspect-[0.5/1] rounded-[3rem] border-[3px] border-slate-400/80 bg-gradient-to-br from-slate-200 via-slate-600 to-slate-900 p-[7px] shadow-[0_30px_80px_rgba(0,0,0,0.6)]">
        <div className="relative h-full overflow-hidden rounded-[2.45rem] bg-[linear-gradient(165deg,#1a2878_0%,#111c60_62%,#eef4ff_100%)] text-white">
          <div aria-hidden="true" className="absolute left-1/2 top-[10px] z-20 h-[25px] w-[86px] -translate-x-1/2 rounded-full bg-black/95 shadow-inner" />
          <div className="flex items-center justify-between px-5 pt-3 text-[9px] font-bold text-white/75"><span>9:41</span><span aria-hidden="true">● ᯤ ▰</span></div>
          <div className="flex items-center justify-between px-5 pt-9">
            <div className="flex items-center gap-2">
              <span className="flex size-8 items-center justify-center rounded-[10px] bg-white text-[10px] font-extrabold text-[#2438c9] shadow-sm">AC</span>
              <span className="flex flex-col text-[10px] leading-[1.05]"><b className="text-[11px]">Aksara</b><span className="text-white/80">Champion</span></span>
            </div>
            <span aria-hidden="true" className="flex flex-col gap-[4px]"><i className="h-[2px] w-5 rounded bg-white"/><i className="h-[2px] w-5 rounded bg-white"/><i className="h-[2px] w-5 rounded bg-white"/></span>
          </div>
          <div className="px-4 pt-9">
            <h2 className="max-w-[210px] text-[25px] leading-[1.08] font-extrabold tracking-[-0.045em]">Pilih Mapel<br/>Favoritmu</h2>
            <div className="mt-5 flex flex-col gap-2">
              {landingPhoneMockup.subjects.map((subject) => {
                const active = selected === subject.id;
                return (
                  <button
                    type="button"
                    key={subject.id}
                    aria-pressed={active}
                    onClick={() => { setSelected(subject.id); setPreviewed(false); }}
                    className={`flex h-[52px] items-center gap-3 rounded-[15px] px-3.5 text-left text-[14px] font-bold shadow-[0_8px_16px_rgba(2,8,40,0.18)] transition duration-200 active:scale-[0.98] ${active ? "bg-gradient-to-r from-[#69e6c2] to-[#8ef0d4] text-[#087c68]" : "bg-gradient-to-br from-white to-[#dbe7ff] text-[#172567] hover:-translate-y-0.5"}`}
                  >
                    <SubjectIcon name={subject.icon} />
                    <span className="flex-1">{subject.label}</span>
                    {active && <span className="flex size-7 items-center justify-center rounded-full bg-[#0aa779] text-white shadow-sm"><CheckIcon /></span>}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => setPreviewed((value) => !value)}
              className="mt-4 flex h-[54px] w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#52d5b6] to-[#66e4c3] px-4 text-[14px] font-extrabold text-[#063c4a] shadow-[0_10px_25px_rgba(24,213,174,0.2)] transition hover:brightness-105 active:scale-[0.98]"
              aria-label="Lihat pratinjau pilihan mapel"
            >
              {previewed ? "Pratinjau siap" : landingPhoneMockup.continueLabel}
              {previewed ? <CheckIcon /> : <ArrowRightIcon />}
            </button>
            <p aria-live="polite" className="mt-2 min-h-4 text-center text-[9px] font-medium text-white/80">
              {previewed ? `Pratinjau saja · ${landingPhoneMockup.subjects.find((subject) => subject.id === selected)?.label}` : ""}
            </p>
          </div>
          <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-5 bg-white/90"><span className="absolute left-1/2 top-[8px] h-[4px] w-[82px] -translate-x-1/2 rounded-full bg-[#16245c]" /></div>
        </div>
      </div>
    </motion.div>
  );
}

export function LandingPage() {
  const reduceMotion = useReducedMotion() ?? false;

  return (
    <main className="relative isolate min-h-screen min-w-0 overflow-x-clip bg-[#080f36] text-white selection:bg-cyan-300/30">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_70%_38%,rgba(12,175,219,0.22),transparent_35%),radial-gradient(ellipse_at_84%_43%,rgba(36,225,161,0.18),transparent_27%),radial-gradient(ellipse_at_17%_40%,rgba(28,64,230,0.32),transparent_45%),linear-gradient(115deg,#080d2c_0%,#10195c_54%,#0b1240_100%)]" />
      <div aria-hidden="true" className="pointer-events-none absolute top-[17%] right-[-12rem] -z-10 h-[32rem] w-[48rem] rounded-full bg-cyan-400/15 blur-[100px] sm:right-[-8rem]" />
      <div aria-hidden="true" className="pointer-events-none absolute top-[31%] right-[13%] -z-10 h-52 w-[34rem] rounded-full bg-emerald-300/20 blur-[90px]" />

      <div className="mx-auto flex min-h-screen w-full max-w-[1600px] flex-col px-5 sm:px-10 lg:px-[8.1%]">
        <motion.header
          initial={reduceMotion ? false : { opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: "easeOut" }}
          className="relative z-20 flex min-h-[76px] items-center justify-between gap-2 py-3 sm:min-h-[112px] sm:gap-4 sm:py-5"
        >
          <Link href="/" aria-label="Aksara Champion — Beranda" className="flex min-w-0 items-center gap-2 sm:gap-4">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-[13px] bg-gradient-to-br from-white to-[#dbe7ff] text-[16px] font-extrabold tracking-[-0.06em] text-[#263bd0] shadow-[0_7px_22px_rgba(11,27,123,0.35)] sm:size-14 sm:rounded-[17px] sm:text-[21px]">AC</span>
            <span className="flex flex-col leading-[1.05]"><b className="text-[14px] tracking-tight sm:text-[22px]">Aksara</b><span className="mt-1 text-[13px] font-medium text-white/90 sm:text-[20px]">Champion</span></span>
          </Link>
          <nav aria-label="Akun" className="flex shrink-0 items-center gap-1.5 sm:gap-4">
            <Link href="/login" className="inline-flex min-h-10 items-center justify-center rounded-xl border border-white/45 px-2.5 text-xs font-bold text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)] transition hover:border-cyan-200 hover:bg-white/10 active:scale-[0.98] sm:min-h-[54px] sm:rounded-[18px] sm:px-7 sm:text-lg">Masuk</Link>
            <Link href="/register" className="inline-flex min-h-10 items-center justify-center rounded-xl bg-gradient-to-b from-white to-[#e8eeff] px-2.5 text-xs font-extrabold text-[#101949] shadow-[0_8px_24px_rgba(0,0,0,0.15)] transition hover:-translate-y-0.5 hover:shadow-[0_12px_30px_rgba(0,0,0,0.22)] active:scale-[0.98] sm:min-h-[54px] sm:rounded-[18px] sm:px-7 sm:text-lg">Daftar</Link>
          </nav>
        </motion.header>

        <section aria-labelledby="landing-title" className="relative grid min-w-0 flex-1 items-center gap-5 pb-10 pt-6 sm:pb-14 sm:pt-8 lg:min-h-[calc(100vh-112px)] lg:grid-cols-[1.08fr_0.92fr] lg:gap-0 lg:pb-16 lg:pt-0">
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, x: -22 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.75, delay: 0.12, ease: "easeOut" }}
            className="relative z-10 flex min-w-0 flex-col items-start pt-3 sm:pt-7 lg:pt-0"
          >
            <span className="inline-flex min-h-10 items-center gap-2 rounded-full border border-cyan-300/80 bg-[#26398a]/65 px-4 text-[13px] font-bold text-white shadow-[0_0_24px_rgba(60,205,237,0.12)] backdrop-blur sm:min-h-12 sm:px-5 sm:text-base"><RocketIcon />{landingCopy.badge}</span>
            <h1 id="landing-title" className="mt-7 min-w-0 max-w-full text-[clamp(2.35rem,5vw,5rem)] leading-[0.99] font-extrabold tracking-[-0.055em] sm:mt-8">
              <span className="block">{landingCopy.headlineFirst}</span>
              <span className="block">{landingCopy.headlineSecond}</span>
              <span className="block bg-gradient-to-r from-[#62e4d4] via-[#44c6ed] to-[#4288ff] bg-clip-text pb-[0.08em] text-transparent">{landingCopy.headlineAccent}</span>
            </h1>
            <p className="mt-5 max-w-[610px] text-[15px] leading-[1.7] text-[#d7defe]/90 sm:mt-6 sm:text-[17px] lg:text-[18px]">{landingCopy.description}</p>
            <div className="mt-7 flex w-full flex-col gap-3 sm:mt-9 sm:w-auto sm:flex-row sm:gap-4 lg:w-full lg:flex-col xl:w-auto xl:flex-row">
              <Link href="/register" className="group inline-flex min-h-[58px] items-center justify-center gap-3 rounded-[18px] bg-gradient-to-b from-white to-[#e9efff] px-6 text-[16px] font-extrabold text-[#111a4b] shadow-[0_12px_30px_rgba(0,0,0,0.18)] transition hover:-translate-y-0.5 hover:shadow-[0_17px_36px_rgba(0,0,0,0.25)] active:scale-[0.98] sm:min-w-[276px] sm:text-[18px]"><UserPlusIcon />Daftar Sekarang<span className="ml-1 transition-transform group-hover:translate-x-1"><ArrowRightIcon /></span></Link>
              <Link href="/login" className="inline-flex min-h-[58px] items-center justify-center gap-3 rounded-[18px] border-[1.5px] border-white/85 bg-white/[0.02] px-6 text-[16px] font-bold text-white transition hover:-translate-y-0.5 hover:bg-white/10 active:scale-[0.98] sm:min-w-[250px] sm:text-[18px]"><LoginIcon />Masuk ke Akun</Link>
            </div>
          </motion.div>

          <div className="relative mx-auto mt-5 flex min-h-[560px] w-full max-w-[560px] items-center justify-center sm:min-h-[650px] lg:mt-0 lg:min-h-[680px]">
            <div aria-hidden="true" className="absolute left-1/2 top-1/2 h-[260px] w-[560px] -translate-x-1/2 -translate-y-1/2 rotate-[-18deg] rounded-[50%] border border-cyan-300/70 shadow-[0_0_18px_rgba(53,205,247,0.85),inset_0_0_16px_rgba(53,205,247,0.2)] sm:h-[310px] sm:w-[650px] lg:left-[48%] lg:h-[290px] lg:w-[590px]" />
            <div aria-hidden="true" className="absolute left-1/2 top-[20%] h-3 w-3 rounded-full bg-cyan-300 shadow-[0_0_22px_8px_rgba(59,223,239,0.42)] sm:left-[18%] sm:top-[17%]" />
            <div aria-hidden="true" className="absolute left-[15%] top-[10%] flex -rotate-12 gap-2 sm:left-[9%] sm:top-[13%]">
              <i className="mt-4 h-3 w-8 rotate-[28deg] rounded-full bg-cyan-400 shadow-[0_0_14px_rgba(34,211,238,0.5)]"/><i className="h-3 w-8 rotate-[72deg] rounded-full bg-cyan-400 shadow-[0_0_14px_rgba(34,211,238,0.5)]"/><i className="mt-8 h-3 w-8 -rotate-[2deg] rounded-full bg-cyan-400 shadow-[0_0_14px_rgba(34,211,238,0.5)]"/>
            </div>
            <PhoneMockup reduceMotion={reduceMotion} />
          </div>
        </section>
      </div>
    </main>
  );
}
