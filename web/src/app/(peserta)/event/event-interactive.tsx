"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { Icon } from "@/components/ui/icon";
import { Card, IconTile, cx } from "@/components/ui/primitives";
import {
  guideTopics,
  levels,
  openEvent,
  subjectDuration,
  subjectsByLevel,
  type LevelKey,
} from "@/lib/sample/event";

/** Kartu buku panduan: tombol lanjut aktif setelah peserta menyetujui aturan. */
export function GuideCard() {
  const [agreed, setAgreed] = useState(false);

  return (
    <Card as="section" className="flex flex-col gap-4">
      <IconTile className="size-12 rounded-[14px]">
        <Icon name="book" />
      </IconTile>
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-bold">Buku panduan event</h2>
        <span className="text-[13px] text-ink-muted">PDF · wajib dibaca sebelum mendaftar</span>
      </div>
      <ul className="flex flex-col gap-2.5 text-[13px] leading-normal">
        {guideTopics.map((t) => (
          <li key={t} className="flex gap-2.5">
            <span aria-hidden="true" className="mt-[7px] size-1.5 flex-none rounded-full bg-brand-blue" />
            {t}
          </li>
        ))}
      </ul>
      <a
        href={openEvent.guideUrl}
        download
        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border-[1.5px] border-brand-blue px-4 text-sm font-bold text-brand-blue-deep hover:bg-brand-blue-soft"
      >
        <Icon name="download" size={18} />
        Unduh buku panduan (PDF)
      </a>
      <label className="flex cursor-pointer items-start gap-2.5 rounded-xl bg-canvas p-3 text-[13px] leading-normal">
        <input
          type="checkbox"
          checked={agreed}
          onChange={(e) => setAgreed(e.target.checked)}
          className="mt-0.5 size-[18px] flex-none accent-brand-blue"
        />
        Saya sudah membaca buku panduan dan menyetujui aturan event.
      </label>
      {agreed ? (
        <Link
          href="/event/daftar"
          className="mt-auto inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-brand-blue text-[15px] font-bold text-white hover:bg-brand-blue-deep"
        >
          Lanjut pilih mapel <Icon name="arrowRight" size={18} />
        </Link>
      ) : (
        <span
          aria-disabled="true"
          className="mt-auto flex min-h-12 items-center justify-center rounded-xl bg-brand-mist text-[15px] font-bold text-ink-muted"
        >
          Lanjut pilih mapel
        </span>
      )}
    </Card>
  );
}

/** Daftar mapel per jenjang dengan tab. */
export function SubjectsByLevel() {
  const [level, setLevel] = useState<LevelKey>("SMA");
  const panelId = useId();

  return (
    <Card as="section" className="flex flex-col gap-[18px]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold">Mapel per jenjang</h2>
        <div
          role="tablist"
          aria-label="Jenjang"
          className="flex max-w-full gap-1.5 overflow-x-auto rounded-[14px] bg-canvas p-1"
        >
          {levels.map((lv) => {
            const selected = lv.key === level;
            return (
              <button
                key={lv.key}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls={panelId}
                onClick={() => setLevel(lv.key)}
                className={cx(
                  "min-h-10 flex-none rounded-[10px] px-3.5 text-[13px] font-bold whitespace-nowrap transition",
                  selected ? "bg-brand-navy text-white" : "text-ink-muted hover:text-ink",
                )}
              >
                {lv.label}
              </button>
            );
          })}
        </div>
      </div>
      <ul id={panelId} role="tabpanel" className="flex flex-wrap gap-2.5">
        {subjectsByLevel[level].map((name) => (
          <li
            key={name}
            className="inline-flex items-center gap-2 rounded-xl border border-line px-3.5 py-2.5 text-sm font-semibold"
          >
            <span aria-hidden="true" className="size-2 rounded-full bg-brand-blue" />
            {name}
            <span className="text-xs font-medium text-ink-muted">
              {subjectDuration(name)} mnt
            </span>
          </li>
        ))}
      </ul>
    </Card>
  );
}
