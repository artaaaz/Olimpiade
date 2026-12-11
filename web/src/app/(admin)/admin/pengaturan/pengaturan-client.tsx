"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  AdminButton,
  AdminStat,
  ConfirmDialog,
  SelectInput,
  TextArea,
  TextInput,
  Toggle,
  fmtDate,
  rupiah,
  useToast,
} from "@/components/admin/kit";
import { PageHeader } from "@/components/layout/page-header";
import { Icon } from "@/components/ui/icon";
import { Card, Note, cx } from "@/components/ui/primitives";
import {
  ALL_FIELDS,
  SETTING_GROUPS,
  defaultSettings,
  savedSettings,
  settingHistory,
  type SettingChange,
  type SettingField,
  type SettingValue,
} from "@/lib/sample/admin-data/pengaturan";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const FIELD_BY_KEY = Object.fromEntries(ALL_FIELDS.map((f) => [f.key, f])) as Record<string, SettingField>;
const OPTIONAL = new Set(["general.tiktok"]);

function display(f: SettingField, v: SettingValue) {
  if (f.type === "toggle") return v ? "Aktif" : "Nonaktif";
  if (f.type === "select") return f.options?.find((o) => o.value === v)?.label ?? String(v);
  if (f.type === "number" && typeof v === "number") return f.unit === "Rp" ? rupiah(v) : `${v.toLocaleString("id-ID")} ${f.unit ?? ""}`.trim();
  return String(v) || "(kosong)";
}

function validate(f: SettingField, v: SettingValue): string {
  if (f.type === "number") {
    if (typeof v !== "number" || Number.isNaN(v)) return "Wajib berupa angka.";
    if (f.min !== undefined && v < f.min) return `Minimal ${f.min.toLocaleString("id-ID")}.`;
    if (f.max !== undefined && v > f.max) return `Maksimal ${f.max.toLocaleString("id-ID")}.`;
  }
  if ((f.type === "text" || f.type === "textarea" || f.type === "email") && !OPTIONAL.has(f.key) && !String(v).trim()) return "Wajib diisi.";
  if (f.type === "email" && !EMAIL_RE.test(String(v))) return "Format email tidak valid.";
  return "";
}

const toWib = (ms: number) => new Date(ms + 7 * 3600_000).toISOString().slice(0, 19) + "+07:00";
/** Waktu sekarang (WIB); hanya dipanggil dari event handler. */
const nowWib = () => toWib(Date.now());

export function PengaturanClient({ children }: { children?: React.ReactNode }) {
  const toast = useToast();
  const [saved, setSaved] = useState<Record<string, SettingValue>>(savedSettings);
  const [draft, setDraft] = useState<Record<string, SettingValue>>(savedSettings);
  const [history, setHistory] = useState<SettingChange[]>(settingHistory);
  const [confirm, setConfirm] = useState(false);
  const [showAllHistory, setShowAllHistory] = useState(false);

  const set = (k: string, v: SettingValue) => setDraft((d) => ({ ...d, [k]: v }));

  const changed = ALL_FIELDS.filter((f) => draft[f.key] !== saved[f.key]);
  const errors = Object.fromEntries(ALL_FIELDS.map((f) => [f.key, validate(f, draft[f.key])]).filter(([, e]) => e)) as Record<string, string>;
  const errorCount = Object.keys(errors).length;
  const criticalChanged = changed.filter((f) => f.critical);

  const trySave = () => {
    if (errorCount) {
      toast(`${errorCount} nilai di luar rentang yang diizinkan. Perbaiki dulu sebelum menyimpan.`, "danger");
      document.getElementById(`set-${Object.keys(errors)[0]}`)?.focus();
      return;
    }
    if (!changed.length) {
      toast("Tidak ada perubahan untuk disimpan", "info");
      return;
    }
    setConfirm(true);
  };

  const commit = (reason: string) => {
    const at = nowWib();
    const entries: SettingChange[] = changed.map((f, i) => ({
      id: `SC-${19 + history.length + i}`,
      at,
      actor: "Artha Pratama",
      key: f.key,
      before: display(f, saved[f.key]),
      after: display(f, draft[f.key]),
      reason: reason || null,
    }));
    setSaved(draft);
    setHistory((h) => [...entries.reverse(), ...h]);
    toast(`${changed.length} pengaturan contoh disimpan di halaman ini (belum dipakai sistem)`, "info");
  };

  const discard = () => {
    setDraft(saved);
    toast(`${changed.length} perubahan dibatalkan`, "warning");
  };

  const resetGroup = (gid: string) => {
    const g = SETTING_GROUPS.find((x) => x.id === gid)!;
    const diff = g.fields.filter((f) => draft[f.key] !== defaultSettings[f.key]).length;
    if (!diff) {
      toast(`Grup ${g.label} sudah memakai nilai default`, "info");
      return;
    }
    setDraft((d) => ({ ...d, ...Object.fromEntries(g.fields.map((f) => [f.key, defaultSettings[f.key]])) }));
    toast(`${diff} nilai default ${g.label} dimuat · simpan untuk menerapkan`, "info");
  };

  const lastChange = history[0];
  const shownHistory = showAllHistory ? history : history.slice(0, 6);

  return (
    <>
      <PageHeader title="Pengaturan Sistem" subtitle="Konfigurasi global platform." showBack={false}>
        <AdminButton icon="close" onClick={changed.length ? discard : () => toast("Tidak ada perubahan untuk dibatalkan", "info")}>
          Batalkan perubahan
        </AdminButton>
        <AdminButton variant="primary" icon="check" onClick={trySave}>
          Simpan{changed.length ? ` (${changed.length})` : ""}
        </AdminButton>
      </PageHeader>

      {children}

      <p role="note" className="rounded-xl bg-warning-soft px-4 py-3 text-sm text-warning-ink">
        Panel di bawah ini masih <b>contoh tampilan</b>: perubahan hanya tersimpan di halaman ini dan belum dipakai sistem.
        Pengaturan yang benar-benar berlaku ada di bagian <b>Pengaturan aktif</b> di atas.
      </p>

      <section aria-label="Ringkasan pengaturan" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <AdminStat label="Pengaturan terdaftar" value={ALL_FIELDS.length} hint={`${SETTING_GROUPS.length} grup`} icon="settings" tone="blue" />
        <AdminStat label="Pengaturan kritis" value={ALL_FIELDS.filter((f) => f.critical).length} hint="Wajib konfirmasi & alasan" icon="shield" tone="navy" />
        <AdminStat
          label="Belum disimpan"
          value={changed.length}
          hint={errorCount ? `${errorCount} nilai tidak valid` : changed.length ? "Tekan Simpan untuk menerapkan" : "Semua tersimpan"}
          icon="edit"
          tone={errorCount ? "red" : changed.length ? "amber" : "green"}
        />
        <AdminStat
          label="Perubahan terakhir"
          value={lastChange ? fmtDate(lastChange.at) : "—"}
          hint={lastChange ? `oleh ${lastChange.actor}` : undefined}
          icon="clock"
          tone="lime"
        />
      </section>

      <Note>
        <span className="inline-flex items-start gap-2">
          <Icon name="shield" size={16} className="mt-0.5 flex-none" />
          <span>
            Perubahan tercatat di audit log (aktor, nilai sebelum/sesudah, waktu, IP). Pengaturan bertanda <strong>Kritis</strong> wajib
            dikonfirmasi dengan alasan. Nilai per event (harga, mapel, durasi) dapat menimpa default di sini.
          </span>
        </span>
      </Note>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[220px_minmax(0,1fr)]">
        {/* Navigasi grup */}
        <nav aria-label="Grup pengaturan" className="lg:sticky lg:top-24 lg:self-start">
          <ul className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] lg:flex-col lg:overflow-visible">
            {SETTING_GROUPS.map((g) => {
              const n = g.fields.filter((f) => draft[f.key] !== saved[f.key]).length;
              const bad = g.fields.some((f) => errors[f.key]);
              return (
                <li key={g.id} className="flex-none">
                  <a
                    href={`#grup-${g.id}`}
                    className="flex min-h-11 items-center gap-2.5 rounded-full bg-surface px-4 text-sm font-medium whitespace-nowrap text-ink shadow-[0_1px_2px_rgba(37,41,67,0.04)] transition hover:bg-canvas lg:rounded-2xl"
                  >
                    <Icon name={g.icon} size={17} className="text-ink-muted" />
                    <span className="flex-1">{g.label}</span>
                    {bad ? (
                      <span className="size-2 rounded-full bg-danger" aria-label="Ada nilai tidak valid" />
                    ) : n ? (
                      <span className="rounded-full bg-warning-soft px-1.5 text-[11px] text-warning" aria-label={`${n} perubahan`}>
                        {n}
                      </span>
                    ) : null}
                  </a>
                </li>
              );
            })}
            <li className="flex-none">
              <a
                href="#riwayat-pengaturan"
                className="flex min-h-11 items-center gap-2.5 rounded-full px-4 text-sm font-medium whitespace-nowrap text-ink-muted transition hover:bg-canvas lg:rounded-2xl"
              >
                <Icon name="clock" size={17} />
                Riwayat perubahan
              </a>
            </li>
          </ul>
        </nav>

        <div className="flex min-w-0 flex-col gap-6">
          {SETTING_GROUPS.map((g) => (
            <Card key={g.id} as="section" id={`grup-${g.id}`} aria-labelledby={`grup-${g.id}-t`} className="flex scroll-mt-24 flex-col gap-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <span className="flex size-11 flex-none items-center justify-center rounded-2xl bg-brand-blue-soft text-brand-blue-deep">
                    <Icon name={g.icon} size={20} />
                  </span>
                  <div className="flex flex-col gap-0.5">
                    <h2 id={`grup-${g.id}-t`} className="text-lg font-semibold tracking-tight">
                      {g.label}
                    </h2>
                    <p className="text-sm text-ink-muted">{g.desc}</p>
                  </div>
                </div>
                <AdminButton variant="ghost" icon="refresh" onClick={() => resetGroup(g.id)}>
                  Kembalikan default
                </AdminButton>
              </div>
              <div className="flex flex-col divide-y divide-line-soft">
                {g.fields.map((f) => (
                  <SettingRow
                    key={f.key}
                    field={f}
                    value={draft[f.key]}
                    dirty={draft[f.key] !== saved[f.key]}
                    error={errors[f.key]}
                    onChange={(v) => set(f.key, v)}
                  />
                ))}
              </div>
            </Card>
          ))}

          <Card as="section" id="riwayat-pengaturan" aria-labelledby="riwayat-t" className="flex scroll-mt-24 flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-col gap-0.5">
                <h2 id="riwayat-t" className="text-lg font-semibold tracking-tight">
                  Riwayat perubahan
                </h2>
                <p className="text-sm text-ink-muted">Diambil dari audit log (aksi settings.update).</p>
              </div>
              <AdminButton
                variant="ghost"
                icon={showAllHistory ? "chevronLeft" : "chevronRight"}
                onClick={() => setShowAllHistory((v) => !v)}
                disabled={history.length <= 6}
              >
                {showAllHistory ? "Ringkas" : `Lihat semua (${history.length})`}
              </AdminButton>
            </div>
            <ol className="flex flex-col divide-y divide-line-soft">
              {shownHistory.map((h) => (
                <li key={h.id} className="flex flex-col gap-1.5 py-3.5 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
                  <div className="flex min-w-0 flex-col gap-1">
                    <span className="text-sm font-medium">{FIELD_BY_KEY[h.key]?.label ?? h.key}</span>
                    <span className="flex flex-wrap items-center gap-1.5 text-xs">
                      <span className="rounded-md bg-danger-soft px-1.5 py-0.5 text-danger line-through">{h.before}</span>
                      <Icon name="arrowRight" size={12} className="text-ink-muted" />
                      <span className="rounded-md bg-success-soft px-1.5 py-0.5 text-success">{h.after}</span>
                    </span>
                    {h.reason && <span className="text-xs text-ink-muted">Alasan: {h.reason}</span>}
                  </div>
                  <span className="flex-none text-xs text-ink-muted sm:text-right">
                    {h.actor}
                    <br className="hidden sm:block" />
                    <span className="sm:hidden"> · </span>
                    <span className="tabular">{fmtDate(h.at, true)}</span>
                  </span>
                </li>
              ))}
            </ol>
          </Card>

          <p className="text-xs text-ink-muted">Data contoh — perubahan hanya tersimpan di halaman ini (belum tersambung API-ADM-06).</p>
        </div>
      </div>

      {/* Bilah simpan melayang saat ada perubahan */}
      <AnimatePresence>
        {changed.length > 0 && (
          <motion.div
            initial={{ y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 24, opacity: 0 }}
            className="sticky bottom-3 z-20 mx-auto flex w-full max-w-2xl flex-wrap items-center gap-3 rounded-[24px] bg-brand-navy px-4 py-3 text-white shadow-[0_16px_40px_rgba(22,25,48,0.3)] sm:px-5"
            role="status"
          >
            <span className="flex flex-1 items-center gap-2 text-sm">
              <Icon name={errorCount ? "warning" : "info"} size={18} className={errorCount ? "text-[#ffb4a8]" : "text-brand-lime"} />
              {errorCount
                ? `${errorCount} nilai tidak valid`
                : `${changed.length} perubahan belum disimpan${criticalChanged.length ? ` · ${criticalChanged.length} kritis` : ""}`}
            </span>
            <AdminButton variant="ghost" className="text-white/80 hover:bg-white/10 hover:text-white" onClick={discard}>
              Batalkan
            </AdminButton>
            <AdminButton variant="lime" icon="check" onClick={trySave}>
              Simpan
            </AdminButton>
          </motion.div>
        )}
      </AnimatePresence>

      <ConfirmDialog
        open={confirm}
        onClose={() => setConfirm(false)}
        title={criticalChanged.length ? "Simpan pengaturan kritis?" : "Simpan pengaturan?"}
        text={
          <span className="flex flex-col gap-3">
            <span>
              {changed.length} perubahan akan langsung berlaku untuk seluruh platform dan tercatat di audit log dengan nilai sebelum dan
              sesudah.
            </span>
            <span className="flex flex-col gap-1.5 rounded-2xl bg-canvas p-3 text-xs text-ink">
              {changed.slice(0, 6).map((f) => (
                <span key={f.key} className="flex flex-wrap items-center gap-1">
                  {f.critical && <Icon name="warning" size={12} className="text-warning" />}
                  <span className="font-medium">{f.label}:</span>
                  <span className="text-ink-muted line-through">{display(f, saved[f.key])}</span>
                  <Icon name="arrowRight" size={11} className="text-ink-muted" />
                  <span>{display(f, draft[f.key])}</span>
                </span>
              ))}
              {changed.length > 6 && <span className="text-ink-muted">+{changed.length - 6} lainnya</span>}
            </span>
          </span>
        }
        confirmLabel="Simpan pengaturan"
        danger={criticalChanged.length > 0}
        requireReason={criticalChanged.length > 0}
        onConfirm={commit}
      />
    </>
  );
}

function SettingRow({
  field: f,
  value,
  dirty,
  error,
  onChange,
}: {
  field: SettingField;
  value: SettingValue;
  dirty: boolean;
  error?: string;
  onChange: (v: SettingValue) => void;
}) {
  const id = `set-${f.key}`;
  const labelEl = (
    <span className="flex flex-col gap-0.5">
      <label htmlFor={f.type === "toggle" ? undefined : id} className="flex flex-wrap items-center gap-2 text-sm font-medium">
        {f.label}
        {f.critical && <span className="rounded-full bg-warning-soft px-1.5 py-0.5 text-[10px] font-semibold text-warning">Kritis</span>}
        {dirty && <span className="rounded-full bg-brand-blue-soft px-1.5 py-0.5 text-[10px] font-semibold text-brand-blue-deep">Diubah</span>}
      </label>
      {f.hint && <span className="text-xs leading-relaxed text-ink-muted">{f.hint}</span>}
      {(f.min !== undefined || f.max !== undefined) && !error && (
        <span className="text-[11px] text-ink-muted">
          Rentang {f.min?.toLocaleString("id-ID")}–{f.max?.toLocaleString("id-ID")} {f.unit === "Rp" ? "rupiah" : f.unit}
        </span>
      )}
      {error && <span className="text-xs text-danger">{error}</span>}
    </span>
  );

  if (f.type === "toggle") {
    return (
      <div className="flex items-center justify-between gap-6 py-4 first:pt-0 last:pb-0">
        {labelEl}
        <Toggle checked={Boolean(value)} onChange={onChange} label={f.label} />
      </div>
    );
  }

  let control;
  if (f.type === "select") {
    control = <SelectInput id={id} value={String(value)} onChange={(e) => onChange(e.target.value)} options={f.options ?? []} />;
  } else if (f.type === "textarea") {
    control = <TextArea id={id} value={String(value)} onChange={(e) => onChange(e.target.value)} rows={3} aria-invalid={!!error} />;
  } else if (f.type === "number") {
    control = (
      <div className="relative">
        <TextInput
          id={id}
          type="number"
          inputMode="numeric"
          min={f.min}
          max={f.max}
          value={typeof value === "number" && !Number.isNaN(value) ? value : ""}
          onChange={(e) => onChange(e.target.value === "" ? Number.NaN : Number(e.target.value))}
          aria-invalid={!!error}
          className={cx("tabular", f.unit && "pr-28", error && "border-danger focus:border-danger")}
        />
        {f.unit && (
          <span className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-xs text-ink-muted">{f.unit}</span>
        )}
      </div>
    );
  } else {
    control = (
      <TextInput
        id={id}
        type={f.type === "email" ? "email" : "text"}
        value={String(value)}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={!!error}
        className={cx(error && "border-danger focus:border-danger")}
      />
    );
  }

  return (
    <div className="grid grid-cols-1 gap-2.5 py-4 first:pt-0 last:pb-0 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] md:items-start md:gap-6">
      {labelEl}
      {control}
    </div>
  );
}

