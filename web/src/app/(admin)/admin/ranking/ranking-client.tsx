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
  SelectInput,
  SidePanel,
  StatusPill,
  TextInput,
  fmtDate,
  useToast,
  type Column,
} from "@/components/admin/kit";
import { PageHeader } from "@/components/layout/page-header";
import { useSessionUser } from "@/components/layout/session-user";
import { Icon } from "@/components/ui/icon";
import { Badge, Card, CardHeader, Note, ProgressBar, cx } from "@/components/ui/primitives";
import {
  DEMO_NOW,
  EVENT_SUBJECTS,
  addDaysIso,
  eventSubjectById,
  eventSubjectLabel,
  fmtDuration,
  type EventSubject,
} from "@/lib/sample/admin-data/event-mapel";
import { SCORING_JOBS, resultsFor } from "@/lib/sample/admin-data/penilaian";
import { DEFAULT_WINNERS, RANKING_RUNS, computeRanking, type RankRow, type RankingRun } from "@/lib/sample/admin-data/ranking";
import { EmptyState, downloadText, nowIso, simulate } from "../soal/_shared/shared";

const ACTOR = "Anda (Panitia)";
type Run = RankingRun & { winners: string[] };

const runLabel: Record<RankingRun["status"], string> = { DRAFT: "Draf", PUBLISHED: "Terbit", SUPERSEDED: "Digantikan" };
const runPill = (s: RankingRun["status"]) => <StatusPill status={s === "SUPERSEDED" ? "ARCHIVED" : s} label={runLabel[s]} />;

/** Sesi yang belum dinilai (tertunda + gagal) per event-mapel. */
const unscored = (esId: string) => {
  const j = SCORING_JOBS.find((x) => x.eventSubjectId === esId);
  return j ? j.pending + j.failed : 0;
};
/** Waktu paling awal publikasi (H+1 setelah jendela ujian berakhir). */
const publishFrom = (es: EventSubject) => addDaysIso(es.windowEnd.slice(0, 10) + "T00:00:00+07:00", 1);

type EsState = "NOT_READY" | "READY" | "DRAFT" | "PUBLISHED";
const esStateLabel: Record<EsState, { status: string; label: string }> = {
  NOT_READY: { status: "PENDING", label: "Belum siap" },
  READY: { status: "OPEN", label: "Siap dihitung" },
  DRAFT: { status: "CALCULATED", label: "Draf ditinjau" },
  PUBLISHED: { status: "PUBLISHED", label: "Terbit" },
};

export function RankingClient() {
  const toast = useToast();
  const { role } = useSessionUser();
  const isSuper = role === "SUPER_ADMIN";

  const [runs, setRuns] = useState<Run[]>(() => RANKING_RUNS.map((r) => ({ ...r, winners: DEFAULT_WINNERS })));
  const [winners, setWinners] = useState<string[]>(DEFAULT_WINNERS);
  const [selectedEs, setSelectedEs] = useState("em-smp-mat");
  const [selectedRun, setSelectedRun] = useState<string | null>("run-smp-mat-2");
  const [calc, setCalc] = useState<{ esId: string; pct: number } | null>(null);
  const [confirm, setConfirm] = useState<{ kind: "publish" | "unpublish"; runId: string } | null>(null);
  const [configOpen, setConfigOpen] = useState(false);
  const [draftWinners, setDraftWinners] = useState<string[]>(DEFAULT_WINNERS);

  const cancels = useRef<(() => void)[]>([]);
  useEffect(() => () => cancels.current.forEach((c) => c()), []);

  const runsOf = (esId: string) => runs.filter((r) => r.eventSubjectId === esId).sort((a, b) => b.version - a.version);
  const stateOf = (esId: string): EsState => {
    const rs = runsOf(esId);
    if (rs.some((r) => r.status === "PUBLISHED")) return "PUBLISHED";
    if (rs.some((r) => r.status === "DRAFT")) return "DRAFT";
    return unscored(esId) > 0 ? "NOT_READY" : "READY";
  };

  const es = eventSubjectById(selectedEs);
  const esRuns = runsOf(selectedEs);
  const run = esRuns.find((r) => r.id === selectedRun) ?? esRuns[0] ?? null;
  const rows = run ? computeRanking(resultsFor(run.eventSubjectId), run.winners) : [];
  const tieCases = (() => {
    // pasangan dengan poin sama yang dipisahkan oleh durasi (FRL-RNK-02) atau seri penuh (FRL-RNK-03)
    const out: { a: RankRow; b: RankRow; full: boolean }[] = [];
    for (let i = 1; i < rows.length && out.length < 4; i++) {
      if (rows[i].result.points === rows[i - 1].result.points && rows[i].rank <= 20) {
        out.push({ a: rows[i - 1], b: rows[i], full: rows[i].tie && rows[i].rank === rows[i - 1].rank });
      }
    }
    return out;
  })();

  const states = EVENT_SUBJECTS.map((e) => stateOf(e.id));
  const n = (s: EsState) => states.filter((x) => x === s).length;

  /* ---------- Aksi ---------- */

  const calculate = (esId: string) => {
    const pending = unscored(esId);
    const label = eventSubjectLabel(eventSubjectById(esId));
    if (pending > 0) return toast(`Perhitungan ditolak: masih ada ${pending} sesi ${label} belum dinilai. Selesaikan di Penilaian.`, "danger");
    if (calc) return toast("Perhitungan lain sedang berjalan.", "warning");
    setCalc({ esId, pct: 0 });
    setSelectedEs(esId);
    cancels.current.push(
      simulate({
        step: 10,
        ms: 200,
        onStep: (pct) => setCalc({ esId, pct }),
        onDone: () => {
          const prev = runs.filter((r) => r.eventSubjectId === esId);
          const version = Math.max(0, ...prev.map((r) => r.version)) + 1;
          const job = SCORING_JOBS.find((j) => j.eventSubjectId === esId);
          const id = `run-${esId}-${version}-${nowIso()}`;
          const scored = resultsFor(esId).filter((r) => r.status === "SCORED").length;
          const newRun: Run = {
            id,
            eventSubjectId: esId,
            version,
            status: "DRAFT",
            scoringVersion: job?.scoringVersion ?? 1,
            participants: scored,
            calculatedAt: nowIso(),
            calculatedBy: ACTOR,
            winners,
          };
          setRuns((l) => [newRun, ...l.map((r) => (r.eventSubjectId === esId && r.status === "DRAFT" ? { ...r, status: "SUPERSEDED" as const, note: `Digantikan run v${version}` } : r))]);
          setSelectedRun(id);
          setCalc(null);
          toast(`Run v${version} ${label} dihitung (${scored} peserta). Tinjau sebelum publikasi.`);
        },
      }),
    );
  };

  const requestPublish = (r: Run) => {
    const e = eventSubjectById(r.eventSubjectId);
    if (r.status !== "DRAFT") return toast("Hanya run berstatus draf yang dapat dipublikasikan.", "warning");
    if (DEMO_NOW < publishFrom(e)) return toast(`Publikasi baru dapat dilakukan mulai ${fmtDate(publishFrom(e))} (H+1).`, "warning");
    const hasPublished = runs.some((x) => x.eventSubjectId === r.eventSubjectId && x.status === "PUBLISHED");
    if (hasPublished && !isSuper) return toast("Publikasi ulang hanya dapat dilakukan Super Admin.", "warning");
    setConfirm({ kind: "publish", runId: r.id });
  };

  const requestUnpublish = (r: Run) => {
    if (!isSuper) return toast("Hanya Super Admin yang dapat menarik publikasi.", "warning");
    setConfirm({ kind: "unpublish", runId: r.id });
  };

  const onConfirm = (reason: string) => {
    if (!confirm) return;
    const r = runs.find((x) => x.id === confirm.runId)!;
    const label = eventSubjectLabel(eventSubjectById(r.eventSubjectId));
    if (confirm.kind === "publish") {
      const at = nowIso();
      setRuns((l) =>
        l.map((x) => {
          if (x.id === r.id) return { ...x, status: "PUBLISHED", publishedAt: at, publishedBy: ACTOR, note: reason || x.note };
          if (x.eventSubjectId === r.eventSubjectId && x.status === "PUBLISHED") return { ...x, status: "SUPERSEDED", note: `Digantikan run v${r.version}` };
          return x;
        }),
      );
      toast(`Hasil ${label} terbit. Notifikasi dikirim ke ${r.participants} peserta; piagam juara siap digenerate.`);
    } else {
      setRuns((l) => l.map((x) => (x.id === r.id ? { ...x, status: "DRAFT", publishedAt: undefined, publishedBy: undefined, note: `Ditarik: ${reason}` } : x)));
      toast(`Publikasi ${label} ditarik. Leaderboard peserta ditutup kembali.`, "warning");
    }
  };

  const exportRun = (r: Run, format: "CSV" | "XLSX") => {
    const rr = computeRanking(resultsFor(r.eventSubjectId), r.winners);
    const e = eventSubjectById(r.eventSubjectId);
    const lines = [
      `# Run ${r.id} · versi ${r.version} · dihitung ${r.calculatedAt} · scoring v${r.scoringVersion}`,
      "peringkat,seri,nama,sekolah,kota,poin,durasi_ms,durasi,kategori",
      ...rr.map((x) =>
        [x.rank, x.tie ? "ya" : "", `"${x.result.name}"`, `"${x.result.school}"`, x.result.city, x.result.points, x.result.durationMs, fmtDuration(x.result.durationMs), x.category ?? ""].join(","),
      ),
    ];
    downloadText(`ranking-${e.code.toLowerCase()}-v${r.version}.csv`, lines.join("\n"));
    toast(
      format === "XLSX"
        ? `Ekspor XLSX run v${r.version} disiapkan (demo: diunduh sebagai CSV). Tercatat di audit log.`
        : `Ekspor CSV run v${r.version} diunduh. Tercatat di audit log.`,
      "info",
    );
  };

  /* ---------- Kolom ---------- */

  const esCols: Column<EventSubject>[] = [
    {
      key: "subject",
      header: "Event-mapel",
      sortable: true,
      value: (e) => eventSubjectLabel(e),
      render: (e) => (
        <span className="flex flex-col">
          <span className="font-medium">{e.subject}</span>
          <span className="text-xs text-ink-muted">
            {e.level} · {e.code}
          </span>
        </span>
      ),
    },
    {
      key: "state",
      header: "Status",
      sortable: true,
      value: (e) => esStateLabel[stateOf(e.id)].label,
      render: (e) =>
        calc?.esId === e.id ? (
          <span className="flex min-w-[120px] flex-col gap-1">
            <span className="tabular text-xs text-brand-blue-deep">Menghitung {calc.pct}%</span>
            <ProgressBar value={calc.pct} label="Progres perhitungan" />
          </span>
        ) : (
          <StatusPill status={esStateLabel[stateOf(e.id)].status} label={esStateLabel[stateOf(e.id)].label} />
        ),
    },
    {
      key: "unscored",
      header: "Belum dinilai",
      align: "right",
      value: (e) => unscored(e.id),
      render: (e) => <span className={cx("tabular", unscored(e.id) ? "font-medium text-warning" : "text-ink-muted")}>{unscored(e.id)}</span>,
    },
    { key: "runs", header: "Run", align: "center", value: (e) => runsOf(e.id).length, render: (e) => <span className="tabular">{runsOf(e.id).length}</span> },
    { key: "h1", header: "Publikasi mulai", secondary: true, value: (e) => publishFrom(e), render: (e) => <span className="text-ink-muted whitespace-nowrap">{fmtDate(publishFrom(e))}</span> },
  ];

  const rankCols: Column<RankRow>[] = [
    {
      key: "rank",
      header: "Peringkat",
      sortable: true,
      value: (r) => r.rank,
      render: (r) => (
        <span className="flex items-center gap-2">
          <span
            className={cx(
              "tabular flex size-9 items-center justify-center rounded-xl text-sm font-semibold",
              r.rank === 1 ? "bg-brand-lime text-brand-navy" : r.rank <= 3 ? "bg-brand-navy text-white" : "bg-canvas",
            )}
          >
            {r.rank}
          </span>
          {r.tie && <Badge tone="amber">Seri</Badge>}
        </span>
      ),
    },
    {
      key: "name",
      header: "Peserta",
      sortable: true,
      value: (r) => r.result.name,
      render: (r) => (
        <span className="flex flex-col">
          <span className="font-medium">{r.result.name}</span>
          <span className="text-xs text-ink-muted">
            {r.result.school} · {r.result.city}
          </span>
        </span>
      ),
    },
    { key: "points", header: "Poin", sortable: true, align: "right", value: (r) => r.result.points, render: (r) => <span className="tabular font-semibold">{r.result.points}</span> },
    { key: "duration", header: "Durasi", sortable: true, value: (r) => r.result.durationMs, render: (r) => <span className="tabular whitespace-nowrap">{fmtDuration(r.result.durationMs)}</span> },
    {
      key: "category",
      header: "Kategori",
      value: (r) => r.category ?? "",
      render: (r) => (r.category ? <Badge tone={r.rank <= 3 ? "lime" : "blue"}>{r.category}</Badge> : <span className="text-ink-muted">—</span>),
    },
  ];

  const confirmRun = confirm ? runs.find((x) => x.id === confirm.runId) : null;

  return (
    <>
      <PageHeader title="Ranking" subtitle="Hitung ranking berversi, tinjau tie-breaker, lalu publikasikan hasil pada H+1." showBack={false}>
        <AdminButton
          icon="settings"
          onClick={() => {
            setDraftWinners(winners);
            setConfigOpen(true);
          }}
        >
          Konfigurasi juara
        </AdminButton>
        <AdminButton variant="primary" icon="refresh" disabled={!!calc} onClick={() => calculate(selectedEs)}>
          Hitung {es.code}
        </AdminButton>
      </PageHeader>

      <section aria-label="Ringkasan ranking" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <AdminStat label="Siap dihitung" value={n("READY")} hint="Semua sesi dinilai" icon="check" tone="green" />
        <AdminStat label="Draf ditinjau" value={n("DRAFT")} hint="Menunggu publikasi" icon="clipboard" tone="amber" />
        <AdminStat label="Terbit" value={n("PUBLISHED")} hint="Terlihat oleh peserta" icon="medal" tone="navy" />
        <AdminStat label="Belum siap" value={n("NOT_READY")} hint="Masih ada sesi tertunda" icon="clock" tone={n("NOT_READY") ? "red" : "blue"} href="/admin/penilaian" />
      </section>

      <DataTable
        rows={EVENT_SUBJECTS}
        columns={esCols}
        getKey={(e) => e.id}
        searchText={(e) => `${eventSubjectLabel(e)} ${e.code}`}
        searchPlaceholder="Cari event-mapel…"
        filters={[
          {
            key: "state",
            label: "Status",
            options: (Object.keys(esStateLabel) as EsState[]).map((s) => ({ value: s, label: esStateLabel[s].label })),
            get: (e) => stateOf(e.id),
          },
        ]}
        onRowClick={(e) => {
          setSelectedEs(e.id);
          setSelectedRun(runsOf(e.id)[0]?.id ?? null);
        }}
        rowActions={(e) => (
          <>
            <RowAction
              icon="eye"
              label="Tinjau run"
              onClick={() => {
                setSelectedEs(e.id);
                setSelectedRun(runsOf(e.id)[0]?.id ?? null);
              }}
            />
            <RowAction icon="refresh" label="Hitung ranking" onClick={() => calculate(e.id)} />
          </>
        )}
      />

      <Card as="section" className="flex flex-col gap-5">
        <CardHeader
          title={
            <span className="flex flex-col gap-0.5">
              <span className="font-semibold tracking-tight">{eventSubjectLabel(es)}</span>
              <span className="text-sm font-normal text-ink-muted">
                Jendela berakhir {fmtDate(es.windowEnd, true)} WIB · publikasi mulai {fmtDate(publishFrom(es))}
              </span>
            </span>
          }
          action={<StatusPill status={esStateLabel[stateOf(es.id)].status} label={esStateLabel[stateOf(es.id)].label} />}
        />

        {esRuns.length === 0 ? (
          <EmptyState icon="medal" title="Belum ada run" text={unscored(es.id) ? `${unscored(es.id)} sesi belum dinilai — perhitungan akan ditolak.` : "Semua sesi sudah dinilai. Jalankan perhitungan pertama."}>
            <AdminButton variant="primary" icon="refresh" onClick={() => calculate(es.id)}>
              Hitung ranking
            </AdminButton>
            {unscored(es.id) > 0 && (
              <Link href="/admin/penilaian" className="inline-flex min-h-11 items-center gap-2 rounded-full border border-line bg-surface px-4 text-sm font-medium hover:bg-canvas">
                Ke Penilaian
              </Link>
            )}
          </EmptyState>
        ) : (
          <>
            <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]" role="tablist" aria-label="Daftar run">
              {esRuns.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  role="tab"
                  aria-selected={run?.id === r.id}
                  onClick={() => setSelectedRun(r.id)}
                  className={cx(
                    "flex min-h-14 flex-none flex-col items-start gap-1 rounded-2xl border px-4 py-2.5 text-left text-sm transition",
                    run?.id === r.id ? "border-brand-navy bg-brand-navy text-white" : "border-line-soft hover:bg-canvas",
                  )}
                >
                  <span className="flex items-center gap-2 font-semibold">
                    Run v{r.version}
                    <span className={cx("text-xs font-normal", run?.id === r.id ? "text-white/70" : "text-ink-muted")}>{runLabel[r.status]}</span>
                  </span>
                  <span className={cx("text-xs", run?.id === r.id ? "text-white/70" : "text-ink-muted")}>{fmtDate(r.calculatedAt, true)}</span>
                </button>
              ))}
            </div>

            {run && (
              <>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <dl className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm sm:grid-cols-4">
                    <div>
                      <dt className="text-xs text-ink-muted">Status</dt>
                      <dd className="mt-0.5">{runPill(run.status)}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-ink-muted">Peserta</dt>
                      <dd className="tabular">{run.participants}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-ink-muted">Scoring</dt>
                      <dd>v{run.scoringVersion}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-ink-muted">Dihitung oleh</dt>
                      <dd>{run.calculatedBy}</dd>
                    </div>
                  </dl>
                  <div className="flex flex-wrap gap-2">
                    <AdminButton icon="download" onClick={() => exportRun(run, "CSV")}>
                      CSV
                    </AdminButton>
                    <AdminButton icon="download" onClick={() => exportRun(run, "XLSX")}>
                      XLSX
                    </AdminButton>
                    {run.status === "DRAFT" && (
                      <AdminButton variant="primary" icon="send" onClick={() => requestPublish(run)}>
                        Publikasikan
                      </AdminButton>
                    )}
                    {run.status === "PUBLISHED" && (
                      <AdminButton variant="danger" icon="eyeOff" onClick={() => requestUnpublish(run)}>
                        Tarik publikasi
                      </AdminButton>
                    )}
                  </div>
                </div>
                {run.note && <Note>{run.note}</Note>}
                {run.publishedAt && (
                  <Note>
                    Diterbitkan {fmtDate(run.publishedAt, true)} WIB oleh {run.publishedBy}. Leaderboard peserta hanya membaca run ini.
                  </Note>
                )}

                <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
                  <DataTable
                    rows={rows}
                    columns={rankCols}
                    getKey={(r) => r.result.id}
                    searchText={(r) => `${r.result.name} ${r.result.school} ${r.result.city}`}
                    searchPlaceholder="Cari peserta…"
                    filters={[
                      {
                        key: "cat",
                        label: "Kategori",
                        options: [
                          { value: "win", label: "Juara & harapan" },
                          { value: "tie", label: "Seri" },
                        ],
                        get: (r) => (r.tie ? "tie" : r.category ? "win" : ""),
                      },
                    ]}
                    pageSize={15}
                    exportName={`ranking-${es.code.toLowerCase()}-v${run.version}`}
                  />
                  <div className="flex flex-col gap-4">
                    <div className="rounded-[24px] bg-canvas p-4">
                      <h3 className="mb-2 text-sm font-semibold tracking-tight">Aturan tie-breaker (FSD C.11)</h3>
                      <ol className="flex list-decimal flex-col gap-1.5 pl-4 text-[13px] text-ink-muted">
                        <li>Total poin tertinggi (FRL-RNK-01).</li>
                        <li>Poin sama → durasi server tersingkat (FRL-RNK-02).</li>
                        <li>Poin & durasi identik → peringkat sama dengan lompatan, mis. 1, 2, 2, 4 (FRL-RNK-03, DEC-13).</li>
                      </ol>
                    </div>
                    <div className="rounded-[24px] border border-line-soft p-4">
                      <h3 className="mb-2 text-sm font-semibold tracking-tight">Kasus poin sama</h3>
                      {tieCases.length === 0 ? (
                        <p className="text-sm text-ink-muted">Tidak ada poin sama di 20 besar.</p>
                      ) : (
                        <ul className="flex flex-col gap-2.5 text-[13px]">
                          {tieCases.map(({ a, b, full }) => (
                            <li key={`${a.result.id}-${b.result.id}`} className="flex flex-col gap-0.5">
                              <span className="font-medium">
                                {a.result.points} poin · #{a.rank} vs #{b.rank}
                              </span>
                              <span className="text-ink-muted">
                                {full
                                  ? `${a.result.name} & ${b.result.name} identik (${fmtDuration(a.result.durationMs)}) → peringkat sama.`
                                  : `${a.result.name} (${fmtDuration(a.result.durationMs)}) unggul atas ${b.result.name} (${fmtDuration(b.result.durationMs)}).`}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                    <div className="rounded-[24px] border border-line-soft p-4">
                      <h3 className="mb-2 text-sm font-semibold tracking-tight">Kategori juara run ini</h3>
                      <div className="flex flex-wrap gap-1.5">
                        {run.winners.map((w, i) => (
                          <Badge key={w + i} tone={i < 3 ? "lime" : "blue"}>
                            #{i + 1} {w}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </>
            )}
          </>
        )}
      </Card>

      {/* Konfigurasi juara */}
      <SidePanel
        open={configOpen}
        onClose={() => setConfigOpen(false)}
        title="Konfigurasi juara"
        subtitle="Jumlah & label kategori (DEC-12, sementara). Berlaku untuk perhitungan berikutnya."
        footer={
          <>
            <AdminButton onClick={() => setConfigOpen(false)}>Batal</AdminButton>
            <AdminButton
              variant="primary"
              icon="check"
              onClick={() => {
                if (draftWinners.some((w) => !w.trim())) return toast("Semua label kategori wajib diisi.", "warning");
                setWinners(draftWinners.map((w) => w.trim()));
                setConfigOpen(false);
                toast(`Konfigurasi ${draftWinners.length} kategori juara disimpan. Run yang sudah dihitung tidak berubah (snapshot).`);
              }}
            >
              Simpan
            </AdminButton>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <Field label="Jumlah kategori juara">
            {(id) => (
              <SelectInput
                id={id}
                value={String(draftWinners.length)}
                onChange={(e) => {
                  const k = Number(e.target.value);
                  setDraftWinners((w) => Array.from({ length: k }, (_, i) => w[i] ?? (i < 3 ? `Juara ${i + 1}` : `Harapan ${i - 2}`)));
                }}
                options={[3, 4, 5, 6, 7, 8, 9, 10].map((k) => ({ value: String(k), label: `${k} kategori` }))}
              />
            )}
          </Field>
          {draftWinners.map((w, i) => (
            <Field key={i} label={`Peringkat ${i + 1}`}>
              {(id) => (
                <TextInput
                  id={id}
                  value={w}
                  onChange={(e) => setDraftWinners((l) => l.map((x, k) => (k === i ? e.target.value : x)))}
                />
              )}
            </Field>
          ))}
          <Note>Peserta yang seri pada peringkat juara mendapat kategori yang sama.</Note>
        </div>
      </SidePanel>

      <ConfirmDialog
        open={!!confirm}
        onClose={() => setConfirm(null)}
        title={
          confirm?.kind === "publish"
            ? `Publikasikan run v${confirmRun?.version ?? ""}?`
            : `Tarik publikasi run v${confirmRun?.version ?? ""}?`
        }
        text={
          confirm?.kind === "publish" ? (
            <>
              Hasil {confirmRun ? eventSubjectLabel(eventSubjectById(confirmRun.eventSubjectId)) : ""} akan terlihat di dashboard peserta, notifikasi dikirim,
              dan piagam juara dapat diterbitkan. Hasil dinyatakan final (WV-27).
              {confirmRun && runs.some((x) => x.eventSubjectId === confirmRun.eventSubjectId && x.status === "PUBLISHED") && " Run terbit sebelumnya akan digantikan."}
            </>
          ) : (
            "Leaderboard dan hasil peserta ditutup kembali sampai run dipublikasikan ulang. Sertifikat juara yang sudah terbit tidak otomatis dicabut."
          )
        }
        danger={confirm?.kind === "unpublish"}
        requireReason={
          confirm?.kind === "unpublish" ||
          (!!confirmRun && runs.some((x) => x.eventSubjectId === confirmRun.eventSubjectId && x.status === "PUBLISHED"))
        }
        confirmLabel={confirm?.kind === "publish" ? "Publikasikan" : "Tarik publikasi"}
        onConfirm={onConfirm}
      />

      <p className="text-xs text-ink-muted">
        Data contoh — waktu demo {fmtDate(DEMO_NOW, true)} WIB; perubahan hanya tersimpan di peramban ini.{" "}
        <Link href="/admin/sertifikat" className="inline-flex items-center gap-1 font-medium text-brand-blue-deep">
          Kelola sertifikat <Icon name="arrowRight" size={14} />
        </Link>
      </p>
    </>
  );
}
