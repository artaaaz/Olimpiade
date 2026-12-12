"use client";

import { useSyncExternalStore } from "react";
import type { Lang } from "./i18n";

const KEY = "ac-lang";
const listeners = new Set<() => void>();

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

function read(): Lang {
  try {
    return localStorage.getItem(KEY) === "en" ? "en" : "id";
  } catch {
    return "id";
  }
}

/** Bahasa landing (ID/EN), tersimpan di perangkat. Server selalu merender ID. */
export function useLang() {
  const lang = useSyncExternalStore(subscribe, read, () => "id" as Lang);

  const setLang = (next: Lang) => {
    try {
      localStorage.setItem(KEY, next);
    } catch {}
    document.documentElement.lang = next;
    listeners.forEach((listener) => listener());
  };

  return [lang, setLang] as const;
}
