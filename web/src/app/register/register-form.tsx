"use client";

import { useActionState } from "react";
import Link from "next/link";
import { register, type RegisterState } from "@/server/auth/actions";

const initialState: RegisterState = {};
const fieldClass = "h-11 w-full rounded-xl border border-white/15 bg-white/[0.06] px-3.5 text-sm text-white outline-none placeholder:text-white/40 focus:border-brand-blue focus:ring-3 focus:ring-brand-blue/20";

export function RegisterForm({ levels }: { levels: Array<{ id: string; name: string }> }) {
  const [state, action, pending] = useActionState(register, initialState);
  return (
    <form action={action} className="flex flex-col gap-4">
      <div className="mb-1 flex flex-col gap-1.5">
        <h2 className="text-2xl font-semibold tracking-tight">Buat akun peserta</h2>
        <p className="text-sm text-white/65">Lengkapi data agar dapat mendaftar Olimpiade.</p>
      </div>
      {state.error && <p role="alert" className="rounded-xl border border-danger/40 bg-danger/15 px-3.5 py-3 text-sm text-red-200">{state.error}</p>}
      {state.success && <p role="status" className="rounded-xl border border-success/40 bg-success/15 px-3.5 py-3 text-sm text-green-200">{state.success} <Link href="/login" className="font-bold underline">Masuk</Link></p>}
      <Field label="Nama lengkap" name="name" error={state.fieldErrors?.name} autoComplete="name" />
      <Field label="Email" name="email" type="email" error={state.fieldErrors?.email} autoComplete="email" />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Password (min. 10 karakter)" name="password" type="password" error={state.fieldErrors?.password} autoComplete="new-password" />
        <Field label="Ulangi password" name="confirmPassword" type="password" error={state.fieldErrors?.confirmPassword} autoComplete="new-password" />
      </div>
      <Field label="Alamat" name="address" error={state.fieldErrors?.address} autoComplete="street-address" />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nomor WhatsApp" name="whatsappNumber" type="tel" error={state.fieldErrors?.whatsappNumber} autoComplete="tel" />
        <Field label="Nama sekolah" name="schoolName" error={state.fieldErrors?.schoolName} autoComplete="organization" />
      </div>
      <label className="flex flex-col gap-1.5 text-sm font-semibold">
        Jenjang pendidikan
        <select name="educationLevelId" defaultValue="" className={fieldClass} required aria-invalid={!!state.fieldErrors?.educationLevelId}>
          <option value="" disabled className="text-ink">Pilih jenjang</option>
          {levels.map((level) => <option key={level.id} value={level.id} className="text-ink">{level.name}</option>)}
        </select>
        {state.fieldErrors?.educationLevelId && <span className="text-xs text-red-200">{state.fieldErrors.educationLevelId}</span>}
      </label>
      <label className="flex items-start gap-2.5 text-xs leading-relaxed text-white/70">
        <input type="checkbox" name="agreePrivacy" required className="mt-0.5 size-4 flex-none accent-brand-lime" />
        Saya menyetujui penggunaan data untuk pendaftaran dan penyelenggaraan Aksara Champion.
      </label>
      {state.fieldErrors?.agreePrivacy && <span role="alert" className="text-xs text-red-200">{state.fieldErrors.agreePrivacy}</span>}
      <button type="submit" disabled={pending || levels.length === 0} className="mt-1 inline-flex min-h-12 items-center justify-center rounded-xl bg-brand-lime px-5 text-sm font-bold text-brand-navy transition hover:brightness-105 disabled:opacity-60">
        {pending ? "Membuat akun…" : levels.length ? "Buat akun" : "Jenjang belum tersedia"}
      </button>
    </form>
  );
}

function Field({ label, name, type = "text", autoComplete, error }: { label: string; name: string; type?: string; autoComplete?: string; error?: string }) {
  return (
    <label className="flex flex-col gap-1.5 text-sm font-semibold">
      {label}
      <input name={name} type={type} autoComplete={autoComplete} className={fieldClass} aria-invalid={!!error} required />
      {error && <span className="text-xs text-red-200">{error}</span>}
    </label>
  );
}
