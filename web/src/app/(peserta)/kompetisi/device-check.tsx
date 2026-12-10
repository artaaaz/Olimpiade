"use client";

import { useState } from "react";
import { Icon } from "@/components/ui/icon";
import { Card } from "@/components/ui/primitives";
import { deviceChecks } from "@/lib/sample/kompetisi";

// Cek perangkat (tampilan). Pengecekan sebenarnya — latensi, versi browser,
// selisih jam dengan server — disambungkan ke API saat modul ujian dibangun.
export function DeviceCheck() {
  const [checking, setChecking] = useState(false);

  function recheck() {
    setChecking(true);
    setTimeout(() => setChecking(false), 1200);
  }

  return (
    <Card className="flex flex-col gap-3.5">
      <h2 className="text-[17px] font-bold">Cek perangkat</h2>
      <ul className="flex flex-col gap-3.5" aria-live="polite" aria-busy={checking}>
        {deviceChecks.map((c) => (
          <li key={c.title} className="flex items-center gap-3">
            <span
              className={
                "flex size-8 flex-none items-center justify-center rounded-full " +
                (checking ? "bg-canvas text-ink-muted" : "bg-success-soft text-success")
              }
            >
              <Icon name={checking ? "clock" : "check"} size={16} />
            </span>
            <span className="flex flex-col">
              <span className="text-sm font-bold">{c.title}</span>
              <span className="text-xs text-ink-muted">
                {checking ? "Memeriksa…" : c.note}
              </span>
            </span>
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={recheck}
        disabled={checking}
        className="min-h-11 rounded-xl border-[1.5px] border-brand-blue bg-surface text-[13px] font-bold text-brand-blue-deep transition hover:bg-brand-blue-soft disabled:opacity-60"
      >
        {checking ? "Memeriksa…" : "Cek ulang"}
      </button>
    </Card>
  );
}
