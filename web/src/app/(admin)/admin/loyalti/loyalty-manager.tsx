"use client";

import { useMemo, useState } from "react";
import { motion } from "motion/react";
import { PageHeader } from "@/components/layout/page-header";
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
  TextArea,
  TextInput,
  Toggle,
  fmtDate,
  useToast,
  type Column,
} from "@/components/admin/kit";
import { Card, Note, cx } from "@/components/ui/primitives";
import { Icon } from "@/components/ui/icon";
import {
  MAX_ABS_DELTA,
  loyaltyParticipants,
  loyaltyRules,
  loyaltyTransactions,
  sourceLabel,
  type Jenjang,
  type LoyaltyParticipant,
  type LoyaltyRule,
  type LoyaltySource,
  type LoyaltyTransaction,
} from "@/lib/sample/admin-data/loyalti";

type Tab = "board" | "ledger" | "rules";
type BoardRow = LoyaltyParticipant & { rank: number; points: number; txCount: number; lastAt: string };

const jenjangOptions: Jenjang[] = ["SD/MI", "SMP/MTs", "SMA/SMK", "Perguruan Tinggi"];
const fmtPts = (n: number) => n.toLocaleString("id-ID");
const signed = (n: number) => (n > 0 ? `+${fmtPts(n)}` : fmtPts(n));

/** Nama tersamarkan sebagian untuk publikasi (RECOMMENDED). */
function maskName(name: string) {
  const [first, ...rest] = name.split(" ");
  return [first, ...rest.map((w) => `${w[0]}.`)].join(" ");
}

function downloadCsv(filename: string, rows: (string | number)[][]) {
  const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  const blob = new Blob(["﻿" + rows.map((r) => r.map(esc).join(",")).join("\n")], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}

export function LoyaltyManager() {
  const toast = useToast();
  const [tx, setTx] = useState<LoyaltyTransaction[]>(loyaltyTransactions);
  const [rules, setRules] = useState<LoyaltyRule[]>(loyaltyRules);
  const [tab, setTab] = useState<Tab>("board");
  const [detail, setDetail] = useState<BoardRow | null>(null);
  const [adjust, setAdjust] = useState<{ participantId: string; delta: string; reason: string; touched: boolean } | null>(null);
  const [reverse, setReverse] = useState<LoyaltyTransaction | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const [exp, setExp] = useState<{ top: string; jenjang: string; mask: boolean }>({ top: "10", jenjang: "ALL", mask: true });

  const byId = useMemo(() => new Map(loyaltyParticipants.map((p) => [p.id, p])), []);

  const board = useMemo<BoardRow[]>(() => {
    const agg = new Map<string, { points: number; txCount: number; lastAt: string }>();
    for (const t of tx) {
      const a = agg.get(t.participantId) ?? { points: 0, txCount: 0, lastAt: t.at };
      a.points += t.delta;
      a.txCount += 1;
      if (t.at > a.lastAt) a.lastAt = t.at;
      agg.set(t.participantId, a);
    }
    return loyaltyParticipants
      .map((p) => ({ ...p, ...(agg.get(p.id) ?? { points: 0, txCount: 0, lastAt: "" }), rank: 0 }))
      .sort((a, b) => b.points - a.points || a.name.localeCompare(b.name, "id"))
      .map((r, i) => ({ ...r, rank: i + 1 }));
  }, [tx]);

  const balanceOf = (id: string) => board.find((b) => b.id === id)?.points ?? 0;
  const totalPoints = board.reduce((s, b) => s + b.points, 0);
  const manualCount = tx.filter((t) => t.source === "MANUAL_ADJUSTMENT").length;
  const withPoints = board.filter((b) => b.points > 0).length;

  /* ---------- aksi ---------- */
  const addTx = (t: Omit<LoyaltyTransaction, "id" | "at" | "actor">) => {
    setTx((l) => [{ ...t, id: `ltx-new-${l.length + 1}`, at: new Date().toISOString(), actor: "Anda" }, ...l]);
  };

  const adjustDelta = adjust ? Number(adjust.delta) : 0;
  const adjustErrors = adjust
    ? {
        participant: adjust.participantId ? "" : "Pilih peserta",
        delta:
          !adjust.delta || !Number.isInteger(adjustDelta) || adjustDelta === 0
            ? "Delta wajib bilangan bulat ≠ 0"
            : Math.abs(adjustDelta) > MAX_ABS_DELTA
              ? `Maksimal ±${fmtPts(MAX_ABS_DELTA)} poin per transaksi`
              : "",
        reason: adjust.reason.trim().length < 10 ? "Alasan wajib, minimal 10 karakter" : "",
      }
    : null;

  const submitAdjust = () => {
    if (!adjust || !adjustErrors) return;
    if (Object.values(adjustErrors).some(Boolean)) {
      setAdjust({ ...adjust, touched: true });
      toast("Penyesuaian ditolak: lengkapi peserta, delta, dan alasan", "danger");
      return;
    }
    const p = byId.get(adjust.participantId)!;
    addTx({
      participantId: p.id,
      source: "MANUAL_ADJUSTMENT",
      delta: adjustDelta,
      reference: `ADJ-${String(manualCount + 1).padStart(4, "0")}`,
      reason: adjust.reason.trim(),
    });
    toast(`${signed(adjustDelta)} poin untuk ${p.name} tercatat di ledger & audit log`, "success");
    setAdjust(null);
  };

  const openAdjust = (participantId = "") => setAdjust({ participantId, delta: "", reason: "", touched: false });

  /* ---------- ekspor ---------- */
  const exportRows = board
    .filter((b) => exp.jenjang === "ALL" || b.jenjang === exp.jenjang)
    .slice(0, Number(exp.top));
  const caption = [
    `🏆 Leaderboard Poin Loyalti Aksara Champion${exp.jenjang === "ALL" ? "" : ` — ${exp.jenjang}`}`,
    "",
    ...exportRows.map((r, i) => `${i + 1}. ${exp.mask ? maskName(r.name) : r.name} (${r.school}) — ${fmtPts(r.points)} poin`),
    "",
    "Selamat! Pemenang akan dihubungi panitia via WhatsApp. #AksaraChampion",
  ].join("\n");

  const copyText = (text: string, ok: string) => {
    if (navigator.clipboard) navigator.clipboard.writeText(text).then(() => toast(ok, "success"), () => toast("Gagal menyalin ke papan klip", "danger"));
    else toast("Papan klip tidak tersedia di peramban ini", "warning");
  };

  /* ---------- kolom ---------- */
  const boardCols: Column<BoardRow>[] = [
    {
      key: "rank",
      header: "#",
      sortable: true,
      value: (r) => r.rank,
      render: (r) => (
        <span
          className={cx(
            "tabular inline-flex size-8 items-center justify-center rounded-full text-sm font-semibold",
            r.rank === 1 ? "bg-brand-lime text-brand-navy" : r.rank <= 3 ? "bg-brand-navy text-white" : "bg-canvas text-ink-muted",
          )}
        >
          {r.rank}
        </span>
      ),
    },
    {
      key: "name",
      header: "Peserta",
      sortable: true,
      value: (r) => r.name,
      render: (r) => (
        <span className="flex flex-col">
          <span className="font-medium">{r.name}</span>
          <span className="text-xs text-ink-muted">{r.school} · {r.city}</span>
        </span>
      ),
    },
    { key: "jenjang", header: "Jenjang", value: (r) => r.jenjang, secondary: true },
    { key: "tx", header: "Transaksi", align: "right", sortable: true, secondary: true, value: (r) => r.txCount },
    { key: "points", header: "Poin", align: "right", sortable: true, value: (r) => r.points, render: (r) => <span className="tabular font-semibold">{fmtPts(r.points)}</span> },
  ];

  const ledgerCols: Column<LoyaltyTransaction>[] = [
    { key: "at", header: "Waktu", sortable: true, value: (t) => t.at, render: (t) => <span className="text-ink-muted">{fmtDate(t.at, true)}</span> },
    { key: "who", header: "Peserta", sortable: true, value: (t) => byId.get(t.participantId)?.name ?? t.participantId, render: (t) => <span className="font-medium">{byId.get(t.participantId)?.name}</span> },
    {
      key: "source",
      header: "Sumber",
      value: (t) => sourceLabel[t.source],
      render: (t) => (
        <span className={cx("rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap", t.source === "MANUAL_ADJUSTMENT" ? "bg-warning-soft text-warning" : "bg-canvas text-ink-muted")}>
          {sourceLabel[t.source]}
        </span>
      ),
    },
    {
      key: "delta",
      header: "Delta",
      align: "right",
      sortable: true,
      value: (t) => t.delta,
      render: (t) => <span className={cx("tabular font-semibold", t.delta < 0 ? "text-danger" : "text-success")}>{signed(t.delta)}</span>,
    },
    { key: "ref", header: "Referensi", secondary: true, value: (t) => t.reference, render: (t) => <span className="font-mono text-xs">{t.reference}</span> },
    { key: "reason", header: "Alasan", secondary: true, value: (t) => t.reason, render: (t) => <span className="line-clamp-2 max-w-xs text-ink-muted">{t.reason}</span> },
    { key: "actor", header: "Pencatat", secondary: true, value: (t) => t.actor },
  ];

  const top3 = board.slice(0, 3);
  const detailTx = detail ? tx.filter((t) => t.participantId === detail.id) : [];

  return (
    <>
      <PageHeader title="Poin Loyalti" subtitle="Leaderboard loyalti, ledger transaksi, penyesuaian manual, dan ekspor untuk pengumuman Instagram/WhatsApp." showBack={false}>
        <AdminButton variant="lime" icon="download" onClick={() => setExportOpen(true)}>
          Ekspor untuk Instagram
        </AdminButton>
        <AdminButton variant="primary" icon="plus" onClick={() => openAdjust()}>
          Penyesuaian poin
        </AdminButton>
      </PageHeader>

      <section aria-label="Ringkasan loyalti" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <AdminStat label="Live count peserta" value={fmtPts(withPoints)} hint={`dari ${fmtPts(board.length)} peserta di data demo`} icon="user" tone="blue" />
        <AdminStat label="Total poin beredar" value={fmtPts(totalPoints)} hint="Jumlah seluruh delta ledger" icon="star" tone="lime" />
        <AdminStat label="Transaksi ledger" value={fmtPts(tx.length)} hint="Immutable — koreksi via transaksi pembalik" icon="layers" tone="navy" />
        <AdminStat label="Penyesuaian manual" value={manualCount} hint="Wajib alasan, tercatat di audit log" icon="edit" tone="amber" />
      </section>

      <Note tone="warning">
        Aturan perolehan poin otomatis belum aktif sampai DEC-15 diputuskan; transaksi otomatis di data ini adalah simulasi. Leaderboard loyalti terpisah dari ranking nilai olimpiade.
      </Note>

      <Segmented
        id="loyalty-tab"
        label="Bagian poin loyalti"
        value={tab}
        onChange={setTab}
        options={[
          { value: "board", label: "Leaderboard", count: board.length },
          { value: "ledger", label: "Ledger", count: tx.length },
          { value: "rules", label: "Aturan poin" },
        ]}
      />

      {tab === "board" && (
        <>
          <section aria-label="Tiga besar" className="grid gap-4 md:grid-cols-3">
            {top3.map((r, i) => (
              <motion.button
                type="button"
                key={r.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                onClick={() => setDetail(r)}
                className={cx(
                  "flex items-center gap-4 rounded-[28px] p-5 text-left transition hover:-translate-y-0.5",
                  i === 0 ? "bg-brand-navy text-white" : "bg-surface shadow-[0_1px_2px_rgba(37,41,67,0.04),0_8px_24px_rgba(37,41,67,0.04)]",
                )}
              >
                <span className={cx("flex size-12 flex-none items-center justify-center rounded-2xl text-lg font-semibold", i === 0 ? "bg-brand-lime text-brand-navy" : "bg-brand-blue-soft text-brand-blue-deep")}>
                  {r.rank}
                </span>
                <span className="flex min-w-0 flex-col">
                  <span className="truncate font-semibold tracking-tight">{r.name}</span>
                  <span className={cx("truncate text-xs", i === 0 ? "text-white/70" : "text-ink-muted")}>{r.school}</span>
                  <span className="tabular mt-1 text-xl font-semibold tracking-tight">{fmtPts(r.points)} poin</span>
                </span>
              </motion.button>
            ))}
          </section>
          <DataTable
            rows={board}
            columns={boardCols}
            getKey={(r) => r.id}
            searchText={(r) => `${r.name} ${r.school} ${r.city} ${r.email}`}
            searchPlaceholder="Cari peserta, sekolah, kota…"
            filters={[{ key: "jenjang", label: "Jenjang", options: jenjangOptions.map((j) => ({ value: j, label: j })), get: (r) => r.jenjang }]}
            pageSize={15}
            emptyText="Belum ada transaksi poin"
            onRowClick={setDetail}
            rowActions={(r) => (
              <>
                <RowAction icon="eye" label={`Riwayat ${r.name}`} onClick={() => setDetail(r)} />
                <RowAction icon="edit" label={`Sesuaikan poin ${r.name}`} onClick={() => openAdjust(r.id)} />
              </>
            )}
            exportName="leaderboard-loyalti"
          />
        </>
      )}

      {tab === "ledger" && (
        <DataTable
          rows={tx}
          columns={ledgerCols}
          getKey={(t) => t.id}
          searchText={(t) => `${byId.get(t.participantId)?.name} ${t.reference} ${t.reason} ${t.actor}`}
          searchPlaceholder="Cari peserta, referensi, alasan…"
          filters={[
            { key: "src", label: "Sumber", options: (Object.keys(sourceLabel) as LoyaltySource[]).map((s) => ({ value: s, label: sourceLabel[s] })), get: (t) => t.source },
            { key: "sign", label: "Arah", options: [{ value: "plus", label: "Bertambah" }, { value: "minus", label: "Berkurang" }], get: (t) => (t.delta > 0 ? "plus" : "minus") },
          ]}
          pageSize={15}
          emptyText="Belum ada transaksi poin"
          rowActions={(t) => <RowAction icon="refresh" label="Koreksi dengan transaksi pembalik" onClick={() => setReverse(t)} />}
          exportName="ledger-poin-loyalti"
        />
      )}

      {tab === "rules" && (
        <Card className="flex flex-col gap-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex flex-col gap-0.5">
              <h2 className="text-lg font-semibold tracking-tight">Aturan perolehan poin</h2>
              <p className="text-sm text-ink-muted">Draf konfigurasi. Aktivasi menunggu keputusan DEC-15; sampai saat itu hanya penyesuaian manual yang berlaku.</p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-warning-soft px-3 py-1.5 text-xs font-medium text-warning">
              <Icon name="lock" size={14} /> Non-aktif (DEC-15)
            </span>
          </div>
          <ul className="flex flex-col divide-y divide-line-soft">
            {rules.map((r) => (
              <li key={r.key} className="flex flex-wrap items-center gap-4 py-4">
                <span className="flex min-w-[200px] flex-1 flex-col">
                  <span className="font-medium">{r.label}</span>
                  <span className="text-xs text-ink-muted">{r.note}</span>
                </span>
                <label className="flex items-center gap-2 text-sm">
                  <span className="sr-only">Poin untuk {r.label}</span>
                  <TextInput
                    inputMode="numeric"
                    value={String(r.points)}
                    onChange={(e) => {
                      const v = Number(e.target.value.replace(/\D/g, "") || 0);
                      setRules((l) => l.map((x) => (x.key === r.key ? { ...x, points: v } : x)));
                    }}
                    className="w-28 text-right"
                  />
                  <span className="text-ink-muted">poin</span>
                </label>
                <Toggle
                  checked={r.enabled}
                  onChange={() => toast(`"${r.label}" belum dapat diaktifkan sebelum DEC-15 diputuskan`, "warning")}
                  label={`Aktifkan ${r.label}`}
                />
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap justify-end gap-2">
            <AdminButton
              onClick={() => {
                setRules(loyaltyRules);
                toast("Draf aturan dikembalikan ke nilai awal", "info");
              }}
            >
              Reset
            </AdminButton>
            <AdminButton variant="primary" icon="check" onClick={() => toast("Draf aturan poin disimpan (belum berlaku sampai DEC-15)", "success")}>
              Simpan draf aturan
            </AdminButton>
          </div>
        </Card>
      )}

      <p className="text-xs text-ink-muted">Data demo — saldo dihitung dari ledger di halaman ini (belum tersambung ke API-LOY).</p>

      {/* Detail peserta */}
      <SidePanel
        open={detail !== null}
        onClose={() => setDetail(null)}
        title={detail?.name ?? ""}
        subtitle={detail ? `${detail.school} · ${detail.jenjang}` : undefined}
        footer={
          detail && (
            <AdminButton
              variant="primary"
              icon="edit"
              onClick={() => {
                const id = detail.id;
                setDetail(null);
                openAdjust(id);
              }}
            >
              Sesuaikan poin
            </AdminButton>
          )
        }
      >
        {detail && (
          <div className="flex flex-col gap-5">
            <div className="grid grid-cols-3 gap-2">
              {[
                ["Peringkat", `#${board.find((b) => b.id === detail.id)?.rank ?? detail.rank}`],
                ["Saldo", fmtPts(balanceOf(detail.id))],
                ["Transaksi", String(detailTx.length)],
              ].map(([k, v]) => (
                <div key={k} className="flex flex-col gap-0.5 rounded-2xl bg-canvas p-3">
                  <span className="text-xs text-ink-muted">{k}</span>
                  <span className="tabular text-lg font-semibold tracking-tight">{v}</span>
                </div>
              ))}
            </div>
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
              <dt className="text-ink-muted">Email</dt>
              <dd className="break-all">{detail.email}</dd>
              <dt className="text-ink-muted">WhatsApp</dt>
              <dd className="tabular">{detail.phone}</dd>
              <dt className="text-ink-muted">Kota</dt>
              <dd>{detail.city}</dd>
            </dl>
            <div className="flex flex-col gap-2">
              <h3 className="text-sm font-semibold">Riwayat ledger</h3>
              {detailTx.length === 0 ? (
                <p className="text-sm text-ink-muted">Belum ada transaksi poin</p>
              ) : (
                <ol className="flex flex-col gap-2">
                  {detailTx.map((t) => (
                    <li key={t.id} className="flex items-start gap-3 rounded-2xl border border-line-soft p-3">
                      <span className={cx("tabular w-16 flex-none text-right font-semibold", t.delta < 0 ? "text-danger" : "text-success")}>{signed(t.delta)}</span>
                      <span className="flex min-w-0 flex-col">
                        <span className="text-sm font-medium">{sourceLabel[t.source]}</span>
                        <span className="text-xs text-ink-muted">{t.reason}</span>
                        <span className="text-xs text-ink-muted">{fmtDate(t.at, true)} · {t.actor} · {t.reference}</span>
                      </span>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </div>
        )}
      </SidePanel>

      {/* Penyesuaian manual */}
      <SidePanel
        open={adjust !== null}
        onClose={() => setAdjust(null)}
        title="Penyesuaian poin manual"
        subtitle="Transaksi baru ditambahkan ke ledger; transaksi lama tidak diubah."
        footer={
          <>
            <AdminButton onClick={() => setAdjust(null)}>Batal</AdminButton>
            <AdminButton variant="primary" icon="check" onClick={submitAdjust}>
              Catat penyesuaian
            </AdminButton>
          </>
        }
      >
        {adjust && adjustErrors && (
          <div className="flex flex-col gap-4">
            <Field label="Peserta" hint={adjust.touched && adjustErrors.participant ? <span className="text-danger">{adjustErrors.participant}</span> : undefined}>
              {(id) => (
                <SelectInput
                  id={id}
                  value={adjust.participantId}
                  onChange={(e) => setAdjust({ ...adjust, participantId: e.target.value })}
                  options={[{ value: "", label: "Pilih peserta…" }, ...[...loyaltyParticipants].sort((a, b) => a.name.localeCompare(b.name, "id")).map((p) => ({ value: p.id, label: `${p.name} — ${p.school}` }))]}
                />
              )}
            </Field>
            <Field
              label="Delta poin"
              hint={adjust.touched && adjustErrors.delta ? <span className="text-danger">{adjustErrors.delta}</span> : `Positif menambah, negatif mengurangi. Maks. ±${fmtPts(MAX_ABS_DELTA)}.`}
            >
              {(id) => (
                <div className="flex gap-2">
                  {[-100, 100, 250, 500].map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => setAdjust({ ...adjust, delta: String(q) })}
                      className="min-h-11 flex-none rounded-2xl bg-canvas px-3 text-sm font-medium hover:bg-line-soft"
                    >
                      {signed(q)}
                    </button>
                  ))}
                  <TextInput id={id} inputMode="numeric" value={adjust.delta} onChange={(e) => setAdjust({ ...adjust, delta: e.target.value.replace(/[^\d-]/g, "") })} placeholder="mis. 150 atau -50" />
                </div>
              )}
            </Field>
            <Field label="Alasan (wajib, min. 10 karakter)" hint={adjust.touched && adjustErrors.reason ? <span className="text-danger">{adjustErrors.reason}</span> : "Tercatat di ledger dan audit log."}>
              {(id) => <TextArea id={id} value={adjust.reason} onChange={(e) => setAdjust({ ...adjust, reason: e.target.value })} placeholder="mis. Hadiah kuis Instagram edisi Desember" />}
            </Field>
            {adjust.participantId && (
              <div className="flex items-center justify-between rounded-2xl bg-canvas p-4 text-sm">
                <span className="text-ink-muted">Saldo setelah penyesuaian</span>
                <span className="tabular font-semibold">
                  {fmtPts(balanceOf(adjust.participantId))} → {fmtPts(balanceOf(adjust.participantId) + (Number.isFinite(adjustDelta) ? adjustDelta : 0))}
                </span>
              </div>
            )}
          </div>
        )}
      </SidePanel>

      {/* Ekspor */}
      <SidePanel
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        wide
        title="Ekspor leaderboard untuk pengumuman"
        subtitle="Untuk diumumkan manual di Instagram dan menghubungi pemenang via WhatsApp (FC-06)."
        footer={
          <>
            <AdminButton icon="chat" onClick={() => copyText(caption, "Caption Instagram disalin")}>
              Salin caption
            </AdminButton>
            <AdminButton
              icon="download"
              onClick={() => {
                downloadCsv("kontak-pemenang-loyalti.csv", [
                  ["Peringkat", "Nama", "Sekolah", "Jenjang", "Poin", "WhatsApp", "Email"],
                  ...exportRows.map((r, i) => [i + 1, r.name, r.school, r.jenjang, r.points, r.phone, r.email]),
                ]);
                toast(`${exportRows.length} kontak diekspor (CSV) untuk WhatsApp`, "success");
              }}
            >
              Unduh kontak WA (CSV)
            </AdminButton>
            <AdminButton
              variant="primary"
              icon="download"
              onClick={() => {
                downloadCsv("leaderboard-loyalti-instagram.csv", [
                  ["Peringkat", "Nama", "Sekolah", "Jenjang", "Poin"],
                  ...exportRows.map((r, i) => [i + 1, exp.mask ? maskName(r.name) : r.name, r.school, r.jenjang, r.points]),
                ]);
                toast("Leaderboard diekspor untuk Instagram", "success");
              }}
            >
              Unduh leaderboard
            </AdminButton>
          </>
        }
      >
        <div className="flex flex-col gap-5">
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Jumlah teratas">
              {(id) => (
                <SelectInput id={id} value={exp.top} onChange={(e) => setExp({ ...exp, top: e.target.value })} options={["3", "10", "20", "50"].map((v) => ({ value: v, label: `Top ${v}` }))} />
              )}
            </Field>
            <Field label="Jenjang">
              {(id) => (
                <SelectInput
                  id={id}
                  value={exp.jenjang}
                  onChange={(e) => setExp({ ...exp, jenjang: e.target.value })}
                  options={[{ value: "ALL", label: "Semua jenjang" }, ...jenjangOptions.map((j) => ({ value: j, label: j }))]}
                />
              )}
            </Field>
            <div className="flex flex-col gap-1.5">
              <span className="text-[13px] font-medium">Samarkan nama</span>
              <div className="flex h-12 items-center gap-3">
                <Toggle checked={exp.mask} onChange={(v) => setExp({ ...exp, mask: v })} label="Samarkan nama di ekspor Instagram" />
                <span className="text-sm text-ink-muted">{exp.mask ? "Raka P." : "Nama lengkap"}</span>
              </div>
            </div>
          </div>

          {/* Pratinjau kartu Instagram 1:1 */}
          <div className="mx-auto aspect-square w-full max-w-[420px] overflow-hidden rounded-[28px] bg-[linear-gradient(150deg,#252943_0%,#2f3fd9_100%)] p-6 text-white">
            <div className="flex h-full flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="text-xs tracking-[0.2em] text-white/70 uppercase">Aksara Champion</span>
                <Icon name="star" size={18} className="text-brand-lime" />
              </div>
              <h3 className="text-xl font-semibold tracking-tight">
                Leaderboard Poin Loyalti
                {exp.jenjang !== "ALL" && <span className="block text-sm font-medium text-brand-lime">{exp.jenjang}</span>}
              </h3>
              <ol className="flex min-h-0 flex-1 flex-col gap-1.5 overflow-hidden">
                {exportRows.slice(0, 8).map((r, i) => (
                  <li key={r.id} className={cx("flex items-center gap-2.5 rounded-xl px-3 py-1.5 text-sm", i === 0 ? "bg-brand-lime text-brand-navy" : "bg-white/10")}>
                    <span className="tabular w-5 font-semibold">{i + 1}</span>
                    <span className="min-w-0 flex-1 truncate">{exp.mask ? maskName(r.name) : r.name}</span>
                    <span className="tabular font-semibold">{fmtPts(r.points)}</span>
                  </li>
                ))}
              </ol>
              {exportRows.length > 8 && <span className="text-xs text-white/70">+{exportRows.length - 8} lainnya di berkas ekspor</span>}
            </div>
          </div>

          <Field label="Caption Instagram">
            {(id) => <TextArea id={id} readOnly value={caption} rows={8} />}
          </Field>
        </div>
      </SidePanel>

      <ConfirmDialog
        open={reverse !== null}
        onClose={() => setReverse(null)}
        title="Buat transaksi pembalik?"
        text={
          reverse
            ? `Transaksi ${reverse.reference} (${signed(reverse.delta)} poin, ${byId.get(reverse.participantId)?.name}) tidak diubah. Sistem menambah transaksi ${signed(-reverse.delta)} poin.`
            : undefined
        }
        confirmLabel="Catat koreksi"
        danger
        requireReason
        onConfirm={(reason) => {
          if (!reverse) return;
          addTx({
            participantId: reverse.participantId,
            source: "MANUAL_ADJUSTMENT",
            delta: -reverse.delta,
            reference: `REV-${reverse.reference}`,
            reason: `Koreksi ${reverse.reference}: ${reason}`,
          });
          toast(`Koreksi ${signed(-reverse.delta)} poin tercatat`, "warning");
        }}
      />
    </>
  );
}
