"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon, type IconName } from "@/components/ui/icon";
import { Badge, Button, Card, Note, cx, type BadgeTone } from "@/components/ui/primitives";
import {
  confirmDemoPayment,
  effectiveStatus,
  useDemoPayments,
  type DemoPayment,
  type DemoPaymentStatus,
} from "@/lib/demo/payments";
import { formatRupiah } from "@/lib/sample/event";
import { QrisCode } from "../event/daftar/qris-code";

const STATUS: Record<DemoPaymentStatus, { label: string; tone: BadgeTone; icon: IconName; hint: string }> = {
  PAID: { label: "Berhasil", tone: "green", icon: "check", hint: "Pembayaran diterima & terverifikasi otomatis." },
  PENDING: { label: "Menunggu pembayaran", tone: "amber", icon: "clock", hint: "Belum ada dana masuk. Pindai QRIS lalu cek status." },
  EXPIRED: { label: "Kedaluwarsa", tone: "gray", icon: "warning", hint: "Batas waktu bayar habis. Buat tagihan baru bila perlu." },
  CANCELLED: { label: "Dibatalkan", tone: "gray", icon: "close", hint: "Tagihan diganti tagihan yang lebih baru." },
};

const fmtTime = (iso: string) =>
  new Date(iso).toLocaleString("id-ID", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" }) + " WIB";

/** Detak per detik untuk hitung mundur & status kedaluwarsa. */
function useNow() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  return now;
}

export function PaymentHistory() {
  const payments = useDemoPayments();
  const now = useNow();
  const rows = payments.map((p) => ({ ...p, eff: effectiveStatus(p, now) }));
  const paid = rows.filter((p) => p.eff === "PAID");
  const pending = rows.filter((p) => p.eff === "PENDING");
  const [open, setOpen] = useState<string | null>(null);

  return (
    <div className="flex flex-col gap-5">
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Total sudah dibayar" value={formatRupiah(paid.reduce((n, p) => n + p.amount, 0))} icon="check" tone="green" />
        <Stat label="Pembayaran berhasil" value={`${paid.length} transaksi`} icon="card" tone="blue" />
        <Stat
          label="Menunggu pembayaran"
          value={pending.length ? `${pending.length} tagihan` : "Tidak ada"}
          icon="clock"
          tone={pending.length ? "amber" : "gray"}
        />
      </div>

      {pending.length > 0 && (
        <Note tone="warning">
          Kamu punya tagihan yang <b>belum dibayar</b>. Selesaikan sebelum batas waktunya, lalu tekan &ldquo;Cek
          status&rdquo;.
        </Note>
      )}

      <Card as="section" aria-labelledby="riwayat-title" className="flex flex-col gap-1 p-0 sm:p-0">
        <h2 id="riwayat-title" className="px-5 pt-5 text-[17px] font-bold sm:px-6">
          Riwayat pembayaran
        </h2>
        <ul className="flex flex-col">
          {rows.map((p) => (
            <PaymentRow
              key={p.id}
              p={p}
              status={p.eff}
              now={now}
              expanded={open === p.id || p.eff === "PENDING"}
              onToggle={() => setOpen((o) => (o === p.id ? null : p.id))}
            />
          ))}
        </ul>
      </Card>

      <p className="text-xs leading-relaxed text-ink-muted">
        Status pembayaran dicek langsung ke penyedia pembayaran (QRIS), jadi kamu <b>tidak perlu mengirim bukti
        transfer</b>. Kalau dana sudah terpotong tapi status belum berhasil setelah 15 menit, hubungi panitia dengan
        menyertakan nomor invoice.
      </p>
    </div>
  );
}

function Stat({ label, value, icon, tone }: { label: string; value: string; icon: IconName; tone: "green" | "blue" | "amber" | "gray" }) {
  const tones = {
    green: "bg-success-soft text-success",
    blue: "bg-brand-blue-soft text-brand-blue-deep",
    amber: "bg-warning-soft text-warning",
    gray: "bg-canvas text-ink-muted",
  };
  return (
    <Card className="flex items-center gap-3.5 rounded-[20px] p-4 sm:p-4">
      <span className={cx("flex size-11 flex-none items-center justify-center rounded-2xl", tones[tone])}>
        <Icon name={icon} size={20} />
      </span>
      <span className="flex min-w-0 flex-col">
        <span className="text-xs font-semibold text-ink-muted">{label}</span>
        <span className="tabular truncate text-lg font-semibold">{value}</span>
      </span>
    </Card>
  );
}

function PaymentRow({
  p,
  status,
  now,
  expanded,
  onToggle,
}: {
  p: DemoPayment;
  status: DemoPaymentStatus;
  now: number;
  expanded: boolean;
  onToggle: () => void;
}) {
  const s = STATUS[status];
  const [checking, setChecking] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const title = p.purpose === "REGISTRATION" ? "Pendaftaran VIP" : `Tambah ${p.subjects.length} mapel`;
  const left = Math.max(0, Math.floor((new Date(p.expiresAt).getTime() - now) / 1000));

  function check() {
    setChecking(true);
    setMsg(null);
    setTimeout(() => {
      setChecking(false);
      const ok = confirmDemoPayment(p.id);
      setMsg(ok ? null : "Belum ada pembayaran yang masuk. Coba lagi beberapa saat lagi.");
    }, 1200);
  }

  return (
    <li className="border-t border-line-soft first:border-t-0">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        className="flex w-full flex-wrap items-center gap-4 px-5 py-4 text-left transition hover:bg-canvas/60 sm:px-6"
      >
        <span
          className={cx(
            "flex size-11 flex-none items-center justify-center rounded-2xl",
            status === "PAID" ? "bg-success-soft text-success" : status === "PENDING" ? "bg-warning-soft text-warning" : "bg-canvas text-ink-muted",
          )}
        >
          <Icon name={s.icon} size={20} strokeWidth={2.25} />
        </span>
        <span className="flex min-w-0 flex-[1_1_220px] flex-col gap-0.5">
          <span className="text-[15px] font-bold">{title}</span>
          <span className="truncate text-[13px] text-ink-muted">
            {p.invoice} · {fmtTime(status === "PAID" && p.paidAt ? p.paidAt : p.createdAt)}
          </span>
        </span>
        <span className="flex flex-col items-end gap-1">
          <span className="tabular text-base font-semibold">{formatRupiah(p.amount)}</span>
          <Badge tone={s.tone} className="px-2.5">
            {s.label}
          </Badge>
        </span>
      </button>

      {expanded && (
        <div className="flex flex-col gap-4 px-5 pb-5 sm:px-6">
          {status === "PENDING" && (
            <div className="flex flex-col items-center gap-4 rounded-2xl border border-warning-line bg-warning-soft/50 p-4 sm:flex-row">
              <div className="flex flex-none flex-col items-center gap-1.5 rounded-2xl bg-white p-3">
                <QrisCode />
                <span className="text-[11px] font-bold tracking-[1px] text-ink-muted dark:text-brand-navy">QRIS</span>
              </div>
              <div className="flex w-full min-w-0 flex-col gap-2.5">
                <span className="self-start rounded-[10px] bg-warning-soft px-3 py-1.5 text-[13px] font-bold text-warning">
                  Bayar sebelum{" "}
                  <span className="tabular">
                    {String(Math.floor(left / 60)).padStart(2, "0")}:{String(left % 60).padStart(2, "0")}
                  </span>
                </span>
                <span className="text-[13px] text-ink-muted">
                  Pindai QRIS, bayar tepat {formatRupiah(p.amount)}, lalu tekan cek status.
                </span>
                <div className="flex flex-wrap gap-2.5">
                  <Button variant="blue" className="min-h-11 px-5" onClick={check} disabled={checking}>
                    {checking ? "Memeriksa ke gateway…" : "Cek status pembayaran"}
                  </Button>
                </div>
                {msg && (
                  <span role="status" className="text-[13px] font-semibold text-warning">
                    {msg}
                  </span>
                )}
              </div>
            </div>
          )}

          {status === "PAID" && (
            <div role="status" className="flex items-center gap-3 rounded-2xl bg-success-soft px-4 py-3 text-sm text-success">
              <Icon name="check" size={18} strokeWidth={2.5} />
              <span>
                <b>Pembayaran berhasil.</b>{" "}
                {p.purpose === "REGISTRATION"
                  ? "Status VIP-mu sudah aktif."
                  : "Mapel tambahan sudah aktif di My Competition."}
              </span>
            </div>
          )}

          <dl className="grid gap-x-6 gap-y-2.5 text-[13px] sm:grid-cols-2">
            <Row label="Status" value={s.hint} />
            <Row label="Metode" value="QRIS" />
            <Row label="No. invoice" value={p.invoice} mono />
            <Row label="Referensi" value={p.reference} mono />
            <Row label="Dibuat" value={fmtTime(p.createdAt)} />
            <Row label={status === "PAID" ? "Dibayar" : "Batas bayar"} value={fmtTime(status === "PAID" && p.paidAt ? p.paidAt : p.expiresAt)} />
            <Row label="Mapel" value={p.subjects.join(", ")} wide />
          </dl>

          {status === "EXPIRED" && p.purpose === "SUBJECT_ADDON" && (
            <Link href="/kompetisi#add-subjects-title" className="self-start text-[13px] font-bold text-brand-blue-deep underline underline-offset-2">
              Buat tagihan tambah mapel baru
            </Link>
          )}
        </div>
      )}
    </li>
  );
}

function Row({ label, value, mono, wide }: { label: string; value: string; mono?: boolean; wide?: boolean }) {
  return (
    <div className={cx("flex flex-col gap-0.5", wide && "sm:col-span-2")}>
      <dt className="text-xs text-ink-muted">{label}</dt>
      <dd className={cx("font-semibold break-words", mono && "tabular font-mono text-[12px]")}>{value}</dd>
    </div>
  );
}
