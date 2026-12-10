"use client";

/**
 * Komponen & util bersama halaman Bank Soal, Kelola Soal, Penilaian,
 * Ranking, dan Sertifikat (DATA DEMO).
 */

import { useState } from "react";
import { cx } from "@/components/ui/primitives";
import { Icon } from "@/components/ui/icon";
import {
  QUESTION_COUNT,
  difficultyForNumber,
  difficultyLabel,
  pointsOf,
  type Difficulty,
} from "@/lib/sample/admin-data/event-mapel";
import type { ExamPackage, Question } from "@/lib/sample/admin-data/soal";

/* ---------- Progres simulasi (dipanggil dari event handler / timer) ---------- */

/** Menjalankan progres palsu 0→100; setState hanya terjadi di callback timer. */
export function simulate({
  step = 10,
  ms = 280,
  onStep,
  onDone,
}: {
  step?: number;
  ms?: number;
  onStep: (pct: number) => void;
  onDone: () => void;
}) {
  let pct = 0;
  let t: ReturnType<typeof setTimeout>;
  const tick = () => {
    pct = Math.min(100, pct + step);
    onStep(pct);
    if (pct < 100) t = setTimeout(tick, ms);
    else onDone();
  };
  t = setTimeout(tick, ms);
  return () => clearTimeout(t);
}

/** Waktu sekarang (hanya untuk event handler, bukan render). */
export const nowIso = () => new Date().toISOString();

export function downloadText(filename: string, text: string, type = "text/csv;charset=utf-8") {
  const blob = new Blob(["﻿" + text], { type });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}

/* ---------- Kesulitan ---------- */

const diffTone: Record<Difficulty, string> = {
  EASY: "bg-success-soft text-success",
  MEDIUM: "bg-brand-blue-soft text-brand-blue-deep",
  HARD: "bg-warning-soft text-warning",
  VERY_HARD: "bg-danger-soft text-danger",
};
export const diffBar: Record<Difficulty, string> = {
  EASY: "bg-success",
  MEDIUM: "bg-brand-blue",
  HARD: "bg-warning",
  VERY_HARD: "bg-danger",
};

export function DifficultyBadge({ d, showPoints = false }: { d: Difficulty; showPoints?: boolean }) {
  return (
    <span className={cx("inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap", diffTone[d])}>
      {difficultyLabel[d]}
      {showPoints && <span className="opacity-70">· {pointsOf(d)} poin</span>}
    </span>
  );
}

/* ---------- Validasi paket (FSD C.8 langkah 4) ---------- */

export type SlotIssue = { n: number; msg: string };

export function validatePackage(p: Pick<ExamPackage, "slots" | "level" | "subject">, qmap: Map<string, Question>): SlotIssue[] {
  const issues: SlotIssue[] = [];
  const seen = new Map<string, number>();
  for (let i = 0; i < QUESTION_COUNT; i++) {
    const n = i + 1;
    const id = p.slots[i];
    if (!id) {
      issues.push({ n, msg: "Nomor kosong" });
      continue;
    }
    const q = qmap.get(id);
    if (!q) {
      issues.push({ n, msg: "Soal tidak ditemukan" });
      continue;
    }
    const need = difficultyForNumber(n);
    if (q.level !== p.level || q.subject !== p.subject) issues.push({ n, msg: "Mapel/jenjang tidak sesuai paket" });
    if (q.difficulty !== need)
      issues.push({ n, msg: `Tingkat ${difficultyLabel[q.difficulty]} di rentang ${difficultyLabel[need]}` });
    if (q.status !== "APPROVED") issues.push({ n, msg: "Soal belum disetujui (READY)" });
    if (seen.has(id)) issues.push({ n, msg: `Soal ganda dengan nomor ${seen.get(id)}` });
    else seen.set(id, n);
    if (q.options.length < 4 || q.options.length > 5) issues.push({ n, msg: "Jumlah opsi harus 4–5" });
  }
  return issues;
}

export const filledCount = (slots: (string | null)[]) => slots.filter(Boolean).length;

/* ---------- Pratinjau soal seperti dilihat peserta ---------- */

export function QuestionPreview({
  q,
  number = 1,
  showKeyToggle = true,
}: {
  q: Pick<Question, "stem" | "options" | "correct" | "subject" | "level" | "difficulty">;
  number?: number;
  showKeyToggle?: boolean;
}) {
  const [picked, setPicked] = useState<number | null>(null);
  const [showKey, setShowKey] = useState(false);
  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-[24px] border border-line-soft bg-canvas/60 p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
          <span className="font-medium text-ink">
            Soal {number} dari {QUESTION_COUNT}
          </span>
          <span>
            {q.subject} · {q.level}
          </span>
        </div>
        <p className="text-[15px] leading-relaxed whitespace-pre-wrap text-ink">{q.stem || "Stem soal belum diisi."}</p>
        <div className="mt-4 flex flex-col gap-2" role="radiogroup" aria-label="Pilihan jawaban">
          {q.options.map((o, i) => {
            const on = picked === i;
            const key = showKey && i === q.correct;
            return (
              <button
                key={i}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => setPicked(i)}
                className={cx(
                  "flex min-h-12 items-center gap-3 rounded-2xl border px-3 py-2.5 text-left text-sm transition",
                  on ? "border-brand-navy bg-surface shadow-sm" : "border-line bg-surface hover:border-ink-muted",
                  key && "ring-2 ring-success",
                )}
              >
                <span
                  className={cx(
                    "flex size-8 flex-none items-center justify-center rounded-full text-xs font-semibold",
                    on ? "bg-brand-navy text-white" : "bg-canvas text-ink-muted",
                  )}
                >
                  {String.fromCharCode(65 + i)}
                </span>
                <span className="flex-1">{o || <em className="text-ink-muted">Opsi kosong</em>}</span>
                {key && <Icon name="check" size={16} className="text-success" />}
              </button>
            );
          })}
        </div>
      </div>
      {showKeyToggle && (
        <label className="flex min-h-11 items-center gap-2 text-sm text-ink-muted">
          <input type="checkbox" className="size-4 accent-brand-navy" checked={showKey} onChange={(e) => setShowKey(e.target.checked)} />
          Tampilkan kunci jawaban (hanya terlihat oleh Examiner/Super Admin)
        </label>
      )}
    </div>
  );
}

/* ---------- Bar horizontal kecil ---------- */

export function MiniBars({
  items,
  max,
}: {
  items: { label: string; value: number; className: string; hint?: string }[];
  max?: number;
}) {
  const top = max ?? Math.max(1, ...items.map((i) => i.value));
  return (
    <ul className="flex flex-col gap-3">
      {items.map((it) => (
        <li key={it.label} className="flex flex-col gap-1.5">
          <div className="flex items-baseline justify-between gap-2 text-sm">
            <span>{it.label}</span>
            <span className="tabular text-ink-muted">
              <span className="font-semibold text-ink">{it.value}</span>
              {it.hint && <span> {it.hint}</span>}
            </span>
          </div>
          <div className="h-2 rounded-full bg-canvas">
            <div className={cx("h-2 rounded-full transition-all", it.className)} style={{ width: `${Math.min(100, (it.value / top) * 100)}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Kotak informasi kosong. */
export function EmptyState({ icon = "info", title, text, children }: { icon?: "info" | "search" | "layers" | "medal" | "card"; title: string; text?: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-[24px] bg-canvas px-4 py-10 text-center">
      <Icon name={icon} size={24} className="text-ink-muted" />
      <span className="text-sm font-medium">{title}</span>
      {text && <span className="max-w-md text-xs text-ink-muted">{text}</span>}
      {children && <div className="mt-2 flex flex-wrap justify-center gap-2">{children}</div>}
    </div>
  );
}
