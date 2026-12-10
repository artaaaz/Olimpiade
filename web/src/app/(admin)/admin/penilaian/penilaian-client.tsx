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
  TextArea,
  fmtDate,
  useToast,
  type Column,
} from "@/components/admin/kit";
import { PageHeader } from "@/components/layout/page-header";
import { useSessionUser } from "@/components/layout/session-user";
import { Icon } from "@/components/ui/icon";
import { Card, CardHeader, Note, ProgressBar, cx } from "@/components/ui/primitives";
import {
  DIFFICULTIES,
  EVENT_SUBJECTS,
  MAX_POINTS,
  QUESTION_COUNT,
  SCORING_RULE,
  difficultyForNumber,
  difficultyLabel,
  eventSubjectById,
  eventSubjectLabel,
  fmtDuration,
} from "@/lib/sample/admin-data/event-mapel";
import {
  SCORING_JOBS,
  anomalyLabel,
  resultsFor,
  type AnomalyKind,
  type ExamResult,
  type ScoringJob,
} from "@/lib/sample/admin-data/penilaian";
import { DifficultyBadge, EmptyState, diffBar, nowIso, simulate } from "../soal/_shared/shared";

const ACTOR = "Anda (Super Admin)";
type Tab = "hasil" | "distribusi" | "anomali" | "aturan";

type Anomaly = { id: string; kind: AnomalyKind; result: ExamResult; note: string };

/** Deteksi anomali dari daftar hasil (sama dengan anomaliesFor, tetapi atas state lokal). */
function detectAnomalies(list: ExamResult[]): Anomaly[] {
  const out: Anomaly[] = [];
  list.forEach((r) => {
    if (r.status === "FAILED") out.push({ id: `${r.id}-f`, kind: "JOB_FAILED", result: r, note: "Job score_session gagal 5× (DB timeout), masuk dead-letter queue." });
    else if (r.status === "SCORED" && r.answered === 0) out.push({ id: `${r.id}-z`, kind: "ZERO", result: r, note: "Sesi dikumpulkan otomatis tanpa satu pun jawaban; total 0 tetap tercatat." });
    else if (r.status === "SCORED" && r.points >= 78 && r.durationMs < 50 * 60000) out.push({ id: `${r.id}-q`, kind: "FAST_HIGH", result: r, note: "Nilai tinggi dengan durasi sangat singkat." });
    else if (r.tabSwitches >= 6) out.push({ id: `${r.id}-t`, kind: "TAB_SWITCH", result: r, note: `Tercatat ${r.tabSwitches}× keluar dari halaman ujian.` });
  });
  return out;
}

const counts = (list: ExamResult[]) => ({
  scored: list.filter((r) => r.status === "SCORED").length,
  pending: list.filter((r) => r.status === "PENDING").length,
  failed: list.filter((r) => r.status === "FAILED").length,
});

export function PenilaianClient() {
  const toast = useToast();
  const { role } = useSessionUser();
  const isSuper = role === "SUPER_ADMIN";

  const [jobs, setJobs] = useState<ScoringJob[]>(SCORING_JOBS);
  const [results, setResults] = useState<Record<string, ExamResult[]>>(() =>
    Object.fromEntries(EVENT_SUBJECTS.map((e) => [e.id, resultsFor(e.id)])),
  );
  const [progress, setProgress] = useState<Record<string, number>>({});
  const [selected, setSelected] = useState(EVENT_SUBJECTS[2].id);
  const [tab, setTab] = useState<Tab>("hasil");
  const [reviewed, setReviewed] = useState<Set<string>>(new Set());
  const [rescoreFor, setRescoreFor] = useState<string | null>(null);
  const [retryFor, setRetryFor] = useState<string | null>(null);
  const [annulOpen, setAnnulOpen] = useState(false);
  const [annulNo, setAnnulNo] = useState("1");
  const [annulReason, setAnnulReason] = useState("");
  const [detail, setDetail] = useState<ExamResult | null>(null);

  const cancels = useRef<(() => void)[]>([]);
  useEffect(() => () => cancels.current.forEach((c) => c()), []);

  const es = eventSubjectById(selected);
  const job = jobs.find((j) => j.eventSubjectId === selected)!;
  const list = results[selected];
  const anomalies = detectAnomalies(list);
  const allCounts = EVENT_SUBJECTS.map((e) => counts(results[e.id]));
  const totalScored = allCounts.reduce((s, c) => s + c.scored, 0);
  const totalPending = allCounts.reduce((s, c) => s + c.pending, 0);
  const totalFailed = allCounts.reduce((s, c) => s + c.failed, 0);
  const totalAnomalies = EVENT_SUBJECTS.reduce((s, e) => s + detectAnomalies(results[e.id]).filter((a) => !reviewed.has(a.id)).length, 0);

  /** Jalankan job penilaian dengan progres simulasi. */
  const runJob = (esId: string, opts: { bump: boolean; note: string; annul?: { number: number; reason: string } }) => {
    if (progress[esId] !== undefined) return toast("Job untuk event-mapel ini sedang berjalan.", "warning");
    const label = eventSubjectLabel(eventSubjectById(esId));
    setJobs((l) => l.map((j) => (j.eventSubjectId === esId ? { ...j, status: "RUNNING" } : j)));
    setProgress((p) => ({ ...p, [esId]: 0 }));
    toast(`Job penilaian ${label} dimulai.`, "info");
    cancels.current.push(
      simulate({
        step: 8,
        ms: 240,
        onStep: (pct) => setProgress((p) => ({ ...p, [esId]: pct })),
        onDone: () => {
          const at = nowIso();
          setJobs((l) =>
            l.map((j) => {
              if (j.eventSubjectId !== esId) return j;
              const nextVersion = opts.bump ? j.scoringVersion + 1 : j.scoringVersion;
              return {
                ...j,
                status: "DONE",
                pending: 0,
                failed: 0,
                lastRunAt: at,
                scoringVersion: nextVersion,
                versions: opts.bump || j.versions.length === 0 ? [{ version: nextVersion, at, by: ACTOR, note: opts.note }, ...j.versions] : j.versions,
                annulled: opts.annul ? [{ ...opts.annul, at, by: ACTOR }, ...j.annulled] : j.annulled,
              };
            }),
          );
          const annulIdx = opts.annul ? DIFFICULTIES.indexOf(difficultyForNumber(opts.annul.number)) : -1;
          setResults((all) => ({
            ...all,
            [esId]: all[esId].map((r) => {
              const correct = [...r.correct] as ExamResult["correct"];
              if (annulIdx >= 0 && correct[annulIdx] < SCORING_RULE[annulIdx].count) correct[annulIdx] += 1;
              const points = correct.reduce((s, c, k) => s + c * SCORING_RULE[k].points, 0);
              return { ...r, correct, points, status: "SCORED", scoringVersion: opts.bump ? r.scoringVersion + 1 : r.scoringVersion };
            }),
          }));
          setProgress((p) => {
            const n = { ...p };
            delete n[esId];
            return n;
          });
          toast(
            opts.bump
              ? `Rescore ${label} selesai — scoring versi baru aktif. Ranking perlu dihitung ulang.`
              : `Penilaian ${label} selesai; semua sesi berstatus Dinilai.`,
          );
        },
      }),
    );
  };

  const guardSuper = () => {
    if (isSuper) return true;
    toast("Hanya Super Admin yang dapat menjalankan rescore atau anulir soal.", "warning");
    return false;
  };

  const submitAnnul = () => {
    const n = Number(annulNo);
    if (annulReason.trim().length < 20) return toast("Alasan anulir minimal 20 karakter.", "warning");
    if (job.annulled.some((a) => a.number === n)) return toast(`Nomor ${n} sudah dianulir sebelumnya.`, "warning");
    setAnnulOpen(false);
    runJob(selected, { bump: true, note: `Rescore: anulir soal nomor ${n}`, annul: { number: n, reason: annulReason.trim() } });
    setAnnulReason("");
  };

  /* ---------- Kolom ---------- */

  const jobCols: Column<ScoringJob>[] = [
    {
      key: "es",
      header: "Event-mapel",
      sortable: true,
      value: (j) => eventSubjectLabel(eventSubjectById(j.eventSubjectId)),
      render: (j) => {
        const e = eventSubjectById(j.eventSubjectId);
        return (
          <span className="flex flex-col">
            <span className="font-medium">{e.subject}</span>
            <span className="text-xs text-ink-muted">
              {e.level} · {e.code}
            </span>
          </span>
        );
      },
    },
    {
      key: "count",
      header: "Dinilai / tertunda / gagal",
      value: (j) => counts(results[j.eventSubjectId]).scored,
      render: (j) => {
        const c = counts(results[j.eventSubjectId]);
        return (
          <span className="tabular whitespace-nowrap">
            <span className="font-medium">{c.scored}</span>
            <span className="text-ink-muted"> / </span>
            <span className={c.pending ? "text-warning" : "text-ink-muted"}>{c.pending}</span>
            <span className="text-ink-muted"> / </span>
            <span className={c.failed ? "font-medium text-danger" : "text-ink-muted"}>{c.failed}</span>
          </span>
        );
      },
    },
    { key: "scoringVersion", header: "Versi", sortable: true, align: "center", render: (j) => <span className="tabular">v{j.scoringVersion}</span> },
    {
      key: "status",
      header: "Status",
      sortable: true,
      render: (j) =>
        progress[j.eventSubjectId] !== undefined ? (
          <span className="flex min-w-[120px] flex-col gap-1">
            <span className="tabular text-xs text-brand-blue-deep">Berjalan {progress[j.eventSubjectId]}%</span>
            <ProgressBar value={progress[j.eventSubjectId]} label="Progres penilaian" />
          </span>
        ) : (
          <StatusPill status={j.status} />
        ),
    },
    { key: "lastRunAt", header: "Terakhir", sortable: true, secondary: true, render: (j) => <span className="text-ink-muted whitespace-nowrap">{fmtDate(j.lastRunAt, true)}</span> },
  ];

  const resultCols: Column<ExamResult>[] = [
    {
      key: "name",
      header: "Peserta",
      sortable: true,
      render: (r) => (
        <span className="flex flex-col">
          <span className="font-medium">{r.name}</span>
          <span className="text-xs text-ink-muted">{r.school}</span>
        </span>
      ),
    },
    { key: "points", header: "Poin", sortable: true, align: "right", render: (r) => <span className="tabular font-semibold">{r.points}</span> },
    {
      key: "correct",
      header: "Benar M/S/Su/SS",
      value: (r) => r.correct.join("/"),
      render: (r) => <span className="tabular text-ink-muted whitespace-nowrap">{r.correct.join(" / ")}</span>,
    },
    { key: "durationMs", header: "Durasi", sortable: true, render: (r) => <span className="tabular whitespace-nowrap">{fmtDuration(r.durationMs)}</span> },
    { key: "submitMode", header: "Kirim", secondary: true, render: (r) => (r.submitMode === "AUTO" ? "Otomatis" : "Manual") },
    { key: "scoringVersion", header: "Versi", secondary: true, align: "center", render: (r) => `v${r.scoringVersion}` },
    { key: "status", header: "Status", sortable: true, render: (r) => <StatusPill status={r.status} label={r.status === "PENDING" ? "Tertunda" : undefined} /> },
  ];

  return (
    <>
      <PageHeader title="Penilaian" subtitle="Pantau job penilaian per event-mapel, tinjau anomali, dan jalankan rescore berversi." showBack={false}>
        <AdminButton
          icon="refresh"
          onClick={() => {
            const queued = jobs.filter((j) => (j.status === "QUEUED" || j.status === "RUNNING") && progress[j.eventSubjectId] === undefined);
            if (!queued.length) return toast("Tidak ada job dalam antrean.", "info");
            queued.forEach((j) => runJob(j.eventSubjectId, { bump: false, note: "Penilaian otomatis setelah submit" }));
          }}
        >
          Proses antrean
        </AdminButton>
        <Link
          href="/admin/ranking"
          className="inline-flex min-h-11 items-center gap-2 rounded-full bg-brand-navy px-4 text-sm font-medium text-white hover:bg-[#1b1e33]"
        >
          <Icon name="medal" size={18} />
          Ke ranking
        </Link>
      </PageHeader>

      <section aria-label="Ringkasan penilaian" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <AdminStat label="Sesi dinilai" value={totalScored.toLocaleString("id-ID")} hint={`${EVENT_SUBJECTS.length} event-mapel`} icon="check" tone="green" />
        <AdminStat label="Tertunda" value={totalPending} hint="Menunggu worker" icon="clock" tone="amber" />
        <AdminStat label="Job gagal" value={totalFailed} hint="Dead-letter queue" icon="warning" tone={totalFailed ? "red" : "blue"} />
        <AdminStat label="Anomali belum ditinjau" value={totalAnomalies} hint="Tidak mengubah nilai" icon="flag" tone="navy" />
      </section>

      {jobs.some((j) => j.status === "FAILED") && (
        <Note tone="warning">
          Ada job penilaian gagal setelah 5× percobaan. Ulangi job dari tabel di bawah; nilai peserta tidak berubah sampai job berhasil.
        </Note>
      )}

      <DataTable
        rows={jobs}
        columns={jobCols}
        getKey={(j) => j.eventSubjectId}
        searchText={(j) => eventSubjectLabel(eventSubjectById(j.eventSubjectId))}
        searchPlaceholder="Cari event-mapel…"
        filters={[
          {
            key: "status",
            label: "Status",
            options: [
              { value: "DONE", label: "Selesai" },
              { value: "RUNNING", label: "Berjalan" },
              { value: "QUEUED", label: "Antre" },
              { value: "FAILED", label: "Gagal" },
            ],
            get: (j) => j.status,
          },
        ]}
        exportName="job-penilaian"
        onRowClick={(j) => setSelected(j.eventSubjectId)}
        rowActions={(j) => (
          <>
            <RowAction icon="eye" label="Lihat hasil" onClick={() => setSelected(j.eventSubjectId)} />
            {j.status === "FAILED" || j.status === "QUEUED" ? (
              <RowAction icon="refresh" label="Ulangi job" onClick={() => setRetryFor(j.eventSubjectId)} />
            ) : (
              <RowAction icon="refresh" label="Rescore (Super Admin)" onClick={() => guardSuper() && setRescoreFor(j.eventSubjectId)} />
            )}
          </>
        )}
      />

      {/* Detail event-mapel terpilih */}
      <Card as="section" className="flex flex-col gap-5">
        <CardHeader
          title={
            <span className="flex flex-col gap-0.5">
              <span className="font-semibold tracking-tight">{eventSubjectLabel(es)}</span>
              <span className="text-sm font-normal text-ink-muted">
                {es.submitted} sesi dikumpulkan · scoring v{job.scoringVersion} · nilai maks. {MAX_POINTS}
              </span>
            </span>
          }
          action={<StatusPill status={job.status} />}
        />
        <Segmented
          id="penilaian-tab"
          label="Bagian"
          value={tab}
          onChange={setTab}
          options={[
            { value: "hasil", label: "Hasil", count: list.length },
            { value: "distribusi", label: "Distribusi" },
            { value: "anomali", label: "Anomali", count: anomalies.filter((a) => !reviewed.has(a.id)).length },
            { value: "aturan", label: "Aturan & versi" },
          ]}
        />

        {tab === "hasil" &&
          (counts(list).scored === 0 ? (
            <EmptyState icon="search" title="Belum ada sesi dinilai" text="Jalankan antrean penilaian untuk event-mapel ini.">
              <AdminButton icon="refresh" onClick={() => runJob(selected, { bump: false, note: "Penilaian otomatis setelah submit" })}>
                Jalankan sekarang
              </AdminButton>
            </EmptyState>
          ) : (
            <DataTable
              rows={list}
              columns={resultCols}
              getKey={(r) => r.id}
              searchText={(r) => `${r.name} ${r.school} ${r.sessionId}`}
              searchPlaceholder="Cari peserta atau ID sesi…"
              filters={[
                {
                  key: "status",
                  label: "Status",
                  options: [
                    { value: "SCORED", label: "Dinilai" },
                    { value: "PENDING", label: "Tertunda" },
                    { value: "FAILED", label: "Gagal" },
                  ],
                  get: (r) => r.status,
                },
              ]}
              exportName={`hasil-${es.code.toLowerCase()}`}
              onRowClick={setDetail}
              rowActions={(r) => <RowAction icon="eye" label="Rincian" onClick={() => setDetail(r)} />}
            />
          ))}

        {tab === "distribusi" && <Distribution list={list} />}

        {tab === "anomali" &&
          (anomalies.length === 0 ? (
            <EmptyState icon="search" title="Tidak ada anomali" text="Semua sesi dinilai normal." />
          ) : (
            <div className="flex flex-col gap-3">
              <Note>Anomali hanya ditandai untuk ditinjau panitia. Nilai individual tidak dapat diubah manual (WV-26).</Note>
              <ul className="flex flex-col gap-2.5">
                {anomalies.map((a) => {
                  const done = reviewed.has(a.id);
                  return (
                    <li key={a.id} className={cx("flex flex-wrap items-center gap-3 rounded-2xl border border-line-soft p-4", done && "opacity-60")}>
                      <span
                        className={cx(
                          "flex size-10 flex-none items-center justify-center rounded-2xl",
                          a.kind === "JOB_FAILED" ? "bg-danger-soft text-danger" : "bg-warning-soft text-warning",
                        )}
                      >
                        <Icon name={a.kind === "JOB_FAILED" ? "warning" : "flag"} size={18} />
                      </span>
                      <div className="flex min-w-0 flex-[1_1_220px] flex-col gap-0.5">
                        <span className="flex flex-wrap items-center gap-2 text-sm font-medium">
                          {a.result.name}
                          <span className="rounded-full bg-canvas px-2 py-0.5 text-xs text-ink-muted">{anomalyLabel[a.kind]}</span>
                        </span>
                        <span className="text-xs text-ink-muted">
                          {a.result.sessionId} · {a.result.points} poin · {fmtDuration(a.result.durationMs)}
                        </span>
                        <span className="text-[13px]">{a.note}</span>
                      </div>
                      <div className="flex gap-2">
                        {a.kind === "JOB_FAILED" && a.result.status === "FAILED" && (
                          <AdminButton icon="refresh" onClick={() => setRetryFor(selected)}>
                            Ulangi job
                          </AdminButton>
                        )}
                        <AdminButton
                          variant={done ? "ghost" : "secondary"}
                          icon={done ? "refresh" : "check"}
                          onClick={() => {
                            setReviewed((s) => {
                              const n = new Set(s);
                              if (n.has(a.id)) n.delete(a.id);
                              else n.add(a.id);
                              return n;
                            });
                            toast(done ? "Tanda tinjau dibatalkan." : `Anomali ${a.result.name} ditandai sudah ditinjau.`, done ? "info" : "success");
                          }}
                        >
                          {done ? "Batalkan" : "Tandai ditinjau"}
                        </AdminButton>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}

        {tab === "aturan" && (
          <div className="grid gap-5 lg:grid-cols-2">
            <div className="flex flex-col gap-3">
              <h3 className="text-sm font-semibold tracking-tight">Scoring rule kerja (WV-18)</h3>
              <div className="overflow-hidden rounded-2xl border border-line-soft">
                <table className="w-full text-sm">
                  <thead className="bg-canvas text-left text-xs text-ink-muted">
                    <tr>
                      <th className="px-3 py-2 font-medium">Tingkat</th>
                      <th className="px-3 py-2 font-medium">Nomor</th>
                      <th className="px-3 py-2 text-right font-medium">Poin</th>
                      <th className="px-3 py-2 text-right font-medium">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody>
                    {SCORING_RULE.map((r) => (
                      <tr key={r.difficulty} className="border-t border-line-soft">
                        <td className="px-3 py-2">
                          <DifficultyBadge d={r.difficulty} />
                        </td>
                        <td className="tabular px-3 py-2 text-ink-muted">
                          {r.from}–{r.to}
                        </td>
                        <td className="tabular px-3 py-2 text-right">{r.points}</td>
                        <td className="tabular px-3 py-2 text-right">{r.count * r.points}</td>
                      </tr>
                    ))}
                    <tr className="border-t border-line-soft font-semibold">
                      <td className="px-3 py-2" colSpan={3}>
                        Nilai maksimum
                      </td>
                      <td className="tabular px-3 py-2 text-right">{MAX_POINTS}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <AdminButton icon="flag" onClick={() => guardSuper() && setAnnulOpen(true)}>
                Anulir soal & rescore
              </AdminButton>
              {job.annulled.length > 0 && (
                <ul className="flex flex-col gap-2">
                  {job.annulled.map((a) => (
                    <li key={`${a.number}-${a.at}`} className="rounded-2xl bg-warning-soft p-3 text-sm">
                      <span className="font-semibold">Nomor {a.number} dianulir</span>
                      <span className="text-ink-muted"> · {fmtDate(a.at, true)} · {a.by}</span>
                      <p className="mt-1 text-[13px]">{a.reason}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="flex flex-col gap-3">
              <h3 className="text-sm font-semibold tracking-tight">Riwayat versi scoring</h3>
              {job.versions.length === 0 ? (
                <p className="text-sm text-ink-muted">Belum ada versi — job masih antre.</p>
              ) : (
                <ol className="flex flex-col gap-2">
                  {job.versions.map((v) => (
                    <li key={`${v.version}-${v.at}`} className="flex gap-3 rounded-2xl border border-line-soft p-3">
                      <span className="tabular flex size-9 flex-none items-center justify-center rounded-xl bg-brand-navy text-xs font-semibold text-white">
                        v{v.version}
                      </span>
                      <span className="flex flex-col text-sm">
                        <span className="font-medium">{v.note}</span>
                        <span className="text-xs text-ink-muted">
                          {fmtDate(v.at, true)} · {v.by}
                        </span>
                      </span>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </div>
        )}
      </Card>

      {/* Rincian hasil */}
      <SidePanel open={!!detail} onClose={() => setDetail(null)} title={detail?.name ?? ""} subtitle={detail ? `${detail.sessionId} · ${detail.school}` : undefined}>
        {detail && (
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-2xl bg-canvas p-4">
                <div className="text-xs text-ink-muted">Total poin</div>
                <div className="tabular text-2xl font-semibold tracking-tight">
                  {detail.points}
                  <span className="text-sm font-normal text-ink-muted"> / {MAX_POINTS}</span>
                </div>
              </div>
              <div className="rounded-2xl bg-canvas p-4">
                <div className="text-xs text-ink-muted">Durasi (server)</div>
                <div className="tabular text-2xl font-semibold tracking-tight">{fmtDuration(detail.durationMs)}</div>
              </div>
            </div>
            <ul className="flex flex-col gap-3">
              {SCORING_RULE.map((r, k) => (
                <li key={r.difficulty} className="flex flex-col gap-1.5">
                  <div className="flex justify-between text-sm">
                    <span>{difficultyLabel[r.difficulty]}</span>
                    <span className="tabular text-ink-muted">
                      {detail.correct[k]}/{r.count} benar · {detail.correct[k] * r.points} poin
                    </span>
                  </div>
                  <ProgressBar value={detail.correct[k]} max={r.count} label={difficultyLabel[r.difficulty]} barClassName={diffBar[r.difficulty]} />
                </li>
              ))}
            </ul>
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <dt className="text-xs text-ink-muted">Dijawab</dt>
                <dd>
                  {detail.answered}/{QUESTION_COUNT}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-ink-muted">Pengiriman</dt>
                <dd>{detail.submitMode === "AUTO" ? "Otomatis (waktu habis)" : "Manual"}</dd>
              </div>
              <div>
                <dt className="text-xs text-ink-muted">Keluar halaman</dt>
                <dd>{detail.tabSwitches}×</dd>
              </div>
              <div>
                <dt className="text-xs text-ink-muted">Versi scoring</dt>
                <dd>v{detail.scoringVersion}</dd>
              </div>
            </dl>
            <Note>Nilai individual tidak dapat diubah manual. Koreksi hanya melalui anulir soal + rescore untuk semua peserta.</Note>
          </div>
        )}
      </SidePanel>

      {/* Anulir soal */}
      <SidePanel
        open={annulOpen}
        onClose={() => setAnnulOpen(false)}
        title="Anulir soal & rescore"
        subtitle={`${eventSubjectLabel(es)} — berlaku untuk semua peserta`}
        footer={
          <>
            <AdminButton onClick={() => setAnnulOpen(false)}>Batal</AdminButton>
            <AdminButton variant="danger" icon="flag" disabled={annulReason.trim().length < 20} onClick={submitAnnul}>
              Anulir & rescore
            </AdminButton>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <Field label="Nomor soal">
            {(id) => (
              <SelectInput
                id={id}
                value={annulNo}
                onChange={(e) => setAnnulNo(e.target.value)}
                options={Array.from({ length: QUESTION_COUNT }, (_, i) => ({
                  value: String(i + 1),
                  label: `Nomor ${i + 1} — ${difficultyLabel[difficultyForNumber(i + 1)]}${job.annulled.some((a) => a.number === i + 1) ? " (sudah dianulir)" : ""}`,
                }))}
              />
            )}
          </Field>
          <Field label="Alasan (min. 20 karakter, tercatat di audit log)" hint={`${annulReason.trim().length}/20 karakter`}>
            {(id) => (
              <TextArea id={id} value={annulReason} onChange={(e) => setAnnulReason(e.target.value)} placeholder="Contoh: kunci jawaban ganda karena salah ketik pada opsi…" />
            )}
          </Field>
          <Note tone="warning">
            Soal teranulir dianggap benar untuk semua peserta (default kerja DEC-23). Scoring naik ke v{job.scoringVersion + 1} dan run ranking
            sebelumnya ditandai perlu dihitung ulang.
          </Note>
        </div>
      </SidePanel>

      <ConfirmDialog
        open={!!rescoreFor}
        onClose={() => setRescoreFor(null)}
        title={rescoreFor ? `Rescore ${eventSubjectLabel(eventSubjectById(rescoreFor))}?` : ""}
        text="Seluruh sesi dinilai ulang dengan versi scoring baru. Hasil deterministik: tanpa perubahan aturan, nilai tetap sama. Run ranking lama ditandai perlu dihitung ulang."
        requireReason
        confirmLabel="Jalankan rescore"
        onConfirm={(reason) => {
          if (rescoreFor) runJob(rescoreFor, { bump: true, note: `Rescore manual: ${reason}` });
        }}
      />
      <ConfirmDialog
        open={!!retryFor}
        onClose={() => setRetryFor(null)}
        title="Ulangi job penilaian?"
        text="Job yang gagal/antre dijalankan ulang dengan versi scoring yang sama (idempoten)."
        confirmLabel="Ulangi"
        onConfirm={() => {
          if (retryFor) runJob(retryFor, { bump: false, note: "Job diulang dari dead-letter queue" });
        }}
      />

      <p className="text-xs text-ink-muted">Data contoh — perubahan hanya tersimpan di peramban ini.</p>
    </>
  );
}

/** Histogram poin (SVG) + statistik ringkas. */
function Distribution({ list }: { list: ExamResult[] }) {
  const scored = list.filter((r) => r.status === "SCORED");
  if (scored.length === 0) return <EmptyState icon="search" title="Belum ada sesi dinilai" />;
  const pts = scored.map((r) => r.points).sort((a, b) => a - b);
  const mean = pts.reduce((s, p) => s + p, 0) / pts.length;
  const median = pts.length % 2 ? pts[(pts.length - 1) / 2] : (pts[pts.length / 2 - 1] + pts[pts.length / 2]) / 2;
  const binSize = 10;
  const bins = Array.from({ length: Math.ceil((MAX_POINTS + 1) / binSize) }, (_, i) => ({
    from: i * binSize,
    to: Math.min(MAX_POINTS, i * binSize + binSize - 1),
    n: 0,
  }));
  pts.forEach((p) => bins[Math.floor(p / binSize)].n++);
  const top = Math.max(...bins.map((b) => b.n));
  const W = 640;
  const H = 220;
  const pad = { l: 32, b: 28, t: 12, r: 8 };
  const bw = (W - pad.l - pad.r) / bins.length;
  const y = (n: number) => pad.t + (H - pad.t - pad.b) * (1 - n / top);
  const ticks = [0, Math.round(top / 2), top];

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[
          ["Rata-rata", mean.toFixed(1)],
          ["Median", median.toFixed(1)],
          ["Tertinggi", pts[pts.length - 1]],
          ["Terendah", pts[0]],
        ].map(([l, v]) => (
          <div key={l} className="rounded-2xl bg-canvas p-3">
            <div className="text-xs text-ink-muted">{l}</div>
            <div className="tabular text-xl font-semibold tracking-tight">{v}</div>
          </div>
        ))}
      </div>
      <figure className="flex flex-col gap-2">
        <figcaption className="text-sm font-semibold tracking-tight">Sebaran total poin ({scored.length} sesi)</figcaption>
        <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Histogram sebaran poin">
          {ticks.map((t) => (
            <g key={t}>
              <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} className="stroke-line-soft" strokeWidth={1} />
              <text x={pad.l - 6} y={y(t) + 4} textAnchor="end" className="fill-ink-muted text-[11px]">
                {t}
              </text>
            </g>
          ))}
          {bins.map((b, i) => {
            const x = pad.l + i * bw + 3;
            const h = H - pad.b - y(b.n);
            return (
              <g key={b.from}>
                <rect x={x} y={y(b.n)} width={bw - 6} height={Math.max(0, h)} rx={4} className="fill-brand-blue">
                  <title>{`${b.from}–${b.to} poin: ${b.n} peserta`}</title>
                </rect>
                {b.n > 0 && (
                  <text x={x + (bw - 6) / 2} y={y(b.n) - 4} textAnchor="middle" className="fill-ink text-[10px] font-semibold">
                    {b.n}
                  </text>
                )}
                <text x={x + (bw - 6) / 2} y={H - 10} textAnchor="middle" className="fill-ink-muted text-[10px]">
                  {b.from}
                </text>
              </g>
            );
          })}
        </svg>
      </figure>
      <div className="flex flex-col gap-3">
        <h3 className="text-sm font-semibold tracking-tight">Rata-rata jawaban benar per tingkat</h3>
        {SCORING_RULE.map((r, k) => {
          const avg = scored.reduce((s, x) => s + x.correct[k], 0) / scored.length;
          return (
            <div key={r.difficulty} className="flex flex-col gap-1.5">
              <div className="flex justify-between text-sm">
                <span>{difficultyLabel[r.difficulty]}</span>
                <span className="tabular text-ink-muted">
                  {avg.toFixed(1)} / {r.count} ({Math.round((avg / r.count) * 100)}%)
                </span>
              </div>
              <ProgressBar value={avg} max={r.count} label={difficultyLabel[r.difficulty]} barClassName={diffBar[r.difficulty]} />
            </div>
          );
        })}
      </div>
    </div>
  );
}
