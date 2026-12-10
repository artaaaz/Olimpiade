"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useAnimationControls, useReducedMotion } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowLeft01Icon,
  CheckmarkCircle02Icon,
  MailValidation01Icon,
  Refresh01Icon,
  SquareLockPasswordIcon,
} from "@hugeicons/core-free-icons";

const LENGTH = 6;
const DEMO_CODE = "260426"; // DEMO: produksi memverifikasi kode di server.
const RESEND_SECONDS = 30;

type Step = "code" | "password" | "done";

/** Alur DEMO: masukkan kode 6 digit → buat password baru → sukses. */
export function VerificationFlow({ maskedEmail }: { maskedEmail: string }) {
  const [step, setStep] = useState<Step>("code");
  const reduce = useReducedMotion();

  const variants = {
    initial: { opacity: 0, x: reduce ? 0 : 24 },
    animate: { opacity: 1, x: 0 },
    exit: { opacity: 0, x: reduce ? 0 : -24 },
  };

  return (
    <div className="flex flex-col gap-6">
      <Link
        href="/login"
        className="inline-flex min-h-11 items-center gap-1.5 self-start rounded-lg text-sm font-bold text-ink-muted hover:text-ink"
      >
        <HugeiconsIcon icon={ArrowLeft01Icon} size={18} />
        Kembali ke halaman masuk
      </Link>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={step}
          variants={variants}
          initial="initial"
          animate="animate"
          exit="exit"
          transition={{ duration: reduce ? 0 : 0.28, ease: "easeOut" }}
        >
          {step === "code" && (
            <CodeStep maskedEmail={maskedEmail} onVerified={() => setStep("password")} />
          )}
          {step === "password" && <PasswordStep onSaved={() => setStep("done")} />}
          {step === "done" && <DoneStep />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

/* ---------------- Langkah 1: kode verifikasi ---------------- */

function CodeStep({
  maskedEmail,
  onVerified,
}: {
  maskedEmail: string;
  onVerified: () => void;
}) {
  const reduce = useReducedMotion();
  const [digits, setDigits] = useState<string[]>(() => Array(LENGTH).fill(""));
  const [status, setStatus] = useState<"idle" | "checking" | "error" | "success">("idle");
  const [message, setMessage] = useState("");
  const [seconds, setSeconds] = useState(RESEND_SECONDS);
  const inputs = useRef<Array<HTMLInputElement | null>>([]);
  const shake = useAnimationControls();

  const code = digits.join("");
  const complete = code.length === LENGTH && digits.every((d) => d !== "");

  // Auto-fokus kotak pertama.
  useEffect(() => {
    inputs.current[0]?.focus();
  }, []);

  // Hitung mundur kirim ulang.
  useEffect(() => {
    if (seconds <= 0) return;
    const id = window.setTimeout(() => setSeconds((s) => s - 1), 1000);
    return () => window.clearTimeout(id);
  }, [seconds]);

  const focusAt = (i: number) => {
    const el = inputs.current[Math.max(0, Math.min(LENGTH - 1, i))];
    el?.focus();
    el?.select();
  };

  const fillFrom = (start: number, value: string) => {
    const clean = value.replace(/\D/g, "");
    if (!clean) return;
    setDigits((prev) => {
      const next = [...prev];
      for (let k = 0; k < clean.length && start + k < LENGTH; k++) next[start + k] = clean[k];
      return next;
    });
    if (status === "error") setStatus("idle");
    focusAt(start + clean.length);
  };

  const verify = async () => {
    if (!complete || status === "checking" || status === "success") return;
    setStatus("checking");
    setMessage("Memeriksa kode…");
    await new Promise((r) => setTimeout(r, 600)); // simulasi panggilan server
    if (code === DEMO_CODE) {
      setStatus("success");
      setMessage("Kode benar. Lanjut buat password baru.");
      window.setTimeout(onVerified, reduce ? 300 : 1100);
    } else {
      setStatus("error");
      setMessage("Kode salah. Periksa kembali kode di emailmu.");
      if (!reduce) {
        await shake.start({ x: [0, -10, 10, -8, 8, -4, 4, 0], transition: { duration: 0.45 } });
      }
      setDigits(Array(LENGTH).fill(""));
      focusAt(0);
    }
  };

  const resend = () => {
    setSeconds(RESEND_SECONDS);
    setDigits(Array(LENGTH).fill(""));
    setStatus("idle");
    setMessage("Kode baru dikirim. Periksa kotak masuk emailmu.");
    focusAt(0);
  };

  const mm = String(Math.floor(seconds / 60)).padStart(2, "0");
  const ss = String(seconds % 60).padStart(2, "0");

  return (
    <form
      className="flex flex-col gap-6"
      onSubmit={(e) => {
        e.preventDefault();
        void verify();
      }}
    >
      <div className="flex flex-col gap-3">
        <span className="flex size-14 items-center justify-center rounded-2xl bg-brand-blue-soft text-brand-blue">
          <HugeiconsIcon icon={MailValidation01Icon} size={28} />
        </span>
        <h2 className="text-2xl font-semibold tracking-tight">Masukkan kode verifikasi</h2>
        <p className="text-sm leading-relaxed text-ink-muted">
          Kami mengirim kode 6 digit ke <b className="text-ink">{maskedEmail}</b>.
        </p>
      </div>

      <motion.fieldset animate={shake} className="flex flex-col gap-3">
        <legend className="sr-only">Kode verifikasi 6 digit</legend>
        <div className="grid grid-cols-6 gap-2 sm:gap-3">
          {digits.map((d, i) => (
            <motion.input
              key={i}
              ref={(el) => {
                inputs.current[i] = el;
              }}
              aria-label={`Digit ${i + 1} dari ${LENGTH}`}
              aria-invalid={status === "error"}
              type="text"
              inputMode="numeric"
              autoComplete={i === 0 ? "one-time-code" : "off"}
              pattern="[0-9]*"
              maxLength={LENGTH}
              value={d}
              disabled={status === "checking" || status === "success"}
              animate={
                reduce
                  ? undefined
                  : d
                    ? { scale: [1, 1.12, 1], transition: { duration: 0.22 } }
                    : { scale: 1 }
              }
              onFocus={(e) => e.currentTarget.select()}
              onChange={(e) => {
                const v = e.target.value.replace(/\D/g, "");
                if (!v) {
                  setDigits((prev) => prev.map((x, k) => (k === i ? "" : x)));
                  return;
                }
                // Ketik satu digit atau paste/autofill beberapa digit sekaligus.
                fillFrom(i, v.length > 1 && d ? v.replace(d, "") || v : v);
              }}
              onPaste={(e) => {
                e.preventDefault();
                fillFrom(i, e.clipboardData.getData("text"));
              }}
              onKeyDown={(e) => {
                if (e.key === "Backspace" && !digits[i] && i > 0) {
                  e.preventDefault();
                  setDigits((prev) => prev.map((x, k) => (k === i - 1 ? "" : x)));
                  focusAt(i - 1);
                } else if (e.key === "ArrowLeft") {
                  e.preventDefault();
                  focusAt(i - 1);
                } else if (e.key === "ArrowRight") {
                  e.preventDefault();
                  focusAt(i + 1);
                }
              }}
              className={
                "tabular h-14 w-full min-w-0 rounded-xl border-2 bg-surface text-center text-2xl font-semibold outline-none transition-colors sm:h-16 " +
                (status === "error"
                  ? "border-danger text-danger"
                  : status === "success"
                    ? "border-success text-success"
                    : d
                      ? "border-brand-blue"
                      : "border-line focus:border-brand-blue")
              }
            />
          ))}
        </div>
      </motion.fieldset>

      <p
        aria-live="polite"
        role="status"
        className={
          "-mt-2 min-h-5 text-sm font-semibold " +
          (status === "error" ? "text-danger" : status === "success" ? "text-success" : "text-ink-muted")
        }
      >
        <AnimatePresence>
          {status === "success" && (
            <motion.span
              initial={reduce ? false : { scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 420, damping: 18 }}
              className="mr-1.5 inline-flex align-middle"
            >
              <SuccessCheck size={20} />
            </motion.span>
          )}
        </AnimatePresence>
        {message}
      </p>

      <button
        type="submit"
        disabled={!complete || status === "checking" || status === "success"}
        className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-brand-navy text-[15px] font-bold text-white transition hover:bg-[#1b1e33] disabled:cursor-not-allowed disabled:opacity-50"
      >
        {status === "checking" ? "Memeriksa…" : "Verifikasi"}
      </button>

      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="text-ink-muted">Tidak menerima kode?</span>
        {seconds > 0 ? (
          <span className="tabular min-h-11 content-center font-semibold text-ink-muted">
            Kirim ulang kode ({mm}:{ss})
          </span>
        ) : (
          <button
            type="button"
            onClick={resend}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-1 font-bold text-brand-blue-deep hover:text-ink"
          >
            <HugeiconsIcon icon={Refresh01Icon} size={18} />
            Kirim ulang kode
          </button>
        )}
      </div>

      <p className="rounded-xl border border-dashed border-line bg-canvas px-3.5 py-2.5 text-xs text-ink-muted">
        Mode demo: gunakan kode <b className="tabular text-ink">{DEMO_CODE}</b>. Email belum benar-benar
        dikirim.
      </p>
    </form>
  );
}

/* ---------------- Langkah 2: password baru ---------------- */

function PasswordStep({ onSaved }: { onSaved: () => void }) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [errors, setErrors] = useState<{ password?: string; confirm?: string }>({});

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const next: typeof errors = {};
    if (password.length < 8) next.password = "Password minimal 8 karakter.";
    if (confirm !== password) next.confirm = "Konfirmasi password tidak sama.";
    setErrors(next);
    if (!next.password && !next.confirm) onSaved();
  };

  return (
    <form className="flex flex-col gap-5" onSubmit={submit} noValidate>
      <div className="flex flex-col gap-3">
        <span className="flex size-14 items-center justify-center rounded-2xl bg-brand-lime-soft text-brand-navy">
          <HugeiconsIcon icon={SquareLockPasswordIcon} size={28} />
        </span>
        <h2 className="text-2xl font-semibold tracking-tight">Buat password baru</h2>
        <p className="text-sm text-ink-muted">Gunakan minimal 8 karakter yang sulit ditebak.</p>
      </div>

      <PasswordField
        id="password-baru"
        label="Password baru"
        value={password}
        onChange={setPassword}
        show={show}
        error={errors.password}
        autoComplete="new-password"
      />
      <PasswordField
        id="konfirmasi-password"
        label="Ulangi password baru"
        value={confirm}
        onChange={setConfirm}
        show={show}
        error={errors.confirm}
        autoComplete="new-password"
      />

      <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-semibold">
        <input
          type="checkbox"
          checked={show}
          onChange={(e) => setShow(e.target.checked)}
          className="size-4 accent-brand-blue"
        />
        Tampilkan password
      </label>

      <button
        type="submit"
        className="inline-flex min-h-12 items-center justify-center rounded-xl bg-brand-navy text-[15px] font-bold text-white transition hover:bg-[#1b1e33]"
      >
        Simpan password
      </button>
    </form>
  );
}

function PasswordField({
  id,
  label,
  value,
  onChange,
  show,
  error,
  autoComplete,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  show: boolean;
  error?: string;
  autoComplete: string;
}) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-sm font-bold">
        {label}
      </label>
      <input
        id={id}
        type={show ? "text" : "password"}
        value={value}
        autoComplete={autoComplete}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-error` : undefined}
        className={
          "h-12 rounded-xl border bg-surface px-3.5 text-[15px] outline-none focus:border-brand-blue focus:ring-3 focus:ring-brand-blue/15 " +
          (error ? "border-danger" : "border-line")
        }
      />
      {error && (
        <p id={`${id}-error`} role="alert" className="text-[13px] font-semibold text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

/* ---------------- Langkah 3: selesai ---------------- */

function DoneStep() {
  const reduce = useReducedMotion();
  return (
    <div role="status" className="flex flex-col items-center gap-4 py-4 text-center">
      <motion.span
        initial={reduce ? false : { scale: 0, rotate: -20 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: "spring", stiffness: 300, damping: 16 }}
        className="flex size-20 items-center justify-center rounded-full bg-brand-lime text-brand-navy"
      >
        <SuccessCheck size={40} />
      </motion.span>
      <h2 className="text-2xl font-semibold tracking-tight">Password diperbarui</h2>
      <p className="max-w-sm text-sm text-ink-muted">
        Mode demo: password baru belum benar-benar tersimpan. Silakan masuk dengan password
        lamamu.
      </p>
      <Link
        href="/login"
        className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand-navy text-[15px] font-bold text-white transition hover:bg-[#1b1e33]"
      >
        <HugeiconsIcon icon={CheckmarkCircle02Icon} size={18} className="text-brand-lime" />
        Kembali ke halaman masuk
      </Link>
    </div>
  );
}

/** Centang yang "menggambar" dirinya (pathLength). */
function SuccessCheck({ size }: { size: number }) {
  const reduce = useReducedMotion();
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <motion.path
        d="m5 12 5 5 9-10"
        stroke="currentColor"
        strokeWidth={2.6}
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={reduce ? false : { pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.45, ease: "easeOut", delay: 0.1 }}
      />
    </svg>
  );
}
