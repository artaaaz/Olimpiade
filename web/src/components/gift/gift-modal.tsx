"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/icon";
import { myGift } from "@/lib/sample/hadiah";

// three.js dimuat hanya saat modal dibuka (chunk terpisah, tanpa SSR).
const GiftBox3D = dynamic(() => import("./gift-box-3d"), {
  ssr: false,
  loading: () => (
    <div className="absolute inset-0 flex items-center justify-center text-sm text-brand-mist">
      Menyiapkan hadiah…
    </div>
  ),
});

type Phase = "closed" | "opening" | "opened";

/**
 * Modal hadiah: kotak kado 3D yang bisa dibuka. DEMO — isi hadiah dari data contoh.
 */
export function GiftModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [phase, setPhase] = useState<Phase>("closed");
  const [fallback, setFallback] = useState(false);

  // Sinkronkan prop `open` dengan <dialog> bawaan (fokus terkunci, Escape menutup).
  useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  const close = () => dialogRef.current?.close();

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="hadiah-judul"
      onClose={() => {
        setPhase("closed");
        onClose();
      }}
      className="m-auto w-[min(480px,calc(100vw-32px))] overflow-hidden rounded-3xl border-0 bg-brand-navy p-0 text-white shadow-2xl backdrop:bg-brand-navy/50"
    >
      <div className="flex items-start justify-between gap-3 px-5 pt-5 sm:px-6">
        <div className="flex flex-col gap-1">
          <span className="self-start rounded-full bg-brand-lime px-2.5 py-1 text-[11px] font-semibold text-brand-navy">
            HADIAH UNTUKMU
          </span>
          <h2 id="hadiah-judul" className="text-lg font-semibold sm:text-xl">
            {myGift.title}
          </h2>
          <p className="text-xs text-brand-mist">Dari {myGift.from}</p>
        </div>
        <button
          type="button"
          aria-label="Tutup"
          onClick={close}
          className="-mr-2 flex size-11 flex-none items-center justify-center rounded-xl text-brand-mist hover:bg-white/10 hover:text-white"
        >
          <Icon name="close" />
        </button>
      </div>

      {/* Area kanvas 3D + kartu hadiah di atasnya */}
      <div className="relative mt-2 h-[260px] sm:h-[300px]">
        {open && !fallback && (
          <GiftBox3D
            opened={phase !== "closed"}
            onOpened={() => setPhase("opened")}
            onUnavailable={() => setFallback(true)}
          />
        )}
        {fallback && phase !== "opened" && (
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="flex size-28 items-center justify-center rounded-3xl bg-brand-blue text-brand-lime">
              <svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="3" y="8" width="18" height="4" rx="1" />
                <path d="M5 12v8h14v-8M12 8v12" />
                <path d="M12 8S10.5 4 8 4a2 2 0 0 0 0 4h4ZM12 8s1.5-4 4-4a2 2 0 0 1 0 4h-4Z" />
              </svg>
            </span>
          </div>
        )}

        <div aria-live="polite" className="absolute inset-x-4 bottom-4 sm:inset-x-6">
          {phase === "opened" && (
            <div className="flex flex-col gap-3 rounded-2xl bg-white p-4 text-ink shadow-xl">
              <span className="text-sm font-semibold">Hadiahmu sudah terbuka!</span>
              <ul className="flex flex-col gap-2">
                {myGift.items.map((it) => (
                  <li key={it} className="flex items-center gap-2.5 text-sm font-semibold">
                    <span className="flex size-6 flex-none items-center justify-center rounded-full bg-brand-lime text-brand-navy">
                      <Icon name="check" size={14} strokeWidth={2.6} />
                    </span>
                    {it}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-2.5 px-5 pt-3 pb-5 sm:flex-row sm:px-6">
        {phase === "opened" ? (
          <>
            <Link
              href="/loyalti"
              onClick={close}
              className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-brand-lime px-4 text-sm font-bold text-brand-navy hover:brightness-95"
            >
              Lihat poin loyalti <Icon name="arrowRight" size={18} />
            </Link>
            <button
              type="button"
              onClick={close}
              className="inline-flex min-h-11 flex-1 items-center justify-center rounded-xl border-[1.5px] border-white/60 px-4 text-sm font-bold hover:bg-white/10"
            >
              Tutup
            </button>
          </>
        ) : (
          <button
            type="button"
            disabled={phase === "opening"}
            onClick={() => setPhase(fallback ? "opened" : "opening")}
            className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-brand-lime px-4 text-[15px] font-semibold text-brand-navy hover:brightness-95 disabled:opacity-70"
          >
            {phase === "opening" ? "Membuka…" : "Buka hadiah"}
          </button>
        )}
      </div>
      {!fallback && phase === "closed" && (
        <p className="-mt-2 pb-4 text-center text-xs text-brand-mist">Geser kotak untuk memutarnya.</p>
      )}
    </dialog>
  );
}
