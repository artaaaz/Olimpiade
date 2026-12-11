"use client";

/**
 * Komponen kecil yang dipakai bersama halaman Peserta, Pendaftaran, dan
 * Pembayaran (UI-ADM-02/07/08). Lokal di sini agar kit admin tidak diubah.
 */

import { useState, type ReactNode } from "react";
import { AdminButton, StatusPill, fmtDate } from "@/components/admin/kit";
import { Icon, type IconName } from "@/components/ui/icon";
import { cx } from "@/components/ui/primitives";
import type { RegType, RequirementDef, RequirementSubmission, StatusLog } from "@/lib/sample/admin-data/peserta";

/* ---------- util ---------- */

export function downloadCsv(name: string, headers: string[], rows: (string | number)[][]) {
  const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  const lines = [headers.map(esc).join(","), ...rows.map((r) => r.map(esc).join(","))];
  const blob = new Blob(["﻿" + lines.join("\n")], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `${name}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
}

export function copyText(text: string) {
  if (typeof navigator !== "undefined" && navigator.clipboard) {
    navigator.clipboard.writeText(text).catch(() => {});
  }
}

/** Waktu sekarang dalam ISO WIB untuk mencatat aksi demo (dipanggil di handler, bukan saat render). */
export function nowIso() {
  const d = new Date(Date.now() + 7 * 3600000);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getUTCFullYear()}-${p(d.getUTCMonth() + 1)}-${p(d.getUTCDate())}T${p(d.getUTCHours())}:${p(d.getUTCMinutes())}:00+07:00`;
}

export const ADMIN_ACTOR = "Anda (Admin)";

/* ---------- tampilan ---------- */

export function Avatar({ name, size = "md" }: { name: string; size?: "md" | "lg" }) {
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
  return (
    <span
      aria-hidden
      className={cx(
        "flex flex-none items-center justify-center rounded-full bg-brand-blue-soft font-semibold text-brand-blue-deep",
        size === "lg" ? "size-14 text-lg" : "size-9 text-xs",
      )}
    >
      {initials}
    </span>
  );
}

export function TypeBadge({ type }: { type: RegType }) {
  return type === "VIP" ? (
    <span className="inline-flex items-center gap-1 rounded-full bg-brand-lime px-2.5 py-1 text-xs font-semibold text-brand-navy">
      <Icon name="star" size={12} />
      VIP
    </span>
  ) : (
    <span className="inline-flex items-center rounded-full bg-canvas px-2.5 py-1 text-xs font-semibold text-ink-muted">
      Gratis
    </span>
  );
}

export function KV({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="grid grid-cols-1 gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
      {rows.map(([k, v]) => (
        <div key={k} className="flex min-w-0 flex-col gap-0.5">
          <dt className="text-xs text-ink-muted">{k}</dt>
          <dd className="min-w-0 break-words">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Section({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-sm font-semibold tracking-tight">{title}</h3>
        {action}
      </div>
      {children}
    </section>
  );
}

export function EmptyBlock({ icon, title, text, action }: { icon: IconName; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-2xl bg-canvas px-4 py-8 text-center">
      <Icon name={icon} size={22} className="text-ink-muted" />
      <span className="text-sm font-medium">{title}</span>
      {text && <span className="max-w-sm text-xs leading-relaxed text-ink-muted">{text}</span>}
      {action}
    </div>
  );
}

export function Timeline({ items }: { items: StatusLog[] }) {
  return (
    <ol className="flex flex-col">
      {items.map((it, k) => (
        <li key={`${it.at}-${k}`} className="relative flex gap-3 pb-4 last:pb-0">
          {k < items.length - 1 && <span aria-hidden className="absolute top-5 bottom-0 left-[7px] w-px bg-line" />}
          <span aria-hidden className="mt-1 size-[15px] flex-none rounded-full border-[3px] border-surface bg-brand-blue ring-1 ring-line" />
          <div className="flex min-w-0 flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <StatusPill status={it.status} />
              <span className="tabular text-xs text-ink-muted">{fmtDate(it.at, true)}</span>
            </div>
            <span className="text-xs text-ink-muted">
              oleh <span className="text-ink">{it.by}</span>
              {it.note ? ` — ${it.note}` : ""}
            </span>
          </div>
        </li>
      ))}
    </ol>
  );
}

/* ---------- pratinjau bukti syarat Gratis ---------- */

/** Tiruan tangkapan layar (data demo tidak punya berkas asli). */
function MockShot({ def, file }: { def: RequirementDef; file: string }) {
  const isFollow = def.id === "REQ-1";
  return (
    <div className="flex aspect-[4/5] w-full max-w-[220px] flex-col overflow-hidden rounded-2xl border border-line bg-surface text-[11px] shadow-sm">
      <div className="flex items-center gap-2 border-b border-line-soft px-3 py-2">
        <span className="size-5 rounded-full bg-gradient-to-br from-brand-blue to-brand-lime" />
        <span className="font-semibold">{isFollow ? "aksarachampion" : "WhatsApp"}</span>
      </div>
      {isFollow ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 p-3 text-center">
          <span className="size-12 rounded-full bg-brand-navy" />
          <span className="font-semibold">Aksara Champion</span>
          <span className="text-ink-muted">Olimpiade online SD–PT</span>
          <span className="rounded-md bg-canvas px-3 py-1 font-semibold">Mengikuti ✓</span>
        </div>
      ) : (
        <div className="flex flex-1 flex-col gap-1.5 bg-[#efeae2] p-2.5">
          {["Kelas 9B Ceria", "Alumni SD Juara", "Keluarga Besar"].map((g) => (
            <div key={g} className="ml-auto flex w-[85%] flex-col gap-1 rounded-lg bg-[#d9fdd3] p-1.5">
              <span className="font-semibold text-[#1f7a4d]">{g}</span>
              <span className="h-8 rounded bg-brand-navy/80" />
              <span className="text-ink-muted">Ikut Aksara Champion yuk!</span>
            </div>
          ))}
        </div>
      )}
      <div className="truncate border-t border-line-soft px-3 py-1.5 text-ink-muted">{file}</div>
    </div>
  );
}

/** Satu berkas bukti: klik untuk pratinjau tangkapan layar. */
function FileProof({ def, file }: { def: RequirementDef; file: string }) {
  const [open, setOpen] = useState(false);
  return open ? (
    <div className="flex flex-col gap-2">
      <MockShot def={def} file={file} />
      <button type="button" onClick={() => setOpen(false)} className="min-h-11 self-start text-xs font-medium text-ink-muted hover:text-ink">
        Sembunyikan pratinjau
      </button>
    </div>
  ) : (
    <button
      type="button"
      onClick={() => setOpen(true)}
      className="flex min-h-11 w-full max-w-[320px] items-center gap-3 rounded-2xl bg-canvas px-4 py-3 text-left text-sm hover:bg-line-soft"
    >
      <Icon name="image" size={18} className="text-brand-blue" />
      <span className="min-w-0 flex-1 truncate">{file}</span>
      <span className="text-xs font-medium text-brand-blue-deep">Pratinjau</span>
    </button>
  );
}

export function ProofItem({
  def,
  sub,
  onRetry,
  onCopy,
}: {
  def: RequirementDef;
  sub: RequirementSubmission | undefined;
  onRetry: () => void;
  onCopy: (text: string) => void;
}) {
  const filled = !!sub?.value;
  const files = sub?.files?.length ? sub.files : sub?.value ? [sub.value] : [];
  const need = def.minFiles ?? 1;
  return (
    <li className="flex flex-col gap-3 rounded-2xl border border-line-soft p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-0.5">
          <span className="text-sm font-medium">
            {def.title}
            {def.required && <span className="text-danger"> *</span>}
          </span>
          <span className="text-xs leading-relaxed text-ink-muted">{def.description}</span>
        </div>
        {filled && files.length < need ? (
          <span className="flex-none rounded-full bg-warning-soft px-2.5 py-1 text-xs font-semibold text-warning">
            Kurang · {files.length}/{need} bukti
          </span>
        ) : filled ? (
          <span className="inline-flex flex-none items-center gap-1 rounded-full bg-success-soft px-2.5 py-1 text-xs font-semibold text-success">
            <Icon name="check" size={12} /> {need > 1 ? `${files.length}/${need} bukti` : "Terisi"}
          </span>
        ) : (
          <span className="flex-none rounded-full bg-warning-soft px-2.5 py-1 text-xs font-semibold text-warning">Belum diisi</span>
        )}
      </div>

      {filled && def.type === "FILE_UPLOAD" &&
        (sub?.broken ? (
          <div className="flex flex-col items-start gap-2 rounded-2xl bg-danger-soft p-4 text-sm text-danger">
            <span className="flex items-center gap-2 font-medium">
              <Icon name="warning" size={16} /> Berkas tidak dapat dimuat
            </span>
            <span className="text-xs">{sub.value} — penyimpanan berkas tidak merespons.</span>
            <AdminButton icon="refresh" onClick={onRetry} className="bg-surface">
              Muat ulang berkas
            </AdminButton>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {files.map((file) => (
              <FileProof key={file} def={def} file={file} />
            ))}
          </div>
        ))}

      {filled && def.type === "URL" && (
        <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-canvas px-4 py-2.5 text-sm">
          <Icon name="arrowUpRight" size={16} className="text-brand-blue" />
          <span className="min-w-0 flex-1 truncate text-brand-blue-deep">{sub!.value}</span>
          <AdminButton variant="ghost" onClick={() => onCopy(sub!.value)} className="min-h-10 px-3">
            Salin
          </AdminButton>
        </div>
      )}

      {filled && def.type === "CHECKBOX" && (
        <span className="flex items-center gap-2 text-sm">
          <span className="flex size-5 items-center justify-center rounded-md bg-brand-navy text-white">
            <Icon name="check" size={12} />
          </span>
          Dicentang peserta
        </span>
      )}

      {filled && def.type === "TEXT" && <p className="rounded-2xl bg-canvas px-4 py-3 text-sm">{sub!.value}</p>}

      {sub?.submittedAt && <span className="tabular text-xs text-ink-muted">Dikirim {fmtDate(sub.submittedAt, true)}</span>}
    </li>
  );
}
