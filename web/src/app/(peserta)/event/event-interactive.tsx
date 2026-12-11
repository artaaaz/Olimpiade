"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { Icon } from "@/components/ui/icon";
import { Card, IconTile, cx } from "@/components/ui/primitives";
import { PolicyPdfReader } from "@/components/policy-pdf-reader";
import {
  levels,
  subjectDuration,
  subjectsByLevel,
  type LevelKey,
} from "@/lib/sample/event";

/** Kartu panduan menahan alur event sampai PDF dibaca dan persetujuan tercatat server-side. */
export function GuideCard() {
  const [agreed, setAgreed] = useState(false);
  const [readerOpen, setReaderOpen] = useState(false);
  const [policyReady, setPolicyReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const saveConsent = async (checked: boolean) => {
    if (!checked) {
      setAgreed(false);
      return;
    }
    setSaving(true);
    setError("");
    try {
      const response = await fetch("/api/policy/consent", { method: "POST", credentials: "same-origin" });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error ?? "Persetujuan belum berhasil disimpan.");
      setAgreed(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Persetujuan belum berhasil disimpan.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card as="section" id="buku-panduan" className="flex flex-col gap-4">
      <IconTile className="size-12 rounded-[14px]"><Icon name="book" /></IconTile>
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-bold">Buku panduan event</h2>
        <span className="text-[13px] text-ink-muted">PDF · wajib dibaca sebelum mendaftar</span>
      </div>
      {!readerOpen && <button type="button" onClick={() => { setPolicyReady(false); setAgreed(false); setError(""); setReaderOpen(true); }} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border-[1.5px] border-brand-blue px-4 text-sm font-bold text-brand-blue-deep hover:bg-brand-blue-soft"><Icon name="book" size={18} />Buka buku panduan (PDF)</button>}
      {readerOpen && <PolicyPdfReader onClose={() => { setReaderOpen(false); setPolicyReady(false); setAgreed(false); setError(""); }} onCompleted={() => setPolicyReady(true)} />}
      <label className={`flex items-start gap-2.5 rounded-xl bg-canvas p-3 text-[13px] leading-normal ${policyReady ? "cursor-pointer" : "cursor-not-allowed opacity-60"}`}>
        <input type="checkbox" checked={agreed} disabled={!policyReady || saving} onChange={(event) => void saveConsent(event.target.checked)} className="mt-0.5 size-[18px] flex-none accent-brand-blue" />
        {saving ? "Menyimpan persetujuan…" : "Saya telah mencapai akhir buku panduan dan menyetujui kebijakan pendaftaran event."}
      </label>
      {error && <p role="alert" className="text-xs text-red-600">{error}</p>}
      {agreed ? (
        <Link href="/event/daftar" className="mt-auto inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-brand-blue text-[15px] font-bold text-white hover:bg-brand-blue-deep">
          Lanjut pilih mapel <Icon name="arrowRight" size={18} />
        </Link>
      ) : (
        <span aria-disabled="true" className="mt-auto flex min-h-12 items-center justify-center rounded-xl bg-brand-mist text-[15px] font-bold text-ink-muted">Lanjut pilih mapel</span>
      )}
    </Card>
  );
}

/** Daftar mapel per jenjang dengan tab. */
export function SubjectsByLevel() {
  const [level, setLevel] = useState<LevelKey>("SMA");
  const panelId = useId();

  return (
    <Card as="section" className="flex flex-col gap-[18px]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold">Mapel per jenjang</h2>
        <div
          role="tablist"
          aria-label="Jenjang"
          className="flex max-w-full gap-1.5 overflow-x-auto rounded-[14px] bg-canvas p-1"
        >
          {levels.map((lv) => {
            const selected = lv.key === level;
            return (
              <button
                key={lv.key}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls={panelId}
                onClick={() => setLevel(lv.key)}
                className={cx(
                  "min-h-10 flex-none rounded-[10px] px-3.5 text-[13px] font-bold whitespace-nowrap transition",
                  selected ? "bg-brand-navy text-white" : "text-ink-muted hover:text-ink",
                )}
              >
                {lv.label}
              </button>
            );
          })}
        </div>
      </div>
      <ul id={panelId} role="tabpanel" className="flex flex-wrap gap-2.5">
        {subjectsByLevel[level].map((name) => (
          <li
            key={name}
            className="inline-flex items-center gap-2 rounded-xl border border-line px-3.5 py-2.5 text-sm font-semibold"
          >
            <span aria-hidden="true" className="size-2 rounded-full bg-brand-blue" />
            {name}
            <span className="text-xs font-medium text-ink-muted">
              {subjectDuration(name)} mnt
            </span>
          </li>
        ))}
      </ul>
    </Card>
  );
}
