"use client";

import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/ui/icon";
import { Button, Card, cx } from "@/components/ui/primitives";
import { VipPriceGuide } from "@/components/vip-price-guide";
import { vipAddonPrice } from "@/lib/pricing";
import { formatRupiah, openEvent, participantLevel, subjectsByLevel } from "@/lib/sample/event";
import { baseSubjectNames } from "@/lib/sample/kompetisi";
import { addSubjects, resetAddedSubjects, useAddedSubjects } from "@/lib/demo/added-subjects";
import { useVipStatus } from "@/lib/demo/vip-status";
import { confirmDemoPayment, createAddonPayment, resetDemoPayments } from "@/lib/demo/payments";
import { QrisCode } from "../event/daftar/qris-code";

const PRICING = {
  vipPrice: openEvent.vipPrice,
  vipIncludedSubjects: openEvent.vipIncluded,
  vipExtraSubjectPrice: openEvent.vipExtra,
};
const MAX = openEvent.maxSubjectsVip;

/**
 * Tambah mapel untuk peserta VIP yang sudah aktif (tampilan, data contoh).
 * Backend: payments/service.ts → requestSubjectAddon. Biaya = selisih harga
 * (Rp30.000 sudah dapat 5 mapel, +Rp10.000 tiap mapel berikutnya); mapel aktif
 * otomatis begitu QRIS lunas.
 */
export function AddSubjects() {
  const added = useAddedSubjects();
  const owned = [...baseSubjectNames, ...added.filter((n) => !baseSubjectNames.includes(n))];
  const [picked, setPicked] = useState<string[]>([]);
  const [stage, setStage] = useState<"pick" | "pay" | "done">("pick");
  const [justAdded, setJustAdded] = useState<string[]>([]);
  const [paymentId, setPaymentId] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [wasPaid, setWasPaid] = useState(false);

  const available = subjectsByLevel[participantLevel].filter((n) => !owned.includes(n));
  const room = MAX - owned.length;
  const fee = vipAddonPrice(owned.length, picked.length, PRICING);
  const { totalPaid: paidSoFar } = useVipStatus();

  const toggle = (name: string) =>
    setPicked((p) => (p.includes(name) ? p.filter((x) => x !== name) : p.length >= room ? p : [...p, name]));

  function confirm() {
    if (fee === 0) {
      addSubjects(picked); // masih dalam kuota → langsung masuk tanpa tagihan
      return done(picked, false);
    }
    // Tagihan tercatat di menu Pembayaran dengan status "Menunggu pembayaran".
    setPaymentId(createAddonPayment(picked, fee).id);
    setStage("pay");
  }
  function checkStatus() {
    if (!paymentId) return;
    setChecking(true);
    // Simulasi menunggu jawaban gateway.
    setTimeout(() => {
      setChecking(false);
      const paid = confirmDemoPayment(paymentId);
      if (paid) done(paid.subjects, true);
    }, 1200);
  }
  function done(names: string[], paid: boolean) {
    setWasPaid(paid);
    setJustAdded(names);
    setPicked([]);
    setPaymentId(null);
    setStage("done");
  }

  return (
    <Card as="section" aria-labelledby="add-subjects-title" className="flex flex-col gap-4 rounded-[20px] sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h2 id="add-subjects-title" className="text-base font-bold">
            Tambah mapel
          </h2>
          <span className="text-[13px] text-ink-muted">
            Kamu punya {owned.length} mapel (sudah dibayar {formatRupiah(paidSoFar)}). Tiap tambah 1 mapel +
            {formatRupiah(openEvent.vipExtra)}, maksimal {MAX} mapel.
          </span>
        </div>
        <span className="tabular rounded-full bg-brand-blue-soft px-3 py-1.5 text-xs font-bold text-brand-blue-deep">
          {owned.length + picked.length} / {MAX} mapel
        </span>
      </div>

      {stage === "done" && (
        <div role="status" className="flex items-center gap-3 rounded-2xl bg-success-soft px-4 py-3 text-sm text-success">
          <Icon name="check" size={18} strokeWidth={2.5} />
          <span>
            {wasPaid && "Pembayaran berhasil. "}<b>{justAdded.join(", ")}</b> sudah ditambahkan dan muncul di daftar mapel serta halaman{" "}
            <Link href="/event" className="font-bold underline underline-offset-2">
              Pilih Event
            </Link>
            .
          </span>
        </div>
      )}

      {stage !== "pay" && (
        <>
          <VipPriceGuide
            pricing={PRICING}
            max={MAX}
            selected={owned.length + picked.length}
            className="rounded-2xl bg-canvas p-4"
          />

          {room <= 0 || available.length === 0 ? (
            <p className="text-[13px] text-ink-muted">Kamu sudah mencapai batas maksimal {MAX} mapel.</p>
          ) : (
            <fieldset className="flex flex-col gap-2.5">
              <legend className="mb-2.5 text-[13px] font-semibold">Pilih mapel yang mau ditambah</legend>
              <div className="grid grid-cols-1 gap-2.5 min-[420px]:grid-cols-2">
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
                      <span className="flex-1">{name}</span>
                      <span className="tabular text-[11px] font-bold text-brand-blue-deep">
                        +{formatRupiah(openEvent.vipExtra)}
                      </span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
          )}

          <div
            aria-live="polite"
            className="flex flex-wrap items-center justify-between gap-3 border-t border-line-soft pt-3.5"
          >
            <span className="flex flex-col">
              <span className="text-xs font-semibold text-ink-muted">Biaya tambahan</span>
              <span className="tabular text-2xl font-semibold">{formatRupiah(fee)}</span>
              {picked.length > 0 && (
                <span className="text-xs text-ink-muted">
                  {picked.length} mapel · total VIP jadi {formatRupiah(paidSoFar + fee)}
                </span>
              )}
            </span>
            <Button
              variant="blue"
              className="min-h-12 px-6 text-[15px]"
              disabled={picked.length === 0}
              onClick={confirm}
            >
              {fee === 0 ? "Tambahkan mapel" : `Bayar ${formatRupiah(fee)} dengan QRIS`}
            </Button>
          </div>
        </>
      )}

      {stage === "pay" && (
        <div className="flex flex-col items-center gap-5 sm:flex-row">
          <div className="flex flex-none flex-col items-center gap-2 rounded-[20px] border border-line p-4">
            <QrisCode />
            <span className="text-xs font-bold tracking-[1px] text-ink-muted">QRIS</span>
          </div>
          <div className="flex w-full min-w-0 flex-1 flex-col gap-3">
            <span className="text-[13px] text-ink-muted">Tagihan tambah mapel</span>
            <span className="tabular text-[28px] leading-tight font-semibold">{formatRupiah(fee)}</span>
            <span className="text-[13px]">
              {picked.join(", ")} ({picked.length} × {formatRupiah(openEvent.vipExtra)})
            </span>
            <p className="text-xs text-ink-muted">
              Mapel aktif otomatis setelah pembayaran terverifikasi. Status tagihan ini juga bisa dipantau di menu{" "}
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
      )}
      {added.length > 0 && stage !== "pay" && (
        <button
          type="button"
          onClick={() => {
            resetAddedSubjects();
            resetDemoPayments();
            setStage("pick");
          }}
          className="self-start text-xs font-semibold text-ink-muted underline underline-offset-2 hover:text-ink"
        >
          Reset demo (hapus mapel tambahan)
        </button>
      )}
    </Card>
  );
}
