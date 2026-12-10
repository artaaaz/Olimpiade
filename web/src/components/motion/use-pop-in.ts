"use client";

import { type RefObject } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP);

/** Animasi muncul untuk panel/dropdown saat `open` menjadi true. */
export function usePopIn(ref: RefObject<HTMLElement | null>, open: boolean) {
  useGSAP(
    () => {
      if (!open || !ref.current) return;
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from(ref.current, {
          opacity: 0,
          y: -8,
          scale: 0.97,
          transformOrigin: "top right",
          duration: 0.22,
          ease: "power2.out",
          clearProps: "all",
        });
      });
      return () => mm.revert();
    },
    { dependencies: [open] },
  );
}
