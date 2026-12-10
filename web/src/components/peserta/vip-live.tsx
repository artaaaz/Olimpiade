"use client";

import Link from "next/link";
import { ProgressBar } from "@/components/ui/primitives";
import { useVipStatus } from "@/lib/demo/vip-status";
import { formatRupiah } from "@/lib/sample/event";

/** Potongan kecil status VIP yang ikut berubah begitu tambah mapel lunas. */

export function LiveSubjectCount() {
  return <>{useVipStatus().subjects}</>;
}

export function LiveSubjectHint() {
  return <>dari maksimal {useVipStatus().maxSubjects} mapel</>;
}

export function LiveSubjectProgress() {
  const s = useVipStatus();
  return (
    <div className="flex flex-col gap-2">
      <div className="flex justify-between text-[13px]">
        <span className="text-ink-muted">Mapel dipilih</span>
        <span className="font-bold">
          {s.subjects} dari {s.maxSubjects}
        </span>
      </div>
      <ProgressBar label="Mapel dipilih" value={s.subjects} max={s.maxSubjects} />
    </div>
  );
}

/** "Lunas · Rp40.000" (pendaftaran + tambah mapel) + peringatan bila ada tagihan menunggu. */
export function LivePaymentLabel() {
  const s = useVipStatus();
  return (
    <span className="flex flex-col items-end gap-0.5">
      <Link href="/pembayaran" className="font-bold text-success hover:underline">
        Lunas · {formatRupiah(s.totalPaid)}
      </Link>
      {s.pendingCount > 0 && (
        <Link href="/pembayaran" className="text-xs font-bold text-warning hover:underline">
          {formatRupiah(s.pendingAmount)} menunggu dibayar
        </Link>
      )}
    </span>
  );
}

/** Versi sidebar (latar gelap). */
export function LiveSidebarSubjects() {
  const s = useVipStatus();
  return (
    <>
      <div className="flex justify-between text-[11px] text-white/70">
        <span>Mapel terdaftar</span>
        <span className="tabular">
          {s.subjects}/{s.maxSubjects}
        </span>
      </div>
      <span className="h-1.5 overflow-hidden rounded-full bg-white/15">
        <span
          className="block h-full rounded-full bg-brand-lime"
          style={{ width: `${(s.subjects / s.maxSubjects) * 100}%` }}
        />
      </span>
    </>
  );
}
