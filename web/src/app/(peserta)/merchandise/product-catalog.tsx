"use client";

import { useId, useState, type KeyboardEvent } from "react";
import { Icon } from "@/components/ui/icon";
import { cx } from "@/components/ui/primitives";
import {
  merchCategories,
  merchProducts,
  type MerchCategory,
  type MerchProduct,
} from "@/lib/sample/merchandise";

const tints: Record<MerchProduct["tint"], string> = {
  lime: "bg-brand-lime-soft",
  blue: "bg-[#E8EBFF]",
  sky: "bg-[#DCEFFF]",
  mist: "bg-brand-mist",
};

/** Tab kategori + grid produk yang terfilter. */
export function ProductCatalog() {
  const [active, setActive] = useState<MerchCategory>("Semua");
  const baseId = useId();
  const items = merchProducts.filter(
    (p) => active === "Semua" || p.category === active,
  );

  function onKeyDown(e: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const dir = e.key === "ArrowRight" ? 1 : -1;
    const next = (index + dir + merchCategories.length) % merchCategories.length;
    setActive(merchCategories[next]);
    document.getElementById(`${baseId}-tab-${next}`)?.focus();
  }

  return (
    <>
      <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <div
          role="tablist"
          aria-label="Kategori"
          className="inline-flex gap-1.5 rounded-[14px] border border-line bg-surface p-1"
        >
          {merchCategories.map((c, i) => {
            const selected = c === active;
            return (
              <button
                key={c}
                id={`${baseId}-tab-${i}`}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls={`${baseId}-panel`}
                tabIndex={selected ? 0 : -1}
                onClick={() => setActive(c)}
                onKeyDown={(e) => onKeyDown(e, i)}
                className={cx(
                  "min-h-11 rounded-[10px] px-3.5 text-[13px] font-bold whitespace-nowrap transition-colors",
                  selected
                    ? "bg-brand-navy text-white"
                    : "text-ink-muted hover:bg-canvas hover:text-ink",
                )}
              >
                {c}
              </button>
            );
          })}
        </div>
      </div>

      <section
        id={`${baseId}-panel`}
        role="tabpanel"
        aria-labelledby={`${baseId}-tab-${merchCategories.indexOf(active)}`}
        className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,220px),1fr))] gap-4 sm:gap-5"
      >
        {items.map((p) => (
          <article
            key={p.name}
            className="flex flex-col gap-3 rounded-3xl border border-line bg-surface p-3.5"
          >
            {/* Placeholder gambar produk sampai foto resmi tersedia. */}
            <div
              className={cx(
                "relative flex aspect-[4/3] items-center justify-center rounded-2xl text-brand-navy",
                tints[p.tint],
              )}
            >
              <Icon name="image" size={36} strokeWidth={1.6} />
              <span className="absolute top-2.5 left-2.5 rounded-full bg-surface px-2 py-1 text-[11px] font-bold">
                {p.category}
              </span>
            </div>
            <div className="flex flex-col gap-0.5 px-1">
              <h3 className="text-[15px] font-bold">{p.name}</h3>
              <p className="text-[13px] text-ink-muted">{p.desc}</p>
            </div>
            <div className="mt-auto flex items-center justify-between gap-2 px-1 pb-1">
              <span className="text-[15px] font-semibold">[HARGA]</span>
              <a
                href={p.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Beli ${p.name} di Orderonline.id (tab baru)`}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-brand-blue px-3.5 text-[13px] font-bold text-white transition hover:bg-brand-blue-deep"
              >
                Beli <Icon name="arrowUpRight" size={16} />
              </a>
            </div>
          </article>
        ))}
      </section>
    </>
  );
}
