"use client";

import Link from "next/link";
import { useState } from "react";
import { AddSubjects } from "./add-subjects";
import { resetAddedSubjects } from "@/lib/demo/added-subjects";
import { resetDemoPayments } from "@/lib/demo/payments";
import { Icon } from "@/components/ui/icon";
import { Badge, cx } from "@/components/ui/primitives";
import { useAddedSubjects } from "@/lib/demo/added-subjects";
import { useVipStatus } from "@/lib/demo/vip-status";
import { formatRupiah, openEvent } from "@/lib/sample/event";
import { baseSubjectNames } from "@/lib/sample/kompetisi";

/**
 * Mapel peserta di event yang sedang dibuka (DEMO). Mapel yang ditambah & sudah
 * dibayar lewat "Tambah mapel" langsung ikut tampil di sini.
 */
export function MySubjectsCard() {
  const added = useAddedSubjects().filter((n) => !baseSubjectNames.includes(n));
  const all = [...baseSubjectNames, ...added];
  const { totalPaid: paid, pendingCount } = useVipStatus();
  const room = openEvent.maxSubjectsVip - all.length;
  const [adding, setAdding] = useState(false);

  return (
    <section
      id="mapel-kamu"
      aria-labelledby="my-subjects-title"
      className="flex flex-col gap-4 rounded-3xl border-2 border-brand-blue bg-surface p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <span className="flex items-center gap-2">
            <h2 id="my-subjects-title" className="text-lg font-bold">
              Mapel kamu di event ini
            </h2>
            <Badge tone="lime">VIP aktif</Badge>
          </span>
          <span className="text-[13px] text-ink-muted">
            {all.length} mapel · pembayaran berhasil{" "}
            <Link href="/pembayaran" className="tabular font-semibold text-success hover:underline">
              {formatRupiah(paid)}
            </Link>
            {pendingCount > 0 && (
              <>
                {" "}
                ·{" "}
                <Link href="/pembayaran" className="font-semibold text-warning hover:underline">
                  ada tagihan menunggu
                </Link>
              </>
            )}
          </span>
        </div>
        {room > 0 && !adding && (
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-brand-blue px-4 text-[13px] font-bold text-white transition hover:bg-brand-blue-deep dark:hover:text-brand-navy"
          >
            <Icon name="plus" size={16} /> Tambah mapel (+{formatRupiah(openEvent.vipExtra)}/mapel)
          </button>
        )}
      </div>
      <ul className="flex flex-wrap gap-2">
        {all.map((name) => {
          const isNew = added.includes(name);
          return (
            <li
              key={name}
              className={cx(
                "flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[13px] font-semibold",
                isNew ? "bg-brand-blue text-white" : "bg-brand-blue-soft text-brand-blue-deep",
              )}
            >
              {isNew ? <Icon name="plus" size={14} /> : <Icon name="check" size={14} />}
              {name}
              {isNew && <span className="text-[11px] font-bold text-brand-lime">baru</span>}
            </li>
          );
        })}
      </ul>
      {adding && <AddSubjects onClose={() => setAdding(false)} />}
      {added.length > 0 && !adding && (
        <button
          type="button"
          onClick={() => {
            resetAddedSubjects();
            resetDemoPayments();
          }}
          className="self-start text-xs font-semibold text-ink-muted underline underline-offset-2 hover:text-ink"
        >
          Reset demo (hapus mapel tambahan)
        </button>
      )}
    </section>
  );
}
