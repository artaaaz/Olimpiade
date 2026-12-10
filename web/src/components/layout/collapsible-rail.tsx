"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { NavItem } from "@/lib/navigation";
import { Icon } from "@/components/ui/icon";

/**
 * Rail navigasi yang bisa dibuka ke kanan (ikon → ikon + label) dengan animasi
 * lebar. Label selalu berada DI DALAM rail, jadi tidak pernah menimpa konten.
 * Dipakai oleh area peserta (tema terang) dan panel admin (tema gelap).
 */
export function CollapsibleRail({
  items,
  footer,
  theme = "light",
  label,
  pillId,
  className = "",
  defaultExpanded = false,
}: {
  items: NavItem[];
  footer?: (expanded: boolean) => ReactNode;
  theme?: "light" | "dark";
  label: string;
  pillId: string;
  className?: string;
  defaultExpanded?: boolean;
}) {
  const pathname = usePathname();
  const reduce = useReducedMotion();
  const [expanded, setExpanded] = useState(defaultExpanded);
  const dark = theme === "dark";
  const spring = reduce ? { duration: 0 } : { type: "spring" as const, stiffness: 380, damping: 36 };

  return (
    <motion.nav
      aria-label={label}
      initial={false}
      animate={{ width: expanded ? 236 : 76 }}
      transition={spring}
      className={
        "flex flex-none flex-col overflow-hidden py-3 " +
        (expanded ? "rounded-[32px] " : "rounded-[38px] ") +
        (dark
          ? "bg-brand-navy text-white shadow-[0_20px_50px_rgba(22,25,48,0.35)] "
          : "border border-black/[0.05] bg-surface shadow-[0_8px_30px_rgba(37,41,67,0.05)] ") +
        className
      }
    >
      {/* Tombol buka/tutup */}
      <div className="flex px-3.5 pb-2">
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded}
          aria-label={expanded ? "Ciutkan menu" : "Buka menu dengan label"}
          className={
            "flex size-12 flex-none items-center justify-center rounded-full transition active:scale-95 " +
            (dark ? "bg-white/10 text-white hover:bg-white/15" : "bg-canvas text-ink hover:bg-line-soft")
          }
        >
          <motion.span animate={{ rotate: expanded ? 180 : 0 }} transition={spring} className="flex">
            <Icon name="chevronRight" size={20} />
          </motion.span>
        </button>
      </div>

      <ul className="flex flex-1 flex-col gap-1.5 px-3.5">
        {items.map((item) => {
          const active = pathname.startsWith(item.href);
          return (
            <li key={item.href} className="relative">
              {active && (
                <motion.span
                  layoutId={pillId}
                  className={"absolute inset-0 rounded-full " + (dark ? "bg-brand-lime" : "bg-brand-navy")}
                  transition={spring}
                />
              )}
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                aria-label={expanded ? undefined : item.label}
                title={expanded ? undefined : item.label}
                className={
                  "relative flex h-12 items-center gap-3 rounded-full pl-[13.5px] transition-colors " +
                  (active
                    ? dark
                      ? "text-brand-navy"
                      : "text-white"
                    : dark
                      ? "text-white/70 hover:bg-white/10 hover:text-white"
                      : "text-ink-muted hover:bg-canvas hover:text-ink")
                }
              >
                <Icon
                  name={item.icon}
                  size={21}
                  className={"flex-none " + (active && !dark ? "text-brand-lime" : "")}
                />
                <RailLabel show={expanded}>{item.label}</RailLabel>
              </Link>
            </li>
          );
        })}
      </ul>

      {footer && <div className="flex flex-col gap-1.5 px-3.5 pt-3">{footer(expanded)}</div>}
    </motion.nav>
  );
}

/** Label yang memudar masuk saat rail terbuka; tidak pernah keluar dari rail. */
export function RailLabel({ show, children }: { show: boolean; children: ReactNode }) {
  return (
    <AnimatePresence initial={false}>
      {show && (
        <motion.span
          initial={{ opacity: 0, x: -6 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -6 }}
          transition={{ duration: 0.18 }}
          className="truncate pr-4 text-sm font-medium whitespace-nowrap"
        >
          {children}
        </motion.span>
      )}
    </AnimatePresence>
  );
}
