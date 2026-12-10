"use client";

import Link from "next/link";
import { useState } from "react";
import {
  AdminButton,
  AdminStat,
  ConfirmDialog,
  DataTable,
  Field,
  RowAction,
  Segmented,
  SidePanel,
  StatusPill,
  TextArea,
  TextInput,
  fmtDate,
  rupiah,
  useToast,
  type Column,
} from "@/components/admin/kit";
import { PageHeader } from "@/components/layout/page-header";
import { Icon } from "@/components/ui/icon";
import { Card, Note, cx } from "@/components/ui/primitives";
import {
  EVENT,
  NOW_ISO,
  levelLabel,
  participantById,
  payments as initialPayments,
  revenueSeries,
  type Payment,
  type VerifyMethod,
  type WebhookLog,
} from "@/lib/sample/admin-data/peserta";
import { ADMIN_ACTOR, Avatar, KV, Section, Timeline, downloadCsv, nowIso } from "../peserta/parts";

type Tab = "ALL" | "WAITING" | "PAID" | "ANOMALY" | "FAILED" | "CANCELLED";

const FINAL = ["PAID", "FAILED", "EXPIRED", "CANCELLED"];
const methodLabel: Record<VerifyMethod, string> = { WEBHOOK: "Webhook", INQUIRY: "Inquiry", MANUAL: "Manual", "-": "—" };
const anomalyLabel = { AMOUNT_MISMATCH: "Nominal tidak cocok", PAID_AFTER_EXPIRED: "Bayar setelah kedaluwarsa" };

const person = (x: Payment) => participantById(x.participantId)!;
const hasAnomaly = (x: Payment) => !!x.anomaly && !x.anomaly.resolved;
const today = NOW_ISO.slice(0, 10);
const period = (x: Payment) => {
  const d = x.createdAt.slice(0, 10);
  if (d === today) return "TODAY";
  return d.startsWith("2026-12") ? "DEC" : "NOV";
};

const inTab = (x: Payment, t: Tab) => {
  switch (t) {
    case "WAITING":
      return (x.status === "PENDING" || x.status === "PROCESSING") && !hasAnomaly(x);
    case "PAID":
      return x.status === "PAID";
    case "ANOMALY":
      return hasAnomaly(x);
    case "FAILED":
      return (x.status === "FAILED" || x.status === "EXPIRED") && !hasAnomaly(x);
    case "CANCELLED":
      return x.status === "CANCELLED";
    default:
      return true;
  }
};

/** Laporan rekonsiliasi per hari: transaksi sistem (PAID) vs dana yang dilaporkan provider. */
function reconcile(list: Payment[]) {
  const rows = new Map<string, { date: string; sysCount: number; sysAmount: number; provCount: number; provAmount: number }>();
  const row = (d: string) => {
    if (!rows.has(d)) rows.set(d, { date: d, sysCount: 0, sysAmount: 0, provCount: 0, provAmount: 0 });
    return rows.get(d)!;
  };
  list.forEach((x) => {
    if (x.status === "PAID" && x.paidAt) {
      const r = row(x.paidAt.slice(0, 10));
      r.sysCount += 1;
      r.sysAmount += x.amount;
      if (!x.anomaly) {
        r.provCount += 1;
        r.provAmount += x.amount;
      }
    }
    if (x.anomaly && x.receivedAmount) {
      const last = x.webhooks[x.webhooks.length - 1];
      const r = row((last?.at ?? x.createdAt).slice(0, 10));
      r.provCount += 1;
      r.provAmount += x.receivedAmount;
    }
  });
  return [...rows.values()].sort((a, b) => b.date.localeCompare(a.date));
}

type Confirm = { kind: "cancel" | "resolve"; id: string };

export function PembayaranClient() {
  const toast = useToast();
  const [list, setList] = useState<Payment[]>(initialPayments);
  const [tab, setTab] = useState<Tab>("ALL");
  const [openId, setOpenId] = useState<string | null>(null);
  const [verifyId, setVerifyId] = useState<string | null>(null);
  const [reconOpen, setReconOpen] = useState(false);
  const [confirm, setConfirm] = useState<Confirm | null>(null);
  const [form, setForm] = useState({ reference: "", evidence: "", note: "" });
  const [formError, setFormError] = useState<string | null>(null);

  const open = list.find((x) => x.id === openId) ?? null;
  const verifying = list.find((x) => x.id === verifyId) ?? null;
  const shown = list.filter((x) => inTab(x, tab)).sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const paid = list.filter((x) => x.status === "PAID");
  const revenue = paid.reduce((s, x) => s + x.amount, 0);
  const waiting = list.filter((x) => inTab(x, "WAITING"));
  const anomalies = list.filter(hasAnomaly);
  const series = revenueSeries(list);
  const maxDay = Math.max(1, ...series.map((d) => d.value));
  const todayRevenue = series[series.length - 1]?.value ?? 0;
  const recon = reconcile(list);
  const reconDiff = recon.reduce((s, r) => s + (r.provAmount - r.sysAmount), 0);

  const update = (id: string, fn: (x: Payment) => Payment) => setList((l) => l.map((x) => (x.id === id ? fn(x) : x)));

  const finalGuard = (x: Payment) => {
    if (FINAL.includes(x.status)) {
      toast(`Status ${x.reference} sudah final (${x.status}). Tindak lanjuti lewat catatan anomali.`, "danger");
      return true;
    }
    return false;
  };

  const startVerify = (x: Payment) => {
    if (finalGuard(x)) return;
    setForm({ reference: "", evidence: "", note: "" });
    setFormError(null);
    setOpenId(null);
    setVerifyId(x.id);
  };

  const inquiry = (x: Payment) => {
    const at = nowIso();
    const log = (result: string, ok = true): WebhookLog => ({
      id: `INQ-${x.id}-${x.webhooks.length + 1}`,
      at,
      event: "inquiry.status",
      signature: "VALID",
      httpStatus: ok ? 200 : 202,
      result,
      payload: JSON.stringify({ merchant_ref: x.reference, status: result.includes("SUCCESS") ? "SUCCESS" : "PENDING" }, null, 2),
    });
    if (x.status === "PROCESSING") {
      update(x.id, (p) => ({
        ...p,
        status: "PAID",
        method: "INQUIRY",
        paidAt: at,
        providerRef: `DANA${x.id.replace(/\D/g, "")}${at.slice(11, 16).replace(":", "")}`,
        webhooks: [...p.webhooks, log("Inquiry manual: SUCCESS, nominal cocok")],
        history: [...p.history, { at, status: "PAID", by: ADMIN_ACTOR, note: "Dikonfirmasi lewat inquiry ulang" }],
      }));
      toast(`${x.reference} lunas setelah inquiry — pendaftaran ${x.registrationId} aktif.`);
    } else if (x.status === "PENDING") {
      update(x.id, (p) => ({ ...p, webhooks: [...p.webhooks, log("Inquiry manual: PENDING (belum dibayar)", false)] }));
      toast(`Provider: ${x.reference} belum dibayar. Hasil inquiry tercatat di log.`, "info");
    } else {
      finalGuard(x);
    }
  };

  const submitVerify = () => {
    if (!verifying) return;
    const ref = form.reference.trim();
    if (!ref) return setFormError("Referensi transaksi wajib diisi.");
    const used = list.find((x) => x.providerRef === ref || x.manual?.reference === ref);
    if (used) return setFormError(`Referensi sudah dipakai di ${used.reference}.`);
    if (!form.evidence) return setFormError("Unggah bukti laporan merchant (PDF/JPG/PNG ≤ 5 MB).");
    if (form.note.trim().length < 10) return setFormError("Catatan minimal 10 karakter.");
    const at = nowIso();
    update(verifying.id, (p) => ({
      ...p,
      status: "PAID",
      method: "MANUAL",
      paidAt: at,
      providerRef: ref,
      anomaly: p.anomaly ? { ...p.anomaly, resolved: true } : undefined,
      manual: { reference: ref, evidence: form.evidence, note: form.note.trim(), by: ADMIN_ACTOR, at },
      history: [...p.history, { at, status: "PAID", by: ADMIN_ACTOR, note: `Verifikasi manual · ref ${ref}` }],
    }));
    toast(`${verifying.reference} diverifikasi manual. Pendaftaran ${verifying.registrationId} aktif & tercatat di audit log.`);
    setVerifyId(null);
    setOpenId(verifying.id);
  };

  const exportRecon = () => {
    downloadCsv(
      `rekonsiliasi-qris-${today}`,
      ["Tanggal", "Transaksi sistem", "Nominal sistem", "Transaksi provider", "Nominal provider", "Selisih"],
      recon.map((r) => [r.date, r.sysCount, r.sysAmount, r.provCount, r.provAmount, r.provAmount - r.sysAmount]),
    );
    toast(`Laporan rekonsiliasi ${recon.length} hari diekspor.`);
  };

  const columns: Column<Payment>[] = [
    {
      key: "reference",
      header: "Referensi",
      sortable: true,
      render: (x) => (
        <span className="flex flex-col">
          <span className="font-medium whitespace-nowrap">{x.reference}</span>
          <span className="text-xs whitespace-nowrap text-ink-muted">{x.invoice}</span>
        </span>
      ),
    },
    {
      key: "peserta",
      header: "Peserta",
      sortable: true,
      value: (x) => person(x).name,
      render: (x) => {
        const p = person(x);
        return (
          <span className="flex min-w-0 flex-col">
            <span className="truncate">{p.name}</span>
            <span className="truncate text-xs text-ink-muted">{x.registrationId}</span>
          </span>
        );
      },
    },
    { key: "event", header: "Event", secondary: true, value: () => EVENT.name, render: () => <span className="text-ink-muted">Des 2026</span> },
    {
      key: "amount",
      header: "Nominal",
      sortable: true,
      align: "right",
      render: (x) => (
        <span className="flex flex-col items-end">
          <span className="tabular font-medium">{rupiah(x.amount)}</span>
          {x.receivedAmount !== undefined && x.receivedAmount !== x.amount && (
            <span className="tabular text-xs text-danger">diterima {rupiah(x.receivedAmount)}</span>
          )}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      sortable: true,
      render: (x) => (
        <span className="flex flex-wrap gap-1">
          <StatusPill status={x.status} />
          {hasAnomaly(x) && <StatusPill status="ANOMALY" />}
        </span>
      ),
    },
    { key: "method", header: "Verifikasi", sortable: true, secondary: true, value: (x) => methodLabel[x.method] },
    {
      key: "createdAt",
      header: "Waktu",
      sortable: true,
      render: (x) => (
        <span className="flex flex-col">
          <span className="tabular whitespace-nowrap">{fmtDate(x.paidAt ?? x.createdAt, true)}</span>
          <span className="text-xs text-ink-muted">{x.paidAt ? "dibayar" : "dibuat"}</span>
        </span>
      ),
    },
  ];

  const tabCount = (t: Tab) => list.filter((x) => inTab(x, t)).length;

  return (
    <>
      <PageHeader
        title="Pembayaran"
        subtitle={`Transaksi VIP ${rupiah(EVENT.vipPrice)} via QRIS — pantau status, verifikasi manual, dan rekonsiliasi.`}
        showBack={false}
      >
        <AdminButton icon="layers" onClick={() => setReconOpen(true)}>
          Laporan rekonsiliasi
        </AdminButton>
        <AdminButton variant="primary" icon="download" onClick={exportRecon}>
          Ekspor rekonsiliasi
        </AdminButton>
      </PageHeader>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <AdminStat label="Pendapatan lunas" value={rupiah(revenue)} hint={`Hari ini ${rupiah(todayRevenue)}`} icon="card" tone="lime" />
        <AdminStat
          label="Transaksi lunas"
          value={paid.length}
          hint={`${Math.round((paid.length / Math.max(1, list.length)) * 100)}% dari ${list.length} tagihan`}
          icon="check"
          tone="green"
        />
        <AdminStat label="Menunggu pembayaran" value={waiting.length} hint="Pending & diproses provider" icon="clock" tone="amber" />
        <AdminStat label="Anomali" value={anomalies.length} hint="Perlu tindak lanjut panitia" icon="warning" tone="red" />
      </div>

      <Card className="flex min-w-0 flex-col gap-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="flex flex-col gap-0.5">
            <h2 className="text-lg font-semibold tracking-tight">Pendapatan harian</h2>
            <span className="text-sm text-ink-muted">1 Nov – 10 Des 2026 · pembayaran berstatus Lunas</span>
          </div>
          <div className="flex flex-wrap gap-4 text-sm">
            {(["WEBHOOK", "INQUIRY", "MANUAL"] as VerifyMethod[]).map((m) => (
              <span key={m} className="flex flex-col">
                <span className="text-xs text-ink-muted">{methodLabel[m]}</span>
                <span className="tabular font-semibold">{paid.filter((x) => x.method === m).length}</span>
              </span>
            ))}
          </div>
        </div>
        <div className="flex h-40 items-end gap-[3px]" role="img" aria-label={`Grafik pendapatan harian, total ${rupiah(revenue)}`}>
          {series.map((d, k) => (
            <div key={d.key} className="group relative flex h-full min-w-0 flex-1 flex-col justify-end">
              <div
                className={cx(
                  "w-full rounded-t-md transition-colors",
                  d.value ? (k === series.length - 1 ? "bg-brand-lime" : "bg-brand-blue group-hover:bg-brand-blue-deep") : "bg-line-soft",
                )}
                style={{ height: `${d.value ? Math.max(8, (d.value / maxDay) * 100) : 3}%` }}
              />
              <span className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 rounded-lg bg-brand-navy px-2 py-1 text-[11px] whitespace-nowrap text-white group-hover:block">
                {fmtDate(`${d.key}T12:00:00+07:00`)} · {d.count} trx · {rupiah(d.value)}
              </span>
            </div>
          ))}
        </div>
        <div className="flex justify-between text-[11px] text-ink-muted">
          <span>1 Nov</span>
          <span>15 Nov</span>
          <span>1 Des</span>
          <span>10 Des</span>
        </div>
      </Card>

      {anomalies.length > 0 && (
        <Card className="flex flex-col gap-3 border border-danger/20">
          <h2 className="flex items-center gap-2 text-lg font-semibold tracking-tight">
            <Icon name="warning" size={20} className="text-danger" /> Daftar anomali
          </h2>
          <ul className="flex flex-col gap-2.5">
            {anomalies.map((x) => (
              <li key={x.id} className="flex flex-wrap items-center gap-3 rounded-2xl bg-danger-soft/60 p-4">
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="text-sm font-medium">
                    {anomalyLabel[x.anomaly!.kind]} · {x.reference}
                  </span>
                  <span className="text-xs text-ink-muted">
                    {person(x).name} — {x.anomaly!.detail}
                  </span>
                </span>
                <AdminButton icon="eye" onClick={() => setOpenId(x.id)} className="bg-surface">
                  Tinjau
                </AdminButton>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Segmented<Tab>
        id="pembayaran-tab"
        label="Status pembayaran"
        value={tab}
        onChange={setTab}
        options={[
          { value: "ALL", label: "Semua", count: list.length },
          { value: "WAITING", label: "Menunggu", count: tabCount("WAITING") },
          { value: "PAID", label: "Lunas", count: tabCount("PAID") },
          { value: "ANOMALY", label: "Anomali", count: tabCount("ANOMALY") },
          { value: "FAILED", label: "Gagal & kedaluwarsa", count: tabCount("FAILED") },
          { value: "CANCELLED", label: "Dibatalkan", count: tabCount("CANCELLED") },
        ]}
      />

      <DataTable<Payment>
        key={tab}
        rows={shown}
        columns={columns}
        getKey={(x) => x.id}
        searchText={(x) => `${x.reference} ${x.invoice} ${x.providerRef ?? ""} ${person(x).name} ${x.registrationId}`}
        searchPlaceholder="Cari referensi, invoice, peserta…"
        filters={[
          {
            key: "method",
            label: "Verifikasi",
            options: [
              { value: "WEBHOOK", label: "Webhook" },
              { value: "INQUIRY", label: "Inquiry" },
              { value: "MANUAL", label: "Manual" },
              { value: "-", label: "Belum ada" },
            ],
            get: (x) => x.method,
          },
          {
            key: "period",
            label: "Tanggal",
            options: [
              { value: "TODAY", label: "Hari ini" },
              { value: "DEC", label: "Desember (sebelum hari ini)" },
              { value: "NOV", label: "November" },
            ],
            get: period,
          },
        ]}
        pageSize={12}
        emptyText={tab === "ALL" ? "Belum ada transaksi" : "Tidak ada transaksi sesuai filter"}
        exportName="pembayaran-tabel"
        onRowClick={(x) => setOpenId(x.id)}
        rowActions={(x) => (
          <>
            <RowAction icon="eye" label={`Detail ${x.reference}`} onClick={() => setOpenId(x.id)} />
            {(x.status === "PENDING" || x.status === "PROCESSING") && (
              <>
                <RowAction icon="refresh" label="Inquiry ulang ke provider" onClick={() => inquiry(x)} />
                <RowAction icon="check" label="Verifikasi manual" onClick={() => startVerify(x)} />
              </>
            )}
            {x.status === "PENDING" && (
              <RowAction icon="close" tone="danger" label="Batalkan tagihan" onClick={() => setConfirm({ kind: "cancel", id: x.id })} />
            )}
          </>
        )}
      />

      <p className="text-xs text-ink-muted">Data contoh — perubahan hanya tersimpan di tampilan ini (belum tersambung ke API-PAY-04/05/06).</p>

      {/* Detail pembayaran */}
      <SidePanel
        open={!!open}
        onClose={() => setOpenId(null)}
        wide
        title={open?.reference ?? ""}
        subtitle={open ? `${open.invoice} · ${person(open).name}` : undefined}
        footer={
          open && (
            <>
              {open.status === "PAID" && (
                <AdminButton icon="download" onClick={() => toast(`Invoice ${open.invoice} diunduh (PDF demo).`, "info")}>
                  Unduh invoice
                </AdminButton>
              )}
              {hasAnomaly(open) && (
                <AdminButton icon="flag" onClick={() => setConfirm({ kind: "resolve", id: open.id })}>
                  Tandai ditindaklanjuti
                </AdminButton>
              )}
              {open.status === "PENDING" && (
                <AdminButton variant="danger" icon="close" onClick={() => setConfirm({ kind: "cancel", id: open.id })}>
                  Batalkan tagihan
                </AdminButton>
              )}
              {(open.status === "PENDING" || open.status === "PROCESSING") && (
                <AdminButton icon="refresh" onClick={() => inquiry(open)}>
                  Inquiry ulang
                </AdminButton>
              )}
              <AdminButton variant="primary" icon="check" onClick={() => startVerify(open)} disabled={open.status === "PAID"}>
                {open.status === "PAID" ? "Sudah lunas" : "Verifikasi manual"}
              </AdminButton>
            </>
          )
        }
      >
        {open && (
          <div className="flex flex-col gap-6">
            <div className="flex flex-wrap items-center gap-4 rounded-[24px] bg-canvas p-4">
              <Avatar name={person(open).name} size="lg" />
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="font-semibold tracking-tight">{person(open).name}</span>
                <span className="text-xs text-ink-muted">
                  {person(open).school} · {levelLabel[person(open).level]}
                </span>
                <span className="flex flex-wrap gap-1.5 pt-1">
                  <StatusPill status={open.status} />
                  {hasAnomaly(open) && <StatusPill status="ANOMALY" />}
                </span>
              </div>
              <span className="tabular text-2xl font-semibold tracking-tight">{rupiah(open.amount)}</span>
            </div>

            {open.anomaly && (
              <Note tone={open.anomaly.resolved ? "info" : "warning"}>
                <strong className="font-semibold">{anomalyLabel[open.anomaly.kind]}.</strong> {open.anomaly.detail}
                {open.anomaly.resolved ? " Sudah ditindaklanjuti." : " Tidak ada refund (WV-14); putuskan tindak lanjut dan catat alasannya."}
              </Note>
            )}

            <Section title="Rincian transaksi">
              <KV
                rows={[
                  ["Referensi", open.reference],
                  ["No. invoice", open.invoice],
                  ["Referensi provider", open.providerRef ?? "—"],
                  ["Pendaftaran", open.registrationId],
                  ["Event", EVENT.name],
                  ["Metode verifikasi", methodLabel[open.method]],
                  ["Dibuat", fmtDate(open.createdAt, true)],
                  ["Kedaluwarsa", fmtDate(open.expiresAt, true)],
                  ["Dibayar", open.paidAt ? fmtDate(open.paidAt, true) : "—"],
                  ["Dana diterima", open.receivedAmount !== undefined ? rupiah(open.receivedAmount) : open.paidAt ? rupiah(open.amount) : "—"],
                ]}
              />
              <Link href="/admin/pendaftaran" className="inline-flex min-h-11 items-center gap-1 self-start text-sm font-medium text-brand-blue-deep">
                Lihat pendaftaran <Icon name="arrowRight" size={16} />
              </Link>
            </Section>

            {open.manual && (
              <Section title="Verifikasi manual">
                <KV
                  rows={[
                    ["Referensi", open.manual.reference],
                    ["Bukti", open.manual.evidence],
                    ["Oleh", open.manual.by],
                    ["Waktu", fmtDate(open.manual.at, true)],
                  ]}
                />
                <p className="rounded-2xl bg-canvas px-4 py-3 text-sm">{open.manual.note}</p>
              </Section>
            )}

            <Section title="Riwayat status">
              <Timeline items={open.history} />
            </Section>

            <Section title={`Log webhook & inquiry (${open.webhooks.length})`}>
              {open.webhooks.length ? (
                <ul className="flex flex-col gap-2">
                  {open.webhooks.map((w) => (
                    <li key={w.id} className="rounded-2xl border border-line-soft">
                      <details className="group">
                        <summary className="flex min-h-11 cursor-pointer list-none flex-wrap items-center gap-2 px-4 py-3 text-sm">
                          <Icon name="chevronRight" size={14} className="text-ink-muted transition group-open:rotate-90" />
                          <code className="text-xs font-semibold">{w.event}</code>
                          <span
                            className={cx(
                              "rounded-full px-2 py-0.5 text-[11px] font-semibold",
                              w.signature === "VALID" ? "bg-success-soft text-success" : "bg-danger-soft text-danger",
                            )}
                          >
                            {w.signature === "VALID" ? "Signature valid" : "Signature tidak valid"}
                          </span>
                          <span className="tabular rounded-full bg-canvas px-2 py-0.5 text-[11px]">HTTP {w.httpStatus}</span>
                          <span className="tabular ml-auto text-xs text-ink-muted">{fmtDate(w.at, true)}</span>
                          <span className="w-full pl-6 text-xs text-ink-muted">{w.result}</span>
                        </summary>
                        <pre className="mx-4 mb-4 overflow-x-auto rounded-xl bg-brand-navy p-3 text-[11px] leading-relaxed text-white/90">
                          {w.payload}
                        </pre>
                      </details>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="rounded-2xl bg-canvas px-4 py-3 text-sm text-ink-muted">Belum ada webhook untuk tagihan ini.</p>
              )}
            </Section>
          </div>
        )}
      </SidePanel>

      {/* Formulir verifikasi manual (F-017, API-PAY-05) */}
      <SidePanel
        open={!!verifying}
        onClose={() => setVerifyId(null)}
        title="Verifikasi manual"
        subtitle={verifying ? `${verifying.reference} · ${person(verifying).name} · ${rupiah(verifying.amount)}` : undefined}
        footer={
          <>
            <AdminButton onClick={() => setVerifyId(null)}>Batal</AdminButton>
            <AdminButton variant="primary" icon="check" onClick={submitVerify}>
              Verifikasi & tandai lunas
            </AdminButton>
          </>
        }
      >
        <div className="flex flex-col gap-5">
          <Note>
            Cocokkan mutasi/laporan merchant QRIS dengan tagihan ini. Pembayaran menjadi Lunas, pendaftaran aktif, dan aksi
            tercatat di audit log (pelaku, waktu, referensi, bukti).
          </Note>
          {verifying?.anomaly && (
            <Note tone="warning">
              {anomalyLabel[verifying.anomaly.kind]}: {verifying.anomaly.detail}
            </Note>
          )}
          <Field label="Referensi transaksi provider" hint="Harus unik — tidak boleh dipakai di pembayaran lain. Coba ketik referensi yang sudah ada untuk melihat validasi.">
            {(id) => (
              <TextInput
                id={id}
                value={form.reference}
                onChange={(e) => setForm((f) => ({ ...f, reference: e.target.value }))}
                placeholder="mis. DANA2026121012345"
              />
            )}
          </Field>
          <Field label="Bukti laporan merchant" hint="PDF/JPG/PNG maks. 5 MB">
            {(id) => (
              <label
                htmlFor={id}
                className="flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl border border-dashed border-line bg-canvas px-4 py-3 text-sm hover:border-brand-blue"
              >
                <Icon name="image" size={18} className="text-brand-blue" />
                <span className={cx("min-w-0 flex-1 truncate", !form.evidence && "text-ink-muted")}>
                  {form.evidence || "Pilih berkas bukti…"}
                </span>
                <input
                  id={id}
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  className="sr-only"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    if (file.size > 5 * 1024 * 1024) {
                      setFormError("Berkas lebih dari 5 MB.");
                      return;
                    }
                    setForm((f) => ({ ...f, evidence: file.name }));
                    toast(`Berkas ${file.name} siap diunggah.`, "info");
                  }}
                />
              </label>
            )}
          </Field>
          <Field label="Catatan" hint={`${form.note.trim().length}/10 karakter minimum`}>
            {(id) => (
              <TextArea
                id={id}
                value={form.note}
                onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))}
                placeholder="mis. Cocok dengan mutasi merchant 10 Des 14.05, nominal Rp30.000."
              />
            )}
          </Field>
          {formError && (
            <p role="alert" className="flex items-center gap-2 rounded-2xl bg-danger-soft px-4 py-3 text-sm text-danger">
              <Icon name="warning" size={16} /> {formError}
            </p>
          )}
        </div>
      </SidePanel>

      {/* Laporan rekonsiliasi */}
      <SidePanel
        open={reconOpen}
        onClose={() => setReconOpen(false)}
        wide
        title="Laporan rekonsiliasi"
        subtitle="Transaksi sistem (Lunas) dibandingkan dana yang dilaporkan provider QRIS"
        footer={
          <>
            <AdminButton onClick={() => setReconOpen(false)}>Tutup</AdminButton>
            <AdminButton variant="primary" icon="download" onClick={exportRecon}>
              Ekspor CSV
            </AdminButton>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="flex flex-col rounded-2xl bg-canvas p-4">
              <span className="text-xs text-ink-muted">Sistem</span>
              <span className="tabular text-lg font-semibold">{rupiah(recon.reduce((s, r) => s + r.sysAmount, 0))}</span>
            </div>
            <div className="flex flex-col rounded-2xl bg-canvas p-4">
              <span className="text-xs text-ink-muted">Provider</span>
              <span className="tabular text-lg font-semibold">{rupiah(recon.reduce((s, r) => s + r.provAmount, 0))}</span>
            </div>
            <div className={cx("flex flex-col rounded-2xl p-4", reconDiff ? "bg-danger-soft text-danger" : "bg-success-soft text-success")}>
              <span className="text-xs">Selisih</span>
              <span className="tabular text-lg font-semibold">{rupiah(reconDiff)}</span>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-sm">
              <thead>
                <tr className="border-b border-line-soft text-left text-xs text-ink-muted">
                  <th scope="col" className="py-2 pr-3 font-medium">Tanggal</th>
                  <th scope="col" className="px-3 py-2 text-right font-medium">Sistem</th>
                  <th scope="col" className="px-3 py-2 text-right font-medium">Provider</th>
                  <th scope="col" className="py-2 pl-3 text-right font-medium">Selisih</th>
                </tr>
              </thead>
              <tbody>
                {recon.map((r) => {
                  const diff = r.provAmount - r.sysAmount;
                  return (
                    <tr key={r.date} className="border-b border-line-soft last:border-0">
                      <td className="tabular py-2.5 pr-3">{fmtDate(`${r.date}T12:00:00+07:00`)}</td>
                      <td className="tabular px-3 py-2.5 text-right">
                        {r.sysCount} · {rupiah(r.sysAmount)}
                      </td>
                      <td className="tabular px-3 py-2.5 text-right">
                        {r.provCount} · {rupiah(r.provAmount)}
                      </td>
                      <td className={cx("tabular py-2.5 pl-3 text-right font-medium", diff ? "text-danger" : "text-success")}>
                        {diff ? rupiah(diff) : "Cocok"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </SidePanel>

      <ConfirmDialog
        open={!!confirm}
        onClose={() => setConfirm(null)}
        danger={confirm?.kind === "cancel"}
        requireReason
        title={confirm?.kind === "cancel" ? "Batalkan tagihan PENDING?" : "Tandai anomali ditindaklanjuti?"}
        text={
          confirm?.kind === "cancel"
            ? "QRIS tidak dapat dibayar lagi. Peserta dapat membuat tagihan baru selama pendaftaran masih menunggu pembayaran."
            : "Catat keputusan panitia (mis. peserta dihubungi, dana dicocokkan). Status pembayaran tidak berubah."
        }
        confirmLabel={confirm?.kind === "cancel" ? "Batalkan tagihan" : "Simpan tindak lanjut"}
        onConfirm={(reason) => {
          if (!confirm) return;
          const x = list.find((p) => p.id === confirm.id);
          if (!x) return;
          const at = nowIso();
          if (confirm.kind === "cancel") {
            if (x.status !== "PENDING") {
              finalGuard(x);
              return;
            }
            update(x.id, (p) => ({
              ...p,
              status: "CANCELLED",
              history: [...p.history, { at, status: "CANCELLED", by: ADMIN_ACTOR, note: reason }],
            }));
            toast(`Tagihan ${x.reference} dibatalkan.`, "warning");
          } else {
            update(x.id, (p) => ({
              ...p,
              anomaly: p.anomaly ? { ...p.anomaly, resolved: true } : undefined,
              history: [...p.history, { at, status: p.status, by: ADMIN_ACTOR, note: `Anomali ditindaklanjuti: ${reason}` }],
            }));
            toast(`Anomali ${x.reference} ditandai selesai ditindaklanjuti.`);
          }
        }}
      />
    </>
  );
}
