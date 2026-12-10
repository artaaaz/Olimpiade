"use client";

import Link from "next/link";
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
  Toggle,
  fmtDate,
  useToast,
  type Column,
} from "@/components/admin/kit";
import { PageHeader } from "@/components/layout/page-header";
import { useSessionUser } from "@/components/layout/session-user";
import { Icon } from "@/components/ui/icon";
import { Badge, Card, Note, ProgressBar, cx } from "@/components/ui/primitives";
import {
  EVENT_CODE,
  EVENT_NAME,
  EVENT_SUBJECTS,
  eventSubjectById,
  eventSubjectLabel,
  rng,
} from "@/lib/sample/admin-data/event-mapel";
import { resultsFor } from "@/lib/sample/admin-data/penilaian";
import { DEFAULT_WINNERS, computeRanking } from "@/lib/sample/admin-data/ranking";
import {
  CERTIFICATES,
  GEN_JOBS,
  PUBLISHED_EVENT_SUBJECTS,
  TEMPLATES,
  certTypeLabel,
  type CertTemplate,
  type CertType,
  type Certificate,
  type GenJob,
  type TemplateField,
} from "@/lib/sample/admin-data/sertifikat-admin";
import { EmptyState, nowIso } from "../soal/_shared/shared";

const ACTOR = "Anda (Panitia)";
type View = "sertifikat" | "job" | "template";

const verifyHref = (code: string) => `/verifikasi-sertifikat?kode=${encodeURIComponent(code)}`;

const ALPHA = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
/** Kode verifikasi acak 16 karakter (deterministik dari seed — demo). */
function makeCode(seed: string) {
  const r = rng(`code:${seed}`);
  let s = "";
  for (let i = 0; i < 16; i++) s += ALPHA[Math.floor(r() * ALPHA.length)];
  return `${s.slice(0, 4)}-${s.slice(4, 8)}-${s.slice(8, 12)}-${s.slice(12)}`;
}

const bgCls: Record<CertTemplate["background"], string> = {
  navy: "bg-brand-navy text-white",
  lime: "bg-brand-lime text-brand-navy",
  putih: "bg-white text-brand-navy border border-line",
};

type JobState = GenJob & { templateId?: string };

export function SertifikatClient() {
  const toast = useToast();
  const { role } = useSessionUser();
  const isSuper = role === "SUPER_ADMIN";

  const [certs, setCerts] = useState<Certificate[]>(CERTIFICATES);
  const [jobs, setJobs] = useState<JobState[]>(GEN_JOBS);
  const [templates, setTemplates] = useState<CertTemplate[]>(TEMPLATES);
  const [view, setView] = useState<View>("sertifikat");
  const [detailId, setDetailId] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<{ kind: "revoke" | "regen"; id: string } | null>(null);

  const [genOpen, setGenOpen] = useState(false);
  const [genEs, setGenEs] = useState(PUBLISHED_EVENT_SUBJECTS[0]);
  const [genType, setGenType] = useState<CertType>("PARTICIPATION");

  const [editId, setEditId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<CertTemplate | null>(null);

  const timers = useRef<ReturnType<typeof setInterval>[]>([]);
  useEffect(() => () => timers.current.forEach((t) => clearInterval(t)), []);

  const issued = certs.filter((c) => c.status === "ISSUED").length;
  const revoked = certs.filter((c) => c.status === "REVOKED").length;
  const activeTpl = templates.filter((t) => t.status === "ACTIVE").length;
  const runningJobs = jobs.filter((j) => j.status === "RUNNING" || j.status === "QUEUED").length;
  const failedJobs = jobs.filter((j) => j.status === "FAILED").length;
  const detail = detailId ? certs.find((c) => c.id === detailId) ?? null : null;

  /* ---------- Generate massal ---------- */

  /** Peserta yang berhak untuk (event-mapel, tipe). */
  const eligibleFor = (esId: string, type: CertType) => {
    const rows = computeRanking(resultsFor(esId), DEFAULT_WINNERS);
    return type === "WINNER" ? rows.filter((r) => r.category) : rows;
  };

  const tplFor = (type: CertType) => templates.find((t) => t.type === type && t.status === "ACTIVE");

  const runJob = (job: JobState, startDone: number, onFinish?: () => void) => {
    let done = startDone;
    const step = Math.max(1, Math.ceil(job.total / 12));
    const t = setInterval(() => {
      done = Math.min(job.total, done + step);
      setJobs((l) => l.map((j) => (j.id === job.id ? { ...j, status: "RUNNING", done, failed: 0 } : j)));
      if (done >= job.total) {
        clearInterval(t);
        setJobs((l) => l.map((j) => (j.id === job.id ? { ...j, status: "DONE", done: job.total, failed: 0 } : j)));
        onFinish?.();
      }
    }, 260);
    timers.current.push(t);
  };

  const startGenerate = () => {
    const es = eventSubjectById(genEs);
    const tpl = tplFor(genType);
    if (!tpl) return toast(`Generate ditolak: belum ada template ${certTypeLabel[genType].toLowerCase()} yang aktif.`, "danger");
    if (genType === "WINNER" && !PUBLISHED_EVENT_SUBJECTS.includes(genEs)) {
      return toast(`Piagam juara ${eventSubjectLabel(es)} belum bisa dibuat: ranking belum dipublikasikan.`, "danger");
    }
    if (jobs.some((j) => j.eventSubjectId === genEs && j.type === genType && j.status === "RUNNING")) {
      return toast("Job dengan lingkup yang sama sedang berjalan.", "warning");
    }
    const eligible = eligibleFor(genEs, genType);
    const existing = new Set(certs.filter((c) => c.eventSubjectId === genEs && c.type === genType).map((c) => c.name));
    const fresh = eligible.filter((r) => !existing.has(r.result.name));
    const id = `GEN-${String(jobs.length + 4).padStart(4, "0")}`;
    const job: JobState = {
      id,
      scope: eventSubjectLabel(es),
      eventSubjectId: genEs,
      type: genType,
      status: "RUNNING",
      total: eligible.length,
      done: 0,
      failed: 0,
      startedAt: nowIso(),
      by: ACTOR,
      templateId: tpl.id,
    };
    setJobs((l) => [job, ...l]);
    setGenOpen(false);
    setView("job");
    toast(`${id} dimulai: ${eligible.length} peserta berhak, ${fresh.length} sertifikat baru (${eligible.length - fresh.length} sudah ada, dilewati).`, "info");
    runJob(job, 0, () => {
      const at = nowIso();
      setCerts((l) => {
        const base = l.length;
        const add: Certificate[] = fresh.map((r, i) => ({
          id: `cert-new-${id}-${i}`,
          number: `AC/2026/${EVENT_CODE}/${String(base + i + 1).padStart(5, "0")}`,
          code: makeCode(`${genEs}-${r.result.id}-${genType}-${id}`),
          type: genType,
          eventSubjectId: genEs,
          name: r.result.name,
          school: r.result.school,
          category: genType === "WINNER" ? r.category : undefined,
          status: "ISSUED",
          version: 1,
          issuedAt: at,
        }));
        return [...add, ...l];
      });
      toast(`${id} selesai — ${fresh.length} sertifikat diterbitkan.`);
    });
  };

  const retryJob = (j: JobState) => {
    toast(`${j.id}: ${j.failed} sertifikat gagal dirender diulang.`, "info");
    runJob(j, j.done, () => toast(`${j.id} selesai tanpa galat.`));
  };

  /* ---------- Aksi sertifikat ---------- */

  const onConfirm = (reason: string) => {
    if (!confirm) return;
    const c = certs.find((x) => x.id === confirm.id)!;
    if (confirm.kind === "revoke") {
      setCerts((l) => l.map((x) => (x.id === c.id ? { ...x, status: "REVOKED", revokedReason: reason } : x)));
      toast(`Sertifikat ${c.number} dicabut. Halaman verifikasi kini menampilkan status DICABUT.`, "warning");
    } else {
      const at = nowIso();
      setCerts((l) =>
        l.map((x) =>
          x.id === c.id
            ? { ...x, status: "ISSUED", version: x.version + 1, issuedAt: at, revokedReason: undefined, code: makeCode(`${x.id}-v${x.version + 1}`) }
            : x,
        ),
      );
      toast(`${c.number} diterbitkan ulang sebagai versi ${c.version + 1} (nomor sama, versi lama dicabut). Alasan: ${reason}`);
    }
  };

  const download = (c: Certificate) => {
    if (c.status === "REVOKED") return toast("Sertifikat yang dicabut tidak dapat diunduh.", "warning");
    toast(`Tautan unduh PDF ${c.number} dibuat (signed URL, berlaku 5 menit).`, "info");
  };

  const copyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      toast(`Kode ${code} disalin.`, "info");
    } catch {
      toast("Gagal menyalin kode.", "danger");
    }
  };

  /* ---------- Template ---------- */

  const openEditor = (t: CertTemplate) => {
    setEditId(t.id);
    setEditDraft({ ...t, fields: t.fields.map((f) => ({ ...f })) });
  };
  const patchField = (key: TemplateField["key"], patch: Partial<TemplateField>) =>
    setEditDraft((d) => (d ? { ...d, fields: d.fields.map((f) => (f.key === key ? { ...f, ...patch } : f)) } : d));

  const saveTemplate = () => {
    if (!editDraft) return;
    if (!editDraft.name.trim()) return toast("Nama template wajib diisi.", "warning");
    const at = nowIso();
    setTemplates((l) => l.map((t) => (t.id === editDraft.id ? { ...editDraft, updatedAt: at, updatedBy: ACTOR } : t)));
    setEditId(null);
    toast(`Template "${editDraft.name}" disimpan.`);
  };

  const toggleTplStatus = (t: CertTemplate) => {
    const to = t.status === "ACTIVE" ? "DRAFT" : "ACTIVE";
    setTemplates((l) =>
      l.map((x) => {
        if (x.id === t.id) return { ...x, status: to, updatedAt: nowIso(), updatedBy: ACTOR };
        // hanya satu template aktif per tipe
        if (to === "ACTIVE" && x.type === t.type && x.status === "ACTIVE") return { ...x, status: "DRAFT" };
        return x;
      }),
    );
    toast(to === "ACTIVE" ? `"${t.name}" diaktifkan; template ${certTypeLabel[t.type].toLowerCase()} lain dinonaktifkan.` : `"${t.name}" dijadikan draf.`);
  };

  const newTemplate = (type: CertType) => {
    const src = templates.find((t) => t.type === type) ?? templates[0];
    const t: CertTemplate = {
      ...src,
      id: `tpl-new-${nowIso()}`,
      name: `Template ${certTypeLabel[type]} baru`,
      type,
      status: "DRAFT",
      fields: src.fields.map((f) => ({ ...f, visible: f.key === "rank" ? type === "WINNER" : f.visible })),
      updatedAt: nowIso(),
      updatedBy: ACTOR,
    };
    setTemplates((l) => [t, ...l]);
    setView("template");
    openEditor(t);
    toast(`Template draf "${t.name}" dibuat.`);
  };

  /* ---------- Kolom ---------- */

  const certCols: Column<Certificate>[] = [
    {
      key: "name",
      header: "Peserta",
      sortable: true,
      render: (c) => (
        <span className="flex flex-col">
          <span className="font-medium">{c.name}</span>
          <span className="text-xs text-ink-muted">{c.school}</span>
        </span>
      ),
    },
    { key: "number", header: "Nomor", sortable: true, render: (c) => <span className="tabular text-[13px] whitespace-nowrap">{c.number}</span> },
    {
      key: "type",
      header: "Tipe",
      sortable: true,
      value: (c) => certTypeLabel[c.type],
      render: (c) => (
        <span className="flex flex-col items-start gap-1">
          <Badge tone={c.type === "WINNER" ? "lime" : "gray"}>{certTypeLabel[c.type]}</Badge>
          {c.category && <span className="text-xs text-ink-muted">{c.category}</span>}
        </span>
      ),
    },
    {
      key: "es",
      header: "Mapel",
      secondary: true,
      value: (c) => eventSubjectLabel(eventSubjectById(c.eventSubjectId)),
      render: (c) => <span className="whitespace-nowrap">{eventSubjectById(c.eventSubjectId).code}</span>,
    },
    { key: "code", header: "Kode verifikasi", secondary: true, render: (c) => <span className="tabular text-xs text-ink-muted">{c.code}</span> },
    { key: "version", header: "Versi", align: "center", secondary: true, render: (c) => `v${c.version}` },
    { key: "status", header: "Status", sortable: true, render: (c) => <StatusPill status={c.status} /> },
    { key: "issuedAt", header: "Terbit", sortable: true, secondary: true, render: (c) => <span className="text-ink-muted whitespace-nowrap">{fmtDate(c.issuedAt)}</span> },
  ];

  const jobCols: Column<JobState>[] = [
    { key: "id", header: "Job", sortable: true, render: (j) => <span className="font-medium">{j.id}</span> },
    {
      key: "scope",
      header: "Lingkup",
      render: (j) => (
        <span className="flex flex-col">
          <span>{j.scope}</span>
          <span className="text-xs text-ink-muted">{certTypeLabel[j.type]}</span>
        </span>
      ),
    },
    {
      key: "progress",
      header: "Progres",
      value: (j) => j.done / Math.max(1, j.total),
      render: (j) => (
        <span className="flex min-w-[150px] flex-col gap-1">
          <span className="tabular text-xs">
            {j.done}/{j.total}
            {j.failed > 0 && <span className="text-danger"> · {j.failed} gagal</span>}
          </span>
          <ProgressBar
            value={j.done}
            max={Math.max(1, j.total)}
            label={`Progres ${j.id}`}
            barClassName={j.status === "FAILED" ? "bg-danger" : j.status === "DONE" ? "bg-success" : "bg-brand-blue"}
          />
        </span>
      ),
    },
    { key: "status", header: "Status", sortable: true, render: (j) => <StatusPill status={j.status} /> },
    { key: "by", header: "Oleh", secondary: true },
    { key: "startedAt", header: "Mulai", sortable: true, secondary: true, render: (j) => <span className="text-ink-muted whitespace-nowrap">{fmtDate(j.startedAt, true)}</span> },
  ];

  const genEligible = eligibleFor(genEs, genType);
  const genExisting = certs.filter((c) => c.eventSubjectId === genEs && c.type === genType).length;
  const genBlocked = genType === "WINNER" && !PUBLISHED_EVENT_SUBJECTS.includes(genEs);
  const genTpl = tplFor(genType);

  return (
    <>
      <PageHeader title="Sertifikat" subtitle="Kelola template, generate sertifikat massal, cabut, dan terbitkan ulang." showBack={false}>
        <AdminButton icon="plus" onClick={() => newTemplate("PARTICIPATION")}>
          Template baru
        </AdminButton>
        <AdminButton variant="primary" icon="layers" onClick={() => setGenOpen(true)}>
          Generate massal
        </AdminButton>
      </PageHeader>

      <section aria-label="Ringkasan sertifikat" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <AdminStat label="Sertifikat terbit" value={issued} hint={`${certs.filter((c) => c.type === "WINNER" && c.status === "ISSUED").length} piagam juara`} icon="medal" tone="green" />
        <AdminStat label="Dicabut" value={revoked} hint="Status REVOKED di verifikasi" icon="warning" tone={revoked ? "red" : "blue"} />
        <AdminStat label="Template aktif" value={`${activeTpl}/${templates.length}`} hint="Satu aktif per tipe" icon="image" tone="navy" />
        <AdminStat label="Job berjalan" value={runningJobs} hint={failedJobs ? `${failedJobs} job gagal` : "Tidak ada galat"} icon="refresh" tone={failedJobs ? "amber" : "blue"} />
      </section>

      <Segmented
        id="sertifikat-view"
        label="Tampilan"
        value={view}
        onChange={setView}
        options={[
          { value: "sertifikat", label: "Sertifikat", count: certs.length },
          { value: "job", label: "Job generate", count: jobs.length },
          { value: "template", label: "Template", count: templates.length },
        ]}
      />

      {view === "sertifikat" && (
        <DataTable
          rows={certs}
          columns={certCols}
          getKey={(c) => c.id}
          searchText={(c) => `${c.name} ${c.school} ${c.number} ${c.code}`}
          searchPlaceholder="Cari nama, nomor, atau kode verifikasi…"
          filters={[
            { key: "type", label: "Tipe", options: (["PARTICIPATION", "WINNER"] as CertType[]).map((t) => ({ value: t, label: certTypeLabel[t] })), get: (c) => c.type },
            { key: "status", label: "Status", options: [{ value: "ISSUED", label: "Terbit" }, { value: "REVOKED", label: "Dicabut" }], get: (c) => c.status },
            { key: "es", label: "Mapel", options: EVENT_SUBJECTS.map((e) => ({ value: e.id, label: e.code })), get: (c) => c.eventSubjectId },
          ]}
          exportName="sertifikat"
          emptyText="Belum ada sertifikat diterbitkan"
          onRowClick={(c) => setDetailId(c.id)}
          rowActions={(c) => (
            <>
              <RowAction icon="eye" label="Detail & pratinjau" onClick={() => setDetailId(c.id)} />
              <RowAction icon="download" label="Unduh PDF" onClick={() => download(c)} />
              <RowAction icon="refresh" label="Terbitkan ulang" onClick={() => setConfirm({ kind: "regen", id: c.id })} />
              {c.status === "ISSUED" && (
                <RowAction
                  icon="trash"
                  tone="danger"
                  label="Cabut (Super Admin)"
                  onClick={() => (isSuper ? setConfirm({ kind: "revoke", id: c.id }) : toast("Hanya Super Admin yang dapat mencabut sertifikat.", "warning"))}
                />
              )}
            </>
          )}
        />
      )}

      {view === "job" && (
        <>
          {failedJobs > 0 && <Note tone="warning">Ada job yang gagal merender sebagian PDF. Ulangi job — sertifikat yang sudah ada tidak dibuat ganda.</Note>}
          <DataTable
            rows={jobs}
            columns={jobCols}
            getKey={(j) => j.id}
            searchText={(j) => `${j.id} ${j.scope} ${j.by}`}
            searchPlaceholder="Cari job…"
            filters={[
              {
                key: "status",
                label: "Status",
                options: [
                  { value: "RUNNING", label: "Berjalan" },
                  { value: "DONE", label: "Selesai" },
                  { value: "FAILED", label: "Gagal" },
                ],
                get: (j) => j.status,
              },
            ]}
            exportName="job-sertifikat"
            emptyText="Belum ada job generate"
            toolbar={
              <AdminButton icon="layers" onClick={() => setGenOpen(true)}>
                Generate
              </AdminButton>
            }
            rowActions={(j) => (
              <>
                {j.status === "FAILED" ? (
                  <RowAction icon="refresh" label="Ulangi yang gagal" onClick={() => retryJob(j)} />
                ) : (
                  <RowAction
                    icon="eye"
                    label="Lihat sertifikat"
                    onClick={() => {
                      setView("sertifikat");
                      toast(`Menampilkan daftar sertifikat. Gunakan filter Mapel ${eventSubjectById(j.eventSubjectId).code} untuk hasil job ini.`, "info");
                    }}
                  />
                )}
              </>
            )}
          />
        </>
      )}

      {view === "template" &&
        (templates.length === 0 ? (
          <EmptyState icon="card" title="Belum ada template">
            <AdminButton variant="primary" icon="plus" onClick={() => newTemplate("PARTICIPATION")}>
              Buat template
            </AdminButton>
          </EmptyState>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {templates.map((t) => (
              <Card key={t.id} className="flex flex-col gap-4">
                <CertPreview template={t} />
                <div className="flex flex-col gap-1">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-semibold tracking-tight">{t.name}</h3>
                    <StatusPill status={t.status} />
                  </div>
                  <span className="text-xs text-ink-muted">
                    {certTypeLabel[t.type]} · diperbarui {fmtDate(t.updatedAt)} oleh {t.updatedBy}
                  </span>
                </div>
                <div className="mt-auto flex flex-wrap gap-2">
                  <AdminButton icon="edit" onClick={() => openEditor(t)}>
                    Sunting tata letak
                  </AdminButton>
                  <AdminButton variant="ghost" onClick={() => toggleTplStatus(t)}>
                    {t.status === "ACTIVE" ? "Jadikan draf" : "Aktifkan"}
                  </AdminButton>
                </div>
              </Card>
            ))}
            <button
              type="button"
              onClick={() => newTemplate("WINNER")}
              className="flex min-h-48 flex-col items-center justify-center gap-2 rounded-[28px] border-2 border-dashed border-line text-sm font-medium text-ink-muted hover:border-brand-blue hover:text-ink"
            >
              <Icon name="plus" size={22} />
              Template piagam juara baru
            </button>
          </div>
        ))}

      {/* Detail sertifikat */}
      <SidePanel
        open={!!detail}
        onClose={() => setDetailId(null)}
        wide
        title={detail?.number ?? ""}
        subtitle={detail ? `${certTypeLabel[detail.type]} · v${detail.version} · terbit ${fmtDate(detail.issuedAt, true)} WIB` : undefined}
        footer={
          detail && (
            <>
              <AdminButton icon="download" onClick={() => download(detail)}>
                Unduh PDF
              </AdminButton>
              <AdminButton icon="refresh" onClick={() => setConfirm({ kind: "regen", id: detail.id })}>
                Terbitkan ulang
              </AdminButton>
              {detail.status === "ISSUED" && (
                <AdminButton
                  variant="danger"
                  icon="trash"
                  onClick={() => (isSuper ? setConfirm({ kind: "revoke", id: detail.id }) : toast("Hanya Super Admin yang dapat mencabut sertifikat.", "warning"))}
                >
                  Cabut
                </AdminButton>
              )}
            </>
          )
        }
      >
        {detail && (
          <div className="flex flex-col gap-5">
            <CertPreview
              template={tplFor(detail.type) ?? templates[0]}
              data={{
                name: detail.name,
                school: detail.school,
                subject: eventSubjectLabel(eventSubjectById(detail.eventSubjectId)),
                rank: detail.category,
                number: detail.number,
                date: fmtDate(detail.issuedAt),
              }}
              revoked={detail.status === "REVOKED"}
            />
            {detail.status === "REVOKED" && <Note tone="warning">Dicabut: {detail.revokedReason}</Note>}
            <div className="flex flex-col gap-2 rounded-[24px] bg-canvas p-4">
              <span className="text-xs text-ink-muted">Kode verifikasi</span>
              <span className="tabular text-lg font-semibold tracking-wide">{detail.code}</span>
              <div className="flex flex-wrap gap-2">
                <AdminButton icon="clipboard" onClick={() => copyCode(detail.code)}>
                  Salin kode
                </AdminButton>
                <Link
                  href={verifyHref(detail.code)}
                  target="_blank"
                  className="inline-flex min-h-11 items-center gap-2 rounded-full border border-line bg-surface px-4 text-sm font-medium hover:bg-canvas"
                >
                  <Icon name="qr" size={18} />
                  Buka halaman verifikasi
                  <Icon name="arrowUpRight" size={16} />
                </Link>
              </div>
            </div>
          </div>
        )}
      </SidePanel>

      {/* Generate massal */}
      <SidePanel
        open={genOpen}
        onClose={() => setGenOpen(false)}
        title="Generate sertifikat massal"
        subtitle="Asinkron & idempoten per (peserta, event-mapel, tipe)."
        footer={
          <>
            <AdminButton onClick={() => setGenOpen(false)}>Batal</AdminButton>
            <AdminButton variant="primary" icon="layers" onClick={startGenerate}>
              Mulai generate
            </AdminButton>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <Field label="Event-mapel">
            {(id) => (
              <SelectInput
                id={id}
                value={genEs}
                onChange={(e) => setGenEs(e.target.value)}
                options={EVENT_SUBJECTS.map((e) => ({
                  value: e.id,
                  label: `${e.code} — ${eventSubjectLabel(e)}${PUBLISHED_EVENT_SUBJECTS.includes(e.id) ? " (ranking terbit)" : ""}`,
                }))}
              />
            )}
          </Field>
          <Field label="Tipe sertifikat">
            {(id) => (
              <SelectInput
                id={id}
                value={genType}
                onChange={(e) => setGenType(e.target.value as CertType)}
                options={(["PARTICIPATION", "WINNER"] as CertType[]).map((t) => ({ value: t, label: certTypeLabel[t] }))}
              />
            )}
          </Field>
          <div className="grid grid-cols-3 gap-2 text-center">
            {[
              ["Berhak", genEligible.length],
              ["Sudah ada", genExisting],
              ["Baru", Math.max(0, genEligible.length - genExisting)],
            ].map(([l, v]) => (
              <div key={l} className="rounded-2xl bg-canvas p-3">
                <div className="tabular text-lg font-semibold">{v}</div>
                <div className="text-xs text-ink-muted">{l}</div>
              </div>
            ))}
          </div>
          <p className="text-sm text-ink-muted">
            Template: {genTpl ? <span className="font-medium text-ink">{genTpl.name}</span> : <span className="font-medium text-danger">tidak ada template aktif</span>}
          </p>
          {genBlocked && <Note tone="warning">Ranking event-mapel ini belum dipublikasikan — piagam juara belum dapat dibuat (FRL-CRT-04).</Note>}
          {genType === "PARTICIPATION" && <Note>Sertifikat partisipasi untuk peserta dengan sesi dikumpulkan (default kerja DEC-25: per mapel).</Note>}
        </div>
      </SidePanel>

      {/* Editor template */}
      <SidePanel
        open={!!editId && !!editDraft}
        onClose={() => setEditId(null)}
        wide
        title="Sunting template"
        subtitle="Atur posisi (persen) dan ukuran teks tiap field di atas latar."
        footer={
          <>
            <AdminButton onClick={() => setEditId(null)}>Batal</AdminButton>
            <AdminButton variant="primary" icon="check" onClick={saveTemplate}>
              Simpan template
            </AdminButton>
          </>
        }
      >
        {editDraft && (
          <div className="flex flex-col gap-5">
            <Note className="lg:hidden">Editor tata letak paling nyaman di layar desktop.</Note>
            <CertPreview template={editDraft} />
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Nama template">
                {(id) => <TextInput id={id} value={editDraft.name} onChange={(e) => setEditDraft({ ...editDraft, name: e.target.value })} />}
              </Field>
              <Field label="Latar">
                {(id) => (
                  <SelectInput
                    id={id}
                    value={editDraft.background}
                    onChange={(e) => setEditDraft({ ...editDraft, background: e.target.value as CertTemplate["background"] })}
                    options={[
                      { value: "putih", label: "Putih" },
                      { value: "navy", label: "Navy" },
                      { value: "lime", label: "Lime" },
                    ]}
                  />
                )}
              </Field>
            </div>
            <ul className="flex flex-col gap-2">
              {editDraft.fields.map((f) => (
                <li key={f.key} className="flex flex-wrap items-center gap-3 rounded-2xl border border-line-soft p-3">
                  <Toggle checked={f.visible} onChange={(v) => patchField(f.key, { visible: v })} label={`Tampilkan ${f.label}`} />
                  <span className={cx("min-w-0 flex-[1_1_140px] text-sm font-medium", !f.visible && "text-ink-muted")}>{f.label}</span>
                  {(["x", "y", "size"] as const).map((k) => (
                    <label key={k} className="flex items-center gap-1.5 text-xs text-ink-muted">
                      {k === "size" ? "Ukuran" : k.toUpperCase()}
                      <input
                        type="number"
                        min={k === "size" ? 8 : 0}
                        max={k === "size" ? 40 : 100}
                        value={f[k]}
                        onChange={(e) => patchField(f.key, { [k]: Number(e.target.value) })}
                        className="h-11 w-16 rounded-xl bg-canvas px-2 text-sm text-ink outline-none focus:ring-2 focus:ring-brand-blue/30"
                      />
                    </label>
                  ))}
                </li>
              ))}
            </ul>
          </div>
        )}
      </SidePanel>

      <ConfirmDialog
        open={!!confirm}
        onClose={() => setConfirm(null)}
        title={confirm?.kind === "revoke" ? "Cabut sertifikat?" : "Terbitkan ulang sertifikat?"}
        text={
          confirm?.kind === "revoke"
            ? "Sertifikat tidak lagi dapat diunduh dan halaman verifikasi menampilkan status DICABUT."
            : "PDF dibuat ulang dengan data terbaru: nomor tetap, versi naik, versi lama dicabut, dan kode verifikasi baru dibuat."
        }
        danger={confirm?.kind === "revoke"}
        requireReason
        confirmLabel={confirm?.kind === "revoke" ? "Cabut" : "Terbitkan ulang"}
        onConfirm={onConfirm}
      />

      <p className="text-xs text-ink-muted">Data contoh — {EVENT_NAME}; perubahan hanya tersimpan di peramban ini.</p>
    </>
  );
}

/** Pratinjau sertifikat: field diposisikan absolut (persen) di atas latar. */
function CertPreview({
  template,
  data,
  revoked = false,
}: {
  template: CertTemplate;
  data?: { name: string; school: string; subject: string; rank?: string; number: string; date: string };
  revoked?: boolean;
}) {
  const sample = data ?? {
    name: "Nayla Putri Lestari",
    school: "SMA Negeri 3 Bandung",
    subject: "Matematika · SMA/SMK",
    rank: template.type === "WINNER" ? "Juara 1" : undefined,
    number: `AC/2026/${EVENT_CODE}/00001`,
    date: "28 Des 2026",
  };
  const text: Record<TemplateField["key"], string> = {
    event: EVENT_NAME,
    name: sample.name,
    school: sample.school,
    subject: sample.subject,
    level: sample.subject.split(" · ")[1] ?? "",
    rank: sample.rank ?? "Juara",
    number: sample.number,
    date: sample.date,
    qr: "",
  };
  return (
    <div className={cx("relative aspect-[1.414] w-full overflow-hidden rounded-2xl @container", bgCls[template.background])} aria-label="Pratinjau sertifikat">
      <div className="absolute inset-[3%] rounded-xl border border-current opacity-20" />
      {template.fields
        .filter((f) => f.visible)
        .map((f) =>
          f.key === "qr" ? (
            <span
              key={f.key}
              className="absolute flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-md bg-white text-brand-navy"
              style={{ left: `${f.x}%`, top: `${f.y}%`, width: `${f.size}%`, aspectRatio: "1" }}
            >
              <Icon name="qr" size={18} />
            </span>
          ) : (
            <span
              key={f.key}
              className={cx("absolute -translate-x-1/2 -translate-y-1/2 text-center leading-tight whitespace-nowrap", f.key === "name" ? "font-semibold tracking-tight" : "")}
              style={{ left: `${f.x}%`, top: `${f.y}%`, fontSize: `${(f.size / 6).toFixed(2)}cqw` }}
            >
              {text[f.key]}
            </span>
          ),
        )}
      {revoked && (
        <span className="absolute inset-0 flex items-center justify-center bg-white/60">
          <span className="-rotate-12 rounded-xl border-4 border-danger px-4 py-1 text-xl font-semibold tracking-tight text-danger">DICABUT</span>
        </span>
      )}
    </div>
  );
}
