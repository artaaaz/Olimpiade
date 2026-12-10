"use client";

import { useRef, type ReactNode } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { cx } from "@/components/ui/primitives";

gsap.registerPlugin(useGSAP);

/**
 * Animasi masuk halaman dengan GSAP.
 * Dipasang di template.tsx sehingga dijalankan ulang setiap perpindahan halaman:
 * setiap blok utama halaman muncul bergantian (naik + memudar).
 * Dinonaktifkan bila pengguna memilih "kurangi gerakan" di sistem operasinya.
 */
export function PageTransition({
  children,
  className = "flex flex-col gap-6",
  selector,
}: {
  children: ReactNode;
  className?: string;
  /** Jika diisi, yang dianimasikan adalah elemen yang cocok (bukan anak langsung). */
  selector?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const blocks = selector
          ? gsap.utils.toArray<HTMLElement>(selector, ref.current)
          : ref.current?.children;
        if (!blocks?.length) return;
        gsap
          .timeline({ defaults: { ease: "power3.out" } })
          .from(ref.current, { opacity: 0, duration: 0.25 })
          .from(
            blocks,
            {
              y: 28,
              opacity: 0,
              duration: 0.6,
              stagger: 0.07,
              clearProps: "transform,opacity",
            },
            0,
          );
      });
      return () => mm.revert();
    },
    { scope: ref, dependencies: [selector] },
  );

  return (
    <div ref={ref} className={cx(className)}>
      {children}
    </div>
  );
}
