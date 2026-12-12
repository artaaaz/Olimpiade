"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import { Card, cx } from "@/components/ui/primitives";
import { Icon, type IconName } from "@/components/ui/icon";
import { formatNumber } from "@/lib/sample-data";
import {
  formatRupiah,
  periodData,
  periods,
  type Kpi,
  type Period,
} from "@/lib/sample/admin";

const kpiIcon: Record<Kpi["key"], IconName> = {
  pendaftar: "user",
  vip: "card",
  pendapatan: "qr",
  peserta: "clipboard",
};

export function AdminDashboard() {
  const [period, setPeriod] = useState<Period>("harian");
  const data = periodData[period];
  const compareLabel = periods.find((p) => p.key === period)!.compareLabel;
  const panelId = useId();

  return (
    <div className="flex flex-col gap-5">
      <PeriodTabs value={period} onChange={setPeriod} panelId={panelId} />

      <div id={panelId} role="tabpanel" aria-label={`Ringkasan ${period}`} className="flex flex-col gap-5">
        <section aria-label="Indikator utama" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {/* Analisis pendapatan dihapus dari dashboard utama; data keuangan tetap ada di modul lain. */}
          {data.kpis.filter((k) => k.key !== "pendapatan").map((k) => (
            <KpiCard key={k.key} kpi={k} compareLabel={compareLabel} />
          ))}
        </section>

        <section className="grid items-start gap-5 xl:grid-cols-[2fr_1fr]">
          <BarChart title={data.chartTitle} points={data.chart} period={period} />
          <div className="flex flex-col gap-5">
            <Distribution
              title="Jenis pendaftaran"
              items={[
                { label: "VIP", value: data.types.vip, className: "bg-brand-blue" },
                { label: "Gratis", value: data.types.gratis, className: "bg-brand-mist" },
              ]}
            />
            <Distribution
              title="Status pembayaran VIP"
              items={[
                { label: "Lunas", value: data.payments.lunas, className: "bg-success" },
                { label: "Menunggu", value: data.payments.menunggu, className: "bg-warning" },
                { label: "Gagal / kedaluwarsa", value: data.payments.gagal, className: "bg-danger" },
              ]}
            />
          </div>
        </section>
      </div>
    </div>
  );
}

/* ---------- Segmented control ---------- */

function PeriodTabs({
  value,
  onChange,
  panelId,
}: {
  value: Period;
  onChange: (p: Period) => void;
  panelId: string;
}) {
  const refs = useRef<Array<HTMLButtonElement | null>>([]);
  const reduce = useReducedMotion();

  const onKey = (e: KeyboardEvent, i: number) => {
    let next = i;
    if (e.key === "ArrowRight") next = (i + 1) % periods.length;
    else if (e.key === "ArrowLeft") next = (i - 1 + periods.length) % periods.length;
    else return;
    e.preventDefault();
    onChange(periods[next].key);
    refs.current[next]?.focus();
  };

  return (
    <div
      role="tablist"
      aria-label="Periode data"
      className="flex self-start rounded-2xl border border-line bg-surface p-1"
    >
      {periods.map((p, i) => {
        const active = p.key === value;
        return (
          <button
            key={p.key}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="tab"
            aria-selected={active}
            aria-controls={panelId}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(p.key)}
            onKeyDown={(e) => onKey(e, i)}
            className={cx(
              "relative min-h-11 rounded-xl px-4 text-sm font-bold transition-colors sm:px-5",
              active ? "text-white" : "text-ink-muted hover:text-ink",
            )}
          >
            {active && (
              <motion.span
                layoutId="admin-period-pill"
                className="absolute inset-0 rounded-xl bg-brand-navy"
                transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 34 }}
              />
            )}
            <span className="relative">{p.label}</span>
          </button>
        );
      })}
    </div>
  );
}

/* ---------- KPI ---------- */

function AnimatedNumber({ value, format }: { value: number; format: Kpi["format"] }) {
  const reduce = useReducedMotion();
  const mv = useMotionValue(value);
  const text = useTransform(mv, (v) =>
    format === "rupiah" ? formatRupiah(Math.round(v)) : formatNumber(Math.round(v)),
  );

  useEffect(() => {
    if (reduce) {
      mv.set(value);
      return;
    }
    const controls = animate(mv, value, { duration: 0.8, ease: [0.22, 1, 0.36, 1] });
    return () => controls.stop();
  }, [value, reduce, mv]);

  return <motion.span>{text}</motion.span>;
}

function KpiCard({ kpi, compareLabel }: { kpi: Kpi; compareLabel: string }) {
  const up = kpi.change > 0;
  const flat = kpi.change === 0;
  return (
    <Card className="flex flex-col gap-3 rounded-[20px] p-5 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[13px] font-semibold text-ink-muted">{kpi.label}</span>
        <span className="flex size-9 items-center justify-center rounded-xl bg-brand-blue-soft text-brand-blue">
          <Icon name={kpiIcon[kpi.key]} size={18} />
        </span>
      </div>
      <span className="tabular truncate text-[26px] leading-tight font-semibold">
        <AnimatedNumber value={kpi.value} format={kpi.format} />
      </span>
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={`${kpi.change}-${compareLabel}`}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.2 }}
          className="text-xs text-ink-muted"
        >
          {flat ? (
            <span className="font-bold">Belum ada ujian</span>
          ) : (
            <span className={cx("font-bold", up ? "text-success" : "text-danger")}>
              {up ? "▲" : "▼"} {Math.abs(kpi.change).toLocaleString("id-ID")}%
            </span>
          )}{" "}
          {!flat && compareLabel}
        </motion.span>
      </AnimatePresence>
    </Card>
  );
}

/* ---------- Grafik batang ---------- */

function BarChart({
  title,
  points,
  period,
}: {
  title: string;
  points: { label: string; value: number }[];
  period: Period;
}) {
  const reduce = useReducedMotion();
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(...points.map((p) => p.value), 1);
  const peak = points.findIndex((p) => p.value === max);
  const total = points.reduce((s, p) => s + p.value, 0);

  return (
    <Card className="flex min-w-0 flex-col gap-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-bold">{title}</h2>
        <span className="text-xs text-ink-muted">
          Total <b className="tabular text-ink">{formatNumber(total)}</b> · puncak{" "}
          <b className="text-ink">{points[peak].label}</b>
        </span>
      </div>

      {/* Ringkasan untuk pembaca layar */}
      <table className="sr-only">
        <caption>{title}</caption>
        <tbody>
          {points.map((p) => (
            <tr key={p.label}>
              <th scope="row">{p.label}</th>
              <td>{p.value} pendaftar</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div aria-hidden="true" className="flex h-56 items-end gap-1 sm:gap-2">
        {points.map((p, i) => {
          const h = (p.value / max) * 100;
          const active = hover === i;
          return (
            <div
              key={`${period}-${p.label}`}
              className="relative flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5"
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover(null)}
            >
              {(active || i === peak) && (
                <span
                  className={cx(
                    "tabular absolute z-10 rounded-md px-1.5 py-0.5 text-[11px] font-bold whitespace-nowrap",
                    i === peak && !active ? "bg-brand-lime text-brand-navy" : "bg-brand-navy text-white",
                  )}
                  style={{ bottom: `calc(${h}% + 26px)` }}
                >
                  {p.value}
                </span>
              )}
              <motion.div
                className={cx(
                  "w-full max-w-10 rounded-t-lg",
                  i === peak ? "bg-brand-lime" : active ? "bg-brand-blue-deep" : "bg-brand-blue",
                )}
                initial={{ height: reduce ? `${h}%` : "0%" }}
                animate={{ height: `${h}%` }}
                transition={
                  reduce ? { duration: 0 } : { type: "spring", stiffness: 160, damping: 20, delay: i * 0.03 }
                }
              />
              <span className="text-[10px] font-semibold text-ink-muted sm:text-xs">{p.label}</span>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

/* ---------- Distribusi ---------- */

function Distribution({
  title,
  items,
}: {
  title: string;
  items: { label: string; value: number; className: string }[];
}) {
  const reduce = useReducedMotion();
  const total = items.reduce((s, i) => s + i.value, 0) || 1;

  return (
    <Card className="flex flex-col gap-3.5">
      <h2 className="text-base font-bold">{title}</h2>
      <div
        className="flex h-3 overflow-hidden rounded-full bg-canvas"
        role="img"
        aria-label={items.map((i) => `${i.label} ${Math.round((i.value / total) * 100)}%`).join(", ")}
      >
        {items.map((i) => (
          <motion.div
            key={i.label}
            className={i.className}
            initial={false}
            animate={{ width: `${(i.value / total) * 100}%` }}
            transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 140, damping: 22 }}
          />
        ))}
      </div>
      <ul className="flex flex-col gap-2 text-[13px]">
        {items.map((i) => (
          <li key={i.label} className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2">
              <span className={cx("size-2.5 rounded-full", i.className)} aria-hidden="true" />
              {i.label}
            </span>
            <span className="tabular font-bold">
              {formatNumber(i.value)}{" "}
              <span className="font-semibold text-ink-muted">
                ({Math.round((i.value / total) * 100)}%)
              </span>
            </span>
          </li>
        ))}
      </ul>
    </Card>
  );
}
