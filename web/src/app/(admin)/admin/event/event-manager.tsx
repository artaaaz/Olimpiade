"use client";

import Link from "next/link";
import { useState } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { Icon } from "@/components/ui/icon";
import { Badge, Note, ProgressBar, cx } from "@/components/ui/primitives";
import {
  AdminButton,
  AdminStat,
  ConfirmDialog,
  DataTable,
  RowAction,
  Segmented,
  SidePanel,
  StatusPill,
  TextInput,
  Toggle,
  fmtDate,
  rupiah,
  useToast,
  type Column,
} from "@/components/admin/kit";
import {
  adminEvents,
  defaultScoringRule,
  DEMO_NOW,
  type AdminEvent,
  type EventStatus,
} from "@/lib/sample/admin-data/events";
import { blankEvent, EventForm } from "./event-form";
import { examRange, freeModeLabel, publishChecks, statusTabs } from "./event-utils";

type Tab = "ALL" | EventStatus;
type DetailTab = "ringkasan" | "mapel" | "syarat" | "scoring" | "kelayakan";
type Pending = { kind: "publish" | "close" | "archive" | "delete"; event: AdminEvent } | null;

export function EventManager() {
  const toast = useToast();
  const [events, setEvents] = useState<AdminEvent[]>(adminEvents);
  const [tab, setTab] = useState<Tab>("ALL");
  const [detailId, setDetailId] = useState<string | null>(null);
  const [detailTab, setDetailTab] = useState<DetailTab>("ringkasan");
  const [form, setForm] = useState<{ event: AdminEvent; isNew: boolean } | null>(null);
  const [pending, setPending] = useState<Pending>(null);
  const [seq, setSeq] = useState(1);
  const [newReq, setNewReq] = useState("");

  const detail = events.find((e) => e.id === detailId) ?? null;
  const rows = tab === "ALL" ? events : events.filter((e) => e.status === tab);
  const activeEvents = events.filter((e) => ["PUBLISHED", "REGISTRATION_CLOSED", "ONGOING"].includes(e.status));
  const running = events.filter((e) => e.status === "PUBLISHED" || e.status === "REGISTRATION_CLOSED");
  const regs = running.reduce((n, e) => n + e.registrants, 0);
  const vip = running.reduce((n, e) => n + e.vip, 0);
  const revenue = running.reduce((n, e) => n + e.vip * e.vipPrice, 0);

  const patch = (id: string, p: Partial<AdminEvent>) =>
    setEvents((list) => list.map((e) => (e.id === id ? { ...e, ...p, updatedAt: DEMO_NOW } : e)));

  const openDetail = (e: AdminEvent, t: DetailTab = "ringkasan") => {
    setDetailId(e.id);
    setDetailTab(t);
  };

  const openCreate = () => {
    const id = `evt-new-${seq}`;
    setSeq((n) => n + 1);
    setForm({ event: blankEvent(id), isNew: true });
  };

  const duplicate = (e: AdminEvent) => {
    const id = `evt-copy-${seq}`;
    setSeq((n) => n + 1);
    let slug = `${e.slug}-salinan`;
    let k = 2;
    while (events.some((x) => x.slug === slug)) slug = `${e.slug}-salinan-${k++}`;
    const copy: AdminEvent = {
      ...e,
      id,
      name: `${e.name} (Salinan)`,
      slug,
      status: "DRAFT",
      registrants: 0,
      vip: 0,
      updatedAt: DEMO_NOW,
      subjects: e.subjects.map((s) => ({
        ...s,
        id: `${id}-${s.subjectId}`,
        windowStart: "",
        startClose: "",
        windowEnd: "",
        packageStatus: "DRAFT",
        windowStatus: "SCHEDULED",
        registered: 0,
        submitted: 0,
      })),
    };
    setEvents((list) => [copy, ...list]);
    toast(`Salinan draf dibuat: ${copy.name} — jadwal perlu diisi ulang`);
  };

  const tryPublish = (e: AdminEvent) => {
    const failed = publishChecks(e).filter((c) => c.blocking && !c.ok);
    if (failed.length) {
      openDetail(e, "kelayakan");
      toast(`Publikasi gagal: ${failed.length} butir kelayakan belum terpenuhi`, "danger");
      return;
    }
    setPending({ kind: "publish", event: e });
  };

  const columns: Column<AdminEvent>[] = [
    {
      key: "name",
      header: "Event",
      sortable: true,
      render: (e) => (
        <span className="flex min-w-0 flex-col">
          <span className="font-semibold">{e.name}</span>
          <span className="truncate text-xs text-ink-muted">/{e.slug}</span>
        </span>
      ),
    },
    {
      key: "levels",
      header: "Jenjang",
      value: (e) => e.levels.join(", "),
      render: (e) => (
        <span className="flex flex-wrap gap-1">
          {e.levels.map((l) => (
            <Badge key={l} tone="gray">
              {l}
            </Badge>
          ))}
        </span>
      ),
    },
    {
      key: "regOpen",
      header: "Periode daftar",
      sortable: true,
      value: (e) => e.regOpen,
      render: (e) => (
        <span className="text-[13px] whitespace-nowrap">
          {fmtDate(e.regOpen)} – {fmtDate(e.regClose)}
        </span>
      ),
    },
    {
      key: "exam",
      header: "Jadwal ujian",
      sortable: true,
      value: (e) => examRange(e)?.first ?? "",
      render: (e) => {
        const r = examRange(e);
        return r ? (
          <span className="text-[13px] whitespace-nowrap">
            {fmtDate(r.first)}
            {r.first.slice(0, 10) !== r.last.slice(0, 10) && ` – ${fmtDate(r.last)}`}
          </span>
        ) : (
          <span className="text-[13px] text-ink-muted">Belum dijadwalkan</span>
        );
      },
    },
    {
      key: "subjects",
      header: "Mapel",
      align: "right",
      sortable: true,
      secondary: true,
      value: (e) => e.subjects.length,
      render: (e) => <span className="tabular">{e.subjects.length}</span>,
    },
    {
      key: "registrants",
      header: "Pendaftar",
      align: "right",
      sortable: true,
      render: (e) => (
        <span className="flex flex-col items-end">
          <span className="tabular font-semibold">{e.registrants.toLocaleString("id-ID")}</span>
          {e.registrants > 0 && <span className="text-xs text-ink-muted">{e.vip.toLocaleString("id-ID")} VIP</span>}
        </span>
      ),
    },
    {
      key: "vipPrice",
      header: "Harga VIP",
      align: "right",
      sortable: true,
      secondary: true,
      render: (e) => <span className="tabular">{e.vipPrice ? rupiah(e.vipPrice) : "Gratis"}</span>,
    },
    { key: "status", header: "Status", sortable: true, render: (e) => <StatusPill status={e.status} /> },
  ];

  const footer = (e: AdminEvent) => {
    const edit = (
      <AdminButton icon="edit" onClick={() => setForm({ event: e, isNew: false })}>
        Ubah
      </AdminButton>
    );
    switch (e.status) {
      case "DRAFT":
        return (
          <>
            <AdminButton variant="ghost" icon="trash" onClick={() => setPending({ kind: "delete", event: e })}>
              Hapus draf
            </AdminButton>
            {edit}
            <AdminButton variant="primary" icon="send" onClick={() => tryPublish(e)}>
              Publikasikan
            </AdminButton>
          </>
        );
      case "PUBLISHED":
        return (
          <>
            {edit}
            <AdminButton icon="lock" onClick={() => setPending({ kind: "close", event: e })}>
              Tutup pendaftaran
            </AdminButton>
            <AdminButton variant="ghost" icon="layers" onClick={() => setPending({ kind: "archive", event: e })}>
              Arsipkan
            </AdminButton>
          </>
        );
      case "REGISTRATION_CLOSED":
        return (
          <>
            {edit}
            <AdminButton variant="ghost" icon="layers" onClick={() => setPending({ kind: "archive", event: e })}>
              Arsipkan
            </AdminButton>
          </>
        );
      case "ONGOING":
        return (
          <>
            {edit}
            <Link
              href="/admin/ujian"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-brand-navy px-4 text-sm font-medium text-white"
            >
              <Icon name="eye" size={18} />
              Monitor ujian
            </Link>
          </>
        );
      case "COMPLETED":
        return (
          <AdminButton icon="layers" onClick={() => setPending({ kind: "archive", event: e })}>
            Arsipkan
          </AdminButton>
        );
      default:
        return (
          <AdminButton icon="plus" onClick={() => duplicate(e)}>
            Duplikat sebagai draf
          </AdminButton>
        );
    }
  };

  return (
    <>
      <PageHeader
        title="Kelola Event"
        subtitle="Siklus event kompetisi: draf → terbit → pendaftaran ditutup → berlangsung → selesai."
        showBack={false}
      >
        <AdminButton variant="primary" icon="plus" onClick={openCreate}>
          Buat event
        </AdminButton>
      </PageHeader>

      <section aria-label="Ringkasan event" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <AdminStat label="Event aktif" value={activeEvents.length} hint={`${events.length} event total`} icon="flag" tone="navy" />
        <AdminStat
          label="Pendaftar event terbuka"
          value={regs.toLocaleString("id-ID")}
          hint={`${vip.toLocaleString("id-ID")} VIP · ${(regs - vip).toLocaleString("id-ID")} Gratis`}
          icon="user"
          tone="lime"
        />
        <AdminStat label="Pendapatan VIP (estimasi)" value={rupiah(revenue)} hint="QRIS lunas" icon="qr" tone="green" />
        <AdminStat
          label="Draf"
          value={events.filter((e) => e.status === "DRAFT").length}
          hint="Belum tampil publik"
          icon="edit"
          tone="amber"
        />
      </section>

      <Segmented
        id="event-status"
        label="Filter status event"
        value={tab}
        onChange={setTab}
        options={statusTabs.map((t) => ({
          ...t,
          count: t.value === "ALL" ? events.length : events.filter((e) => e.status === t.value).length,
        }))}
      />

      {events.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-[28px] bg-surface py-14 text-center">
          <Icon name="flag" size={28} className="text-ink-muted" />
          <p className="font-semibold">Belum ada event</p>
          <AdminButton variant="primary" icon="plus" onClick={openCreate}>
            Buat event
          </AdminButton>
        </div>
      ) : (
        <DataTable
          key={tab}
          rows={rows}
          columns={columns}
          getKey={(e) => e.id}
          searchText={(e) => `${e.name} ${e.slug} ${e.levels.join(" ")}`}
          searchPlaceholder="Cari nama atau slug event…"
          filters={[
            {
              key: "mode",
              label: "Mode Gratis",
              options: [
                { value: "REVIEW", label: freeModeLabel.REVIEW },
                { value: "AUTO_APPROVE", label: freeModeLabel.AUTO_APPROVE },
              ],
              get: (e) => e.freeMode,
            },
          ]}
          emptyText="Tidak ada event dengan status ini"
          exportName="daftar-event"
          onRowClick={(e) => openDetail(e)}
          rowActions={(e) => (
            <>
              <RowAction icon="eye" label={`Detail ${e.name}`} onClick={() => openDetail(e)} />
              <RowAction icon="edit" label={`Ubah ${e.name}`} onClick={() => setForm({ event: e, isNew: false })} />
              <RowAction icon="plus" label={`Duplikat ${e.name}`} onClick={() => duplicate(e)} />
            </>
          )}
        />
      )}

      <Note>
        Status Berlangsung dan Selesai diubah otomatis oleh worker berdasarkan jendela ujian. Semua perubahan event
        tercatat di audit log. Data contoh — belum tersimpan ke server.
      </Note>

      {/* Detail event */}
      <SidePanel
        open={detail !== null}
        onClose={() => setDetailId(null)}
        wide
        title={detail?.name ?? ""}
        subtitle={
          detail && (
            <span className="flex flex-wrap items-center gap-2">
              <StatusPill status={detail.status} />
              <span>Diperbarui {fmtDate(detail.updatedAt, true)}</span>
            </span>
          )
        }
        footer={detail && footer(detail)}
      >
        {detail && (
          <div className="flex flex-col gap-5">
            <Segmented<DetailTab>
              id="event-detail-tab"
              label="Bagian detail event"
              value={detailTab}
              onChange={setDetailTab}
              options={[
                { value: "ringkasan", label: "Ringkasan" },
                { value: "mapel", label: "Mapel & jadwal", count: detail.subjects.length },
                { value: "syarat", label: "Syarat Gratis" },
                { value: "scoring", label: "Scoring" },
                {
                  value: "kelayakan",
                  label: "Kelayakan",
                  count: publishChecks(detail).filter((c) => c.blocking && !c.ok).length,
                },
              ]}
            />
            {detailTab === "ringkasan" && <Summary e={detail} />}
            {detailTab === "mapel" && (
              <SubjectsTab
                e={detail}
                onEdit={() => setForm({ event: detail, isNew: false })}
              />
            )}
            {detailTab === "syarat" && (
              <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between gap-3 rounded-2xl bg-canvas p-4">
                  <span className="flex flex-col">
                    <span className="text-sm font-medium">Tanpa syarat</span>
                    <span className="text-xs text-ink-muted">
                      Panitia menyatakan pendaftaran Gratis tidak memerlukan bukti apa pun.
                    </span>
                  </span>
                  <Toggle
                    checked={detail.noRequirement}
                    label="Tanpa syarat Gratis"
                    onChange={(v) => {
                      patch(detail.id, { noRequirement: v });
                      toast(v ? "Event ditandai tanpa syarat Gratis" : "Syarat Gratis kembali diberlakukan", "info");
                    }}
                  />
                </div>
                <p className="text-sm text-ink-muted">
                  Mode: <span className="font-medium text-ink">{freeModeLabel[detail.freeMode]}</span>
                </p>
                {detail.freeRequirements.length === 0 ? (
                  <p className="rounded-2xl border border-dashed border-line p-4 text-center text-sm text-ink-muted">
                    Belum ada syarat Gratis.
                  </p>
                ) : (
                  <ol className="flex flex-col gap-2">
                    {detail.freeRequirements.map((r, i) => (
                      <li key={r} className="flex items-center gap-3 rounded-2xl border border-line-soft p-3">
                        <span className="flex size-8 flex-none items-center justify-center rounded-full bg-brand-blue-soft text-xs font-semibold text-brand-blue-deep">
                          {i + 1}
                        </span>
                        <span className="flex-1 text-sm">{r}</span>
                        <RowAction
                          icon="trash"
                          tone="danger"
                          label={`Hapus syarat ${i + 1}`}
                          onClick={() => {
                            patch(detail.id, { freeRequirements: detail.freeRequirements.filter((x) => x !== r) });
                            toast("Syarat dihapus", "warning");
                          }}
                        />
                      </li>
                    ))}
                  </ol>
                )}
                <form
                  className="flex flex-wrap gap-2"
                  onSubmit={(ev) => {
                    ev.preventDefault();
                    const t = newReq.trim();
                    if (t.length < 5) {
                      toast("Tulis syarat minimal 5 karakter", "warning");
                      return;
                    }
                    if (detail.freeRequirements.includes(t)) {
                      toast("Syarat ini sudah ada", "warning");
                      return;
                    }
                    patch(detail.id, { freeRequirements: [...detail.freeRequirements, t] });
                    setNewReq("");
                    toast("Syarat Gratis ditambahkan");
                  }}
                >
                  <TextInput
                    aria-label="Syarat baru"
                    value={newReq}
                    onChange={(ev) => setNewReq(ev.target.value)}
                    placeholder="mis. Mengikuti kanal YouTube Aksara Champion"
                    className="min-w-0 flex-[1_1_240px]"
                  />
                  <AdminButton type="submit" variant="primary" icon="plus">
                    Tambah syarat
                  </AdminButton>
                </form>
              </div>
            )}
            {detailTab === "scoring" && (
              <div className="flex flex-col gap-4">
                <div className="overflow-x-auto rounded-2xl border border-line-soft">
                  <table className="w-full min-w-[420px] text-left text-sm">
                    <caption className="sr-only">Aturan scoring per tingkat kesulitan</caption>
                    <thead>
                      <tr className="border-b border-line-soft text-xs text-ink-muted">
                        <th scope="col" className="p-3 font-medium">Nomor</th>
                        <th scope="col" className="p-3 font-medium">Tingkat</th>
                        <th scope="col" className="p-3 text-right font-medium">Soal</th>
                        <th scope="col" className="p-3 text-right font-medium">Bobot</th>
                        <th scope="col" className="p-3 text-right font-medium">Subtotal</th>
                      </tr>
                    </thead>
                    <tbody>
                      {defaultScoringRule.map((r) => (
                        <tr key={r.range} className="border-b border-line-soft last:border-0">
                          <td className="tabular p-3">{r.range}</td>
                          <td className="p-3">{r.level}</td>
                          <td className="tabular p-3 text-right">{r.count}</td>
                          <td className="tabular p-3 text-right">{r.weight}</td>
                          <td className="tabular p-3 text-right font-semibold">{r.count * r.weight}</td>
                        </tr>
                      ))}
                      <tr className="bg-canvas">
                        <td className="p-3 font-semibold" colSpan={2}>Total</td>
                        <td className="tabular p-3 text-right font-semibold">30</td>
                        <td />
                        <td className="tabular p-3 text-right font-semibold">102</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                <p className="text-sm text-ink-muted">Jawaban salah atau kosong bernilai 0, tanpa nilai negatif.</p>
                {detail.scoringRuleOk ? (
                  <div className="flex flex-wrap items-center gap-3">
                    <StatusPill status="ACTIVE" label="Diterapkan ke event" />
                    <AdminButton
                      variant="ghost"
                      icon="refresh"
                      onClick={() => {
                        patch(detail.id, { scoringRuleOk: false });
                        toast("Aturan scoring dilepas — event perlu aturan sebelum dipublikasikan", "warning");
                      }}
                      disabled={detail.status !== "DRAFT"}
                    >
                      Lepas aturan
                    </AdminButton>
                  </div>
                ) : (
                  <AdminButton
                    variant="primary"
                    icon="check"
                    onClick={() => {
                      patch(detail.id, {
                        scoringRuleOk: true,
                        subjects: detail.subjects.map((s) => ({ ...s, questionCount: 30 })),
                      });
                      toast("Aturan scoring bawaan (30 soal, maks. 102) diterapkan");
                    }}
                  >
                    Terapkan aturan bawaan
                  </AdminButton>
                )}
              </div>
            )}
            {detailTab === "kelayakan" && (
              <div className="flex flex-col gap-3">
                <ul className="flex flex-col gap-2">
                  {publishChecks(detail).map((c) => (
                    <li key={c.label} className="flex items-start gap-3 rounded-2xl border border-line-soft p-3.5">
                      <span
                        className={cx(
                          "flex size-8 flex-none items-center justify-center rounded-full",
                          c.ok ? "bg-success-soft text-success" : c.blocking ? "bg-danger-soft text-danger" : "bg-warning-soft text-warning",
                        )}
                      >
                        <Icon name={c.ok ? "check" : "warning"} size={16} />
                      </span>
                      <span className="flex flex-col">
                        <span className="text-sm font-medium">{c.label}</span>
                        <span className="text-xs text-ink-muted">{c.detail}</span>
                      </span>
                    </li>
                  ))}
                </ul>
                <Note>
                  Kesiapan paket soal (terkunci) diperiksa sebelum jendela ujian dibuka, bukan saat publikasi.
                </Note>
                <AdminButton
                  icon="refresh"
                  onClick={() => {
                    const failed = publishChecks(detail).filter((c) => c.blocking && !c.ok).length;
                    toast(
                      failed ? `${failed} butir wajib belum terpenuhi` : "Semua butir wajib terpenuhi — siap dipublikasikan",
                      failed ? "warning" : "success",
                    );
                  }}
                >
                  Jalankan pemeriksaan
                </AdminButton>
              </div>
            )}
          </div>
        )}
      </SidePanel>

      {form && (
        <EventForm
          key={form.event.id}
          initial={form.event}
          isNew={form.isNew}
          takenSlugs={events.filter((e) => e.id !== form.event.id).map((e) => e.slug)}
          onClose={() => setForm(null)}
          onSave={(saved) => {
            if (form.isNew) {
              setEvents((list) => [{ ...saved, updatedAt: DEMO_NOW }, ...list]);
              setTab("ALL");
              toast(`Event ${saved.name} dibuat sebagai draf`);
            } else {
              patch(saved.id, saved);
              toast(`Perubahan ${saved.name} disimpan`);
            }
            setForm(null);
          }}
        />
      )}

      <ConfirmDialog
        open={pending?.kind === "publish"}
        onClose={() => setPending(null)}
        title={`Publikasikan ${pending?.event.name ?? ""}?`}
        text="Semua butir kelayakan terpenuhi. Event akan tampil di website publik dan pendaftaran dibuka sesuai periode."
        confirmLabel="Publikasikan"
        onConfirm={() => {
          if (!pending) return;
          patch(pending.event.id, { status: "PUBLISHED" });
          toast(`${pending.event.name} terbit — pendaftaran dibuka sesuai periode`);
        }}
      />
      <ConfirmDialog
        open={pending?.kind === "close"}
        onClose={() => setPending(null)}
        title="Tutup pendaftaran lebih awal?"
        text={`Peserta baru tidak dapat mendaftar ke ${pending?.event.name ?? ""}. Tagihan VIP yang masih berjalan tetap dapat dilunasi hingga kedaluwarsa.`}
        confirmLabel="Tutup pendaftaran"
        danger
        requireReason
        onConfirm={(reason) => {
          if (!pending) return;
          patch(pending.event.id, { status: "REGISTRATION_CLOSED", regClose: DEMO_NOW });
          toast(`Pendaftaran ditutup. Alasan dicatat: "${reason}"`, "warning");
        }}
      />
      <ConfirmDialog
        open={pending?.kind === "archive"}
        onClose={() => setPending(null)}
        title={`Arsipkan ${pending?.event.name ?? ""}?`}
        text="Event disembunyikan dari daftar aktif dan website. Data pendaftaran, ujian, dan hasil tetap tersimpan."
        confirmLabel="Arsipkan"
        danger
        requireReason
        onConfirm={(reason) => {
          if (!pending) return;
          patch(pending.event.id, { status: "ARCHIVED" });
          toast(`Event diarsipkan (alasan: ${reason})`, "warning");
        }}
      />
      <ConfirmDialog
        open={pending?.kind === "delete"}
        onClose={() => setPending(null)}
        title={`Hapus draf ${pending?.event.name ?? ""}?`}
        text="Draf belum pernah terbit dan belum memiliki pendaftar, sehingga dapat dihapus permanen."
        confirmLabel="Hapus draf"
        danger
        onConfirm={() => {
          if (!pending) return;
          setEvents((list) => list.filter((e) => e.id !== pending.event.id));
          setDetailId(null);
          toast(`Draf ${pending.event.name} dihapus`, "warning");
        }}
      />
    </>
  );
}

/* ---------- Bagian detail ---------- */

function Summary({ e }: { e: AdminEvent }) {
  const toast = useToast();
  const range = examRange(e);
  const facts: [string, string][] = [
    ["Periode pendaftaran", `${fmtDate(e.regOpen, true)} – ${fmtDate(e.regClose, true)}`],
    ["Jadwal ujian", range ? `${fmtDate(range.first)} – ${fmtDate(range.last)}` : "Belum dijadwalkan"],
    ["Harga VIP", e.vipPrice ? `${rupiah(e.vipPrice)} · QRIS` : "Gratis"],
    ["Batas mapel", `Gratis ${e.maxFree} · VIP ${e.maxVip}`],
    ["Mode Gratis", freeModeLabel[e.freeMode]],
    ["Jenjang", e.levels.join(", ")],
  ];
  const vipPct = e.registrants ? Math.round((e.vip / e.registrants) * 100) : 0;
  return (
    <div className="flex flex-col gap-5">
      <p className="text-sm leading-relaxed text-ink-muted">{e.description}</p>
      <dl className="grid gap-3 sm:grid-cols-2">
        {facts.map(([k, v]) => (
          <div key={k} className="rounded-2xl bg-canvas p-3.5">
            <dt className="text-xs text-ink-muted">{k}</dt>
            <dd className="text-sm font-medium">{v}</dd>
          </div>
        ))}
      </dl>
      <div className="flex flex-col gap-2 rounded-2xl border border-line-soft p-4">
        <div className="flex items-baseline justify-between gap-3">
          <span className="text-sm font-medium">Pendaftar</span>
          <span className="tabular text-xl font-semibold tracking-tight">{e.registrants.toLocaleString("id-ID")}</span>
        </div>
        <ProgressBar value={vipPct} label="Proporsi VIP" />
        <span className="text-xs text-ink-muted">
          {e.vip.toLocaleString("id-ID")} VIP ({vipPct}%) · {(e.registrants - e.vip).toLocaleString("id-ID")} Gratis ·
          pendapatan {rupiah(e.vip * e.vipPrice)}
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-line-soft p-4">
        <span className="flex size-11 items-center justify-center rounded-2xl bg-danger-soft text-danger">
          <Icon name="book" size={20} />
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-sm font-medium">{e.guidebook?.name ?? "Buku panduan belum diunggah"}</span>
          <span className="text-xs text-ink-muted">
            {e.guidebook ? `PDF · ${(e.guidebook.sizeKb / 1024).toFixed(1).replace(".", ",")} MB` : "Disarankan sebelum publikasi"}
          </span>
        </span>
        {e.guidebook && (
          <AdminButton icon="download" onClick={() => toast(`Mengunduh ${e.guidebook?.name} (demo)`, "info")}>
            Unduh
          </AdminButton>
        )}
      </div>
    </div>
  );
}

function SubjectsTab({ e, onEdit }: { e: AdminEvent; onEdit: () => void }) {
  const groups = e.levels.map((code) => ({
    code,
    items: e.subjects
      .filter((s) => s.levelCode === code)
      .sort((a, b) => (a.windowStart || "z").localeCompare(b.windowStart || "z")),
  }));
  const locked = e.subjects.filter((s) => s.packageStatus === "LOCKED").length;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-sm text-ink-muted">
          Paket soal terkunci <span className="font-semibold text-ink">{locked}</span> dari {e.subjects.length}
        </span>
        <AdminButton icon="calendar" onClick={onEdit}>
          Atur jadwal
        </AdminButton>
      </div>
      {e.subjects.length === 0 && (
        <p className="rounded-2xl border border-dashed border-line p-6 text-center text-sm text-ink-muted">
          Belum ada mapel di event ini.
        </p>
      )}
      {groups
        .filter((g) => g.items.length)
        .map((g) => (
          <div key={g.code} className="flex flex-col gap-2">
            <h3 className="text-sm font-semibold tracking-tight">{g.items[0].levelName}</h3>
            <ul className="flex flex-col divide-y divide-line-soft rounded-2xl border border-line-soft">
              {g.items.map((s) => (
                  <li key={s.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 p-3">
                    <span className="min-w-0 flex-1 text-sm font-medium">{s.subjectName}</span>
                    <span className="text-xs text-ink-muted">
                      {s.windowStart
                        ? `${fmtDate(s.windowStart)} · ${s.windowStart.slice(11, 16)}–${s.windowEnd.slice(11, 16)}`
                        : "Belum dijadwalkan"}{" "}
                      · {s.duration} mnt · {s.questionCount} soal
                    </span>
                    <StatusPill status={s.packageStatus} label={`Paket ${STATUS_LABEL[s.packageStatus]}`} />
                  </li>
                ))}
            </ul>
          </div>
        ))}
    </div>
  );
}

const STATUS_LABEL = { DRAFT: "draf", REVIEW: "ditinjau", APPROVED: "disetujui", LOCKED: "terkunci" } as const;
