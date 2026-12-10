"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Icon } from "@/components/ui/icon";
import { ButtonLink, cx } from "@/components/ui/primitives";
import PaperConfetti, { type PaperConfettiHandle } from "@/components/reactbits/PaperConfetti";
import { levelOf, type ExamPackage } from "@/lib/sample/ujian";

/*
 * Ruang ujian (tampilan + perilaku sisi klien).
 * Untuk sementara jawaban disimpan di localStorage perangkat. Pada modul ujian
 * sebenarnya, setiap pilihan dikirim ke API autosave dan timer mengikuti jam server.
 */

type Saved = {
  endsAt: number;
  answers: Record<number, number>;
  flags: Record<number, boolean>;
  cur: number;
};

const storageKey = (code: string) => `ac-ujian-${code}`;

function loadSaved(exam: ExamPackage): Saved {
  try {
    const raw = localStorage.getItem(storageKey(exam.code));
    if (raw) return JSON.parse(raw) as Saved;
  } catch {
    // data rusak: mulai baru
  }
  return {
    endsAt: Date.now() + exam.durationMinutes * 60_000,
    answers: {},
    flags: {},
    cur: 1,
  };
}

function formatClock(totalSeconds: number) {
  const s = Math.max(0, totalSeconds);
  const hh = String(Math.floor(s / 3600)).padStart(2, "0");
  const mm = String(Math.floor((s % 3600) / 60)).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  return `${hh}:${mm}:${ss}`;
}

export function ExamRoom({ exam }: { exam: ExamPackage }) {
  const total = exam.questions.length;
  const [initial] = useState(() => loadSaved(exam));
  const endsAt = initial.endsAt;

  const [cur, setCur] = useState(initial.cur);
  const [answers, setAnswers] = useState(initial.answers);
  const [flags, setFlags] = useState(initial.flags);
  const [now, setNow] = useState(() => Date.now());
  const [saving, setSaving] = useState(false);
  const [online, setOnline] = useState(() => navigator.onLine);
  const [leftCount, setLeftCount] = useState(0);
  const [showLeaveWarning, setShowLeaveWarning] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const remaining = Math.ceil((endsAt - now) / 1000);
  const timeUp = remaining <= 0;
  const finished = submitted || timeUp;

  // Timer berjalan tiap detik.
  useEffect(() => {
    if (finished) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [finished]);

  // Simpan progres ke perangkat setiap ada perubahan.
  useEffect(() => {
    if (finished) {
      localStorage.removeItem(storageKey(exam.code));
      return;
    }
    const data: Saved = { endsAt, answers, flags, cur };
    localStorage.setItem(storageKey(exam.code), JSON.stringify(data));
  }, [exam.code, endsAt, answers, flags, cur, finished]);

  // Status koneksi.
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);

  // Catat saat peserta meninggalkan tab; tampilkan peringatan saat kembali.
  useEffect(() => {
    if (finished) return;
    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        setLeftCount((c) => c + 1);
      } else {
        setShowLeaveWarning(true);
      }
    };
    const onBeforeUnload = (e: BeforeUnloadEvent) => e.preventDefault();
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("beforeunload", onBeforeUnload);
    };
  }, [finished]);

  useEffect(() => () => clearTimeout(saveTimer.current), []);

  function pick(option: number) {
    setAnswers((a) => ({ ...a, [cur]: option }));
    setSaving(true);
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => setSaving(false), 500);
  }

  function go(n: number) {
    setCur(Math.min(total, Math.max(1, n)));
    setNavOpen(false);
  }

  const answeredCount = Object.keys(answers).length;
  const flaggedCount = Object.values(flags).filter(Boolean).length;

  if (finished) {
    return (
      <Finished
        exam={exam}
        timeUp={timeUp && !submitted}
        answered={answeredCount}
        total={total}
        leftCount={leftCount}
      />
    );
  }

  const question = exam.questions[cur - 1]!;
  const { level, points } = levelOf(cur);
  const isFlagged = !!flags[cur];

  const timerTone =
    remaining <= 60 ? "danger" : remaining <= 600 ? "warning" : "normal";
  const timerClass = {
    normal: "bg-canvas text-ink",
    warning: "bg-warning-soft text-warning",
    danger: "bg-danger-soft text-danger",
  }[timerTone];

  const saveState = !online
    ? { text: "Offline — jawaban disimpan di perangkat", short: "Offline", color: "text-warning", dot: "bg-warning" }
    : saving
      ? { text: "Menyimpan…", short: "Menyimpan…", color: "text-ink-muted", dot: "bg-ink-muted" }
      : { text: "Tersimpan", short: "Tersimpan", color: "text-success", dot: "bg-success" };

  return (
    <div className="flex min-h-screen flex-col pb-24 lg:pb-0">
      {/* Header lengket: timer selalu terlihat */}
      <header className="sticky top-0 z-30 border-b border-line bg-surface">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2.5 px-4 py-3 sm:px-6 lg:px-8">
          <span className="bg-brand-gradient flex size-[38px] flex-none items-center justify-center rounded-[11px] text-[15px] font-semibold text-white">
            AC
          </span>
          <span className="flex min-w-0 flex-[1_1_160px] flex-col">
            <span className="truncate text-[15px] font-semibold sm:text-base">
              {exam.subject} · {exam.level}
            </span>
            <span className="truncate text-xs text-ink-muted">{exam.eventName}</span>
          </span>

          <div className="flex w-full items-center gap-2.5 sm:w-auto">
            <span
              role="status"
              aria-live="polite"
              className={cx("mr-auto inline-flex items-center gap-1.5 text-[13px] font-bold sm:mr-0", saveState.color)}
            >
              <span className={cx("size-2 rounded-full", saveState.dot)} aria-hidden="true" />
              <span className="sm:hidden">{saveState.short}</span>
              <span className="hidden sm:inline">{saveState.text}</span>
            </span>
            <span
              className={cx(
                "tabular inline-flex min-h-11 items-center gap-2 rounded-xl px-3.5 text-base font-semibold sm:px-4 sm:text-lg",
                timerClass,
              )}
            >
              <Icon name="clock" size={18} />
              <span className="sr-only">Sisa waktu</span>
              <time>{formatClock(remaining)}</time>
            </span>
            <button
              type="button"
              onClick={() => setConfirmOpen(true)}
              className="min-h-11 rounded-xl bg-brand-navy px-4 text-sm font-bold text-white hover:bg-[#1b1e33] sm:px-[18px]"
            >
              Kumpulkan
            </button>
          </div>
        </div>
        {timerTone !== "normal" && (
          <div
            role="alert"
            className={cx("px-4 py-2.5 text-[13px] font-bold sm:px-6 lg:px-8", timerClass)}
          >
            {timerTone === "danger"
              ? "Waktu tersisa kurang dari 1 menit. Jawaban yang sudah dipilih akan dikumpulkan otomatis."
              : "Waktu tersisa kurang dari 10 menit."}
          </div>
        )}
      </header>

      <div className="flex flex-1 flex-col items-start gap-5 px-4 pt-5 sm:px-6 lg:flex-row lg:px-8 lg:pt-6 lg:pb-8">
        {/* Soal */}
        <section
          aria-labelledby="judul-soal"
          className="flex w-full min-w-0 flex-1 flex-col gap-[22px] rounded-3xl border border-line bg-surface p-5 sm:p-7"
        >
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 id="judul-soal" className="text-sm font-semibold">
              Soal {cur} dari {total}
            </h2>
            <span className="rounded-full bg-brand-blue-soft px-2.5 py-1 text-xs font-bold text-brand-blue-deep">
              {level} · {points} poin
            </span>
            {isFlagged && (
              <span className="rounded-full bg-brand-lime px-2.5 py-1 text-xs font-bold text-brand-navy">
                Ragu-ragu
              </span>
            )}
          </div>

          <p id="teks-soal" className="max-w-[720px] text-base leading-[1.7] sm:text-lg">
            {question.text}
          </p>

          <div
            role="radiogroup"
            aria-labelledby="teks-soal"
            className="flex max-w-[720px] flex-col gap-2.5"
          >
            {question.options.map((label, i) => {
              const checked = answers[cur] === i;
              const key = "ABCDE"[i];
              return (
                <label
                  key={`${cur}-${i}`}
                  className={cx(
                    "flex min-h-14 cursor-pointer items-center gap-3.5 rounded-[14px] border-2 px-4 py-2.5 text-[15px] transition has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brand-blue sm:text-base",
                    checked
                      ? "border-brand-blue bg-brand-blue-soft"
                      : "border-line bg-surface hover:border-line-strong",
                  )}
                >
                  <input
                    type="radio"
                    name={`soal-${cur}`}
                    value={i}
                    checked={checked}
                    onChange={() => pick(i)}
                    className="sr-only"
                  />
                  <span
                    aria-hidden="true"
                    className={cx(
                      "flex size-8 flex-none items-center justify-center rounded-[10px] text-sm font-semibold",
                      checked ? "bg-brand-blue text-white" : "bg-canvas text-ink",
                    )}
                  >
                    {key}
                  </span>
                  <span>
                    <span className="sr-only">Opsi {key}: </span>
                    {label}
                  </span>
                </label>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-line-soft pt-[18px]">
            <button
              type="button"
              onClick={() => go(cur - 1)}
              disabled={cur === 1}
              className="hidden min-h-12 items-center gap-1.5 rounded-xl border border-line bg-surface px-5 text-sm font-bold hover:bg-canvas disabled:opacity-40 lg:inline-flex"
            >
              <Icon name="chevronLeft" size={18} /> Sebelumnya
            </button>
            <button
              type="button"
              onClick={() => setFlags((f) => ({ ...f, [cur]: !isFlagged }))}
              aria-pressed={isFlagged}
              className={cx(
                "inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border-2 px-[18px] text-sm font-bold sm:w-auto",
                isFlagged
                  ? "border-brand-navy bg-brand-lime text-brand-navy"
                  : "border-line bg-surface hover:bg-canvas",
              )}
            >
              <Icon name="flag" size={18} />
              {isFlagged ? "Ditandai ragu-ragu" : "Tandai ragu-ragu"}
            </button>
            <button
              type="button"
              onClick={() => go(cur + 1)}
              disabled={cur === total}
              className="hidden min-h-12 items-center gap-1.5 rounded-xl bg-brand-blue px-[22px] text-sm font-bold text-white hover:bg-brand-blue-deep disabled:opacity-40 lg:inline-flex"
            >
              Selanjutnya <Icon name="chevronRight" size={18} />
            </button>
          </div>
        </section>

        {/* Navigator nomor: panel samping di desktop */}
        <aside className="sticky top-[88px] hidden w-[320px] flex-none flex-col gap-4 rounded-3xl border border-line bg-surface p-6 lg:flex">
          <Navigator
            total={total}
            cur={cur}
            answers={answers}
            flags={flags}
            answeredCount={answeredCount}
            onGo={go}
          />
        </aside>
      </div>

      {/* Bar bawah untuk HP & tablet */}
      <nav
        aria-label="Navigasi soal"
        className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-2 border-t border-line bg-surface px-4 py-3 lg:hidden"
      >
        <button
          type="button"
          onClick={() => go(cur - 1)}
          disabled={cur === 1}
          aria-label="Soal sebelumnya"
          className="flex size-12 flex-none items-center justify-center rounded-xl border border-line disabled:opacity-40"
        >
          <Icon name="chevronLeft" />
        </button>
        <button
          type="button"
          onClick={() => setNavOpen(true)}
          aria-haspopup="dialog"
          className="tabular flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl border border-line text-sm font-bold"
        >
          Nomor soal · {answeredCount}/{total} dijawab
          {flaggedCount > 0 && (
            <span className="rounded-full bg-brand-lime px-2 py-0.5 text-xs text-brand-navy">
              {flaggedCount} ragu
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => go(cur + 1)}
          disabled={cur === total}
          aria-label="Soal selanjutnya"
          className="flex size-12 flex-none items-center justify-center rounded-xl bg-brand-blue text-white disabled:opacity-40"
        >
          <Icon name="chevronRight" />
        </button>
      </nav>

      <Modal open={navOpen} onClose={() => setNavOpen(false)} variant="sheet" title="Nomor soal">
        <Navigator
          total={total}
          cur={cur}
          answers={answers}
          flags={flags}
          answeredCount={answeredCount}
          onGo={go}
          onClose={() => setNavOpen(false)}
        />
      </Modal>

      <Modal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Kumpulkan ujian sekarang?"
      >
        <div className="flex flex-col gap-4">
          <span className="flex size-[52px] items-center justify-center rounded-2xl bg-brand-blue-soft text-brand-blue">
            <Icon name="clipboard" size={24} />
          </span>
          <h2 className="text-xl font-semibold">Kumpulkan ujian sekarang?</h2>
          <dl className="grid grid-cols-3 gap-2 text-center">
            {[
              { l: "Dijawab", v: answeredCount },
              { l: "Kosong", v: total - answeredCount },
              { l: "Ragu-ragu", v: flaggedCount },
            ].map((x) => (
              <div key={x.l} className="flex flex-col-reverse gap-0.5 rounded-xl bg-canvas p-3">
                <dt className="text-xs font-semibold text-ink-muted">{x.l}</dt>
                <dd className="tabular text-xl font-semibold">{x.v}</dd>
              </div>
            ))}
          </dl>
          <p className="text-sm leading-relaxed text-ink-muted">
            Setelah dikumpulkan, jawaban tidak dapat diubah lagi. Soal kosong
            bernilai 0.
          </p>
          <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => setConfirmOpen(false)}
              className="min-h-12 rounded-xl border border-line px-5 text-sm font-bold hover:bg-canvas"
            >
              Periksa lagi
            </button>
            <button
              type="button"
              onClick={() => {
                setConfirmOpen(false);
                setSubmitted(true);
              }}
              className="min-h-12 rounded-xl bg-brand-navy px-5 text-sm font-bold text-white hover:bg-[#1b1e33]"
            >
              Ya, kumpulkan
            </button>
          </div>
        </div>
      </Modal>

      <Modal
        open={showLeaveWarning}
        onClose={() => setShowLeaveWarning(false)}
        title="Kamu keluar dari halaman ujian"
        role="alertdialog"
      >
        <div className="flex flex-col gap-3.5">
          <span className="flex size-[52px] items-center justify-center rounded-2xl bg-warning-soft text-warning">
            <Icon name="warning" size={24} />
          </span>
          <h2 className="text-xl font-semibold">Kamu keluar dari halaman ujian</h2>
          <p className="text-sm leading-relaxed text-ink-muted">
            Aktivitas ini tercatat sesuai aturan ujian ({leftCount}× keluar).
            Timer tetap berjalan dan jawabanmu tetap tersimpan.
          </p>
          <button
            type="button"
            autoFocus
            onClick={() => setShowLeaveWarning(false)}
            className="min-h-12 rounded-xl bg-brand-blue text-[15px] font-bold text-white hover:bg-brand-blue-deep"
          >
            Kembali mengerjakan
          </button>
        </div>
      </Modal>
    </div>
  );
}

function Navigator({
  total,
  cur,
  answers,
  flags,
  answeredCount,
  onGo,
  onClose,
}: {
  total: number;
  cur: number;
  answers: Record<number, number>;
  flags: Record<number, boolean>;
  answeredCount: number;
  onGo: (n: number) => void;
  onClose?: () => void;
}) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-bold">Nomor soal</h2>
        <span className="tabular ml-auto text-[13px] font-bold text-ink-muted">
          {answeredCount}/{total} dijawab
        </span>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup daftar nomor soal"
            className="-mr-2 flex size-11 items-center justify-center rounded-xl text-ink-muted hover:bg-canvas"
          >
            <Icon name="close" />
          </button>
        )}
      </div>
      <div className="grid grid-cols-6 gap-2">
        {Array.from({ length: total }, (_, k) => {
          const n = k + 1;
          const done = answers[n] !== undefined;
          const here = n === cur;
          const flag = !!flags[n];
          return (
            <button
              key={n}
              type="button"
              onClick={() => onGo(n)}
              aria-current={here ? "step" : undefined}
              aria-label={`Soal ${n}${done ? ", sudah dijawab" : ", belum dijawab"}${flag ? ", ditandai ragu-ragu" : ""}`}
              className={cx(
                "tabular relative h-11 rounded-[10px] border-2 text-sm font-bold",
                here
                  ? "border-brand-navy bg-surface text-ink"
                  : done
                    ? "border-brand-blue bg-brand-blue text-white"
                    : "border-line-strong bg-surface text-ink",
              )}
            >
              {n}
              {flag && (
                <span
                  aria-hidden="true"
                  className="absolute -top-[5px] -right-[5px] size-3 rounded-full border-2 border-brand-navy bg-brand-lime"
                />
              )}
            </button>
          );
        })}
      </div>
      <ul className="grid grid-cols-2 gap-2 border-t border-line-soft pt-3.5 text-xs text-ink-muted lg:grid-cols-1">
        <Legend swatch={<span className="size-4 rounded-[5px] bg-brand-blue" />}>Sudah dijawab</Legend>
        <Legend swatch={<span className="size-4 rounded-[5px] border-2 border-brand-navy bg-surface" />}>Sedang dibuka</Legend>
        <Legend swatch={<span className="size-3 rounded-full border-2 border-brand-navy bg-brand-lime" />}>Ditandai ragu-ragu</Legend>
        <Legend swatch={<span className="size-4 rounded-[5px] border border-line-strong bg-surface" />}>Belum dijawab</Legend>
      </ul>
    </div>
  );
}

function Legend({ swatch, children }: { swatch: ReactNode; children: ReactNode }) {
  return (
    <li className="flex items-center gap-2">
      <span aria-hidden="true" className="flex w-4 justify-center">
        {swatch}
      </span>
      {children}
    </li>
  );
}

/** Dialog modal berbasis <dialog> bawaan: fokus terkunci & tombol Escape. */
function Modal({
  open,
  onClose,
  title,
  role,
  variant = "center",
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  role?: "alertdialog";
  variant?: "center" | "sheet";
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      role={role}
      aria-label={title}
      aria-describedby={titleId}
      onClose={onClose}
      onClick={(e) => {
        // Klik di latar (di luar konten) menutup dialog, kecuali peringatan.
        if (e.target === ref.current && role !== "alertdialog") onClose();
      }}
      className={cx(
        "bg-surface text-ink backdrop:bg-brand-navy/55",
        variant === "center"
          ? "m-auto w-[calc(100%-32px)] max-w-[440px] rounded-3xl p-6 sm:p-7"
          : "mx-0 mt-auto mb-0 w-full max-w-none rounded-t-3xl p-5 pb-8",
      )}
    >
      <span id={titleId} className="sr-only">
        {title}
      </span>
      {open && children}
    </dialog>
  );
}

function Finished({
  exam,
  timeUp,
  answered,
  total,
  leftCount,
}: {
  exam: ExamPackage;
  timeUp: boolean;
  answered: number;
  total: number;
  leftCount: number;
}) {
  // React Bits PaperConfetti: perayaan otomatis saat ujian selesai dikumpulkan.
  const confettiRef = useRef<PaperConfettiHandle>(null);
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden p-4 sm:p-6">
      <PaperConfetti
        ref={confettiRef}
        colors={["#3A4EFB", "#33A4FA", "#E3FF3B", "#252943", "#FFFFFF"]}
        count={200}
        finish="mixed"
      />
      <div className="flex w-full max-w-[480px] flex-col items-start gap-5 rounded-3xl border border-line bg-surface p-6 sm:p-8">
        <span className="flex size-14 items-center justify-center rounded-2xl bg-success-soft text-success">
          <Icon name="check" size={28} />
        </span>
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-semibold tracking-tight">
            {timeUp ? "Waktu habis, ujian dikumpulkan" : "Ujian berhasil dikumpulkan"}
          </h1>
          <p className="text-sm leading-relaxed text-ink-muted">
            {exam.subject} · {exam.level}. Kamu menjawab{" "}
            <strong className="text-ink">
              {answered} dari {total}
            </strong>{" "}
            soal{leftCount > 0 ? `, dan tercatat ${leftCount}× keluar dari halaman ujian` : ""}.
            Hasil diumumkan H+1 di menu Hasil &amp; Sertifikat.
          </p>
        </div>
        <div className="flex w-full flex-col gap-2.5 sm:flex-row">
          <ButtonLink href="/kompetisi" variant="navy" className="w-full sm:w-auto">
            Kembali ke My Competition
          </ButtonLink>
          <Link
            href="/beranda"
            className="inline-flex min-h-11 items-center justify-center rounded-xl border border-line px-[18px] text-sm font-bold hover:bg-canvas"
          >
            Ke Beranda
          </Link>
          <button
            type="button"
            onClick={() => confettiRef.current?.cannons()}
            className="inline-flex min-h-11 items-center justify-center rounded-xl bg-brand-lime px-[18px] text-sm font-bold text-brand-navy hover:brightness-95"
          >
            Rayakan lagi
          </button>
        </div>
      </div>
    </main>
  );
}
