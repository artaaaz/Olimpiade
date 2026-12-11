"use client";

import { useServerInsertedHTML } from "next/navigation";
import { useRef } from "react";
import { THEME_INIT_SCRIPT } from "@/components/theme-toggle";

/** Injected into the server stream (outside the hydrated React tree) to avoid
 * React's client-rendered <script> warning while running before page content. */
export function ThemeInitScript() {
  const inserted = useRef(false);
  useServerInsertedHTML(() => {
    if (inserted.current) return null;
    inserted.current = true;
    return <script id="theme-init-script" dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />;
  });
  return null;
}
