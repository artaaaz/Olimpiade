"use client";

import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/ui/icon";
import { Button, cx } from "@/components/ui/primitives";
import { vipAddonPrice } from "@/lib/pricing";
import { formatRupiah, openEvent, participantLevel, subjectsByLevel } from "@/lib/sample/event";
import { baseSubjectNames } from "@/lib/sample/kompetisi";
import { addSubjects, useAddedSubjects } from "@/lib/demo/added-subjects";
import { useVipStatus } from "@/lib/demo/vip-status";
import { confirmDemoPayment, createAddonPayment } from "@/lib/demo/payments";
import { QrisCode } from "./daftar/qris-code";

const PRICING = {
  vipPrice: openEvent.vipPrice,
  vipIncludedSubjects: openEvent.vipIncluded,
  vipExtraSubjectPrice: openEvent.vipExtra,
};
const MAX = openEvent.maxSubjectsVip;

/**
 * Tambah mapel (hanya di halaman Event). Tampilan, data contoh.
 * Backend: payments/service.ts → requestSubjectAddon (VIP & Gratis yang sudah aktif).
 * +Rp10.000 per mapel; mapel otomatis masuk My Competition begitu QRIS lunas.
 */
export function AddSubjects({ onClose }: { onClose: () => void }) {
  const added = useAddedSubjects();
  const owned = [...baseSubjectNames, ...added.filter((n) => !baseSubjectNames.includes(n))];
  const [picked, setPicked] = useState<string[]>([]);
  const [stage, setStage] = useState<"pick" | "pay" | "done">("pick");
  const [justAdded, setJustAdded] = useState<string[]>([]);
  const [paymentId, setPaymentId] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  const available = subjectsByLevel[participantLevel].filter((n) => !owned.includes(n));
  const room = MAX - owned.length;
  const fee = vipAddonPrice(owned.length, picked.length, PRICING);
  const { totalPaid } = useVipStatus();

  const toggle = (name: string) =>
    setPicked((p) => (p.includes(name) ? p.filter((x) => x !== name) : p.length >= room ? p : [...p, name]));

  function confirm() {
    if (fee === 0) {
      addSubjects(picked); // masih dalam kuota → langsung masuk tanpa tagihan
      return done(picked);
    }
    // Tagihan juga tercatat di menu Pembayaran ("Menunggu pembayaran").
    setPaymentId(createAddonPayment(picked, fee).id);
    setStage("pay");
  }
  function checkStatus() {
    if (!paymentId) return;
    setChecking(true);
    // Simulasi menunggu konfirmasi gateway.
    setTimeout(() => {
      setChecking(false);
      const paid = confirmDemoPayment(paymentId);
      if (paid) done(paid.subjects);
    }, 1200);
  }
  function done(names: string[]) {
    setJustAdded(names);
    setPicked([]);
    setPaymentId(null);
    setStage("done");
  }

  if (stage === "done") {
    return (
      <div role="status" className="flex flex-col gap-3 rounded-2xl bg-success-soft p-4 text-sm text-success">
        <span className="flex items-start gap-2.5">
          <Icon name="check" size={18} strokeWidth={2.5} className="mt-0.5 flex-none" />
          <span>
            <b>Pembayaran berhasil.</b> {justAdded.join(", ")} sudah otomatis masuk ke My Competition.
          </span>
        </span>
        <span className="flex flex-wrap gap-2.5">
          <Link
            href="/kompetisi"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-success px-4 text-[13px] font-bold text-white dark:text-brand-navy"
          >
            Lihat di My Competition <Icon name="arrowRight" size={16} />
          </Link>
          <button type="button" onClick={onClose} className="min-h-11 px-2 text-[13px] font-semibold underline underline-offset-2">
            Tutup
          </button>
        </span>
      </div>
    );
  }

  if (stage === "pay") {
    return (
      <div className="flex flex-col items-center gap-5 rounded-2xl border border-line p-4 sm:flex-row">
        <div className="flex flex-none flex-col items-center gap-2 rounded-[20px] bg-white p-3">
          <QrisCode />
          <span className="text-xs font-bold tracking-[1px] text-brand-navy/70">QRIS</span>
        </div>
        <div className="flex w-full min-w-0 flex-1 flex-col gap-3">
          <span className="text-[13px] text-ink-muted">Tagihan tambah mapel</span>
          <span className="tabular text-[28px] leading-tight font-semibold">{formatRupiah(fee)}</span>
          <span className="text-[13px]">
            {picked.join(", ")} ({picked.length} × {formatRupiah(openEvent.vipExtra)})
          </span>
          <p className="text-xs text-ink-muted">
            Mapel otomatis masuk My Competition setelah pembayaran terverifikasi. Status tagihan bisa dipantau di menu{" "}
            <Link href="/pembayaran" className="font-bold text-brand-blue-deep underline underline-offset-2">
              Pembayaran
            </Link>
            . Pembayaran tidak dapat dikembalikan.
          </p>
          <div className="flex flex-wrap gap-2.5">
            <Button variant="blue" className="min-h-12 px-5" onClick={checkStatus} disabled={checking}>
              {checking ? "Memeriksa ke gateway…" : "Cek status pembayaran"}
            </Button>
            <Button variant="outline" className="min-h-12 px-5" onClick={() => setStage("pick")}>
              Ubah pilihan
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-line p-4">
      {room <= 0 || available.length === 0 ? (
        <p className="text-[13px] text-ink-muted">Kamu sudah mencapai batas maksimal {MAX} mapel.</p>
      ) : (
        <fieldset className="flex flex-col">
          <legend className="mb-2.5 text-[13px] font-semibold">
            Pilih mapel yang mau ditambah · +{formatRupiah(openEvent.vipExtra)}/mapel
          </legend>
          <div className="grid grid-cols-1 gap-2.5 min-[420px]:grid-cols-2 lg:grid-cols-3">
            {available.map((name) => {
              const on = picked.includes(name);
              const dis = !on && picked.length >= room;
              return (
                <label
                  key={name}
                  className={cx(
                    "flex min-h-12 items-center gap-3 rounded-[14px] border-2 px-3.5 text-sm font-semibold transition",
                    on ? "border-brand-blue bg-brand-blue-tint" : "border-line bg-surface",
                    dis ? "cursor-not-allowed opacity-55" : "cursor-pointer hover:border-brand-blue/50",
                  )}
                >
                  <input
                    type="checkbox"
                    checked={on}
                    disabled={dis}
                    onChange={() => toggle(name)}
                    className="size-[18px] flex-none accent-brand-blue"
                  />
                  {name}
                </label>
              );
            })}
          </div>
        </fieldset>
      )}

      <div aria-live="polite" className="flex flex-wrap items-center justify-between gap-3 border-t border-line-soft pt-3.5">
        <span className="flex flex-col">
          <span className="text-xs font-semibold text-ink-muted">Biaya tambahan</span>
          <span className="tabular text-2xl font-semibold">{formatRupiah(fee)}</span>
          {picked.length > 0 && (
            <span className="text-xs text-ink-muted">
              {picked.length} mapel · total pembayaranmu jadi {formatRupiah(totalPaid + fee)}
            </span>
          )}
        </span>
        <span className="flex flex-wrap gap-2.5">
          <Button variant="outline" className="min-h-12 px-5" onClick={onClose}>
            Batal
          </Button>
          <Button variant="blue" className="min-h-12 px-6 text-[15px]" disabled={picked.length === 0} onClick={confirm}>
            {fee === 0 ? "Tambahkan mapel" : `Bayar ${formatRupiah(fee)} dengan QRIS`}
          </Button>
        </span>
      </div>
    </div>
  );
}
