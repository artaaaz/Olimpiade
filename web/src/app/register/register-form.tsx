"use client";

import { useActionState, useMemo, useState } from "react";
import Link from "next/link";
import { register, type RegisterState } from "@/server/auth/actions";
import { changeRegistrationLevel, getRegistrationLevelOption, registrationLevelOptions } from "@/lib/registration-levels";

const initialState: RegisterState = {};
const fieldClass = "h-11 w-full rounded-xl border border-white/15 bg-white/[0.06] px-3.5 text-sm text-white outline-none placeholder:text-white/40 focus:border-brand-blue focus:ring-3 focus:ring-brand-blue/20";
const universityOptions = ["Universitas Indonesia", "Universitas Gadjah Mada", "Institut Teknologi Bandung", "Universitas Airlangga", "Universitas Brawijaya", "Universitas Negeri Yogyakarta", "Politeknik Negeri Jakarta"];
export function RegisterForm() {
  const [state, action, pending] = useActionState(register, initialState);
  const [levelCode, setLevelCode] = useState("");
  const [schoolName, setSchoolName] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const selectedChoice = getRegistrationLevelOption(levelCode);
  const institutions = useMemo(() => selectedChoice?.kind === "university" ? universityOptions : [], [selectedChoice]);
  const checks = [/[A-Z]/.test(password), /[a-z]/.test(password), /[0-9]/.test(password)];

  return (
    <form action={action} className="flex flex-col gap-4">
      <div className="mb-1 flex flex-col gap-1.5">
        <h2 className="text-2xl font-semibold tracking-tight">Buat akun peserta</h2>
        <p className="text-sm text-white/65">Lengkapi data agar dapat mendaftar Olimpiade.</p>
      </div>
      {state.error && <p role="alert" className="rounded-xl border border-danger/40 bg-danger/15 px-3.5 py-3 text-sm text-red-200">{state.error}</p>}
      <Field label="Email" name="email" type="email" error={state.fieldErrors?.email} autoComplete="email" />
      <Field label="Nama Lengkap" name="name" error={state.fieldErrors?.name} autoComplete="name" />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-4">
          <Field label="Tempat Lahir" name="placeOfBirth" error={state.fieldErrors?.placeOfBirth} autoComplete="address-level2" />
          <Field label="Tanggal Lahir" name="birthDate" type="date" error={state.fieldErrors?.birthDate} />
        </div>
        <Field label="Nomor HP / WhatsApp" name="whatsappNumber" type="tel" error={state.fieldErrors?.whatsappNumber} autoComplete="tel" inputMode="tel" pattern="[+]?[0-9 ().-]{8,30}" />
      </div>
      <label className="flex flex-col gap-1.5 text-sm font-semibold">Alamat
        <textarea name="address" required autoComplete="street-address" aria-invalid={!!state.fieldErrors?.address} className="min-h-24 w-full rounded-xl border border-white/15 bg-white/[0.06] px-3.5 py-3 text-sm text-white outline-none placeholder:text-white/40 focus:border-brand-blue focus:ring-3 focus:ring-brand-blue/20" />
        {state.fieldErrors?.address && <span className="text-xs text-red-200">{state.fieldErrors.address}</span>}
      </label>
      <label className="flex flex-col gap-1.5 text-sm font-semibold">Jenjang Pendidikan
        <select name="educationLevelCode" value={levelCode} onChange={(event) => { const next = changeRegistrationLevel(schoolName, event.target.value); setLevelCode(next.levelCode); setSchoolName(next.institutionName); }} className={fieldClass} required aria-invalid={!!state.fieldErrors?.educationLevelCode}>
          <option value="" disabled className="text-ink">Pilih jenjang</option>
          {registrationLevelOptions.map((choice) => <option key={choice.code} value={choice.code} className="text-ink">{choice.label}</option>)}
        </select>
        {state.fieldErrors?.educationLevelCode && <span className="text-xs text-red-200">{state.fieldErrors.educationLevelCode}</span>}
      </label>
      <label className="flex flex-col gap-1.5 text-sm font-semibold">{selectedChoice?.institutionLabel ?? "Asal Sekolah"}
        <input name="schoolName" value={schoolName} onChange={(event) => setSchoolName(event.target.value)} list="institution-options" placeholder={selectedChoice?.institutionPlaceholder ?? "Pilih jenjang terlebih dahulu"} disabled={!selectedChoice} required minLength={2} maxLength={180} autoComplete="organization" className={fieldClass} aria-invalid={!!state.fieldErrors?.schoolName} />
        <datalist id="institution-options">{institutions.map((name) => <option value={name} key={name} />)}</datalist>
        {state.fieldErrors?.schoolName && <span className="text-xs text-red-200">{state.fieldErrors.schoolName}</span>}
        {selectedChoice && <span className="text-xs font-normal text-white/60">{institutions.length ? "Pilih saran atau ketik nama universitas secara manual." : "Direktori sekolah belum tersedia; ketik nama asal sekolah secara manual."}</span>}
      </label>
      <PasswordField label="Password" name="password" value={password} onChange={setPassword} visible={showPassword} onToggle={() => setShowPassword((v) => !v)} error={state.fieldErrors?.password} />
      <p className="-mt-3 text-xs text-white/70">Password harus terdiri dari huruf besar, huruf kecil, dan angka.</p>
      <ul className="-mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs" aria-live="polite">
        {["Huruf besar", "Huruf kecil", "Angka"].map((label, index) => <li key={label} className={checks[index] ? "text-green-300" : "text-white/60"}>{checks[index] ? "✓" : "○"} {label}</li>)}
      </ul>
      <PasswordField label="Ulangi Password" name="confirmPassword" value={confirmPassword} onChange={setConfirmPassword} visible={showConfirm} onToggle={() => setShowConfirm((v) => !v)} error={state.fieldErrors?.confirmPassword} />
      {confirmPassword && <p className={`-mt-3 text-xs ${password === confirmPassword ? "text-green-300" : "text-red-200"}`} aria-live="polite">{password === confirmPassword ? "Password cocok." : "Password belum sama."}</p>}
      <button type="submit" disabled={pending || !!state.success} className="mt-1 inline-flex min-h-12 items-center justify-center rounded-xl bg-brand-lime px-5 text-sm font-bold text-brand-navy transition hover:brightness-105 disabled:opacity-60">
        {pending ? "Membuat akun…" : "Buat akun"}
      </button>
      {state.success && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" role="presentation">
          <section role="dialog" aria-modal="true" aria-labelledby="register-success-title" className="w-full max-w-md rounded-3xl border border-white/15 bg-[#171a32] p-7 text-center text-white shadow-2xl">
            <h3 id="register-success-title" className="text-2xl font-bold text-brand-lime">Registrasi Berhasil!</h3>
            <p className="mt-3 text-sm leading-relaxed text-white/80">Selamat! Akun kamu berhasil dibuat. Silakan login untuk melanjutkan ke Aksara Champion.</p>
            <Link href="/login" className="mt-6 inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-brand-lime px-5 text-sm font-bold text-brand-navy transition hover:brightness-105">Login Sekarang</Link>
          </section>
        </div>
      )}
    </form>
  );
}

function Field({ label, name, type = "text", autoComplete, error, inputMode, pattern }: { label: string; name: string; type?: string; autoComplete?: string; error?: string; inputMode?: "tel"; pattern?: string }) {
  return <label className="flex flex-col gap-1.5 text-sm font-semibold">{label}<input name={name} type={type} autoComplete={autoComplete} inputMode={inputMode} pattern={pattern} className={fieldClass} aria-invalid={!!error} required />{error && <span className="text-xs text-red-200">{error}</span>}</label>;
}

function PasswordField({ label, name, value, onChange, visible, onToggle, error }: { label: string; name: string; value: string; onChange: (value: string) => void; visible: boolean; onToggle: () => void; error?: string }) {
  return <label className="flex flex-col gap-1.5 text-sm font-semibold">{label}<span className="relative"><input name={name} type={visible ? "text" : "password"} value={value} onChange={(event) => onChange(event.target.value)} autoComplete="new-password" minLength={10} maxLength={128} className={`${fieldClass} pr-20`} aria-invalid={!!error} required /><button type="button" onClick={onToggle} className="absolute inset-y-0 right-3 text-xs font-semibold text-white/75 underline">{visible ? "Sembunyikan" : "Lihat"}</button></span>{error && <span className="text-xs text-red-200">{error}</span>}</label>;
}
