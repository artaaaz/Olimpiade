"use client";

import "./landing.css";
import { useEffect, useRef, useState } from "react";
import { ThemeLogo } from "@/components/brand/theme-logo";
import { Icon } from "@/components/ui/icon";
import type { LandingDict } from "./i18n";

/* Visual hero bersama: dipakai landing page dan halaman login. */

const INK = "text-[#14183a] dark:text-white";
const MUTED = "text-[#5b6075] dark:text-white/65";

function SubjectIcon({ name }: { name: string }) {
  const p = { fill: "none", stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  if (name === "leaf") return <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" {...p}><path d="M20.5 3.5C12 3 5.3 5.4 4 11c-.7 3 1.3 5.5 4.2 5.5 5.6 0 9.5-6.4 12.3-13Z"/><path d="M3.5 21c2.3-5 6.2-8 11.5-10"/></svg>;
  if (name === "flask") return <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" {...p}><path d="M9 3h6m-1 0v6l5.4 9.1a1.9 1.9 0 0 1-1.6 2.9H6.2a1.9 1.9 0 0 1-1.6-2.9L10 9V3m-4 12h12"/></svg>;
  if (name === "atom") return <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" {...p}><ellipse cx="12" cy="12" rx="9" ry="3.7"/><ellipse cx="12" cy="12" rx="9" ry="3.7" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="9" ry="3.7" transform="rotate(120 12 12)"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/></svg>;
  return <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" {...p}><rect x="4" y="3" width="16" height="18" rx="2.5"/><path d="M8 7h8M8 11h2m4 0h2m-8 4h2m4 0h2m-8 3h2m4 0h2"/></svg>;
}

/* ---------- hero ---------- */
export function PhoneMockup({ t }: { t: LandingDict }) {
  const [selected, setSelected] = useState("biologi");
  const [previewed, setPreviewed] = useState(false);
  const label = t.phone.subjects.find((subject) => subject.id === selected)?.label;

  return (
    <div className="lp-float relative z-10 w-[min(68vw,250px)]">
      <div className="relative aspect-[0.5/1] rounded-[2.5rem] border-[3px] border-slate-400/80 bg-gradient-to-br from-slate-200 via-slate-600 to-slate-900 p-[6px] shadow-[0_40px_60px_-30px_rgba(20,30,60,0.6)]">
        <div className="relative h-full overflow-hidden rounded-[2.05rem] bg-[linear-gradient(165deg,#1a2878_0%,#111c60_62%,#eef4ff_100%)] text-white">
          <div aria-hidden="true" className="absolute left-1/2 top-[9px] z-20 h-[20px] w-[70px] -translate-x-1/2 rounded-full bg-black" />
          <div className="flex items-center justify-between px-4 pt-11">
            <div className="flex items-center gap-2">
              <ThemeLogo framed className="size-7" />
              <span className="flex flex-col text-[9px] leading-[1.05]"><b className="text-[10px] font-semibold">Aksara</b><span className="text-white/80">Champion</span></span>
            </div>
            <span aria-hidden="true" className="flex flex-col gap-[3.5px]"><i className="h-[1.5px] w-4 rounded bg-white"/><i className="h-[1.5px] w-4 rounded bg-white"/><i className="h-[1.5px] w-4 rounded bg-white"/></span>
          </div>
          <div className="px-3.5 pt-6">
            <p className="max-w-[180px] text-[20px] leading-[1.1] font-bold tracking-[-0.04em]">{t.phone.title}</p>
            <div className="mt-4 flex flex-col gap-1.5">
              {t.phone.subjects.map((subject) => {
                const active = selected === subject.id;
                return (
                  <button
                    type="button"
                    key={subject.id}
                    aria-pressed={active}
                    onClick={() => { setSelected(subject.id); setPreviewed(false); }}
                    className={`flex h-[42px] items-center gap-2.5 rounded-[13px] px-3 text-left text-[12px] font-semibold transition duration-200 active:scale-[0.98] ${active ? "bg-gradient-to-r from-[#69e6c2] to-[#8ef0d4] text-[#087c68]" : "bg-gradient-to-br from-white to-[#dbe7ff] text-[#172567]"}`}
                  >
                    <SubjectIcon name={subject.icon} />
                    <span className="flex-1">{subject.label}</span>
                    {active && <span className="flex size-5 items-center justify-center rounded-full bg-[#0aa779]"><Icon name="check" size={12} /></span>}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => setPreviewed((value) => !value)}
              className="mt-3 flex h-[42px] w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#52d5b6] to-[#66e4c3] text-[12px] font-bold text-[#063c4a] transition active:scale-[0.98]"
            >
              {previewed ? t.phone.ready : t.phone.next}
              <Icon name={previewed ? "check" : "arrowRight"} size={14} />
            </button>
            <p aria-live="polite" className="mt-1.5 min-h-4 text-center text-[8px] font-medium text-white/80">{previewed ? `${t.phone.previewOnly} · ${label}` : ""}</p>
          </div>
          <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-4 bg-white/90"><span className="absolute left-1/2 top-[6px] h-[3.5px] w-[70px] -translate-x-1/2 rounded-full bg-[#16245c]" /></div>
        </div>
      </div>
    </div>
  );
}

/* ---------- mini-UI pengisi (ilustrasi) ---------- */
export const FLOAT = "lp-bob absolute z-20 flex items-center gap-2.5 rounded-2xl border border-[#e6e8f2] bg-white/95 p-2.5 pr-3.5 shadow-[0_18px_40px_-18px_rgba(20,24,58,0.35)] dark:border-white/10 dark:bg-[#141c55]/95";

export function Countdown() {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    let left = 2 * 3600 + 14 * 60 + 9;
    const id = window.setInterval(() => {
      left = left > 0 ? left - 1 : 2 * 3600 + 14 * 60 + 9;
      const pad = (n: number) => String(n).padStart(2, "0");
      if (ref.current) ref.current.textContent = `${pad(Math.floor(left / 3600))}:${pad(Math.floor((left % 3600) / 60))}:${pad(left % 60)}`;
    }, 1000);
    return () => window.clearInterval(id);
  }, []);
  return <span ref={ref} className="tabular">02:14:09</span>;
}

export function HeroFloats({ t }: { t: LandingDict }) {
  const fd = (s: string) => ({ "--fd": s }) as React.CSSProperties;
  return (
    <>
      <div className={`${FLOAT} left-0 top-[14%] sm:left-[2%]`} style={fd("-0.5s")}>
        <span className="flex size-9 items-center justify-center rounded-xl bg-[#e3ff3b] text-[#252943]"><Icon name="medal" size={18} /></span>
        <span className="flex flex-col leading-tight"><span className={`text-[10.5px] ${MUTED}`}>{t.visual.rank}</span><b className={`text-[13px] font-semibold ${INK}`}>{t.visual.rankValue}</b></span>
      </div>
      <div className={`${FLOAT} right-0 top-[30%] hidden rounded-full py-2 pl-2 sm:flex`} style={fd("-2s")}>
        <span className="flex size-7 items-center justify-center rounded-full bg-[#3a4efb] text-white"><Icon name="star" size={14} /></span>
        <span className="flex flex-col leading-tight"><b className={`text-[12.5px] font-semibold ${INK}`}>{t.visual.points}</b><span className={`text-[10px] ${MUTED}`}>{t.visual.pointsSub}</span></span>
      </div>
      <div className={`${FLOAT} bottom-[16%] left-0 sm:left-[-2%]`} style={fd("-3.2s")}>
        <span className="flex size-9 items-center justify-center rounded-xl bg-[#e8f6ec] text-[#15803d] dark:bg-[#12301f] dark:text-[#4ade80]"><Icon name="check" size={18} /></span>
        <span className="flex flex-col leading-tight"><b className={`text-[13px] font-semibold ${INK}`}>{t.visual.certReady}</b><span className={`text-[10.5px] ${MUTED}`}>{t.visual.certSub}</span></span>
      </div>
      <div className={`${FLOAT} bottom-[4%] right-[2%] hidden sm:flex`} style={fd("-1.4s")}>
        <span className="flex size-9 items-center justify-center rounded-xl bg-[#eef0ff] text-[#3a4efb] dark:bg-white/10 dark:text-[#62e4d4]"><Icon name="clock" size={18} /></span>
        <span className="flex flex-col leading-tight"><span className={`text-[10.5px] ${MUTED}`}>{t.visual.examIn}</span><b className={`text-[13px] font-semibold ${INK}`}><Countdown /></b></span>
      </div>
    </>
  );
}

