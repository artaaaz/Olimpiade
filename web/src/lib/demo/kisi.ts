"use client";

import { useSyncExternalStore } from "react";

/**
 * DEMO: mapel kisi-kisi yang sudah dipilih peserta (localStorage).
 * Versi asli: tabel kisi_claims (server/modules/kisi/service.ts → claimKisi / getMyKisi).
 */
const KEY = "ac-demo-kisi";
const EMPTY: string[] = [];
const listeners = new Set<() => void>();
let cache: { raw: string | null; value: string[] } = { raw: null, value: EMPTY };

function read(): string[] {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {}
  if (raw === cache.raw) return cache.value;
  let value = EMPTY;
  try {
    const parsed = raw ? JSON.parse(raw) : [];
    value = Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : EMPTY;
  } catch {}
  cache = { raw, value };
  return value;
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => e.key === KEY && cb();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

export function useKisiClaims() {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

export function claimKisiDemo(subjects: string[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify([...new Set([...read(), ...subjects])]));
  } catch {}
  listeners.forEach((l) => l());
}

export function resetKisiDemo() {
  try {
    localStorage.removeItem(KEY);
  } catch {}
  listeners.forEach((l) => l());
}
