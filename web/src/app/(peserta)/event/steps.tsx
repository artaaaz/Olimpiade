import Link from "next/link";
import { cx } from "@/components/ui/primitives";

export type Step = { label: string; state: "current" | "done" | "next" };

/** Indikator tahapan berbentuk pil, membungkus ke baris baru di layar sempit. */
export function Steps({ label, steps }: { label: string; steps: Step[] }) {
  return (
    <ol aria-label={label} className="flex flex-wrap gap-2">
      {steps.map((s, i) => (
        <li
          key={s.label}
          aria-current={s.state === "current" ? "step" : undefined}
          className={cx(
            "flex items-center gap-2 rounded-full border py-2 pr-3.5 pl-2 text-[13px] font-bold",
            s.state === "current"
              ? "border-brand-navy bg-brand-navy text-white"
              : "border-line bg-surface",
            s.state === "next" && "text-ink-muted",
          )}
        >
          <span
            className={cx(
              "flex size-6 items-center justify-center rounded-full text-xs text-brand-navy",
              s.state === "next" ? "bg-brand-mist" : "bg-brand-lime",
            )}
          >
            {s.state === "done" ? "✓" : i + 1}
          </span>
          {s.label}
        </li>
      ))}
    </ol>
  );
}

export function Breadcrumb({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="text-[13px] text-ink-muted">
      {items.map((it, i) => (
        <span key={it.label}>
          {i > 0 && " / "}
          {it.href ? (
            <Link href={it.href} className="hover:text-ink">
              {it.label}
            </Link>
          ) : (
            <span aria-current="page">{it.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}
