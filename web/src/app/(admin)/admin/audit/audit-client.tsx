"use client";

import { useRef, useState } from "react";
import {
  AdminButton,
  AdminStat,
  DataTable,
  RowAction,
  Segmented,
  SidePanel,
  fmtDate,
  useToast,
  type Column,
} from "@/components/admin/kit";
import { PageHeader } from "@/components/layout/page-header";
import { Icon } from "@/components/ui/icon";
import { Note, cx } from "@/components/ui/primitives";
import {
  AUDIT_NOW,
  ENTITY_LABEL,
  SENSITIVE_ACTIONS,
  auditLog,
  toWib,
  type AuditEntry,
} from "@/lib/sample/admin-data/audit";

const NOW_MS = Date.parse(AUDIT_NOW);
const HOUR = 3600_000;

type Range = "24h" | "7d" | "30d" | "all";
const RANGE_MS: Record<Range, number> = { "24h": 24 * HOUR, "7d": 7 * 24 * HOUR, "30d": 30 * 24 * HOUR, all: Infinity };

const ROLE_LABEL: Record<AuditEntry["actorRole"], string> = {
  SUPER_ADMIN: "Super Admin",
  PANITIA: "Panitia",
  EXAMINER: "Examiner",
  SYSTEM: "Sistem",
};

/** Entri yang "datang" saat tombol muat ulang ditekan (demo). */
const incoming: Omit<AuditEntry, "id" | "at">[] = [
  {
    actor: "Siti Rahmawati",
    actorRole: "PANITIA",
    action: "payment.manual_verify",
    entity: "payment",
    entityId: "PAY-QR-26123519",
    summary: "Verifikasi manual pembayaran VIP Tiara Maharani",
    reason: "Bukti transfer QRIS sesuai, webhook terlambat lebih dari 30 menit.",
    ip: "36.72.215.4",
    userAgent: "Chrome 131 · Windows 11",
    before: { status: "PENDING", amount: 30000, verified_by: null },
    after: { status: "PAID", amount: 30000, verified_by: "manual" },
  },
  {
    actor: "Rizky Firmansyah",
    actorRole: "PANITIA",
    action: "registration.approve",
    entity: "registration",
    entityId: "REG-2612-01522",
    summary: "Menyetujui pendaftaran gratis Raka Pratama",
    reason: null,
    ip: "103.147.8.21",
    userAgent: "Safari 18 · macOS 15",
    before: { status: "PENDING_REVIEW", requirements_checked: false },
    after: { status: "ACTIVE", requirements_checked: true },
  },
  {
    actor: "Sistem",
    actorRole: "SYSTEM",
    action: "auth.login_failed",
    entity: "auth",
    entityId: "session",
    summary: "Percobaan login gagal (5x) — akun dikunci 15 menit",
    reason: null,
    ip: "45.83.66.120",
    userAgent: "python-requests/2.32",
    before: null,
    after: { result: "INVALID_PASSWORD", attempt: 5, locked: true },
  },
];

const fmtVal = (v: unknown) => (v === undefined ? "—" : JSON.stringify(v));

function DiffView({ before, after }: { before: AuditEntry["before"]; after: AuditEntry["after"] }) {
  const keys = Array.from(new Set([...Object.keys(before ?? {}), ...Object.keys(after ?? {})]));
  if (!keys.length) return <p className="rounded-2xl bg-canvas p-4 text-sm text-ink-muted">Tidak ada perubahan nilai.</p>;
  return (
    <div className="overflow-x-auto rounded-2xl border border-line-soft">
      <table className="w-full min-w-[480px] border-separate border-spacing-0 font-mono text-xs">
        <thead>
          <tr className="bg-canvas text-left font-sans text-ink-muted">
            <th scope="col" className="px-3 py-2.5 font-medium">Field</th>
            <th scope="col" className="px-3 py-2.5 font-medium">Sebelum</th>
            <th scope="col" className="px-3 py-2.5 font-medium">Sesudah</th>
          </tr>
        </thead>
        <tbody>
          {keys.map((k) => {
            const b = before?.[k];
            const a = after?.[k];
            const changed = JSON.stringify(b) !== JSON.stringify(a);
            return (
              <tr key={k}>
                <th scope="row" className="border-t border-line-soft px-3 py-2 text-left font-medium">
                  {k}
                </th>
                <td className={cx("border-t border-line-soft px-3 py-2 break-all", changed && before ? "bg-danger-soft/60 text-danger" : "text-ink-muted")}>
                  {before ? fmtVal(b) : "—"}
                </td>
                <td className={cx("border-t border-line-soft px-3 py-2 break-all", changed ? "bg-success-soft/70 text-success" : "text-ink-muted")}>
                  {after ? fmtVal(a) : "—"}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function AuditClient() {
  const toast = useToast();
  const [entries, setEntries] = useState<AuditEntry[]>(auditLog);
  const [range, setRange] = useState<Range>("7d");
  const [entityFocus, setEntityFocus] = useState<string | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);
  const nextIncoming = useRef(0);

  const detail = entries.find((e) => e.id === detailId) ?? null;
  const inRange = (e: AuditEntry, r: Range) => NOW_MS - Date.parse(e.at) <= RANGE_MS[r];
  const visible = entries.filter((e) => inRange(e, range) && (!entityFocus || e.entityId === entityFocus));

  const last24 = entries.filter((e) => inRange(e, "24h"));
  const sensitive = visible.filter((e) => SENSITIVE_ACTIONS.has(e.action)).length;
  const actors = new Set(visible.map((e) => e.actor)).size;
  const failedLogins = entries.filter((e) => e.action === "auth.login_failed" && inRange(e, "7d")).length;

  const uniq = (f: (e: AuditEntry) => string) => Array.from(new Set(entries.map(f))).sort((a, b) => a.localeCompare(b, "id"));

  const loadNewer = () => {
    const i = nextIncoming.current;
    if (i >= incoming.length) {
      toast("Tidak ada entri baru", "info");
      return;
    }
    nextIncoming.current = i + 1;
    const top = entries[0];
    const topNum = top ? Number(top.id.replace("AUD-", "")) : 98760;
    // Waktu entri baru: setelah entri teratas (demo deterministik relatif terhadap data).
    const at = toWib(Math.max(Date.parse(top?.at ?? AUDIT_NOW), NOW_MS) + 4 * 60_000);
    setEntries((l) => [{ ...incoming[i], id: `AUD-${topNum + 1}`, at }, ...l]);
    toast("1 entri baru dimuat", "info");
  };

  const copyJson = async (e: AuditEntry) => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(e, null, 2));
      toast(`JSON ${e.id} disalin ke clipboard`);
    } catch {
      toast("Clipboard tidak tersedia di browser ini", "warning");
    }
  };

  const columns: Column<AuditEntry>[] = [
    {
      key: "at",
      header: "Waktu",
      sortable: true,
      render: (e) => (
        <span className="flex flex-col">
          <span className="tabular whitespace-nowrap">{fmtDate(e.at, true)}</span>
          <span className="text-xs text-ink-muted">{e.id}</span>
        </span>
      ),
    },
    {
      key: "actor",
      header: "Aktor",
      sortable: true,
      render: (e) => (
        <span className="flex flex-col">
          <span className="font-medium">{e.actor}</span>
          <span className="text-xs text-ink-muted">{ROLE_LABEL[e.actorRole]}</span>
        </span>
      ),
    },
    {
      key: "action",
      header: "Aksi",
      sortable: true,
      value: (e) => `${e.action} — ${e.summary}`,
      render: (e) => (
        <span className="flex max-w-[340px] flex-col gap-0.5">
          <span className="flex items-center gap-1.5">
            <code className="rounded-md bg-canvas px-1.5 py-0.5 text-[11px] text-ink">{e.action}</code>
            {SENSITIVE_ACTIONS.has(e.action) && (
              <span className="rounded-full bg-warning-soft px-1.5 py-0.5 text-[10px] font-semibold text-warning">Sensitif</span>
            )}
          </span>
          <span className="text-xs text-ink-muted">{e.summary}</span>
        </span>
      ),
    },
    {
      key: "entity",
      header: "Entitas",
      sortable: true,
      value: (e) => `${ENTITY_LABEL[e.entity] ?? e.entity} ${e.entityId}`,
      render: (e) => (
        <span className="flex flex-col">
          <span>{ENTITY_LABEL[e.entity] ?? e.entity}</span>
          <span className="font-mono text-[11px] text-ink-muted">{e.entityId}</span>
        </span>
      ),
    },
    {
      key: "reason",
      header: "Alasan",
      secondary: true,
      value: (e) => e.reason ?? "",
      render: (e) => <span className={cx("line-clamp-2 max-w-[220px] text-xs", !e.reason && "text-ink-muted")}>{e.reason ?? "—"}</span>,
    },
    { key: "ip", header: "IP", secondary: true, render: (e) => <span className="font-mono text-xs">{e.ip}</span> },
  ];

  return (
    <>
      <PageHeader title="Audit Log" subtitle="Jejak perubahan penting: siapa, melakukan apa, pada entitas mana, kapan, dan dari mana." showBack={false}>
        <AdminButton
          icon="shield"
          onClick={() => toast(`Integritas terverifikasi: ${entries.length} entri, rantai hash utuh`, "success")}
        >
          Verifikasi integritas
        </AdminButton>
        <AdminButton variant="primary" icon="refresh" onClick={loadNewer}>
          Muat entri terbaru
        </AdminButton>
      </PageHeader>

      <section aria-label="Ringkasan audit" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <AdminStat label="Entri 24 jam terakhir" value={last24.length} hint={`Total tersimpan ${entries.length}`} icon="clipboard" tone="blue" />
        <AdminStat label="Aksi sensitif" value={sensitive} hint="Pada rentang terpilih, wajib alasan" icon="warning" tone="amber" />
        <AdminStat label="Aktor unik" value={actors} hint="Pada rentang terpilih" icon="user" tone="navy" />
        <AdminStat label="Login gagal (7 hari)" value={failedLogins} hint="Dari IP mencurigakan" icon="lock" tone={failedLogins ? "red" : "green"} />
      </section>

      <Note>
        <span className="inline-flex items-start gap-2">
          <Icon name="lock" size={16} className="mt-0.5 flex-none" />
          Audit log bersifat append-only: entri tidak dapat diubah atau dihapus melalui aplikasi (FR-16-07). Ekspor berisi data
          pribadi; simpan dengan aman.
        </span>
      </Note>

      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <Segmented
            id="audit-range"
            label="Rentang waktu"
            value={range}
            onChange={setRange}
            options={[
              { value: "24h", label: "24 jam", count: entries.filter((e) => inRange(e, "24h")).length },
              { value: "7d", label: "7 hari", count: entries.filter((e) => inRange(e, "7d")).length },
              { value: "30d", label: "30 hari", count: entries.filter((e) => inRange(e, "30d")).length },
              { value: "all", label: "Semua", count: entries.length },
            ]}
          />
          {entityFocus && (
            <button
              type="button"
              onClick={() => setEntityFocus(null)}
              className="inline-flex min-h-11 items-center gap-2 rounded-full bg-brand-navy px-4 text-sm text-white"
            >
              Entitas: <span className="font-mono">{entityFocus}</span>
              <Icon name="close" size={16} />
              <span className="sr-only">Hapus filter entitas</span>
            </button>
          )}
        </div>
        <DataTable
          rows={visible}
          columns={columns}
          getKey={(e) => e.id}
          searchText={(e) => `${e.id} ${e.actor} ${e.action} ${e.summary} ${e.entityId} ${e.ip} ${e.reason ?? ""}`}
          searchPlaceholder="Cari aktor, aksi, ID entitas, IP…"
          filters={[
            { key: "actor", label: "Aktor", options: uniq((e) => e.actor).map((a) => ({ value: a, label: a })), get: (e) => e.actor },
            {
              key: "role",
              label: "Peran",
              options: (Object.keys(ROLE_LABEL) as AuditEntry["actorRole"][]).map((r) => ({ value: r, label: ROLE_LABEL[r] })),
              get: (e) => e.actorRole,
            },
            { key: "action", label: "Aksi", options: uniq((e) => e.action).map((a) => ({ value: a, label: a })), get: (e) => e.action },
            {
              key: "entity",
              label: "Entitas",
              options: uniq((e) => e.entity).map((x) => ({ value: x, label: ENTITY_LABEL[x] ?? x })),
              get: (e) => e.entity,
            },
          ]}
          pageSize={12}
          emptyText="Tidak ada entri sesuai filter"
          rowActions={(e) => <RowAction icon="eye" label={`Detail ${e.id}`} onClick={() => setDetailId(e.id)} />}
          onRowClick={(e) => setDetailId(e.id)}
          exportName="audit-log"
        />
        <p className="text-xs text-ink-muted">Data contoh — waktu ditampilkan dalam WIB; server menyimpan UTC.</p>
      </div>

      <SidePanel
        open={!!detail}
        onClose={() => setDetailId(null)}
        wide
        title={detail ? detail.summary : ""}
        subtitle={detail ? `${detail.id} · ${fmtDate(detail.at, true)} WIB` : undefined}
        footer={
          detail && (
            <>
              <AdminButton icon="clipboard" onClick={() => copyJson(detail)}>
                Salin JSON
              </AdminButton>
              <AdminButton
                variant="primary"
                icon="search"
                onClick={() => {
                  setEntityFocus(detail.entityId);
                  setRange("all");
                  setDetailId(null);
                  toast(`Menampilkan semua entri untuk ${detail.entityId}`, "info");
                }}
              >
                Riwayat entitas ini
              </AdminButton>
            </>
          )
        }
      >
        {detail && (
          <div className="flex flex-col gap-6">
            <div className="flex flex-wrap items-center gap-2">
              <code className="rounded-lg bg-canvas px-2 py-1 text-xs">{detail.action}</code>
              {SENSITIVE_ACTIONS.has(detail.action) && (
                <span className="rounded-full bg-warning-soft px-2 py-1 text-xs font-semibold text-warning">Aksi sensitif</span>
              )}
              <span className="inline-flex items-center gap-1 rounded-full bg-canvas px-2 py-1 text-xs text-ink-muted">
                <Icon name="lock" size={12} /> Tidak dapat diubah
              </span>
            </div>
            <dl className="grid grid-cols-1 gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
              {[
                ["Aktor", `${detail.actor} (${ROLE_LABEL[detail.actorRole]})`],
                ["Entitas", `${ENTITY_LABEL[detail.entity] ?? detail.entity} · ${detail.entityId}`],
                ["Alamat IP", detail.ip],
                ["Perangkat", detail.userAgent],
              ].map(([k, v]) => (
                <div key={k} className="flex flex-col gap-0.5">
                  <dt className="text-xs text-ink-muted">{k}</dt>
                  <dd className="font-medium break-words">{v}</dd>
                </div>
              ))}
            </dl>
            <div className="flex flex-col gap-1.5">
              <h3 className="text-sm font-semibold">Alasan</h3>
              <p className={cx("rounded-2xl bg-canvas p-4 text-sm", !detail.reason && "text-ink-muted")}>
                {detail.reason ?? "Tidak ada alasan (aksi tidak mewajibkan alasan)."}
              </p>
            </div>
            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold">Perbedaan nilai</h3>
                <span className="flex items-center gap-3 text-xs text-ink-muted">
                  <span className="inline-flex items-center gap-1">
                    <span className="size-2.5 rounded-sm bg-danger-soft ring-1 ring-danger/30" /> Sebelum
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="size-2.5 rounded-sm bg-success-soft ring-1 ring-success/30" /> Sesudah
                  </span>
                </span>
              </div>
              <DiffView before={detail.before} after={detail.after} />
            </div>
            <details className="group rounded-2xl border border-line-soft">
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between px-4 text-sm font-medium">
                JSON mentah
                <Icon name="chevronRight" size={16} className="transition group-open:rotate-90" />
              </summary>
              <pre className="overflow-x-auto border-t border-line-soft p-4 text-[11px] leading-relaxed">
                {JSON.stringify({ before: detail.before, after: detail.after }, null, 2)}
              </pre>
            </details>
          </div>
        )}
      </SidePanel>
    </>
  );
}
