"use client";

import Link from "next/link";
import { useState } from "react";
import {
  AdminButton,
  AdminStat,
  ConfirmDialog,
  DataTable,
  RowAction,
  Segmented,
  SidePanel,
  StatusPill,
  fmtDate,
  rupiah,
  useToast,
  type Column,
} from "@/components/admin/kit";
import { PageHeader } from "@/components/layout/page-header";
import { Icon } from "@/components/ui/icon";
import { Note } from "@/components/ui/primitives";
import {
  EVENT,
  freeRequirements,
  levelLabel,
  levelOptions,
  participantById,
  payments,
  registrations as initialRegs,
  type RegStatus,
  type Registration,
} from "@/lib/sample/admin-data/peserta";
import {
  ADMIN_ACTOR,
  Avatar,
  EmptyBlock,
  KV,
  ProofItem,
  Section,
  Timeline,
  TypeBadge,
  copyText,
  downloadCsv,
  nowIso,
} from "../peserta/parts";

type Tab = "ALL" | RegStatus;

const tabs: { value: Tab; label: string }[] = [
  { value: "PENDING_REVIEW", label: "Antrean tinjauan" },
  { value: "AWAITING_PAYMENT", label: "Menunggu bayar" },
  { value: "ACTIVE", label: "Aktif" },
  { value: "REJECTED", label: "Ditolak" },
  { value: "DRAFT", label: "Draf" },
  { value: "CANCELLED", label: "Dibatalkan" },
  { value: "ALL", label: "Semua" },
];

const person = (r: Registration) => participantById(r.participantId)!;
const payLink = (r: Registration) => `${EVENT.paymentBaseUrl}/${r.id}`;
/** Bisa dikonfirmasi: Gratis menunggu tinjauan, atau VIP menunggu pembayaran (verifikasi manual). */
const isVipWaiting = (r: Registration) => r.type === "VIP" && r.status === "AWAITING_PAYMENT";
const confirmable = (r: Registration) => r.status === "PENDING_REVIEW" || isVipWaiting(r);

const byOldest = (a: Registration, b: Registration) => (a.submittedAt ?? a.createdAt).localeCompare(b.submittedAt ?? b.createdAt);

type Decision = { ids: string[]; kind: "approve" | "reject"; clear?: () => void };

export function PendaftaranClient() {
  const toast = useToast();
  const [regs, setRegs] = useState<Registration[]>(initialRegs);
  const [tab, setTab] = useState<Tab>("PENDING_REVIEW");
  const [openId, setOpenId] = useState<string | null>(null);
  const [decision, setDecision] = useState<Decision | null>(null);

  const open = regs.find((r) => r.id === openId) ?? null;
  const queue = regs.filter((r) => r.status === "PENDING_REVIEW").sort(byOldest);
  const shown = (tab === "ALL" ? regs : regs.filter((r) => r.status === tab)).slice().sort((a, b) =>
    tab === "PENDING_REVIEW" ? byOldest(a, b) : -byOldest(a, b),
  );
  const count = (s: RegStatus) => regs.filter((r) => r.status === s).length;

  const nextInQueue = (exceptId?: string) => queue.find((r) => r.id !== exceptId);

  const decide = ({ ids, kind }: Decision, reason: string) => {
    const at = nowIso();
    const targets = regs.filter((r) => ids.includes(r.id));
    const vipOk = kind === "approve" ? targets.filter(isVipWaiting) : [];
    const conflicts = targets.filter((r) => !vipOk.includes(r) && (r.status !== "PENDING_REVIEW" || r.conflictReviewer));
    const ok = targets.filter((r) => vipOk.includes(r) || (!conflicts.includes(r) && !r.submissions.some((s) => s.broken)));
    const broken = targets.filter((r) => r.status === "PENDING_REVIEW" && !r.conflictReviewer && r.submissions.some((s) => s.broken));

    if (kind === "approve" && broken.length && ids.length === 1) {
      toast("Muat ulang berkas bukti yang gagal dimuat sebelum menyetujui.", "warning");
      return;
    }

    setRegs((list) =>
      list.map((r) => {
        if (!ids.includes(r.id)) return r;
        if (r.conflictReviewer && r.status === "PENDING_REVIEW") {
          // Simulasi: staf lain sudah memutuskan lebih dulu (konflik).
          return {
            ...r,
            status: "ACTIVE",
            decidedAt: at,
            decidedBy: r.conflictReviewer,
            conflictReviewer: undefined,
            history: [...r.history, { at, status: "ACTIVE", by: r.conflictReviewer, note: "Disetujui (sesi staf lain)" }],
          };
        }
        if (!ok.includes(r) && !(kind === "reject" && broken.includes(r))) return r;
        if (vipOk.includes(r)) {
          // VIP: verifikasi pembayaran manual (alasan wajib) → lunas → Aktif.
          return {
            ...r,
            status: "ACTIVE",
            decidedAt: at,
            decidedBy: ADMIN_ACTOR,
            history: [...r.history, { at, status: "ACTIVE", by: ADMIN_ACTOR, note: `Pembayaran diverifikasi manual: ${reason}` }],
          };
        }
        const status: RegStatus = kind === "approve" ? "ACTIVE" : "REJECTED";
        return {
          ...r,
          status,
          decidedAt: at,
          decidedBy: ADMIN_ACTOR,
          rejectReason: kind === "reject" ? reason : undefined,
          history: [
            ...r.history,
            { at, status, by: ADMIN_ACTOR, note: kind === "approve" ? reason || "Semua syarat valid" : reason },
          ],
        };
      }),
    );

    const conflict = conflicts.find((r) => r.conflictReviewer);
    if (conflict) {
      toast(
        `Konflik: ${conflict.id} sudah direview oleh ${conflict.conflictReviewer}. Data dimuat ulang tanpa perubahan dari Anda.`,
        "danger",
      );
    }
    const done = kind === "reject" ? ok.length + broken.length : ok.length;
    if (done > 0) {
      const one = ids.length === 1 ? person(targets[0]).name : `${done} pendaftaran`;
      toast(
        kind === "approve"
          ? `${one} dikonfirmasi — status Aktif, peserta menerima notifikasi.`
          : `${one} ditolak. Peserta dapat memperbaiki bukti selama pendaftaran dibuka.`,
        kind === "approve" ? "success" : "warning",
      );
    }
    const skipped = ids.length - done - (conflict ? 1 : 0);
    if (ids.length > 1 && skipped > 0) toast(`${skipped} pendaftaran dilewati (sudah aktif/ditolak atau berkas bermasalah).`, "info");
  };

  const exportRows = (rows: Registration[], name: string) => {
    downloadCsv(
      name,
      ["No. pendaftaran", "Peserta", "Email", "Sekolah", "Jenjang", "Event", "Jenis", "Mapel", "Status", "Dibuat", "Diajukan", "Diputuskan oleh"],
      rows.map((r) => {
        const p = person(r);
        return [r.id, p.name, p.email, p.school, levelLabel[p.level], EVENT.name, r.type, r.subjects.join("; "), r.status, r.createdAt, r.submittedAt ?? "", r.decidedBy ?? ""];
      }),
    );
    toast(`${rows.length} pendaftaran diekspor ke ${name}.csv`);
  };

  const columns: Column<Registration>[] = [
    {
      key: "peserta",
      header: "Peserta",
      sortable: true,
      value: (r) => person(r).name,
      render: (r) => {
        const p = person(r);
        return (
          <span className="flex min-w-0 items-center gap-3">
            <Avatar name={p.name} />
            <span className="flex min-w-0 flex-col">
              <span className="truncate font-medium">{p.name}</span>
              <span className="truncate text-xs text-ink-muted">
                {r.id} · {levelLabel[p.level]}
              </span>
            </span>
          </span>
        );
      },
    },
    { key: "event", header: "Event", secondary: true, value: () => EVENT.name, render: () => <span className="text-ink-muted">Des 2026</span> },
    { key: "type", header: "Jenis", sortable: true, render: (r) => <TypeBadge type={r.type} /> },
    {
      key: "subjects",
      header: "Mapel",
      value: (r) => r.subjects.join("; "),
      render: (r) => (
        <span className="flex flex-wrap gap-1">
          {r.subjects.slice(0, 2).map((s) => (
            <span key={s} className="rounded-full bg-canvas px-2 py-0.5 text-xs whitespace-nowrap">
              {s}
            </span>
          ))}
          {r.subjects.length > 2 && (
            <span className="rounded-full bg-brand-blue-soft px-2 py-0.5 text-xs text-brand-blue-deep">+{r.subjects.length - 2}</span>
          )}
        </span>
      ),
    },
    { key: "status", header: "Status", sortable: true, render: (r) => <StatusPill status={r.status} /> },
    {
      key: "submittedAt",
      header: "Tanggal",
      sortable: true,
      value: (r) => r.submittedAt ?? r.createdAt,
      render: (r) => <span className="tabular whitespace-nowrap">{fmtDate(r.submittedAt ?? r.createdAt, true)}</span>,
    },
  ];

  const decided = decision ? regs.filter((r) => decision.ids.includes(r.id)) : [];
  const decisionVip = decided.filter(isVipWaiting).length;
  const decisionFree = decided.filter((r) => r.status === "PENDING_REVIEW").length;
  const p = open ? person(open) : null;
  const pays = open ? payments.filter((x) => x.registrationId === open.id) : [];
  const livePay = pays.find((x) => x.status === "PENDING" || x.status === "PROCESSING");
  const next = open ? nextInQueue(open.id) : undefined;

  return (
    <>
      <PageHeader
        title="Pendaftaran"
        subtitle={`Pantau pendaftaran ${EVENT.name} dan tinjau syarat pendaftaran Gratis.`}
        showBack={false}
      >
        <AdminButton icon="download" onClick={() => exportRows(shown, `pendaftaran-${tab.toLowerCase()}`)}>
          Ekspor
        </AdminButton>
        <Link
          href="/admin/pendaftaran/bukti"
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-line bg-surface px-4 text-sm font-medium text-ink transition hover:bg-canvas"
        >
          <Icon name="image" size={18} /> Bukti & Benefit VIP
        </Link>
        <AdminButton
          variant="lime"
          icon="check"
          disabled={!shown.some(confirmable)}
          onClick={() => setDecision({ ids: shown.filter(confirmable).map((r) => r.id), kind: "approve" })}
        >
          Konfirmasi semua ({shown.filter(confirmable).length})
        </AdminButton>
        <AdminButton
          variant="primary"
          icon="eye"
          disabled={queue.length === 0}
          onClick={() => {
            const first = queue[0];
            if (first) setOpenId(first.id);
          }}
        >
          Mulai tinjau ({queue.length})
        </AdminButton>
      </PageHeader>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <AdminStat label="Total pendaftaran" value={regs.length} hint={`${regs.filter((r) => r.type === "VIP").length} VIP · ${regs.filter((r) => r.type === "FREE").length} Gratis`} icon="clipboard" tone="blue" />
        <AdminStat
          label="Antrean tinjauan"
          value={queue.length}
          hint={queue[0] ? `Terlama sejak ${fmtDate(queue[0].submittedAt ?? queue[0].createdAt)}` : "Antrean kosong"}
          icon="clock"
          tone="amber"
        />
        <AdminStat label="Menunggu bayar (VIP)" value={count("AWAITING_PAYMENT")} hint={`Tagihan ${rupiah(EVENT.vipPrice)} via QRIS`} icon="qr" tone="navy" href="/admin/pembayaran" />
        <AdminStat label="Pendaftaran aktif" value={count("ACTIVE")} hint="Masuk My Competition" icon="check" tone="green" />
      </div>

      <Segmented<Tab>
        id="pendaftaran-tab"
        label="Status pendaftaran"
        value={tab}
        onChange={setTab}
        options={tabs.map((t) => ({ ...t, count: t.value === "ALL" ? regs.length : count(t.value as RegStatus) }))}
      />

      {tab === "PENDING_REVIEW" && queue.length > 0 && (
        <Note>
          Antrean diurutkan dari pengajuan terlama. Tolak wajib disertai alasan; setiap keputusan tercatat di audit log (AC-06-3).
        </Note>
      )}

      <DataTable<Registration>
        key={tab}
        rows={shown}
        columns={columns}
        getKey={(r) => r.id}
        searchText={(r) => {
          const pp = person(r);
          return `${pp.name} ${pp.email} ${pp.school} ${r.id} ${r.subjects.join(" ")}`;
        }}
        searchPlaceholder="Cari peserta, sekolah, no. pendaftaran, mapel…"
        filters={[
          {
            key: "type",
            label: "Jenis",
            options: [
              { value: "FREE", label: "Gratis" },
              { value: "VIP", label: "VIP" },
            ],
            get: (r) => r.type,
          },
          { key: "level", label: "Jenjang", options: levelOptions, get: (r) => person(r).level },
        ]}
        pageSize={12}
        emptyText={tab === "PENDING_REVIEW" ? "Tidak ada pendaftaran menunggu review" : "Tidak ada pendaftaran sesuai filter"}
        exportName="pendaftaran-tabel"
        onRowClick={(r) => setOpenId(r.id)}
        rowActions={(r) => (
          <>
            <RowAction icon={r.status === "PENDING_REVIEW" ? "clipboard" : "eye"} label={r.status === "PENDING_REVIEW" ? "Tinjau syarat" : "Lihat detail"} onClick={() => setOpenId(r.id)} />
            {r.type === "VIP" && r.status === "AWAITING_PAYMENT" && (
              <RowAction
                icon="qr"
                label="Salin tautan pembayaran"
                onClick={() => {
                  copyText(payLink(r));
                  toast("Tautan pembayaran disalin.", "info");
                }}
              />
            )}
          </>
        )}
        selectable
        bulkActions={(sel, clear) => (
          <>
            <AdminButton
              variant="lime"
              icon="check"
              className="min-h-10"
              onClick={() => {
                const ids = sel.filter(confirmable).map((r) => r.id);
                if (!ids.length) {
                  toast("Pilihan tidak berisi pendaftar Gratis menunggu tinjauan atau VIP menunggu bayar.", "warning");
                  return;
                }
                setDecision({ ids, kind: "approve", clear });
              }}
            >
              Konfirmasi terpilih
            </AdminButton>
            <AdminButton
              icon="download"
              className="min-h-10 border-white/20 bg-white/10 text-white hover:bg-white/20"
              onClick={() => {
                exportRows(sel, "pendaftaran-terpilih");
                clear();
              }}
            >
              Ekspor
            </AdminButton>
          </>
        )}
      />

      <p className="text-xs text-ink-muted">Data contoh — keputusan hanya tersimpan di tampilan ini (belum tersambung ke API-REG-07/08).</p>

      <SidePanel
        open={!!open}
        onClose={() => setOpenId(null)}
        wide
        title={open?.type === "FREE" && open.status === "PENDING_REVIEW" ? "Tinjau syarat Gratis" : "Detail pendaftaran"}
        subtitle={open && p ? `${open.id} · ${p.name}` : undefined}
        footer={
          open && (
            <>
              {open.status === "PENDING_REVIEW" ? (
                <>
                  <AdminButton variant="danger" icon="close" onClick={() => setDecision({ ids: [open.id], kind: "reject" })}>
                    Tolak
                  </AdminButton>
                  <AdminButton variant="primary" icon="check" onClick={() => setDecision({ ids: [open.id], kind: "approve" })}>
                    Setujui
                  </AdminButton>
                </>
              ) : (
                <>
                  {open.status === "DRAFT" && (
                    <AdminButton icon="send" onClick={() => toast(`Pengingat melengkapi syarat dikirim ke ${p?.name}.`, "info")}>
                      Ingatkan lengkapi syarat
                    </AdminButton>
                  )}
                  {open.status === "REJECTED" && (
                    <AdminButton icon="send" onClick={() => toast(`Pengingat perbaikan bukti dikirim ke ${p?.name}.`, "info")}>
                      Ingatkan perbaikan
                    </AdminButton>
                  )}
                  {open.status === "ACTIVE" && (
                    <AdminButton icon="bell" onClick={() => toast(`Notifikasi pendaftaran aktif dikirim ulang ke ${p?.name}.`, "info")}>
                      Kirim ulang notifikasi
                    </AdminButton>
                  )}
                  {next ? (
                    <AdminButton variant="primary" icon="arrowRight" onClick={() => setOpenId(next.id)}>
                      Tinjau berikutnya
                    </AdminButton>
                  ) : (
                    <AdminButton variant="primary" onClick={() => setOpenId(null)}>
                      Tutup
                    </AdminButton>
                  )}
                </>
              )}
            </>
          )
        }
      >
        {open && p && (
          <div className="flex flex-col gap-6">
            <div className="flex flex-wrap items-center gap-4 rounded-[24px] bg-canvas p-4">
              <Avatar name={p.name} size="lg" />
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="font-semibold tracking-tight">{p.name}</span>
                <span className="text-xs text-ink-muted">
                  {p.school} · {p.city} · {levelLabel[p.level]}
                </span>
                <span className="flex flex-wrap gap-1.5 pt-1">
                  <TypeBadge type={open.type} />
                  <StatusPill status={open.status} />
                </span>
              </div>
              <Link href="/admin/peserta" className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-brand-blue-deep">
                Profil peserta <Icon name="arrowRight" size={16} />
              </Link>
            </div>

            <Section title="Pendaftaran">
              <KV
                rows={[
                  ["Event", EVENT.name],
                  ["Dibuat", fmtDate(open.createdAt, true)],
                  ["Diajukan", open.submittedAt ? fmtDate(open.submittedAt, true) : "Belum diajukan"],
                  ["Diputuskan", open.decidedAt ? `${fmtDate(open.decidedAt, true)} · ${open.decidedBy}` : "—"],
                ]}
              />
              <div className="flex flex-col gap-1.5">
                <span className="text-xs text-ink-muted">
                  Mapel ({open.subjects.length}/{EVENT.maxSubjects})
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {open.subjects.map((s) => (
                    <span key={s} className="rounded-full bg-brand-blue-soft px-3 py-1 text-xs font-medium text-brand-blue-deep">
                      {s}
                    </span>
                  ))}
                </div>
              </div>
              {open.rejectReason && <Note tone="warning">Alasan penolakan: {open.rejectReason}</Note>}
            </Section>

            {open.type === "FREE" ? (
              <Section title={`Bukti syarat Gratis (${open.submissions.filter((s) => s.value).length}/${freeRequirements.length})`}>
                <ul className="flex flex-col gap-3">
                  {freeRequirements.map((def) => (
                    <ProofItem
                      key={def.id}
                      def={def}
                      sub={open.submissions.find((s) => s.reqId === def.id)}
                      onCopy={(t) => {
                        copyText(t);
                        toast("Tautan disalin.", "info");
                      }}
                      onRetry={() => {
                        setRegs((list) =>
                          list.map((r) =>
                            r.id === open.id ? { ...r, submissions: r.submissions.map((s) => ({ ...s, broken: false })) } : r,
                          ),
                        );
                        toast("Berkas berhasil dimuat ulang.");
                      }}
                    />
                  ))}
                </ul>
              </Section>
            ) : (
              <Section
                title="Pembayaran VIP"
                action={
                  <Link href="/admin/pembayaran" className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-brand-blue-deep">
                    Kelola <Icon name="arrowRight" size={16} />
                  </Link>
                }
              >
                {open.status === "AWAITING_PAYMENT" && (
                  <div className="flex flex-col gap-3 rounded-2xl bg-brand-navy p-4 text-white">
                    <span className="text-xs text-white/70">Tautan pembayaran peserta</span>
                    <span className="truncate font-medium">{payLink(open)}</span>
                    <div className="flex flex-wrap gap-2">
                      <AdminButton
                        variant="lime"
                        icon="qr"
                        onClick={() => {
                          copyText(payLink(open));
                          toast("Tautan pembayaran disalin.", "info");
                        }}
                      >
                        Salin tautan
                      </AdminButton>
                      <AdminButton
                        icon="send"
                        className="border-white/20 bg-white/10 text-white hover:bg-white/20"
                        onClick={() => toast(`Tautan pembayaran dikirim ulang ke WhatsApp & email ${p.name}.`, "info")}
                      >
                        Kirim ulang
                      </AdminButton>
                    </div>
                    <span className="text-xs text-white/70">
                      {livePay
                        ? `Tagihan ${livePay.reference} aktif hingga ${fmtDate(livePay.expiresAt, true)}.`
                        : "Belum ada tagihan aktif — peserta membuat tagihan baru dari tautan ini."}
                    </span>
                  </div>
                )}
                {pays.length ? (
                  <ul className="flex flex-col gap-2">
                    {pays.map((x) => (
                      <li key={x.id} className="flex flex-wrap items-center gap-3 rounded-2xl border border-line-soft p-3.5 text-sm">
                        <span className="flex min-w-0 flex-1 flex-col">
                          <span className="font-medium">{x.reference}</span>
                          <span className="text-xs text-ink-muted">Dibuat {fmtDate(x.createdAt, true)}</span>
                        </span>
                        <span className="tabular font-semibold">{rupiah(x.amount)}</span>
                        <StatusPill status={x.status} />
                        {x.anomaly && <StatusPill status="ANOMALY" />}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <EmptyBlock icon="card" title="Belum ada tagihan" />
                )}
              </Section>
            )}

            <Section title="Riwayat status">
              <Timeline items={open.history} />
            </Section>
          </div>
        )}
      </SidePanel>

      <ConfirmDialog
        open={!!decision}
        onClose={() => setDecision(null)}
        danger={decision?.kind === "reject"}
        requireReason={decision?.kind === "reject" || decisionVip > 0}
        title={
          decision?.kind === "reject"
            ? "Tolak pendaftaran Gratis?"
            : decision && decision.ids.length > 1
              ? `Konfirmasi ${decision.ids.length} pendaftaran?`
              : "Konfirmasi pendaftaran?"
        }
        text={
          decision?.kind === "reject" ? (
            "Peserta menerima alasan penolakan dan dapat memperbaiki bukti selama periode pendaftaran masih dibuka."
          ) : (
            <>
              {decisionFree > 0 && <>{decisionFree} Gratis disetujui (pastikan bukti screenshot sudah dicek). </>}
              {decisionVip > 0 && (
                <>
                  {decisionVip} VIP diverifikasi pembayarannya secara manual — <b>isi alasan & referensi mutasi</b>.{" "}
                </>
              )}
              Status menjadi Aktif dan mapel tampil di My Competition peserta.
            </>
          )
        }
        confirmLabel={decision?.kind === "reject" ? "Tolak" : "Konfirmasi"}
        onConfirm={(reason) => {
          if (!decision) return;
          decide(decision, reason);
          decision.clear?.();
        }}
      />
    </>
  );
}
