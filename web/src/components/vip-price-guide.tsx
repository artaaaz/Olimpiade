import { cx } from "@/components/ui/primitives";
import { vipTotal, type VipPricing } from "@/lib/pricing";
import { formatRupiah } from "@/lib/sample/event";

/**
 * Gambaran harga VIP per jumlah mapel, mis. "1–5 mapel Rp30.000 · 6 mapel Rp40.000 · …".
 * `selected` menyorot jumlah mapel yang sedang dipilih.
 */
export function VipPriceGuide({
  pricing,
  max,
  selected,
  className,
}: {
  pricing: VipPricing;
  max: number;
  selected?: number;
  className?: string;
}) {
  const included = Math.min(Math.max(1, pricing.vipIncludedSubjects), max);
  // Kotak pertama mewakili semua jumlah mapel yang masih masuk harga dasar.
  const tiers: { from: number; to: number }[] = [{ from: 1, to: included }];
  for (let n = included + 1; n <= max; n++) tiers.push({ from: n, to: n });

  return (
    <div className={cx("flex flex-col gap-2.5", className)}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
        <span className="text-[13px] font-bold">Harga VIP sesuai jumlah mapel</span>
        <span className="text-xs text-ink-muted">
          {formatRupiah(pricing.vipPrice)} sudah dapat {pricing.vipIncludedSubjects} mapel · +
          {formatRupiah(pricing.vipExtraSubjectPrice)} tiap tambah 1 mapel
        </span>
      </div>
      <ol className="grid grid-cols-3 gap-2 min-[480px]:grid-cols-6" aria-label="Daftar harga VIP per jumlah mapel">
        {tiers.map((t) => {
          const on = selected !== undefined && selected >= t.from && selected <= t.to;
          const label = t.from === t.to ? `${t.from} mapel` : `${t.from}–${t.to} mapel`;
          return (
            <li
              key={t.from}
              aria-current={on ? "true" : undefined}
              className={cx(
                "flex flex-col items-center gap-0.5 rounded-xl border px-2 py-2.5 text-center transition",
                t.from !== t.to && "col-span-2 min-[480px]:col-span-1",
                on ? "border-brand-blue bg-brand-blue text-white shadow-sm" : "border-line bg-surface",
              )}
            >
              <span className={cx("text-xs font-semibold", on ? "text-white/85" : "text-ink-muted")}>{label}</span>
              <span className="tabular text-sm font-bold">{formatRupiah(vipTotal(t.to, pricing))}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
