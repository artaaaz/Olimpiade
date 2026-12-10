"use client";

import { useActionState, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { login, type LoginState } from "@/server/auth/actions";
import { Icon } from "@/components/ui/icon";

const initialState: LoginState = {};

export function LoginForm() {
  const [state, formAction, pending] = useActionState(login, initialState);
  const [showPassword, setShowPassword] = useState(false);
  const forgotRef = useRef<HTMLDialogElement>(null);

  return (
    <>
    <form action={formAction} className="flex flex-col gap-6" noValidate>
      <div className="flex flex-col gap-1.5">
        <h2 className="text-2xl font-semibold tracking-tight">Masuk ke akunmu</h2>
        <p className="text-sm text-ink-muted">
          Gunakan email dan password yang terdaftar.
        </p>
      </div>

      {state.error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-danger-line bg-danger-soft p-3.5 text-sm font-semibold text-danger"
        >
          <Icon name="warning" size={18} className="mt-px flex-none" />
          {state.error}
        </div>
      )}

      <Field
        id="email"
        label="Email"
        error={state.fieldErrors?.email}
        icon="mail"
      >
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          defaultValue={state.email}
          placeholder="nama@email.com"
          aria-invalid={!!state.fieldErrors?.email}
          aria-describedby={state.fieldErrors?.email ? "email-error" : undefined}
          className="h-12 w-full bg-transparent text-[15px] outline-none placeholder:text-ink-muted/70"
        />
      </Field>

      <Field
        id="password"
        label="Password"
        error={state.fieldErrors?.password}
        icon="lock"
        trailing={
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}
            className="-mr-2 flex size-10 items-center justify-center rounded-lg text-ink-muted hover:text-ink"
          >
            <Icon name={showPassword ? "eyeOff" : "eye"} size={18} />
          </button>
        }
      >
        <input
          id="password"
          name="password"
          type={showPassword ? "text" : "password"}
          autoComplete="current-password"
          placeholder="Masukkan password"
          aria-invalid={!!state.fieldErrors?.password}
          aria-describedby={state.fieldErrors?.password ? "password-error" : undefined}
          className="h-12 w-full bg-transparent text-[15px] outline-none placeholder:text-ink-muted/70"
        />
      </Field>

      <div className="flex items-center justify-between gap-3 text-sm">
        <label className="flex min-h-11 cursor-pointer items-center gap-2 font-semibold">
          <input type="checkbox" name="remember" className="size-4 accent-brand-blue" />
          Ingat saya
        </label>
        <button
          type="button"
          onClick={() => forgotRef.current?.showModal()}
          className="min-h-11 rounded-lg px-1 font-bold text-brand-blue-deep hover:text-ink"
        >
          Lupa password?
        </button>
      </div>

      <button
        type="submit"
        disabled={pending}
        className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-brand-navy text-[15px] font-bold text-white transition hover:bg-[#1b1e33] disabled:opacity-60"
      >
        {pending ? "Memeriksa…" : "Masuk"}
        {!pending && <Icon name="arrowRight" size={18} className="text-brand-lime" />}
      </button>

      <p className="text-center text-sm text-ink-muted">
        Belum punya akun?{" "}
        <span className="font-bold text-ink">Pendaftaran peserta segera dibuka.</span>
      </p>
    </form>
    {/* Dialog di luar form login: form tidak boleh bersarang. */}
    <ForgotPasswordDialog dialogRef={forgotRef} />
    </>
  );
}

/**
 * DEMO: dialog lupa password. Setelah email diisi, pengguna diarahkan ke halaman
 * kode verifikasi 6 digit. Produksi: kirim kode OTP ke email (FSD modul Auth);
 * respons sengaja sama walau email tidak terdaftar.
 */
function ForgotPasswordDialog({
  dialogRef,
}: {
  dialogRef: React.RefObject<HTMLDialogElement | null>;
}) {
  const router = useRouter();
  const [email, setEmail] = useState("");

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="lupa-judul"
      className="m-auto w-[min(420px,calc(100vw-32px))] rounded-3xl border border-line bg-surface p-0 text-ink shadow-2xl backdrop:bg-brand-navy/40"
    >
      <div className="flex flex-col gap-5 p-6">
        <div className="flex items-start justify-between gap-3">
          <h3 id="lupa-judul" className="text-lg font-semibold">
            Atur ulang password
          </h3>
          <button
            type="button"
            aria-label="Tutup"
            onClick={() => dialogRef.current?.close()}
            className="-mt-2 -mr-2 flex size-11 items-center justify-center rounded-xl text-ink-muted hover:bg-canvas"
          >
            <Icon name="close" />
          </button>
        </div>

        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            const value = email.trim();
            if (!value) return;
            dialogRef.current?.close();
            router.push(`/lupa-password/verifikasi?email=${encodeURIComponent(value)}`);
          }}
        >
          <p className="text-sm text-ink-muted">
            Masukkan email akunmu. Kami akan mengirim kode verifikasi 6 digit untuk membuat
            password baru.
          </p>
          <label className="flex flex-col gap-2 text-sm font-bold">
            Email
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@email.com"
              className="h-12 rounded-xl border border-line px-3.5 text-[15px] font-normal outline-none focus:border-brand-blue"
            />
          </label>
          <button
            type="submit"
            className="min-h-11 rounded-xl bg-brand-navy text-sm font-bold text-white"
          >
            Kirim kode verifikasi
          </button>
        </form>
      </div>
    </dialog>
  );
}

function Field({
  id,
  label,
  error,
  icon,
  trailing,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  icon: "mail" | "lock";
  trailing?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-sm font-bold">
        {label}
      </label>
      <div
        className={
          "flex items-center gap-2.5 rounded-xl border bg-surface px-3.5 transition focus-within:border-brand-blue focus-within:ring-3 focus-within:ring-brand-blue/15 " +
          (error ? "border-danger" : "border-line")
        }
      >
        <Icon name={icon} size={18} className="flex-none text-ink-muted" />
        {children}
        {trailing}
      </div>
      {error && (
        <p id={`${id}-error`} className="text-[13px] font-semibold text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
