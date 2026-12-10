"use client";

import { useEffect, useRef, useState } from "react";
import {
  AdminButton,
  AdminStat,
  ConfirmDialog,
  DataTable,
  Field,
  RowAction,
  Segmented,
  SelectInput,
  SidePanel,
  StatusPill,
  TextInput,
  fmtDate,
  useToast,
  type Column,
} from "@/components/admin/kit";
import { PageHeader } from "@/components/layout/page-header";
import { Icon } from "@/components/ui/icon";
import { Card, Note, cx } from "@/components/ui/primitives";
import {
  EVENTS,
  EVENT_LABEL,
  LEVELS,
  LINK_TTL_HOURS,
  REPORTS,
  REPORT_LABEL,
  buildReport,
  exportJobs,
  toCsv,
  type ExportFormat,
  type ExportJob,
  type JobStatus,
  type ReportType,
} from "@/lib/sample/admin-data/laporan";

/** "Sekarang" demo untuk kolom kedaluwarsa (WIB). */
const DEMO_NOW = "2026-12-10T09:30:00+07:00";

const toWib = (ms: number) => new Date(ms + 7 * 3600_000).toISOString().slice(0, 19) + "+07:00";

function downloadText(filename: string, content: string) {
  const blob = new Blob([content], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}

const fileName = (j: Pick<ExportJob, "type" | "eventId" | "id">) =>
  `laporan-${j.type.toLowerCase()}-${j.eventId.toLowerCase()}-${j.id.toLowerCase()}.csv`;

type Tab = "all" | "active" | "DONE" | "FAILED" | "EXPIRED";

const levelLabel = (l: string) => l || "Semua jenjang";

export function LaporanClient() {
  const toast = useToast();
  const [jobs, setJobs] = useState<ExportJob[]>(exportJobs);
  const [type, setType] = useState<ReportType>("REGISTRATIONS");
  const [eventId, setEventId] = useState(EVENTS[0].id);
  const [level, setLevel] = useState("");
  const [from, setFrom] = useState("2026-11-01");
  const [to, setTo] = useState("2026-12-31");
  const [format, setFormat] = useState<ExportFormat>("XLSX");
  const [tab, setTab] = useState<Tab>("all");
  const [detailId, setDetailId] = useState<string | null>(null);
  const [preview, setPreview] = useState(false);
  const [cancelId, setCancelId] = useState<string | null>(null);

  const seq = useRef(261);
  const timers = useRef<number[]>([]);
  const formRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const list = timers.current;
    return () => list.forEach((t) => window.clearTimeout(t));
  }, []);

  const def = REPORTS.find((r) => r.type === type)!;
  const detail = jobs.find((j) => j.id === detailId) ?? null;
  const rangeInvalid = from > to;

  /** Pindahkan status hanya bila status saat ini sesuai (job bisa dibatalkan di tengah jalan). */
  const transition = (id: string, expect: JobStatus, patch: (j: ExportJob) => Partial<ExportJob>) =>
    setJobs((l) => l.map((j) => (j.id === id && j.status === expect ? { ...j, ...patch(j) } : j)));

  const runJob = (job: ExportJob) => {
    const t1 = window.setTimeout(() => transition(job.id, "QUEUED", () => ({ status: "RUNNING" })), 1200);
    const t2 = window.setTimeout(() => {
      const ev = EVENTS.find((e) => e.id === job.eventId);
      const finishedAt = toWib(Date.now());
      if (job.type === "RANKING" && ev && !ev.ranked) {
        transition(job.id, "RUNNING", () => ({
          status: "FAILED",
          finishedAt,
          error: "Ranking belum dihitung untuk event ini (ujian 27–29 Des 2026).",
        }));
        toast(`${job.id} gagal: ranking belum dihitung`, "danger");
        return;
      }
      const rows = buildReport(job.type, job.eventId, job.level).rows.length;
      transition(job.id, "RUNNING", (j) => ({
        status: "DONE",
        rows,
        sizeKb: Math.round(rows * (j.format === "XLSX" ? 0.09 : 0.14) * 10) / 10,
        finishedAt,
        expiresAt: toWib(Date.now() + LINK_TTL_HOURS * 3600_000),
        error: undefined,
      }));
      toast(`Laporan ${REPORT_LABEL[job.type]} (${job.id}) siap diunduh`);
    }, 3800);
    timers.current.push(t1, t2);
  };

  const create = () => {
    if (rangeInvalid) {
      toast("Rentang tanggal tidak valid: tanggal awal melewati tanggal akhir", "danger");
      return;
    }
    seq.current += 1;
    const job: ExportJob = {
      id: `EXP-${String(seq.current).padStart(4, "0")}`,
      type,
      format,
      eventId,
      level,
      from,
      to,
      status: "QUEUED",
      rows: 0,
      sizeKb: 0,
      requestedBy: "Artha Pratama",
      createdAt: toWib(Date.now()),
      finishedAt: null,
      expiresAt: null,
    };
    setJobs((l) => [job, ...l]);
    setTab("all");
    runJob(job);
    toast(
      def.pii
        ? `Job ${job.id} masuk antrean · ekspor berisi data pribadi, tercatat di audit log`
        : `Job ${job.id} masuk antrean`,
      "info",
    );
  };

  const retry = (j: ExportJob) => {
    const fresh: ExportJob = { ...j, status: "QUEUED", error: undefined, createdAt: toWib(Date.now()), finishedAt: null, expiresAt: null };
    setJobs((l) => l.map((x) => (x.id === j.id ? fresh : x)));
    runJob(fresh);
    toast(`${j.id} diulang dan masuk antrean`, "info");
  };

  const download = (j: ExportJob) => {
    if (j.status === "EXPIRED") {
      toast(`Tautan unduhan ${j.id} sudah kedaluwarsa (berlaku ${LINK_TTL_HOURS} jam). Buat ulang laporan.`, "warning");
      return;
    }
    downloadText(fileName(j), toCsv(buildReport(j.type, j.eventId, j.level)));
    toast(
      j.format === "XLSX" ? `${j.id} diunduh (demo: format XLSX disajikan sebagai CSV)` : `${j.id} diunduh`,
      j.format === "XLSX" ? "info" : "success",
    );
  };

  const counts = {
    active: jobs.filter((j) => j.status === "QUEUED" || j.status === "RUNNING").length,
    DONE: jobs.filter((j) => j.status === "DONE").length,
    FAILED: jobs.filter((j) => j.status === "FAILED").length,
    EXPIRED: jobs.filter((j) => j.status === "EXPIRED").length,
  };
  const rowsExported = jobs.filter((j) => j.status === "DONE" || j.status === "EXPIRED").reduce((s, j) => s + j.rows, 0);

  const visible = jobs.filter((j) =>
    tab === "all" ? true : tab === "active" ? j.status === "QUEUED" || j.status === "RUNNING" : j.status === tab,
  );

  const columns: Column<ExportJob>[] = [
    {
      key: "type",
      header: "Laporan",
      sortable: true,
      value: (j) => REPORT_LABEL[j.type],
      render: (j) => (
        <span className="flex flex-col">
          <span className="font-medium">{REPORT_LABEL[j.type]}</span>
          <span className="text-xs text-ink-muted">
            {j.id} · {j.format}
          </span>
        </span>
      ),
    },
    {
      key: "event",
      header: "Event & filter",
      value: (j) => `${EVENT_LABEL[j.eventId]} · ${levelLabel(j.level)}`,
      render: (j) => (
        <span className="flex flex-col">
          <span>{EVENT_LABEL[j.eventId]}</span>
          <span className="text-xs text-ink-muted">
            {levelLabel(j.level)} · {fmtDate(`${j.from}T00:00:00+07:00`)} – {fmtDate(`${j.to}T00:00:00+07:00`)}
          </span>
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      sortable: true,
      render: (j) => (
        <span className="inline-flex items-center gap-2">
          <StatusPill status={j.status} />
          {j.status === "RUNNING" && <span className="size-3.5 animate-spin rounded-full border-2 border-brand-blue border-t-transparent" />}
        </span>
      ),
    },
    {
      key: "rows",
      header: "Baris",
      align: "right",
      sortable: true,
      render: (j) => <span className="tabular">{j.rows ? j.rows.toLocaleString("id-ID") : "—"}</span>,
    },
    { key: "requestedBy", header: "Diminta oleh", secondary: true },
    {
      key: "createdAt",
      header: "Dibuat",
      sortable: true,
      render: (j) => <span className="tabular text-ink-muted">{fmtDate(j.createdAt, true)}</span>,
    },
    {
      key: "expiresAt",
      header: "Tautan berlaku s.d.",
      secondary: true,
      value: (j) => j.expiresAt ?? "",
      render: (j) =>
        j.expiresAt ? (
          <span className={cx("tabular", j.status === "EXPIRED" ? "text-ink-muted line-through" : "text-ink")}>
            {fmtDate(j.expiresAt, true)}
          </span>
        ) : (
          <span className="text-ink-muted">—</span>
        ),
    },
  ];

  const rowActions = (j: ExportJob) => (
    <>
      {j.status === "DONE" && <RowAction icon="download" label={`Unduh ${j.id}`} onClick={() => download(j)} />}
      {j.status === "FAILED" && <RowAction icon="refresh" label={`Ulangi ${j.id}`} onClick={() => retry(j)} />}
      {j.status === "EXPIRED" && <RowAction icon="refresh" label={`Buat ulang ${j.id}`} onClick={() => retry(j)} />}
      {(j.status === "QUEUED" || j.status === "RUNNING") && (
        <RowAction icon="close" tone="danger" label={`Batalkan ${j.id}`} onClick={() => setCancelId(j.id)} />
      )}
      <RowAction icon="eye" label={`Detail ${j.id}`} onClick={() => setDetailId(j.id)} />
    </>
  );

  const previewTable = buildReport(type, eventId, level);
  const detailTable = detail?.status === "DONE" ? buildReport(detail.type, detail.eventId, detail.level) : null;

  return (
    <>
      <PageHeader
        title="Laporan & Ekspor"
        subtitle="Buat laporan XLSX/CSV secara asinkron, lalu unduh dari riwayat job sebelum tautan kedaluwarsa."
        showBack={false}
      >
        <AdminButton
          icon="refresh"
          onClick={() => toast(`Status job diperbarui · ${counts.active} job sedang diproses`, "info")}
        >
          Segarkan status
        </AdminButton>
        <AdminButton
          variant="primary"
          icon="plus"
          onClick={() => {
            formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
            formRef.current?.querySelector<HTMLButtonElement>("button[aria-pressed='true']")?.focus();
          }}
        >
          Laporan baru
        </AdminButton>
      </PageHeader>

      <section aria-label="Ringkasan ekspor" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <AdminStat label="Total job ekspor" value={jobs.length} hint="Riwayat 45 hari terakhir" icon="layers" tone="blue" />
        <AdminStat label="Sedang diproses" value={counts.active} hint="Antre & berjalan" icon="clock" tone="amber" />
        <AdminStat label="Siap diunduh" value={counts.DONE} hint={`Tautan berlaku ${LINK_TTL_HOURS} jam`} icon="download" tone="green" />
        <AdminStat
          label="Baris diekspor"
          value={rowsExported.toLocaleString("id-ID")}
          hint={counts.FAILED ? `${counts.FAILED} job gagal perlu diulang` : "Tidak ada job gagal"}
          icon="clipboard"
          tone={counts.FAILED ? "red" : "navy"}
        />
      </section>

      {/* ---------------- Formulir laporan ---------------- */}
      <div ref={formRef} className="scroll-mt-24">
        <Card className="flex flex-col gap-6">
          <div className="flex flex-col gap-1">
            <h2 className="text-lg font-semibold tracking-tight">Buat laporan</h2>
            <p className="text-sm text-ink-muted">Pilih jenis laporan, atur filter, lalu buat job ekspor.</p>
          </div>

          <div role="group" aria-label="Jenis laporan" className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {REPORTS.map((r) => {
              const on = r.type === type;
              return (
                <button
                  key={r.type}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setType(r.type)}
                  className={cx(
                    "flex min-h-11 items-start gap-3 rounded-2xl border p-4 text-left transition",
                    on ? "border-brand-navy bg-brand-navy text-white" : "border-line-soft bg-surface hover:border-line hover:bg-canvas",
                  )}
                >
                  <span
                    className={cx(
                      "flex size-10 flex-none items-center justify-center rounded-xl",
                      on ? "bg-white/15 text-brand-lime" : "bg-brand-blue-soft text-brand-blue-deep",
                    )}
                  >
                    <Icon name={r.icon} size={18} />
                  </span>
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <span className="flex items-center gap-2 text-sm font-semibold">
                      {r.label}
                      {r.pii && (
                        <span className={cx("rounded-full px-1.5 py-0.5 text-[10px] font-semibold", on ? "bg-white/20" : "bg-warning-soft text-warning")}>
                          PII
                        </span>
                      )}
                    </span>
                    <span className={cx("text-xs leading-snug", on ? "text-white/75" : "text-ink-muted")}>{r.desc}</span>
                  </span>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Field label="Event">
              {(id) => (
                <SelectInput
                  id={id}
                  value={eventId}
                  onChange={(e) => {
                    setEventId(e.target.value);
                    const ev = EVENTS.find((x) => x.id === e.target.value)!;
                    const year = ev.id === "EVT-2612" ? ["2026-11-01", "2026-12-31"] : ev.id === "EVT-2610" ? ["2026-09-01", "2026-10-31"] : ["2026-07-01", "2026-08-31"];
                    setFrom(year[0]);
                    setTo(year[1]);
                  }}
                  options={EVENTS.map((e) => ({ value: e.id, label: e.label }))}
                />
              )}
            </Field>
            <Field label="Jenjang">
              {(id) => (
                <SelectInput
                  id={id}
                  value={level}
                  onChange={(e) => setLevel(e.target.value)}
                  options={[{ value: "", label: "Semua jenjang" }, ...LEVELS.map((l) => ({ value: l, label: l }))]}
                />
              )}
            </Field>
            <Field label="Dari tanggal">
              {(id) => <TextInput id={id} type="date" value={from} onChange={(e) => setFrom(e.target.value)} aria-invalid={rangeInvalid} />}
            </Field>
            <Field label="Sampai tanggal" hint={rangeInvalid ? <span className="text-danger">Tanggal akhir harus setelah tanggal awal.</span> : undefined}>
              {(id) => <TextInput id={id} type="date" value={to} onChange={(e) => setTo(e.target.value)} aria-invalid={rangeInvalid} />}
            </Field>
          </div>

          {def.pii && (
            <Note tone="warning">
              Laporan <strong>{def.label}</strong> berisi data pribadi peserta. Pembuatan dan pengunduhannya tercatat di audit log;
              simpan berkas hanya di perangkat panitia.
            </Note>
          )}
          {type === "RANKING" && !EVENTS.find((e) => e.id === eventId)?.ranked && (
            <Note>
              Ranking {EVENT_LABEL[eventId]} belum dihitung (ujian 27–29 Des 2026). Job akan gagal sampai ranking dihitung; spreadsheet
              fallback diumumkan H+1 (WV-25).
            </Note>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line-soft pt-5">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-sm text-ink-muted">Format</span>
              <Segmented
                id="laporan-format"
                label="Format berkas"
                value={format}
                onChange={setFormat}
                options={[
                  { value: "XLSX", label: "XLSX" },
                  { value: "CSV", label: "CSV" },
                ]}
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <AdminButton icon="eye" onClick={() => setPreview(true)}>
                Pratinjau
              </AdminButton>
              <AdminButton variant="primary" icon="download" onClick={create} disabled={rangeInvalid}>
                Buat laporan
              </AdminButton>
            </div>
          </div>
        </Card>
      </div>

      {/* ---------------- Riwayat job ---------------- */}
      <section aria-label="Riwayat job ekspor" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold tracking-tight">Riwayat job ekspor</h2>
          <Segmented
            id="laporan-status"
            label="Filter status job"
            value={tab}
            onChange={setTab}
            options={[
              { value: "all", label: "Semua", count: jobs.length },
              { value: "active", label: "Diproses", count: counts.active },
              { value: "DONE", label: "Selesai", count: counts.DONE },
              { value: "FAILED", label: "Gagal", count: counts.FAILED },
              { value: "EXPIRED", label: "Kedaluwarsa", count: counts.EXPIRED },
            ]}
          />
        </div>
        <DataTable
          rows={visible}
          columns={columns}
          getKey={(j) => j.id}
          searchText={(j) => `${j.id} ${REPORT_LABEL[j.type]} ${EVENT_LABEL[j.eventId]} ${j.requestedBy} ${j.level}`}
          searchPlaceholder="Cari ID job, jenis laporan, peminta…"
          filters={[
            { key: "type", label: "Jenis", options: REPORTS.map((r) => ({ value: r.type, label: r.label })), get: (j) => j.type },
            { key: "event", label: "Event", options: EVENTS.map((e) => ({ value: e.id, label: e.label })), get: (j) => j.eventId },
            { key: "format", label: "Format", options: [{ value: "XLSX", label: "XLSX" }, { value: "CSV", label: "CSV" }], get: (j) => j.format },
          ]}
          emptyText={jobs.length === 0 ? "Belum ada laporan" : "Tidak ada job sesuai filter"}
          rowActions={rowActions}
          onRowClick={(j) => setDetailId(j.id)}
          exportName="riwayat-job-ekspor"
        />
        <p className="text-xs text-ink-muted">
          Data contoh — hari ini dianggap {fmtDate(DEMO_NOW, true)} WIB. Berkas unduhan berisi baris contoh yang dibangkitkan di browser.
        </p>
      </section>

      {/* ---------------- Pratinjau ---------------- */}
      <SidePanel
        open={preview}
        onClose={() => setPreview(false)}
        wide
        title={`Pratinjau: ${def.label}`}
        subtitle={`${EVENT_LABEL[eventId]} · ${levelLabel(level)} · ${previewTable.rows.length} baris contoh`}
        footer={
          <>
            <AdminButton onClick={() => setPreview(false)}>Tutup</AdminButton>
            <AdminButton
              variant="primary"
              icon="download"
              disabled={rangeInvalid}
              onClick={() => {
                setPreview(false);
                create();
              }}
            >
              Buat laporan {format}
            </AdminButton>
          </>
        }
      >
        <PreviewTable headers={previewTable.headers} rows={previewTable.rows.slice(0, 10)} />
        <p className="mt-3 text-xs text-ink-muted">Menampilkan 10 baris pertama. Kolom dan urutan sama dengan berkas ekspor.</p>
      </SidePanel>

      {/* ---------------- Detail job ---------------- */}
      <SidePanel
        open={!!detail}
        onClose={() => setDetailId(null)}
        wide
        title={detail ? `${REPORT_LABEL[detail.type]} · ${detail.id}` : ""}
        subtitle={detail ? `Diminta oleh ${detail.requestedBy} · ${fmtDate(detail.createdAt, true)}` : undefined}
        footer={
          detail && (
            <>
              <AdminButton onClick={() => setDetailId(null)}>Tutup</AdminButton>
              {detail.status === "DONE" && (
                <AdminButton variant="primary" icon="download" onClick={() => download(detail)}>
                  Unduh {detail.format}
                </AdminButton>
              )}
              {(detail.status === "FAILED" || detail.status === "EXPIRED" || detail.status === "CANCELLED") && (
                <AdminButton variant="primary" icon="refresh" onClick={() => retry(detail)}>
                  {detail.status === "FAILED" ? "Ulangi job" : "Buat ulang"}
                </AdminButton>
              )}
              {(detail.status === "QUEUED" || detail.status === "RUNNING") && (
                <AdminButton variant="danger" icon="close" onClick={() => setCancelId(detail.id)}>
                  Batalkan job
                </AdminButton>
              )}
            </>
          )
        }
      >
        {detail && (
          <div className="flex flex-col gap-5">
            <JobProgress status={detail.status} />
            {detail.error && (
              <div className="flex items-start gap-3 rounded-2xl bg-danger-soft p-4 text-sm text-danger">
                <Icon name="warning" size={18} className="mt-0.5 flex-none" />
                <span>{detail.error}</span>
              </div>
            )}
            <dl className="grid grid-cols-1 gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
              {[
                ["Event", EVENT_LABEL[detail.eventId]],
                ["Jenjang", levelLabel(detail.level)],
                ["Periode", `${fmtDate(`${detail.from}T00:00:00+07:00`)} – ${fmtDate(`${detail.to}T00:00:00+07:00`)}`],
                ["Format", detail.format],
                ["Jumlah baris", detail.rows ? detail.rows.toLocaleString("id-ID") : "—"],
                ["Ukuran", detail.sizeKb ? `${detail.sizeKb.toLocaleString("id-ID")} KB` : "—"],
                ["Selesai", detail.finishedAt ? fmtDate(detail.finishedAt, true) : "—"],
                ["Tautan berlaku s.d.", detail.expiresAt ? fmtDate(detail.expiresAt, true) : "—"],
              ].map(([k, v]) => (
                <div key={k} className="flex flex-col gap-0.5">
                  <dt className="text-xs text-ink-muted">{k}</dt>
                  <dd className="font-medium">{v}</dd>
                </div>
              ))}
            </dl>
            {detail.status === "DONE" && (
              <div className="flex flex-col gap-2">
                <h3 className="text-sm font-semibold">Pratinjau isi</h3>
                {detailTable && <PreviewTable headers={detailTable.headers} rows={detailTable.rows.slice(0, 6)} />}
              </div>
            )}
          </div>
        )}
      </SidePanel>

      <ConfirmDialog
        open={!!cancelId}
        onClose={() => setCancelId(null)}
        title={`Batalkan job ${cancelId ?? ""}?`}
        text="Job yang dibatalkan tidak menghasilkan berkas. Anda dapat membuatnya ulang kapan saja."
        confirmLabel="Batalkan job"
        danger
        onConfirm={() => {
          const id = cancelId!;
          setJobs((l) =>
            l.map((j) => (j.id === id && (j.status === "QUEUED" || j.status === "RUNNING") ? { ...j, status: "CANCELLED", finishedAt: toWib(Date.now()) } : j)),
          );
          toast(`Job ${id} dibatalkan`, "warning");
        }}
      />
    </>
  );
}

function JobProgress({ status }: { status: JobStatus }) {
  const steps: { key: string; label: string }[] = [
    { key: "QUEUED", label: "Antre" },
    { key: "RUNNING", label: "Diproses" },
    { key: "DONE", label: "Selesai" },
  ];
  const idx = status === "QUEUED" ? 0 : status === "RUNNING" ? 1 : 2;
  const bad = status === "FAILED" || status === "CANCELLED";
  return (
    <div className="flex flex-col gap-3 rounded-2xl bg-canvas p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium">Status job</span>
        <StatusPill status={status} />
      </div>
      <ol className="grid grid-cols-3 gap-2">
        {steps.map((s, i) => {
          const done = !bad && i <= idx;
          return (
            <li key={s.key} className="flex flex-col gap-1.5">
              <span
                className={cx(
                  "h-1.5 rounded-full",
                  bad && i === 2 ? "bg-danger" : done ? (i === idx && status === "RUNNING" ? "animate-pulse bg-brand-blue" : "bg-success") : "bg-line",
                )}
              />
              <span className={cx("text-xs", done ? "text-ink" : "text-ink-muted")}>
                {bad && i === 2 ? (status === "FAILED" ? "Gagal" : "Dibatalkan") : s.label}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function PreviewTable({ headers, rows }: { headers: string[]; rows: (string | number)[][] }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-line-soft">
      <table className="w-full min-w-[560px] border-separate border-spacing-0 text-xs">
        <thead>
          <tr className="bg-canvas text-left text-ink-muted">
            {headers.map((h) => (
              <th key={h} scope="col" className="px-3 py-2.5 font-medium whitespace-nowrap">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((c, j) => (
                <td key={j} className="border-t border-line-soft px-3 py-2 whitespace-nowrap">
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
