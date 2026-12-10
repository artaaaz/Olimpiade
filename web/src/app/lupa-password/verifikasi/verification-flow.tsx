"use client";

import Link from "next/link";
import { Icon } from "@/components/ui/icon";

export function VerificationFlow() {
  return (
    <div className="flex flex-col gap-5 rounded-3xl border border-line bg-surface p-6 text-ink shadow-xl sm:p-8">
      <span className="flex size-12 items-center justify-center rounded-2xl bg-warning-soft text-warning"><Icon name="warning" size={22} /></span>
      <div className="flex flex-col gap-2">
        <h2 className="text-xl font-semibold">Reset password belum tersedia</h2>
        <p className="text-sm leading-relaxed text-ink-muted">Sistem belum dapat mengirim kode verifikasi melalui email, jadi password belum diubah. Hubungi panitia untuk mendapatkan bantuan pemulihan akun.</p>
      </div>
      <Link href="/login" className="inline-flex min-h-11 items-center justify-center rounded-xl bg-brand-navy px-4 text-sm font-bold text-white">Kembali ke halaman masuk</Link>
    </div>
  );
}
