"use client";

import { useEffect, useRef } from "react";

const INTERACTIVE = "a, button, summary, [data-cursor='hover']";

/**
 * Kursor klasik: titik kecil yang mengikuti persis + cincin yang menyusul
 * halus. Di atas tautan/tombol cincin membesar dan titik mengecil. Tidak
 * menyentuh elemen halaman. Satu rAF yang berhenti saat diam, jadi ringan.
 * Hanya aktif di pointer presisi dan tanpa "kurangi gerakan".
 */
export function CursorFollower() {
  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const dot = dotRef.current;
    const ring = ringRef.current;
    if (!dot || !ring) return;
    if (!window.matchMedia("(pointer: fine)").matches || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      dot.style.display = ring.style.display = "none";
      return;
    }
    const html = document.documentElement;
    html.classList.add("lp-cursor-on");

    let px = -100, py = -100, rx = -100, ry = -100, raf = 0;
    const loop = () => {
      rx += (px - rx) * 0.16;
      ry += (py - ry) * 0.16;
      ring.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
      raf = Math.abs(px - rx) + Math.abs(py - ry) > 0.2 ? requestAnimationFrame(loop) : 0;
    };

    const move = (event: PointerEvent) => {
      px = event.clientX;
      py = event.clientY;
      dot.style.transform = `translate3d(${px}px, ${py}px, 0)`;
      const hover = Boolean((event.target as Element | null)?.closest?.(INTERACTIVE));
      html.classList.toggle("lp-cursor-hover", hover);
      html.classList.remove("lp-cursor-hidden");
      if (!raf) raf = requestAnimationFrame(loop);
    };
    const leave = () => html.classList.add("lp-cursor-hidden");
    const down = () => html.classList.add("lp-cursor-down");
    const up = () => html.classList.remove("lp-cursor-down");

    window.addEventListener("pointermove", move, { passive: true });
    html.addEventListener("pointerleave", leave);
    window.addEventListener("pointerdown", down);
    window.addEventListener("pointerup", up);
    return () => {
      cancelAnimationFrame(raf);
      html.classList.remove("lp-cursor-on", "lp-cursor-hover", "lp-cursor-hidden", "lp-cursor-down");
      window.removeEventListener("pointermove", move);
      html.removeEventListener("pointerleave", leave);
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
    };
  }, []);

  return (
    <>
      <div ref={ringRef} aria-hidden="true" className="lp-cursor-ring"><span /></div>
      <div ref={dotRef} aria-hidden="true" className="lp-cursor-dot"><span /></div>
    </>
  );
}
