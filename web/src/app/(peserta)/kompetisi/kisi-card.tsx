"use client";

import { useState } from "react";
import { Icon } from "@/components/ui/icon";
import { Badge, Button, Card, cx } from "@/components/ui/primitives";
import { useAddedSubjects } from "@/lib/demo/added-subjects";
import { claimKisiDemo, resetKisiDemo, useKisiClaims } from "@/lib/demo/kisi";
import { openEvent } from "@/lib/sample/event";
import { baseSubjectNames } from "@/lib/sample/kompetisi";

/** Peserta contoh: VIP, pendaftar aktif ke-128 → berhak kisi-kisi. */
const DEMO_TIER: "VIP" | "FREE" = "VIP";
const DEMO_RANK = 128;

/**
 * Kisi-kisi gratis untuk N pendaftar pertama (DEMO).
 * VIP pilih 2 mapel, Gratis 1 mapel, dari mapel yang diikuti. Pilihan final.
 * Backend: server/modules/kisi/service.ts (getMyKisi, claimKisi, getKisiDownload).
 */
export function KisiCard() {
  const { quota, vip, free } = openEvent.kisi;
  const allowance = DEMO_TIER === "VIP" ? vip : free;
  const added = useAddedSubjects().filter((n) => !baseSubjectNames.includes(n));
  const owned = [...baseSubjectNames, ...added];
  const claimed = useKisiClaims();
  const left = Math.max(0, allowance - claimed.length);
  const [picked, setPicked] = useState<string[]>([]);
  const [confirming, setConfirming] = useState(false);

  const toggle = (n: string) =>
    setPicked((p) => (p.includes(n) ? p.filter((x) => x !== n) : p.length >= left ? p : [...p, n]));

  function download(subject: string) {
    // DEMO: berkas contoh. Asli: unduh berkas kisi-kisi dari penyimpanan (getKisiDownload).
    const blob = new Blob([`KISI-KISI ${subject.toUpperCase()} (CONTOH)\n${openEvent.name}\n\nBerkas resmi diunggah panitia.`], {
      type: "text/plain",
    });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `kisi-kisi-${subject.toLowerCase().replace(/\s+/g, "-")}.txt`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  return (
    <Card as="section" aria-labelledby="kisi-title" className="flex flex-col gap-4 rounded-[20px] sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <span className="flex flex-wrap items-center gap-2">
            <h2 id="kisi-title" className="text-base font-bold">
              Kisi-kisi gratis
            </h2>
            <Badge tone="lime">Pendaftar #{DEMO_RANK} dari {quota} pertama</Badge>
          </span>
          <span className="text-[13px] text-ink-muted">
            Selamat! Kamu termasuk {quota} pendaftar pertama. Peserta {DEMO_TIER === "VIP" ? "VIP" : "Gratis"} dapat
            kisi-kisi <b className="text-ink">{allowance} mapel</b> — pilih sendiri mapelnya.
          </span>
        </div>
        <span className="tabular rounded-full bg-brand-blue-soft px-3 py-1.5 text-xs font-bold text-brand-blue-deep">
          {claimed.length}/{allowance} dipilih
        </span>
      </div>

      {claimed.length > 0 && (
        <ul className="flex flex-col gap-2">
          {claimed.map((s) => (
            <li key={s} className="flex flex-wrap items-center gap-3 rounded-2xl bg-canvas px-4 py-3">
              <Icon name="book" size={18} className="text-brand-blue" />
              <span className="flex-1 text-sm font-semibold">Kisi-kisi {s}</span>
              <Button variant="outline" className="min-h-10 px-3.5 text-[13px]" onClick={() => download(s)}>
                <Icon name="download" size={15} /> Unduh
              </Button>
            </li>
          ))}
        </ul>
      )}

      {left > 0 && (
        <>
          <fieldset>
            <legend className="mb-2.5 text-[13px] font-semibold">
              Pilih {left} mapel kisi-kisi {claimed.length ? "lagi" : ""}
            </legend>
            <div className="grid grid-cols-1 gap-2.5 min-[420px]:grid-cols-2">
              {owned
                .filter((n) => !claimed.includes(n))
                .map((name) => {
                  const on = picked.includes(name);
                  const dis = !on && picked.length >= left;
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
                        onChange={() => {
                          toggle(name);
                          setConfirming(false);
                        }}
                        className="size-[18px] flex-none accent-brand-blue"
                      />
                      {name}
                    </label>
                  );
                })}
            </div>
          </fieldset>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-ink-muted">Pilihan kisi-kisi bersifat final dan tidak bisa diganti.</span>
            {confirming ? (
              <span className="flex flex-wrap gap-2">
                <Button variant="outline" className="min-h-11 px-4" onClick={() => setConfirming(false)}>
                  Batal
                </Button>
                <Button
                  variant="blue"
                  className="min-h-11 px-4"
                  onClick={() => {
                    claimKisiDemo(picked);
                    setPicked([]);
                    setConfirming(false);
                  }}
                >
                  Ya, ambil {picked.join(" & ")}
                </Button>
              </span>
            ) : (
              <Button variant="blue" className="min-h-11 px-5" disabled={picked.length === 0} onClick={() => setConfirming(true)}>
                Ambil kisi-kisi ({picked.length}/{left})
              </Button>
            )}
          </div>
        </>
      )}

      {claimed.length > 0 && (
        <button
          type="button"
          onClick={resetKisiDemo}
          className="self-start text-xs font-semibold text-ink-muted underline underline-offset-2 hover:text-ink"
        >
          Reset demo kisi-kisi
        </button>
      )}
    </Card>
  );
}
