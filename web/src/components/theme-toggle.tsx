"use client";

import { useSyncExternalStore } from "react";
import { Icon } from "@/components/ui/icon";

const KEY = "ac-theme";

/**
 * Dijalankan di <head> sebelum halaman tampil supaya tidak berkedip putih:
 * pakai pilihan tersimpan, kalau belum ada ikuti pengaturan perangkat.
 */
export const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem("${KEY}");var d=t?t==="dark":matchMedia("(prefers-color-scheme: dark)").matches;document.documentElement.classList.toggle("dark",d)}catch(e){}})()`;

const listeners = new Set<() => void>();
function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}
const isDark = () => document.documentElement.classList.contains("dark");

/** Tombol bulat ganti tema terang ↔ gelap (tersimpan di perangkat). */
export function ThemeToggle({ className }: { className?: string } = {}) {
  const dark = useSyncExternalStore(subscribe, isDark, () => false);

  function toggle() {
    const next = !isDark();
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem(KEY, next ? "dark" : "light");
    } catch {}
    listeners.forEach((l) => l());
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={dark ? "Ganti ke mode terang" : "Ganti ke mode gelap"}
      title={dark ? "Mode terang" : "Mode gelap"}
      className={
        className ??
        "relative flex size-11 items-center justify-center rounded-full border border-black/[0.07] bg-surface text-ink transition hover:bg-canvas active:scale-95 dark:border-white/10"
      }
    >
      <Icon name={dark ? "sun" : "moon"} size={className ? 18 : undefined} />
    </button>
  );
}
