"use client";

import { useId, useState, type KeyboardEvent, type ReactNode } from "react";
import { Icon } from "@/components/ui/icon";
import { cx } from "@/components/ui/primitives";
import {
  publishedSubjects,
  resultSubjects,
  type ResultSubject,
} from "@/lib/sample/hasil";

/**
 * Tab mata pelajaran. Konten hasil (server component) dikirim lewat props;
 * mapel yang belum diumumkan menampilkan keadaan kosong.
 */
export function SubjectTabs({
  results,
}: {
  results: Partial<Record<ResultSubject, ReactNode>>;
}) {
  const [active, setActive] = useState<ResultSubject>(resultSubjects[0]);
  const baseId = useId();
  const isPublished = publishedSubjects.includes(active);

  // Navigasi panah kiri/kanan antar tab (pola ARIA tabs).
  function onKeyDown(e: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const dir = e.key === "ArrowRight" ? 1 : -1;
    const next = (index + dir + resultSubjects.length) % resultSubjects.length;
    setActive(resultSubjects[next]);
    document.getElementById(`${baseId}-tab-${next}`)?.focus();
  }

  return (
    <>
      <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <div
          role="tablist"
          aria-label="Mata pelajaran"
          className="inline-flex gap-1.5 rounded-[14px] border border-line bg-surface p-1"
        >
          {resultSubjects.map((s, i) => {
            const selected = s === active;
            return (
              <button
                key={s}
                id={`${baseId}-tab-${i}`}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls={`${baseId}-panel`}
                tabIndex={selected ? 0 : -1}
                onClick={() => setActive(s)}
                onKeyDown={(e) => onKeyDown(e, i)}
                className={cx(
                  "min-h-11 rounded-[10px] px-3.5 text-[13px] font-bold whitespace-nowrap transition-colors",
                  selected
                    ? "bg-brand-navy text-white"
                    : "text-ink-muted hover:bg-canvas hover:text-ink",
                )}
              >
                {s}
              </button>
            );
          })}
        </div>
      </div>

      <div
        id={`${baseId}-panel`}
        role="tabpanel"
        aria-labelledby={`${baseId}-tab-${resultSubjects.indexOf(active)}`}
        className="flex flex-col gap-5"
      >
        {isPublished && results[active] ? (
          results[active]
        ) : (
          <section className="flex flex-col items-center gap-3 rounded-3xl border border-dashed border-line-strong bg-surface px-6 py-12 text-center sm:px-7">
            <span className="flex size-14 items-center justify-center rounded-2xl bg-brand-blue-soft text-brand-blue">
              <Icon name="clock" size={26} />
            </span>
            <h2 className="text-lg font-bold">Hasil {active} belum diumumkan</h2>
            <p className="max-w-[420px] text-sm leading-relaxed text-ink-muted">
              Hasil akan tampil di sini 1 hari setelah ujian. Kamu juga akan
              menerima notifikasi.
            </p>
          </section>
        )}
      </div>
    </>
  );
}
