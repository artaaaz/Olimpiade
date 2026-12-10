"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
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
  Toggle,
  fmtDate,
  useToast,
  type Column,
} from "@/components/admin/kit";
import { PageHeader } from "@/components/layout/page-header";
import { useSessionUser } from "@/components/layout/session-user";
import { Icon } from "@/components/ui/icon";
import { Card, Note, ProgressBar, cx } from "@/components/ui/primitives";
import {
  DIFFICULTIES,
  EVENT_SUBJECTS,
  LEVELS,
  QUESTION_COUNT,
  SCORING_RULE,
  SUBJECTS_BY_LEVEL,
  difficultyForNumber,
  difficultyLabel,
  eventSubjectLabel,
  levelShort,
  type Difficulty,
  type Level,
} from "@/lib/sample/admin-data/event-mapel";
import {
  BANKS,
  IMPORT_TEMPLATE_CSV,
  PACKAGES,
  QUESTIONS,
  autoCompose,
  type BankSummary,
  type ExamPackage,
  type PackageStatus,
} from "@/lib/sample/admin-data/soal";
import {
  DifficultyBadge,
  EmptyState,
  MiniBars,
  diffBar,
  downloadText,
  filledCount,
  nowIso,
  simulate,
  validatePackage,
} from "../soal/_shared/shared";

const ACTOR = "Anda (Examiner)";
type View = "bank" | "paket" | "impor";
type LevelTab = "ALL" | Level;

/** Kebutuhan satu paket per tingkat (WV-18). */
const NEED: Record<Difficulty, number> = Object.fromEntries(SCORING_RULE.map((r) => [r.difficulty, r.count])) as Record<Difficulty, number>;

const totalReady = (b: BankSummary) => DIFFICULTIES.reduce((s, d) => s + b.approved[d], 0);
/** Berapa paket penuh yang bisa disusun dari soal READY. */
const packagesPossible = (b: BankSummary) => Math.min(...DIFFICULTIES.map((d) => Math.floor(b.approved[d] / NEED[d])));
const soalHref = (level: string, subject: string) =>
  `/admin/soal?jenjang=${encodeURIComponent(level)}&mapel=${encodeURIComponent(subject)}`;

type ImportLog = {
  id: string;
  file: string;
  bankId: string;
  total: number;
  ok: number;
  errors: { row: number; msg: string }[];
  at: string;
  by: string;
};

const IMPORT_ERRORS = [
  "Kolom jawaban_benar kosong",
  "Kesulitan tidak dikenal (harus EASY/MEDIUM/HARD/VERY_HARD)",
  "Jumlah opsi kurang dari 4",
  "Stem duplikat dengan soal yang sudah ada",
  "Mapel tidak sesuai jenjang",
];

const INITIAL_IMPORTS: ImportLog[] = [
  {
    id: "IMP-0003",
    file: "fisika-sma-batch2.csv",
    bankId: BANKS.find((b) => b.level === "SMA/SMK" && b.subject === "Fisika")?.id ?? BANKS[0].id,
    total: 24,
    ok: 22,
    errors: [
      { row: 7, msg: IMPORT_ERRORS[0] },
      { row: 19, msg: IMPORT_ERRORS[2] },
    ],
    at: "2026-12-14T10:12:00+07:00",
    by: "Ni Kadek Ayu, M.Sc.",
  },
  {
    id: "IMP-0002",
    file: "matematika-smp.csv",
    bankId: BANKS.find((b) => b.level === "SMP/MTs" && b.subject === "Matematika")?.id ?? BANKS[0].id,
    total: 40,
    ok: 40,
    errors: [],
    at: "2026-12-08T14:40:00+07:00",
    by: "Agus Salim, S.Si.",
  },
];

const pkgStatusFlow: Partial<Record<PackageStatus, { to: PackageStatus; label: string }>> = {
  DRAFT: { to: "REVIEW", label: "Ajukan tinjauan" },
  REVIEW: { to: "APPROVED", label: "Setujui paket" },
  APPROVED: { to: "LOCKED", label: "Kunci paket" },
};

export function BankSoalClient() {
  const toast = useToast();
  const router = useRouter();
  const { role } = useSessionUser();
  const isSuper = role === "SUPER_ADMIN";

  const [banks, setBanks] = useState<BankSummary[]>(BANKS);
  const [packages, setPackages] = useState<ExamPackage[]>(PACKAGES);
  const [imports, setImports] = useState<ImportLog[]>(INITIAL_IMPORTS);
  const [view, setView] = useState<View>("bank");
  const [levelTab, setLevelTab] = useState<LevelTab>("ALL");
  const [detailId, setDetailId] = useState<string | null>(null);
  const [pkgId, setPkgId] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<{ kind: "approve" | "archive" | "lock" | "unlock"; id: string } | null>(null);

  // Impor
  const [importOpen, setImportOpen] = useState(false);
  const [impBank, setImpBank] = useState(BANKS[0].id);
  const [impFile, setImpFile] = useState<string | null>(null);
  const [impPct, setImpPct] = useState<number | null>(null);
  const [impResult, setImpResult] = useState<ImportLog | null>(null);
  const [reportId, setReportId] = useState<string | null>(null);

  // Buat paket
  const [createOpen, setCreateOpen] = useState(false);
  const [newEs, setNewEs] = useState(EVENT_SUBJECTS[0].id);
  const [variant, setVariant] = useState(0);
  const [strict, setStrict] = useState(true);

  const cancels = useRef<(() => void)[]>([]);
  useEffect(() => () => cancels.current.forEach((c) => c()), []);

  const qmap = useMemo(() => new Map(QUESTIONS.map((q) => [q.id, q])), []);
  const bankById = (id: string) => banks.find((b) => b.id === id)!;

  const visibleBanks = levelTab === "ALL" ? banks : banks.filter((b) => b.level === levelTab);
  const sumReady = banks.reduce((s, b) => s + totalReady(b), 0);
  const sumReview = banks.reduce((s, b) => s + b.review, 0);
  const sumDraft = banks.reduce((s, b) => s + b.draft, 0);
  const emptyBanks = banks.filter((b) => totalReady(b) === 0).length;
  const lockedPkgs = packages.filter((p) => p.status === "LOCKED").length;

  const detail = detailId ? bankById(detailId) : null;
  const pkg = pkgId ? packages.find((p) => p.id === pkgId) ?? null : null;

  /* ---------- Aksi bank ---------- */

  const approveReview = (id: string) => {
    const b = bankById(id);
    if (b.review === 0) return toast("Tidak ada soal yang menunggu tinjauan di bank ini.", "info");
    // bagi rata ke tiap tingkat (demo)
    const per = Math.floor(b.review / 4);
    const extra = b.review % 4;
    setBanks((l) =>
      l.map((x) =>
        x.id === id
          ? {
              ...x,
              review: 0,
              approved: Object.fromEntries(DIFFICULTIES.map((d, i) => [d, x.approved[d] + per + (i < extra ? 1 : 0)])) as Record<Difficulty, number>,
              updatedAt: nowIso(),
            }
          : x,
      ),
    );
    toast(`${b.review} soal ${b.subject} · ${b.level} ditandai READY.`);
  };

  const archiveDrafts = (id: string) => {
    const b = bankById(id);
    if (b.draft === 0) return toast("Tidak ada draf untuk diarsipkan.", "info");
    setBanks((l) => l.map((x) => (x.id === id ? { ...x, archived: x.archived + x.draft, draft: 0, updatedAt: nowIso() } : x)));
    toast(`${b.draft} draf ${b.subject} · ${b.level} diarsipkan.`);
  };

  /* ---------- Impor ---------- */

  const openImport = (bankId?: string) => {
    setImpBank(bankId ?? detailId ?? banks[0].id);
    setImpFile(null);
    setImpPct(null);
    setImpResult(null);
    setImportOpen(true);
  };

  const runImport = () => {
    if (!impFile) return toast("Pilih berkas CSV/XLSX terlebih dulu.", "warning");
    const file = impFile;
    const bankId = impBank;
    setImpResult(null);
    setImpPct(0);
    cancels.current.push(
      simulate({
        step: 12,
        ms: 220,
        onStep: setImpPct,
        onDone: () => {
          const total = 18 + ((file.length * 7) % 27);
          const errCount = file.length % 4;
          const errors = Array.from({ length: errCount }, (_, i) => ({
            row: 3 + ((i * 7 + file.length) % (total - 2)),
            msg: IMPORT_ERRORS[(i + file.length) % IMPORT_ERRORS.length],
          }));
          const seq = imports.length + 2;
          const log: ImportLog = {
            id: `IMP-${String(seq).padStart(4, "0")}`,
            file,
            bankId,
            total,
            ok: total - errCount,
            errors,
            at: nowIso(),
            by: ACTOR,
          };
          setImports((l) => [log, ...l]);
          setBanks((l) => l.map((b) => (b.id === bankId ? { ...b, draft: b.draft + log.ok, updatedAt: log.at } : b)));
          setImpResult(log);
          setImpPct(null);
          toast(
            errCount
              ? `${log.ok} soal diimpor sebagai draf, ${errCount} baris gagal — lihat laporan galat.`
              : `${log.ok} soal diimpor sebagai draf tanpa galat.`,
            errCount ? "warning" : "success",
          );
        },
      }),
    );
  };

  const downloadReport = (log: ImportLog) => {
    downloadText(
      `laporan-galat-${log.id}.csv`,
      ["baris,galat", ...log.errors.map((e) => `${e.row},"${e.msg}"`)].join("\n"),
    );
    toast(`Laporan galat ${log.id} diunduh.`, "info");
  };

  /* ---------- Paket ---------- */

  const newEsObj = EVENT_SUBJECTS.find((e) => e.id === newEs)!;
  const draftSlots = useMemo(() => autoCompose(newEsObj.level, newEsObj.subject, variant), [newEsObj, variant]);
  const draftIssues = validatePackage({ slots: draftSlots, level: newEsObj.level, subject: newEsObj.subject }, qmap);

  const createPackage = () => {
    const filled = filledCount(draftSlots);
    if (strict && draftIssues.length) {
      return toast(`Paket belum lengkap (${filled}/${QUESTION_COUNT}). Matikan "Wajib lengkap" untuk menyimpan sebagai draf.`, "danger");
    }
    const n = packages.filter((p) => p.eventSubjectId === newEs).length + 1;
    const p: ExamPackage = {
      id: `p-new-${nowIso()}`,
      code: `PKT-${newEsObj.code}-${String(n).padStart(2, "0")}`,
      eventSubjectId: newEs,
      level: newEsObj.level,
      subject: newEsObj.subject,
      slots: draftSlots,
      status: "DRAFT",
      updatedAt: nowIso(),
      updatedBy: ACTOR,
    };
    setPackages((l) => [p, ...l]);
    setCreateOpen(false);
    setView("paket");
    toast(`${p.code} dibuat sebagai draf (${filled}/${QUESTION_COUNT} nomor terisi).`);
  };

  const advancePkg = (p: ExamPackage) => {
    const step = pkgStatusFlow[p.status];
    if (!step) return;
    if (step.to !== "DRAFT") {
      const issues = validatePackage(p, qmap);
      if (issues.length) {
        return toast(`${p.code} belum valid: ${new Set(issues.map((i) => i.n)).size} nomor bermasalah. Perbaiki di Kelola Soal.`, "danger");
      }
    }
    if (step.to === "LOCKED") {
      const other = packages.find((x) => x.eventSubjectId === p.eventSubjectId && x.status === "LOCKED");
      if (other) return toast(`Event-mapel ini sudah memakai paket terkunci ${other.code}.`, "warning");
      return setConfirm({ kind: "lock", id: p.id });
    }
    setPackages((l) => l.map((x) => (x.id === p.id ? { ...x, status: step.to, updatedAt: nowIso(), updatedBy: ACTOR } : x)));
    toast(`${p.code}: ${step.label.toLowerCase()} berhasil.`);
  };

  const onConfirm = (reason: string) => {
    if (!confirm) return;
    const { kind, id } = confirm;
    if (kind === "approve") return approveReview(id);
    if (kind === "archive") return archiveDrafts(id);
    const p = packages.find((x) => x.id === id)!;
    if (kind === "lock") {
      setPackages((l) =>
        l.map((x) => (x.id === id ? { ...x, status: "LOCKED", lockedAt: nowIso(), lockedBy: ACTOR, updatedAt: nowIso(), updatedBy: ACTOR } : x)),
      );
      toast(`${p.code} dikunci — soal di dalamnya tidak dapat diubah lagi.`);
    } else {
      setPackages((l) =>
        l.map((x) => (x.id === id ? { ...x, status: "APPROVED", lockedAt: undefined, lockedBy: undefined, updatedAt: nowIso(), updatedBy: ACTOR } : x)),
      );
      toast(`Kunci ${p.code} dibuka. Alasan tercatat: "${reason}".`, "warning");
    }
  };

  /* ---------- Kolom ---------- */

  const bankCols: Column<BankSummary>[] = [
    {
      key: "subject",
      header: "Mapel",
      sortable: true,
      value: (b) => `${b.subject} ${b.level}`,
      render: (b) => (
        <span className="flex flex-col">
          <span className="font-medium">{b.subject}</span>
          <span className="text-xs text-ink-muted">{b.level}</span>
        </span>
      ),
    },
    ...DIFFICULTIES.map(
      (d): Column<BankSummary> => ({
        key: d,
        header: difficultyLabel[d],
        sortable: true,
        align: "right",
        value: (b) => b.approved[d],
        render: (b) => (
          <span className={cx("tabular font-medium", b.approved[d] < NEED[d] ? "text-danger" : "text-ink")} title={`Butuh ${NEED[d]} per paket`}>
            {b.approved[d]}
          </span>
        ),
      }),
    ),
    {
      key: "ready",
      header: "Total READY",
      sortable: true,
      align: "right",
      value: totalReady,
      render: (b) => <span className="tabular font-semibold">{totalReady(b)}</span>,
    },
    {
      key: "pipeline",
      header: "Draf / tinjau",
      secondary: true,
      value: (b) => b.draft + b.review,
      render: (b) => (
        <span className="tabular text-ink-muted whitespace-nowrap">
          {b.draft} / {b.review}
        </span>
      ),
    },
    {
      key: "readiness",
      header: "Kesiapan",
      sortable: true,
      value: packagesPossible,
      render: (b) => {
        const n = packagesPossible(b);
        if (totalReady(b) === 0) return <StatusPill status="INACTIVE" label="Belum ada soal" />;
        return n > 0 ? <StatusPill status="ACTIVE" label={`${n} paket`} /> : <StatusPill status="PENDING" label="Kurang soal" />;
      },
    },
    { key: "updatedAt", header: "Diperbarui", sortable: true, secondary: true, render: (b) => <span className="text-ink-muted whitespace-nowrap">{fmtDate(b.updatedAt)}</span> },
  ];

  const pkgCols: Column<ExamPackage>[] = [
    {
      key: "code",
      header: "Paket",
      sortable: true,
      render: (p) => (
        <span className="flex flex-col">
          <span className="flex items-center gap-1.5 font-medium whitespace-nowrap">
            {p.code}
            {p.status === "LOCKED" && <Icon name="lock" size={14} className="text-ink-muted" />}
          </span>
          <span className="text-xs text-ink-muted">
            {p.subject} · {p.level}
          </span>
        </span>
      ),
    },
    {
      key: "filled",
      header: "Terisi",
      sortable: true,
      value: (p) => filledCount(p.slots),
      render: (p) => {
        const n = filledCount(p.slots);
        return (
          <span className="flex min-w-[120px] flex-col gap-1">
            <span className="tabular text-xs">
              {n}/{QUESTION_COUNT}
            </span>
            <ProgressBar value={n} max={QUESTION_COUNT} label={`Terisi ${n} dari ${QUESTION_COUNT}`} barClassName={n === QUESTION_COUNT ? "bg-success" : "bg-warning"} />
          </span>
        );
      },
    },
    {
      key: "issues",
      header: "Validasi",
      value: (p) => validatePackage(p, qmap).length,
      render: (p) => {
        const n = new Set(validatePackage(p, qmap).map((i) => i.n)).size;
        return n ? (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-danger">
            <Icon name="warning" size={14} />
            {n} nomor bermasalah
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-success">
            <Icon name="check" size={14} />
            Valid
          </span>
        );
      },
    },
    { key: "status", header: "Status", sortable: true, render: (p) => <StatusPill status={p.status} /> },
    { key: "updatedAt", header: "Diperbarui", sortable: true, secondary: true, render: (p) => <span className="text-ink-muted whitespace-nowrap">{fmtDate(p.updatedAt, true)}</span> },
  ];

  const importCols: Column<ImportLog>[] = [
    { key: "id", header: "ID", sortable: true, render: (l) => <span className="font-medium">{l.id}</span> },
    { key: "file", header: "Berkas", render: (l) => <span className="break-all">{l.file}</span> },
    {
      key: "bankId",
      header: "Bank",
      value: (l) => `${bankById(l.bankId).subject} ${bankById(l.bankId).level}`,
      render: (l) => (
        <span className="whitespace-nowrap">
          {bankById(l.bankId).subject} · {levelShort[bankById(l.bankId).level]}
        </span>
      ),
    },
    {
      key: "ok",
      header: "Hasil",
      value: (l) => l.ok,
      render: (l) => (
        <span className="tabular whitespace-nowrap">
          <span className="font-medium text-success">{l.ok} berhasil</span>
          {l.errors.length > 0 && <span className="text-danger"> · {l.errors.length} galat</span>}
        </span>
      ),
    },
    { key: "by", header: "Oleh", secondary: true },
    { key: "at", header: "Waktu", sortable: true, secondary: true, render: (l) => <span className="text-ink-muted whitespace-nowrap">{fmtDate(l.at, true)}</span> },
  ];

  const report = reportId ? imports.find((l) => l.id === reportId) ?? null : null;

  return (
    <>
      <PageHeader title="Bank Soal" subtitle="Jelajahi soal per mapel-jenjang, impor soal baru, dan susun paket 30 nomor." showBack={false}>
        <AdminButton icon="download" onClick={() => openImport()}>
          Impor soal
        </AdminButton>
        <AdminButton variant="primary" icon="plus" onClick={() => setCreateOpen(true)}>
          Buat paket
        </AdminButton>
      </PageHeader>

      <section aria-label="Ringkasan bank soal" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <AdminStat label="Soal READY" value={sumReady.toLocaleString("id-ID")} hint={`${banks.length} bank mapel-jenjang`} icon="book" tone="green" />
        <AdminStat label="Menunggu tinjauan" value={sumReview} hint={`${sumDraft} masih draf`} icon="clock" tone="amber" />
        <AdminStat label="Paket terkunci" value={`${lockedPkgs}/${packages.length}`} hint="Siap dipakai ujian" icon="lock" tone="navy" />
        <AdminStat label="Bank kosong" value={emptyBanks} hint="Belum ada soal READY" icon="warning" tone={emptyBanks ? "red" : "blue"} />
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented
          id="bank-view"
          label="Tampilan"
          value={view}
          onChange={setView}
          options={[
            { value: "bank", label: "Bank per mapel", count: banks.length },
            { value: "paket", label: "Paket soal", count: packages.length },
            { value: "impor", label: "Riwayat impor", count: imports.length },
          ]}
        />
        <Link
          href="/admin/soal"
          className="inline-flex min-h-11 items-center gap-2 rounded-full border border-line bg-surface px-4 text-sm font-medium hover:bg-canvas"
        >
          <Icon name="edit" size={18} />
          Kelola soal
        </Link>
      </div>

      {view === "bank" && (
        <>
          <Segmented
            id="bank-level"
            label="Jenjang"
            value={levelTab}
            onChange={setLevelTab}
            options={[
              { value: "ALL" as LevelTab, label: "Semua", count: banks.length },
              ...LEVELS.map((l) => ({ value: l as LevelTab, label: l, count: banks.filter((b) => b.level === l).length })),
            ]}
          />
          <DataTable
            rows={visibleBanks}
            columns={bankCols}
            getKey={(b) => b.id}
            searchText={(b) => `${b.subject} ${b.level}`}
            searchPlaceholder="Cari mapel…"
            filters={[
              {
                key: "ready",
                label: "Kesiapan",
                options: [
                  { value: "ok", label: "Cukup untuk paket" },
                  { value: "short", label: "Kurang soal" },
                  { value: "empty", label: "Belum ada soal" },
                ],
                get: (b) => (totalReady(b) === 0 ? "empty" : packagesPossible(b) > 0 ? "ok" : "short"),
              },
            ]}
            exportName="bank-soal"
            emptyText="Belum ada soal untuk mapel ini"
            onRowClick={(b) => setDetailId(b.id)}
            rowActions={(b) => (
              <>
                <RowAction icon="eye" label="Detail bank" onClick={() => setDetailId(b.id)} />
                <RowAction icon="edit" label="Buka di Kelola Soal" onClick={() => router.push(soalHref(b.level, b.subject))} />
                <RowAction icon="download" label="Impor ke bank ini" onClick={() => openImport(b.id)} />
              </>
            )}
          />
          <Note>
            Angka merah berarti jumlah soal READY di tingkat itu belum cukup untuk satu paket (butuh{" "}
            {SCORING_RULE.map((r) => `${r.count} ${difficultyLabel[r.difficulty].toLowerCase()}`).join(", ")}).
          </Note>
        </>
      )}

      {view === "paket" && (
        <DataTable
          rows={packages}
          columns={pkgCols}
          getKey={(p) => p.id}
          searchText={(p) => `${p.code} ${p.subject} ${p.level} ${p.updatedBy}`}
          searchPlaceholder="Cari kode paket atau mapel…"
          filters={[
            {
              key: "status",
              label: "Status",
              options: (["DRAFT", "REVIEW", "APPROVED", "LOCKED"] as PackageStatus[]).map((s) => ({
                value: s,
                label: { DRAFT: "Draf", REVIEW: "Ditinjau", APPROVED: "Disetujui", LOCKED: "Terkunci" }[s],
              })),
              get: (p) => p.status,
            },
            { key: "level", label: "Jenjang", options: LEVELS.map((l) => ({ value: l, label: l })), get: (p) => p.level },
          ]}
          exportName="paket-soal"
          emptyText="Belum ada paket soal"
          onRowClick={(p) => setPkgId(p.id)}
          toolbar={
            <AdminButton icon="plus" onClick={() => setCreateOpen(true)}>
              Paket baru
            </AdminButton>
          }
          rowActions={(p) => (
            <>
              <RowAction icon="eye" label="Detail paket" onClick={() => setPkgId(p.id)} />
              <RowAction icon="edit" label="Susun di Kelola Soal" onClick={() => router.push(`/admin/soal?tab=paket&paket=${p.id}`)} />
              {pkgStatusFlow[p.status] && (
                <RowAction
                  icon={p.status === "APPROVED" ? "lock" : p.status === "REVIEW" ? "check" : "send"}
                  label={pkgStatusFlow[p.status]!.label}
                  onClick={() => advancePkg(p)}
                />
              )}
              {p.status === "LOCKED" && (
                <RowAction
                  icon="refresh"
                  label="Buka kunci (Super Admin)"
                  onClick={() => (isSuper ? setConfirm({ kind: "unlock", id: p.id }) : toast("Hanya Super Admin yang dapat membuka kunci paket.", "warning"))}
                />
              )}
            </>
          )}
        />
      )}

      {view === "impor" && (
        <DataTable
          rows={imports}
          columns={importCols}
          getKey={(l) => l.id}
          searchText={(l) => `${l.id} ${l.file} ${l.by}`}
          searchPlaceholder="Cari berkas impor…"
          exportName="riwayat-impor-soal"
          emptyText="Belum ada impor"
          onRowClick={(l) => setReportId(l.id)}
          toolbar={
            <AdminButton icon="download" onClick={() => openImport()}>
              Impor baru
            </AdminButton>
          }
          rowActions={(l) => (
            <>
              <RowAction icon="eye" label="Laporan impor" onClick={() => setReportId(l.id)} />
              {l.errors.length > 0 && <RowAction icon="download" label="Unduh laporan galat" onClick={() => downloadReport(l)} />}
            </>
          )}
        />
      )}

      {/* Detail bank */}
      <SidePanel
        open={!!detail}
        onClose={() => setDetailId(null)}
        title={detail ? `${detail.subject} · ${detail.level}` : ""}
        subtitle={detail ? `Diperbarui ${fmtDate(detail.updatedAt, true)} WIB` : undefined}
        footer={
          detail && (
            <>
              <AdminButton icon="download" onClick={() => openImport(detail.id)}>
                Impor
              </AdminButton>
              <Link
                href={soalHref(detail.level, detail.subject)}
                className="inline-flex min-h-11 items-center gap-2 rounded-full bg-brand-navy px-4 text-sm font-medium text-white hover:bg-[#1b1e33]"
              >
                <Icon name="edit" size={18} />
                Buka di Kelola Soal
              </Link>
            </>
          )
        }
      >
        {detail &&
          (totalReady(detail) === 0 && detail.draft === 0 && detail.review === 0 ? (
            <EmptyState icon="layers" title="Belum ada soal untuk mapel ini" text="Buat soal baru di Kelola Soal atau impor dari berkas template.">
              <AdminButton icon="download" onClick={() => openImport(detail.id)}>
                Impor soal
              </AdminButton>
              <AdminButton variant="primary" icon="plus" onClick={() => router.push(soalHref(detail.level, detail.subject))}>
                Buat soal
              </AdminButton>
            </EmptyState>
          ) : (
            <div className="flex flex-col gap-5">
              <div>
                <h3 className="mb-3 text-sm font-semibold tracking-tight">Soal READY per tingkat kesulitan</h3>
                <MiniBars
                  items={DIFFICULTIES.map((d) => ({
                    label: difficultyLabel[d],
                    value: detail.approved[d],
                    className: diffBar[d],
                    hint: `/ butuh ${NEED[d]} per paket`,
                  }))}
                />
              </div>
              <div className="grid grid-cols-3 gap-2 text-center">
                {[
                  ["Draf", detail.draft],
                  ["Ditinjau", detail.review],
                  ["Diarsipkan", detail.archived],
                ].map(([l, v]) => (
                  <div key={l} className="rounded-2xl bg-canvas p-3">
                    <div className="tabular text-xl font-semibold tracking-tight">{v}</div>
                    <div className="text-xs text-ink-muted">{l}</div>
                  </div>
                ))}
              </div>
              <Note tone={packagesPossible(detail) > 0 ? "info" : "warning"}>
                {packagesPossible(detail) > 0
                  ? `Cukup untuk menyusun ${packagesPossible(detail)} paket penuh tanpa soal berulang.`
                  : "Soal READY belum cukup untuk satu paket. Setujui soal yang ditinjau atau tambah soal baru."}
              </Note>
              <div className="flex flex-wrap gap-2">
                <AdminButton icon="check" onClick={() => setConfirm({ kind: "approve", id: detail.id })}>
                  Tandai READY ({detail.review})
                </AdminButton>
                <AdminButton icon="trash" onClick={() => setConfirm({ kind: "archive", id: detail.id })}>
                  Arsipkan draf ({detail.draft})
                </AdminButton>
              </div>
              <div>
                <h3 className="mb-2 text-sm font-semibold tracking-tight">Paket dari bank ini</h3>
                {packages.filter((p) => p.level === detail.level && p.subject === detail.subject).length === 0 ? (
                  <p className="text-sm text-ink-muted">Belum ada paket.</p>
                ) : (
                  <ul className="flex flex-col gap-2">
                    {packages
                      .filter((p) => p.level === detail.level && p.subject === detail.subject)
                      .map((p) => (
                        <li key={p.id}>
                          <button
                            type="button"
                            onClick={() => {
                              setDetailId(null);
                              setPkgId(p.id);
                            }}
                            className="flex min-h-12 w-full items-center justify-between gap-3 rounded-2xl border border-line-soft px-4 py-2 text-left text-sm hover:bg-canvas"
                          >
                            <span className="font-medium">{p.code}</span>
                            <StatusPill status={p.status} />
                          </button>
                        </li>
                      ))}
                  </ul>
                )}
              </div>
            </div>
          ))}
      </SidePanel>

      {/* Detail paket */}
      <SidePanel
        open={!!pkg}
        onClose={() => setPkgId(null)}
        wide
        title={pkg?.code ?? ""}
        subtitle={pkg ? `${pkg.subject} · ${pkg.level} — diperbarui ${pkg.updatedBy}` : undefined}
        footer={
          pkg && (
            <>
              {pkgStatusFlow[pkg.status] && (
                <AdminButton icon="check" onClick={() => advancePkg(pkg)}>
                  {pkgStatusFlow[pkg.status]!.label}
                </AdminButton>
              )}
              <Link
                href={`/admin/soal?tab=paket&paket=${pkg.id}`}
                className="inline-flex min-h-11 items-center gap-2 rounded-full bg-brand-navy px-4 text-sm font-medium text-white hover:bg-[#1b1e33]"
              >
                <Icon name="edit" size={18} />
                Susun di Kelola Soal
              </Link>
            </>
          )
        }
      >
        {pkg && <PackageGrid slots={pkg.slots} qmap={qmap} issues={validatePackage(pkg, qmap)} status={pkg.status} lockedBy={pkg.lockedBy} lockedAt={pkg.lockedAt} />}
      </SidePanel>

      {/* Buat paket */}
      <SidePanel
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        wide
        title="Buat paket soal"
        subtitle="30 nomor disusun otomatis dari soal READY sesuai komposisi kesulitan."
        footer={
          <>
            <AdminButton onClick={() => setCreateOpen(false)}>Batal</AdminButton>
            <AdminButton variant="primary" icon="plus" onClick={createPackage}>
              Simpan sebagai draf
            </AdminButton>
          </>
        }
      >
        <div className="flex flex-col gap-5">
          <Field label="Event-mapel">
            {(id) => (
              <SelectInput
                id={id}
                value={newEs}
                onChange={(e) => {
                  setNewEs(e.target.value);
                  setVariant(0);
                }}
                options={EVENT_SUBJECTS.map((e) => ({ value: e.id, label: `${e.code} — ${eventSubjectLabel(e)}` }))}
              />
            )}
          </Field>
          <div className="overflow-hidden rounded-2xl border border-line-soft">
            <table className="w-full text-sm">
              <thead className="bg-canvas text-left text-xs text-ink-muted">
                <tr>
                  <th className="px-3 py-2 font-medium">Tingkat</th>
                  <th className="px-3 py-2 font-medium">Nomor</th>
                  <th className="px-3 py-2 text-right font-medium">Butuh</th>
                  <th className="px-3 py-2 text-right font-medium">Terisi</th>
                </tr>
              </thead>
              <tbody>
                {SCORING_RULE.map((r) => {
                  const got = draftSlots.slice(r.from - 1, r.to).filter(Boolean).length;
                  return (
                    <tr key={r.difficulty} className="border-t border-line-soft">
                      <td className="px-3 py-2">
                        <DifficultyBadge d={r.difficulty} showPoints />
                      </td>
                      <td className="tabular px-3 py-2 text-ink-muted">
                        {r.from}–{r.to}
                      </td>
                      <td className="tabular px-3 py-2 text-right">{r.count}</td>
                      <td className={cx("tabular px-3 py-2 text-right font-semibold", got < r.count ? "text-danger" : "text-success")}>{got}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="flex min-h-11 items-center gap-3 text-sm">
              <Toggle checked={strict} onChange={setStrict} label="Wajib lengkap" />
              Wajib lengkap 30 nomor
            </label>
            <AdminButton
              icon="refresh"
              onClick={() => {
                setVariant((v) => v + 1);
                toast("Variasi komposisi baru disusun.", "info");
              }}
            >
              Acak variasi
            </AdminButton>
          </div>
          <PackageGrid slots={draftSlots} qmap={qmap} issues={draftIssues} />
        </div>
      </SidePanel>

      {/* Impor */}
      <SidePanel
        open={importOpen}
        onClose={() => setImportOpen(false)}
        title="Impor soal"
        subtitle="Unggah CSV/XLSX sesuai template. Soal masuk sebagai draf."
        footer={
          <>
            <AdminButton onClick={() => setImportOpen(false)}>Tutup</AdminButton>
            <AdminButton variant="primary" icon="send" disabled={impPct !== null} onClick={runImport}>
              {impPct !== null ? "Mengimpor…" : "Mulai impor"}
            </AdminButton>
          </>
        }
      >
        <div className="flex flex-col gap-5">
          <Field label="Bank tujuan">
            {(id) => (
              <SelectInput
                id={id}
                value={impBank}
                onChange={(e) => setImpBank(e.target.value)}
                options={LEVELS.flatMap((l) =>
                  SUBJECTS_BY_LEVEL[l].map((s) => {
                    const b = banks.find((x) => x.level === l && x.subject === s)!;
                    return { value: b.id, label: `${s} · ${l}` };
                  }),
                )}
              />
            )}
          </Field>
          <AdminButton
            icon="download"
            onClick={() => {
              downloadText("template-impor-soal.csv", IMPORT_TEMPLATE_CSV);
              toast("Template impor diunduh.", "info");
            }}
          >
            Unduh template CSV
          </AdminButton>
          <label className="flex cursor-pointer flex-col items-center gap-2 rounded-[24px] border-2 border-dashed border-line bg-canvas/60 px-4 py-8 text-center hover:border-brand-blue">
            <Icon name="layers" size={24} className="text-ink-muted" />
            <span className="text-sm font-medium">{impFile ?? "Pilih berkas CSV/XLSX"}</span>
            <span className="text-xs text-ink-muted">Maks. 500 baris per berkas</span>
            <input
              type="file"
              accept=".csv,.xlsx"
              className="sr-only"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) {
                  setImpFile(f.name);
                  setImpResult(null);
                  toast(`Berkas ${f.name} dipilih.`, "info");
                }
              }}
            />
          </label>
          <AdminButton
            variant="ghost"
            onClick={() => {
              setImpFile("contoh-soal-olimpiade.csv");
              setImpResult(null);
              toast("Berkas contoh dipilih.", "info");
            }}
          >
            Gunakan berkas contoh
          </AdminButton>
          {impPct !== null && (
            <div className="flex flex-col gap-2">
              <div className="flex justify-between text-sm">
                <span>Memvalidasi & mengimpor…</span>
                <span className="tabular">{impPct}%</span>
              </div>
              <ProgressBar value={impPct} label="Progres impor" />
            </div>
          )}
          {impResult && <ImportReport log={impResult} onDownload={() => downloadReport(impResult)} />}
        </div>
      </SidePanel>

      {/* Laporan impor */}
      <SidePanel open={!!report} onClose={() => setReportId(null)} title={report ? `Laporan ${report.id}` : ""} subtitle={report?.file}>
        {report && <ImportReport log={report} onDownload={() => downloadReport(report)} />}
      </SidePanel>

      <ConfirmDialog
        open={!!confirm}
        onClose={() => setConfirm(null)}
        title={
          confirm?.kind === "approve"
            ? "Tandai soal ditinjau sebagai READY?"
            : confirm?.kind === "archive"
              ? "Arsipkan semua draf?"
              : confirm?.kind === "lock"
                ? "Kunci paket soal?"
                : "Buka kunci paket?"
        }
        text={
          confirm?.kind === "lock"
            ? "Setelah dikunci, isi paket tidak dapat diubah dan soal di dalamnya terlindungi dari penyuntingan."
            : confirm?.kind === "unlock"
              ? "Membuka kunci paket yang sudah dipakai berisiko pada integritas ujian. Aksi ini diaudit."
              : confirm?.kind === "archive"
                ? "Draf yang diarsipkan tidak muncul di penyusun paket, tetapi dapat dipulihkan dari Kelola Soal."
                : "Soal READY dapat langsung dipakai pada paket."
        }
        danger={confirm?.kind === "unlock" || confirm?.kind === "archive"}
        requireReason={confirm?.kind === "unlock"}
        confirmLabel={confirm?.kind === "lock" ? "Kunci" : confirm?.kind === "unlock" ? "Buka kunci" : "Ya, lanjutkan"}
        onConfirm={onConfirm}
      />

      <p className="text-xs text-ink-muted">Data contoh — perubahan hanya tersimpan di peramban ini.</p>
    </>
  );
}

function ImportReport({ log, onDownload }: { log: ImportLog; onDownload: () => void }) {
  return (
    <Card className="flex flex-col gap-3 !p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-semibold tracking-tight">Hasil impor {log.id}</span>
        <StatusPill status={log.errors.length ? "PENDING" : "DONE"} label={log.errors.length ? "Sebagian gagal" : "Berhasil"} />
      </div>
      <div className="grid grid-cols-3 gap-2 text-center">
        {[
          ["Baris", log.total],
          ["Berhasil", log.ok],
          ["Galat", log.errors.length],
        ].map(([l, v]) => (
          <div key={l} className="rounded-2xl bg-canvas p-3">
            <div className="tabular text-lg font-semibold">{v}</div>
            <div className="text-xs text-ink-muted">{l}</div>
          </div>
        ))}
      </div>
      {log.errors.length > 0 ? (
        <>
          <ul className="flex flex-col gap-1.5 text-sm">
            {log.errors.map((e) => (
              <li key={`${e.row}-${e.msg}`} className="flex gap-2 rounded-xl bg-danger-soft px-3 py-2 text-danger">
                <span className="tabular font-semibold whitespace-nowrap">Baris {e.row}</span>
                <span>{e.msg}</span>
              </li>
            ))}
          </ul>
          <AdminButton icon="download" onClick={onDownload}>
            Unduh laporan galat
          </AdminButton>
        </>
      ) : (
        <p className="text-sm text-ink-muted">Semua baris valid dan masuk sebagai draf.</p>
      )}
    </Card>
  );
}

function PackageGrid({
  slots,
  qmap,
  issues,
  status,
  lockedAt,
  lockedBy,
}: {
  slots: (string | null)[];
  qmap: Map<string, (typeof QUESTIONS)[number]>;
  issues: { n: number; msg: string }[];
  status?: PackageStatus;
  lockedAt?: string;
  lockedBy?: string;
}) {
  const bad = new Set(issues.map((i) => i.n));
  return (
    <div className="flex flex-col gap-4">
      {status && (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <StatusPill status={status} />
          <span className="text-ink-muted">
            {filledCount(slots)}/{QUESTION_COUNT} nomor terisi
          </span>
          {lockedAt && (
            <span className="text-ink-muted">
              · dikunci {fmtDate(lockedAt, true)} oleh {lockedBy}
            </span>
          )}
        </div>
      )}
      <ol className="grid grid-cols-5 gap-2 sm:grid-cols-6 md:grid-cols-10" aria-label="Komposisi 30 nomor">
        {slots.map((id, i) => {
          const n = i + 1;
          const d = difficultyForNumber(n);
          const q = id ? qmap.get(id) : null;
          return (
            <li
              key={n}
              title={q ? `${n}. ${q.code} — ${q.stem}` : `${n}. Kosong`}
              className={cx(
                "flex aspect-square flex-col items-center justify-center rounded-xl border text-xs",
                !id ? "border-dashed border-line text-ink-muted" : bad.has(n) ? "border-danger bg-danger-soft text-danger" : "border-transparent bg-canvas",
              )}
            >
              <span className="tabular font-semibold">{n}</span>
              <span className={cx("mt-1 h-1 w-5 rounded-full", diffBar[d])} />
            </li>
          );
        })}
      </ol>
      <div className="flex flex-wrap gap-3 text-xs text-ink-muted">
        {DIFFICULTIES.map((d) => (
          <span key={d} className="inline-flex items-center gap-1.5">
            <span className={cx("h-1.5 w-4 rounded-full", diffBar[d])} />
            {difficultyLabel[d]}
          </span>
        ))}
      </div>
      {issues.length > 0 ? (
        <Note tone="warning">
          <span className="font-medium">{bad.size} nomor bermasalah:</span>{" "}
          {issues
            .slice(0, 6)
            .map((i) => `No. ${i.n} — ${i.msg}`)
            .join("; ")}
          {issues.length > 6 && `; dan ${issues.length - 6} lainnya`}.
        </Note>
      ) : (
        <Note>Semua 30 nomor terisi soal READY sesuai rentang kesulitan.</Note>
      )}
    </div>
  );
}
