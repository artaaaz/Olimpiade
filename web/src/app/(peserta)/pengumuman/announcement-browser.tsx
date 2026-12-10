"use client";

import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Icon } from "@/components/ui/icon";
import { Badge, Button, Card, cx } from "@/components/ui/primitives";
import {
  announcementCategoryTone,
  type AnnouncementCategory,
} from "@/lib/sample/pengumuman";

export type AnnouncementListItem = {
  slug: string;
  title: string;
  summary: string;
  event: string;
  category: AnnouncementCategory;
  dateLabel: string;
};

const ALL = "Semua";

function ChipGroup({
  label,
  options,
  value,
  onChange,
  pillId,
}: {
  label: string;
  options: string[];
  value: string;
  onChange: (v: string) => void;
  pillId: string;
}) {
  const reduce = useReducedMotion();
  return (
    <div className="flex flex-col gap-2">
      <span className="text-xs font-semibold text-ink-muted">{label}</span>
      <div
        role="radiogroup"
        aria-label={label}
        className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0"
      >
        {options.map((o) => {
          const active = o === value;
          return (
            <button
              key={o}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onChange(o)}
              className={cx(
                "relative min-h-11 flex-none rounded-full px-4 text-[13px] font-semibold whitespace-nowrap transition-colors",
                active
                  ? "text-white"
                  : "border border-line bg-surface text-ink-muted hover:text-ink",
              )}
            >
              {active && (
                <motion.span
                  layoutId={pillId}
                  className="absolute inset-0 rounded-full bg-brand-navy"
                  transition={
                    reduce ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 34 }
                  }
                />
              )}
              <span className="relative">{o}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function AnnouncementBrowser({ items }: { items: AnnouncementListItem[] }) {
  const reduce = useReducedMotion();
  const [event, setEvent] = useState(ALL);
  const [category, setCategory] = useState(ALL);

  const events = [ALL, ...Array.from(new Set(items.map((i) => i.event)))];
  const categories = [ALL, ...Array.from(new Set(items.map((i) => i.category)))];
  const shown = items.filter(
    (i) => (event === ALL || i.event === event) && (category === ALL || i.category === category),
  );
  const filtered = event !== ALL || category !== ALL;

  return (
    <section aria-labelledby="semua-pengumuman" className="flex flex-col gap-5">
      <Card className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="semua-pengumuman" className="text-lg font-semibold tracking-tight">
            Semua pengumuman
          </h2>
          <div className="flex items-center gap-2">
            <span className="text-xs text-ink-muted" aria-live="polite">
              {shown.length} pengumuman
            </span>
            {filtered && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setEvent(ALL);
                  setCategory(ALL);
                }}
              >
                <Icon name="close" size={14} />
                Reset
              </Button>
            )}
          </div>
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <ChipGroup
            label="Event"
            options={events}
            value={event}
            onChange={setEvent}
            pillId="pengumuman-event-pill"
          />
          <ChipGroup
            label="Kategori"
            options={categories}
            value={category}
            onChange={setCategory}
            pillId="pengumuman-kategori-pill"
          />
        </div>
      </Card>

      {shown.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-3xl border border-dashed border-line-strong bg-surface px-6 py-12 text-center">
          <span className="flex size-14 items-center justify-center rounded-2xl bg-brand-blue-soft text-brand-blue">
            <Icon name="info" size={26} />
          </span>
          <p className="text-base font-semibold">Belum ada pengumuman</p>
          <p className="max-w-sm text-sm text-ink-muted">
            Tidak ada pengumuman untuk filter ini. Coba pilih event atau kategori lain.
          </p>
          <Button
            variant="outline"
            onClick={() => {
              setEvent(ALL);
              setCategory(ALL);
            }}
          >
            Reset filter
          </Button>
        </div>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
          <AnimatePresence initial={false} mode="popLayout">
            {shown.map((a) => (
              <motion.li
                key={a.slug}
                layout={!reduce}
                initial={reduce ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, scale: 0.98 }}
                transition={{ duration: 0.2 }}
              >
                <Link
                  href={`/pengumuman/${a.slug}`}
                  className="group flex h-full flex-col gap-3 rounded-[28px] bg-surface p-5 shadow-[0_1px_2px_rgba(37,41,67,0.04),0_8px_24px_rgba(37,41,67,0.04)] transition hover:shadow-[0_2px_4px_rgba(37,41,67,0.06),0_16px_36px_rgba(37,41,67,0.08)] focus-visible:outline-2 focus-visible:outline-brand-blue sm:p-6"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={announcementCategoryTone[a.category]}>{a.category}</Badge>
                    <span className="text-xs text-ink-muted">{a.dateLabel}</span>
                  </div>
                  <h3 className="text-base leading-snug font-semibold tracking-tight sm:text-[17px]">
                    {a.title}
                  </h3>
                  <p className="line-clamp-3 text-sm leading-relaxed text-ink-muted">
                    {a.summary}
                  </p>
                  <div className="mt-auto flex items-center justify-between gap-3 pt-2 text-xs">
                    <span className="flex min-w-0 items-center gap-1.5 text-ink-muted">
                      <Icon name="calendar" size={14} className="flex-none" />
                      <span className="truncate">{a.event}</span>
                    </span>
                    <span className="flex flex-none items-center gap-1 font-bold text-brand-blue-deep">
                      Baca
                      <Icon
                        name="arrowRight"
                        size={14}
                        className="transition-transform group-hover:translate-x-0.5"
                      />
                    </span>
                  </div>
                </Link>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      )}
    </section>
  );
}
