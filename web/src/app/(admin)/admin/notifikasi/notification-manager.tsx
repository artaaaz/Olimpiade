"use client";

import { useEffect, useRef, useState } from "react";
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
  StatusPill,
  TextArea,
  TextInput,
  Toggle,
  fmtDate,
  useToast,
  type Column,
} from "@/components/admin/kit";
import { Card, Note, ProgressBar, cx } from "@/components/ui/primitives";
import { Icon } from "@/components/ui/icon";
import { adminEventOptions, eventName, jenjangList, type JenjangKey } from "@/lib/sample/admin-data/pengumuman";
import {
  ALL_PARTICIPANT_ACCOUNTS,
  EMAIL_RATE_PER_MIN,
  TEMPLATE_VARS,
  broadcasts as seedBroadcasts,
  channelLabel,
  deliveries as seedDeliveries,
  notifTemplates,
  recipientBase,
  statusShare,
  typeShare,
  type Broadcast,
  type Channel,
  type Delivery,
  type NotifTemplate,
  type RegStatusFilter,
  type RegTypeFilter,
} from "@/lib/sample/admin-data/notifikasi";

type Tab = "compose" | "history" | "log" | "templates";

type Composer = {
  audience: "ALL_PARTICIPANTS" | "EVENT_PARTICIPANTS";
  eventId: string;
  jenjang: JenjangKey[];
  regStatus: RegStatusFilter;
  regType: RegTypeFilter;
  email: boolean;
  inApp: boolean;
  title: string;
  body: string;
  mode: "now" | "schedule";
  when: string;
};

const initialComposer: Composer = {
  audience: "EVENT_PARTICIPANTS",
  eventId: "evt-des26",
  jenjang: [],
  regStatus: "ACTIVE",
  regType: "ALL",
  email: true,
  inApp: true,
  title: "",
  body: "",
  mode: "now",
  when: "",
};

const regStatusLabel: Record<RegStatusFilter, string> = {
  ALL: "Semua status",
  ACTIVE: "Aktif",
  AWAITING_PAYMENT: "Menunggu bayar",
  PENDING_REVIEW: "Menunggu review",
};
const regTypeLabel: Record<RegTypeFilter, string> = { ALL: "VIP & Gratis", VIP: "VIP", GRATIS: "Gratis" };

const sampleVars: Record<string, string> = {
  nama: "Nadia Putri Ramadhani",
  event: "Aksara Champion Desember 2026",
  jenjang: "SMP/MTs",
  tanggal_ujian: "27 Desember 2026 pukul 08.00 WIB",
  tautan: "https://aksarachampion.id/dashboard",
};

const varRe = /\{\{\s*([a-zA-Z_]+)\s*\}\}/g;
function invalidVars(text: string) {
  const bad = new Set<string>();
  for (const m of text.matchAll(varRe)) if (!(TEMPLATE_VARS as readonly string[]).includes(m[1])) bad.add(m[1]);
  // Kurung kurawal tak seimbang
  if ((text.match(/\{\{/g)?.length ?? 0) !== (text.match(/\}\}/g)?.length ?? 0)) bad.add("kurung kurawal tidak seimbang");
  return [...bad];
}
const fill = (text: string) => text.replace(varRe, (_, k: string) => sampleVars[k] ?? `{{${k}}}`);

function estimate(c: Composer) {
  const desBase = recipientBase["evt-des26"];
  const desTotal = jenjangList.reduce((s, j) => s + desBase[j], 0);
  if (c.audience === "ALL_PARTICIPANTS") {
    if (!c.jenjang.length) return ALL_PARTICIPANT_ACCOUNTS;
    const share = c.jenjang.reduce((s, j) => s + desBase[j], 0) / desTotal;
    return Math.round(ALL_PARTICIPANT_ACCOUNTS * share);
  }
  const base = recipientBase[c.eventId];
  if (!base) return 0;
  const n = (c.jenjang.length ? c.jenjang : jenjangList).reduce((s, j) => s + base[j], 0);
  const st = c.regStatus === "ALL" ? 1 : statusShare[c.regStatus];
  const tp = c.regType === "ALL" ? 1 : typeShare[c.regType];
  return Math.round(n * st * tp);
}

function audienceSummary(c: Composer) {
  if (c.audience === "ALL_PARTICIPANTS") return `Semua peserta${c.jenjang.length ? ` · ${c.jenjang.join(", ")}` : ""}`;
  const parts = [eventName(c.eventId).replace("Aksara Champion ", "")];
  if (c.jenjang.length) parts.push(c.jenjang.join(", "));
  if (c.regStatus !== "ALL") parts.push(regStatusLabel[c.regStatus]);
  if (c.regType !== "ALL") parts.push(regTypeLabel[c.regType]);
  return parts.join(" · ");
}

export function NotificationManager() {
  const toast = useToast();
  const [tab, setTab] = useState<Tab>("compose");
  const [c, setC] = useState<Composer>(initialComposer);
  const [touched, setTouched] = useState(false);
  const [previewCh, setPreviewCh] = useState<Channel>("EMAIL");
  const [confirmSend, setConfirmSend] = useState(false);
  const [history, setHistory] = useState<Broadcast[]>(seedBroadcasts);
  const [log, setLog] = useState<Delivery[]>(seedDeliveries);
  const [templates, setTemplates] = useState<NotifTemplate[]>(notifTemplates);
  const [detail, setDetail] = useState<Broadcast | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Broadcast | null>(null);
  const [tplEdit, setTplEdit] = useState<NotifTemplate | null>(null);
  const timers = useRef<Set<ReturnType<typeof setInterval>>>(new Set());

  useEffect(() => {
    const t = timers.current;
    return () => t.forEach((id) => clearInterval(id));
  }, []);

  const recipients = estimate(c);
  const channels: Channel[] = [...(c.email ? (["EMAIL"] as Channel[]) : []), ...(c.inApp ? (["IN_APP"] as Channel[]) : [])];
  const badVars = invalidVars(`${c.title} ${c.body}`);
  const errors = {
    title: c.title.trim().length < 3 ? "Judul minimal 3 karakter" : "",
    body: !c.body.trim() ? "Isi pesan wajib diisi" : badVars.length ? `Template tidak valid: ${badVars.join(", ")}` : "",
    channels: channels.length ? "" : "Pilih minimal satu kanal",
    when: c.mode === "schedule" && !c.when ? "Pilih waktu kirim" : "",
    recipients: recipients === 0 ? "Tidak ada penerima sesuai filter" : "",
  };
  const emailMinutes = c.email ? Math.ceil(recipients / EMAIL_RATE_PER_MIN) : 0;

  const failedLog = log.filter((d) => d.status === "FAILED");
  const doneBroadcasts = history.filter((b) => b.status === "DONE" || b.status === "FAILED");
  const totalSent = doneBroadcasts.reduce((s, b) => s + b.sent, 0);
  const totalAttempted = doneBroadcasts.reduce((s, b) => s + b.sent + b.failed, 0);
  const deliveryRate = totalAttempted ? (totalSent / totalAttempted) * 100 : 0;
  const scheduledCount = history.filter((b) => b.status === "SCHEDULED").length;

  /* ---------- kirim ---------- */
  const trySend = () => {
    setTouched(true);
    const first = Object.values(errors).find(Boolean);
    if (first) {
      toast(first, "danger");
      return;
    }
    if (c.mode === "schedule" && new Date(`${c.when}:00+07:00`).getTime() <= Date.now()) {
      toast("Waktu kirim harus setelah sekarang", "danger");
      return;
    }
    setConfirmSend(true);
  };

  const runProgress = (id: string, total: number) => {
    const step = Math.max(1, Math.ceil(total / 6));
    const timer = setInterval(() => {
      setHistory((l) =>
        l.map((b) => {
          if (b.id !== id || b.status !== "RUNNING") return b;
          const failed = b.channels.includes("EMAIL") ? b.failed + (b.sent + step >= total ? Math.round(total * 0.004) : 0) : b.failed;
          const sent = Math.min(total - failed, b.sent + step);
          const done = sent + failed >= total;
          return { ...b, sent, failed, status: done ? "DONE" : "RUNNING", opened: done ? Math.round(sent * 0.12) : b.opened };
        }),
      );
    }, 700);
    timers.current.add(timer);
    setTimeout(() => {
      clearInterval(timer);
      timers.current.delete(timer);
      toast("Broadcast selesai dikirim", "success");
    }, 700 * 7 + 50);
  };

  const doSend = () => {
    const id = `bc-new-${history.length + 1}`;
    const scheduled = c.mode === "schedule";
    const b: Broadcast = {
      id,
      title: c.title.trim(),
      body: c.body.trim(),
      audienceLabel: audienceSummary(c),
      channels,
      recipients,
      sent: 0,
      failed: 0,
      opened: 0,
      status: scheduled ? "SCHEDULED" : "RUNNING",
      scheduledAt: scheduled ? `${c.when}:00+07:00` : null,
      createdAt: new Date().toISOString(),
      createdBy: "Anda",
    };
    setHistory((l) => [b, ...l]);
    if (scheduled) {
      toast(`Broadcast dijadwalkan ${fmtDate(b.scheduledAt!, true)} untuk ${recipients.toLocaleString("id-ID")} penerima`, "success");
    } else {
      toast(`Broadcast dikirim bertahap ke ${recipients.toLocaleString("id-ID")} penerima`, "info");
      runProgress(id, recipients * channels.length);
    }
    setC(initialComposer);
    setTouched(false);
    setTab("history");
  };

  /* ---------- kirim ulang ---------- */
  const retry = (ids: string[]) => {
    const targets = log.filter((d) => ids.includes(d.id) && d.status === "FAILED");
    const capped = targets.filter((d) => d.attempts >= 3);
    const ok = targets.filter((d) => d.attempts < 3);
    if (!ok.length) {
      toast(capped.length ? "Batas retry 3× tercapai untuk pengiriman terpilih" : "Tidak ada pengiriman gagal yang dipilih", "warning");
      return;
    }
    const okIds = new Set(ok.map((d) => d.id));
    setLog((l) => l.map((d) => (okIds.has(d.id) ? { ...d, status: "QUEUED", attempts: d.attempts + 1, error: null } : d)));
    toast(`${ok.length} pengiriman dimasukkan ke antrean ulang${capped.length ? ` · ${capped.length} dilewati (maks. 3×)` : ""}`, "info");
    setTimeout(() => {
      setLog((l) =>
        l.map((d) => {
          if (!okIds.has(d.id)) return d;
          const hard = d.email.startsWith("muhammad") || d.email.startsWith("siti");
          return hard
            ? { ...d, status: "FAILED", error: "550 Mailbox tidak ditemukan (hard bounce)", at: new Date().toISOString() }
            : { ...d, status: "SENT", at: new Date().toISOString() };
        }),
      );
      toast("Kirim ulang selesai — cek status terbaru di log", "success");
    }, 1500);
  };

  /* ---------- kolom ---------- */
  const historyCols: Column<Broadcast>[] = [
    {
      key: "title",
      header: "Broadcast",
      sortable: true,
      value: (b) => b.title,
      render: (b) => (
        <span className="flex flex-col">
          <span className="font-medium">{b.title}</span>
          <span className="text-xs text-ink-muted">{b.audienceLabel}</span>
        </span>
      ),
    },
    { key: "ch", header: "Kanal", value: (b) => b.channels.map((x) => channelLabel[x]).join(" + "), render: (b) => <span className="text-ink-muted">{b.channels.map((x) => channelLabel[x]).join(" + ")}</span> },
    { key: "rcp", header: "Penerima", align: "right", sortable: true, value: (b) => b.recipients, render: (b) => <span className="tabular">{b.recipients.toLocaleString("id-ID")}</span> },
    {
      key: "prog",
      header: "Terkirim",
      value: (b) => b.sent,
      render: (b) => {
        const total = b.recipients * b.channels.length;
        return (
          <span className="flex min-w-[140px] flex-col gap-1">
            <span className="tabular text-xs">
              {b.sent.toLocaleString("id-ID")}
              {b.failed > 0 && <span className="text-danger"> · {b.failed.toLocaleString("id-ID")} gagal</span>}
            </span>
            <ProgressBar value={b.sent + b.failed} max={total || 1} label={`Progres ${b.title}`} barClassName={b.failed / (total || 1) > 0.05 ? "bg-danger" : "bg-brand-blue"} />
          </span>
        );
      },
    },
    { key: "status", header: "Status", value: (b) => b.status, render: (b) => <StatusPill status={b.status} /> },
    {
      key: "at",
      header: "Waktu",
      sortable: true,
      secondary: true,
      value: (b) => b.scheduledAt ?? b.createdAt,
      render: (b) => <span className="text-ink-muted">{fmtDate(b.scheduledAt ?? b.createdAt, true)}</span>,
    },
  ];

  const logCols: Column<Delivery>[] = [
    { key: "at", header: "Waktu", sortable: true, value: (d) => d.at, render: (d) => <span className="text-ink-muted">{fmtDate(d.at, true)}</span> },
    {
      key: "to",
      header: "Penerima",
      sortable: true,
      value: (d) => d.recipient,
      render: (d) => (
        <span className="flex flex-col">
          <span className="font-medium">{d.recipient}</span>
          <span className="text-xs text-ink-muted">{d.email}</span>
        </span>
      ),
    },
    { key: "subj", header: "Subjek", value: (d) => d.subject },
    { key: "ch", header: "Kanal", value: (d) => channelLabel[d.channel] },
    { key: "status", header: "Status", value: (d) => d.status, render: (d) => <StatusPill status={d.status} /> },
    { key: "att", header: "Percobaan", align: "right", secondary: true, value: (d) => d.attempts, render: (d) => <span className="tabular">{d.attempts}/3</span> },
    { key: "err", header: "Keterangan", secondary: true, value: (d) => d.error ?? "", render: (d) => <span className="text-xs text-danger">{d.error ?? ""}</span> },
  ];

  const insertVar = (v: string) => setC((s) => ({ ...s, body: `${s.body}{{${v}}}` }));
  const applyTemplate = (t: NotifTemplate) => {
    setC((s) => ({ ...s, title: t.subject, body: t.body, email: t.channels.includes("EMAIL"), inApp: t.channels.includes("IN_APP") }));
    setTab("compose");
    toast(`Template "${t.name}" dimuat ke formulir broadcast`, "info");
  };

  return (
    <>
      <PageHeader title="Notifikasi" subtitle="Kirim broadcast email & in-app, pantau pengiriman, dan kelola template." showBack={false}>
        <AdminButton icon="refresh" onClick={() => retry(failedLog.map((d) => d.id))} disabled={failedLog.length === 0}>
          Kirim ulang gagal ({failedLog.length})
        </AdminButton>
        <AdminButton variant="primary" icon="send" onClick={() => setTab("compose")}>
          Broadcast baru
        </AdminButton>
      </PageHeader>

      <section aria-label="Ringkasan notifikasi" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <AdminStat label="Pesan terkirim" value={totalSent.toLocaleString("id-ID")} hint={`${doneBroadcasts.length} broadcast selesai`} icon="send" tone="blue" />
        <AdminStat label="Tingkat terkirim" value={`${deliveryRate.toLocaleString("id-ID", { maximumFractionDigits: 1 })}%`} hint="Terkirim ÷ total percobaan" icon="check" tone="green" />
        <AdminStat label="Gagal di log" value={failedLog.length} hint="Retry maks. 3× per pesan" icon="warning" tone={failedLog.length ? "red" : "green"} />
        <AdminStat label="Terjadwal" value={scheduledCount} hint="Menunggu waktu kirim" icon="clock" tone="lime" />
      </section>

      <Segmented
        id="notif-tab"
        label="Bagian notifikasi"
        value={tab}
        onChange={setTab}
        options={[
          { value: "compose", label: "Kirim broadcast" },
          { value: "history", label: "Riwayat", count: history.length },
          { value: "log", label: "Log pengiriman", count: log.length },
          { value: "templates", label: "Template", count: templates.length },
        ]}
      />

      {tab === "compose" && (
        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
          <Card className="flex flex-col gap-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-semibold tracking-tight">Formulir broadcast</h2>
              <label className="flex items-center gap-2">
                <span className="sr-only">Muat template</span>
                <SelectInput
                  value=""
                  onChange={(e) => {
                    const t = templates.find((x) => x.id === e.target.value);
                    if (t) applyTemplate(t);
                  }}
                  options={[{ value: "", label: "Muat dari template…" }, ...templates.filter((t) => t.active).map((t) => ({ value: t.id, label: t.name }))]}
                  className="h-11 w-56"
                />
              </label>
            </div>

            {/* Audiens */}
            <fieldset className="flex flex-col gap-3">
              <legend className="mb-1 text-[13px] font-medium">Audiens</legend>
              <Segmented
                id="notif-aud"
                label="Audiens"
                value={c.audience}
                onChange={(v) => setC({ ...c, audience: v })}
                options={[
                  { value: "EVENT_PARTICIPANTS", label: "Peserta event" },
                  { value: "ALL_PARTICIPANTS", label: "Semua peserta" },
                ]}
              />
              {c.audience === "EVENT_PARTICIPANTS" && (
                <div className="grid gap-4 sm:grid-cols-3">
                  <Field label="Event">
                    {(id) => <SelectInput id={id} value={c.eventId} onChange={(e) => setC({ ...c, eventId: e.target.value })} options={adminEventOptions.map((e) => ({ value: e.id, label: e.name.replace("Aksara Champion ", "") }))} />}
                  </Field>
                  <Field label="Status pendaftaran">
                    {(id) => (
                      <SelectInput id={id} value={c.regStatus} onChange={(e) => setC({ ...c, regStatus: e.target.value as RegStatusFilter })} options={(Object.keys(regStatusLabel) as RegStatusFilter[]).map((k) => ({ value: k, label: regStatusLabel[k] }))} />
                    )}
                  </Field>
                  <Field label="Jenis">
                    {(id) => (
                      <SelectInput id={id} value={c.regType} onChange={(e) => setC({ ...c, regType: e.target.value as RegTypeFilter })} options={(Object.keys(regTypeLabel) as RegTypeFilter[]).map((k) => ({ value: k, label: regTypeLabel[k] }))} />
                    )}
                  </Field>
                </div>
              )}
              <div className="flex flex-wrap gap-2">
                {jenjangList.map((j) => {
                  const on = c.jenjang.includes(j);
                  return (
                    <button
                      key={j}
                      type="button"
                      aria-pressed={on}
                      onClick={() => setC({ ...c, jenjang: on ? c.jenjang.filter((x) => x !== j) : [...c.jenjang, j] })}
                      className={cx("min-h-11 rounded-full border px-4 text-sm transition", on ? "border-brand-navy bg-brand-navy text-white" : "border-line bg-surface hover:bg-canvas")}
                    >
                      {j}
                    </button>
                  );
                })}
              </div>
              <span className="text-xs text-ink-muted">{c.jenjang.length ? "Jenjang dipilih" : "Tidak memilih jenjang = semua jenjang"}</span>
            </fieldset>

            {/* Kanal */}
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1 text-[13px] font-medium">Kanal</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {[
                  { key: "email" as const, label: "Email", hint: `Bertahap ${EMAIL_RATE_PER_MIN}/menit (limit provider)`, icon: "mail" as const },
                  { key: "inApp" as const, label: "In-app", hint: "Muncul di lonceng notifikasi", icon: "bell" as const },
                ].map((k) => (
                  <div key={k.key} className="flex min-h-11 items-center justify-between gap-3 rounded-2xl bg-canvas px-4 py-3">
                    <span className="flex items-center gap-3">
                      <Icon name={k.icon} size={18} className="text-ink-muted" />
                      <span className="flex flex-col">
                        <span className="text-sm font-medium">{k.label}</span>
                        <span className="text-xs text-ink-muted">{k.hint}</span>
                      </span>
                    </span>
                    <Toggle checked={c[k.key]} onChange={(v) => setC({ ...c, [k.key]: v })} label={`Kanal ${k.label}`} />
                  </div>
                ))}
              </div>
              {touched && errors.channels && <span className="text-xs text-danger">{errors.channels}</span>}
              <span className="text-xs text-ink-muted">WhatsApp otomatis belum tersedia (DEC-17).</span>
            </fieldset>

            <Field label="Judul / subjek" hint={touched && errors.title ? <span className="text-danger">{errors.title}</span> : undefined}>
              {(id) => <TextInput id={id} value={c.title} maxLength={150} onChange={(e) => setC({ ...c, title: e.target.value })} placeholder="mis. Tryout daring 20 Desember 2026" />}
            </Field>
            <Field
              label="Isi pesan"
              hint={
                errors.body && (touched || badVars.length) ? (
                  <span className="text-danger">{errors.body}</span>
                ) : (
                  "Gunakan variabel untuk personalisasi."
                )
              }
            >
              {(id) => <TextArea id={id} rows={6} value={c.body} onChange={(e) => setC({ ...c, body: e.target.value })} placeholder="Halo {{nama}}, …" />}
            </Field>
            <div className="-mt-2 flex flex-wrap gap-1.5">
              {TEMPLATE_VARS.map((v) => (
                <button key={v} type="button" onClick={() => insertVar(v)} className="min-h-9 rounded-full bg-brand-blue-soft px-3 font-mono text-xs text-brand-blue-deep hover:brightness-95">
                  {`{{${v}}}`}
                </button>
              ))}
            </div>

            <div className="flex flex-col gap-3">
              <span className="text-[13px] font-medium">Waktu kirim</span>
              <Segmented
                id="notif-mode"
                label="Waktu kirim"
                value={c.mode}
                onChange={(v) => setC({ ...c, mode: v })}
                options={[
                  { value: "now", label: "Kirim sekarang" },
                  { value: "schedule", label: "Jadwalkan" },
                ]}
              />
              {c.mode === "schedule" && (
                <Field label="Tanggal & jam (WIB)" hint={touched && errors.when ? <span className="text-danger">{errors.when}</span> : undefined}>
                  {(id) => <TextInput id={id} type="datetime-local" value={c.when} onChange={(e) => setC({ ...c, when: e.target.value })} />}
                </Field>
              )}
            </div>

            <div className="flex flex-wrap justify-end gap-2 border-t border-line-soft pt-4">
              <AdminButton
                onClick={() => {
                  setC(initialComposer);
                  setTouched(false);
                  toast("Formulir dikosongkan", "info");
                }}
              >
                Reset
              </AdminButton>
              <AdminButton
                icon="mail"
                onClick={() => (errors.title || errors.body ? toast("Lengkapi judul dan isi sebelum kirim tes", "warning") : toast("Pesan tes dikirim ke email Anda (panitia)", "success"))}
              >
                Kirim tes ke saya
              </AdminButton>
              <AdminButton variant="primary" icon={c.mode === "now" ? "send" : "clock"} onClick={trySend}>
                {c.mode === "now" ? "Kirim broadcast" : "Jadwalkan broadcast"}
              </AdminButton>
            </div>
          </Card>

          {/* Pratinjau & estimasi */}
          <div className="flex flex-col gap-6 xl:sticky xl:top-24">
            <Card className="flex flex-col gap-3">
              <span className="text-[13px] text-ink-muted">Perkiraan penerima</span>
              <span className="tabular text-4xl font-semibold tracking-tight">{recipients.toLocaleString("id-ID")}</span>
              <span className="text-sm text-ink-muted">{audienceSummary(c)}</span>
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div className="rounded-2xl bg-canvas p-3">
                  <span className="block text-xs text-ink-muted">Total pesan</span>
                  <span className="tabular font-semibold">{(recipients * channels.length).toLocaleString("id-ID")}</span>
                </div>
                <div className="rounded-2xl bg-canvas p-3">
                  <span className="block text-xs text-ink-muted">Estimasi durasi email</span>
                  <span className="tabular font-semibold">{c.email ? `± ${emailMinutes} menit` : "—"}</span>
                </div>
              </div>
              {c.email && recipients > EMAIL_RATE_PER_MIN * 5 && (
                <Note tone="warning">Jumlah besar: email dikirim bertahap sesuai limit provider ({EMAIL_RATE_PER_MIN}/menit).</Note>
              )}
            </Card>

            <Card className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-semibold tracking-tight">Pratinjau</h2>
                <Segmented
                  id="notif-prev"
                  label="Kanal pratinjau"
                  value={previewCh}
                  onChange={setPreviewCh}
                  options={[
                    { value: "EMAIL", label: "Email" },
                    { value: "IN_APP", label: "In-app" },
                  ]}
                />
              </div>
              {previewCh === "EMAIL" ? (
                <div className="overflow-hidden rounded-2xl border border-line-soft">
                  <div className="flex flex-col gap-0.5 border-b border-line-soft bg-canvas px-4 py-3 text-xs text-ink-muted">
                    <span>Dari: Aksara Champion &lt;noreply@aksarachampion.id&gt;</span>
                    <span>Kepada: {sampleVars.nama}</span>
                    <span className="text-sm font-medium text-ink">{fill(c.title) || "Subjek email"}</span>
                  </div>
                  <div className="flex flex-col gap-3 p-4">
                    <span className="inline-flex w-fit rounded-lg bg-brand-navy px-2.5 py-1 text-xs font-semibold text-brand-lime">AKSARA CHAMPION</span>
                    <p className="text-sm leading-relaxed whitespace-pre-line">{fill(c.body) || "Isi pesan akan tampil di sini."}</p>
                    <span className="inline-flex min-h-10 w-fit items-center rounded-full bg-brand-blue px-4 text-sm font-medium text-white">Buka dashboard</span>
                    <span className="text-xs text-ink-muted">Anda menerima email ini karena terdaftar di Aksara Champion.</span>
                  </div>
                </div>
              ) : (
                <div className="flex items-start gap-3 rounded-2xl border border-line-soft p-4">
                  <span className="flex size-10 flex-none items-center justify-center rounded-xl bg-brand-blue-soft text-brand-blue-deep">
                    <Icon name="bell" size={18} />
                  </span>
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <span className="text-sm font-medium">{fill(c.title) || "Judul notifikasi"}</span>
                    <span className="line-clamp-3 text-sm text-ink-muted">{fill(c.body) || "Isi pesan akan tampil di sini."}</span>
                    <span className="text-xs text-ink-muted">Baru saja</span>
                  </span>
                </div>
              )}
              <span className="text-xs text-ink-muted">Variabel diisi dengan contoh data peserta.</span>
            </Card>
          </div>
        </div>
      )}

      {tab === "history" && (
        <DataTable
          rows={history}
          columns={historyCols}
          getKey={(b) => b.id}
          searchText={(b) => `${b.title} ${b.audienceLabel} ${b.createdBy}`}
          searchPlaceholder="Cari broadcast…"
          filters={[
            {
              key: "st",
              label: "Status",
              options: [
                { value: "DONE", label: "Selesai" },
                { value: "RUNNING", label: "Berjalan" },
                { value: "SCHEDULED", label: "Terjadwal" },
                { value: "FAILED", label: "Gagal" },
                { value: "CANCELLED", label: "Dibatalkan" },
              ],
              get: (b) => b.status,
            },
            { key: "ch", label: "Kanal", options: [{ value: "EMAIL", label: "Email" }, { value: "IN_APP", label: "In-app" }], get: (b) => (b.channels.length > 1 ? "EMAIL" : b.channels[0]) },
          ]}
          emptyText="Belum ada pengiriman"
          onRowClick={setDetail}
          rowActions={(b) => (
            <>
              <RowAction icon="eye" label="Detail" onClick={() => setDetail(b)} />
              {b.status === "SCHEDULED" && <RowAction icon="close" tone="danger" label="Batalkan jadwal" onClick={() => setCancelTarget(b)} />}
              {b.failed > 0 && (
                <RowAction
                  icon="refresh"
                  label="Kirim ulang yang gagal"
                  onClick={() => {
                    const ids = log.filter((d) => d.broadcastId === b.id && d.status === "FAILED").map((d) => d.id);
                    if (ids.length) retry(ids);
                    else {
                      setHistory((l) => l.map((x) => (x.id === b.id ? { ...x, sent: x.sent + Math.round(x.failed * 0.8), failed: x.failed - Math.round(x.failed * 0.8), status: "DONE" } : x)));
                      toast(`${Math.round(b.failed * 0.8).toLocaleString("id-ID")} pesan gagal berhasil dikirim ulang`, "success");
                    }
                  }}
                />
              )}
            </>
          )}
          exportName="riwayat-broadcast"
        />
      )}

      {tab === "log" && (
        <DataTable
          rows={log}
          columns={logCols}
          getKey={(d) => d.id}
          searchText={(d) => `${d.recipient} ${d.email} ${d.subject} ${d.error ?? ""}`}
          searchPlaceholder="Cari penerima, email, subjek…"
          filters={[
            { key: "st", label: "Status", options: [{ value: "SENT", label: "Terkirim" }, { value: "FAILED", label: "Gagal" }, { value: "QUEUED", label: "Antre" }], get: (d) => d.status },
            { key: "ch", label: "Kanal", options: [{ value: "EMAIL", label: "Email" }, { value: "IN_APP", label: "In-app" }], get: (d) => d.channel },
          ]}
          pageSize={15}
          emptyText="Belum ada pengiriman"
          selectable
          bulkActions={(sel, clear) => (
            <AdminButton
              variant="lime"
              icon="refresh"
              onClick={() => {
                retry(sel.map((d) => d.id));
                clear();
              }}
            >
              Kirim ulang yang gagal
            </AdminButton>
          )}
          rowActions={(d) =>
            d.status === "FAILED" ? (
              <RowAction icon="refresh" label={`Kirim ulang ke ${d.recipient}`} onClick={() => retry([d.id])} />
            ) : (
              <RowAction
                icon="info"
                label="Detail pengiriman"
                onClick={() => toast(`${channelLabel[d.channel]} ke ${d.recipient}: ${d.status === "SENT" ? "terkirim" : "menunggu antrean"} (${fmtDate(d.at, true)})`, "info")}
              />
            )
          }
          exportName="log-pengiriman-notifikasi"
        />
      )}

      {tab === "templates" && (
        <DataTable
          rows={templates}
          columns={[
            {
              key: "name",
              header: "Template",
              sortable: true,
              value: (t) => t.name,
              render: (t) => (
                <span className="flex flex-col">
                  <span className="font-medium">{t.name}</span>
                  <span className="text-xs text-ink-muted">Pemicu: {t.trigger}</span>
                </span>
              ),
            },
            { key: "subject", header: "Subjek", value: (t) => t.subject, render: (t) => <span className="text-ink-muted">{t.subject}</span> },
            { key: "ch", header: "Kanal", value: (t) => t.channels.map((x) => channelLabel[x]).join(" + ") },
            { key: "type", header: "Jenis", secondary: true, value: (t) => (t.transactional ? "Transaksional" : "Broadcast") },
            {
              key: "active",
              header: "Aktif",
              value: (t) => (t.active ? "Ya" : "Tidak"),
              render: (t) => (
                <Toggle
                  checked={t.active}
                  onChange={(v) => {
                    setTemplates((l) => l.map((x) => (x.id === t.id ? { ...x, active: v } : x)));
                    toast(v ? `Template "${t.name}" diaktifkan` : `Template "${t.name}" dinonaktifkan`, v ? "success" : "warning");
                  }}
                  label={`Aktifkan template ${t.name}`}
                />
              ),
            },
            { key: "upd", header: "Diperbarui", secondary: true, sortable: true, value: (t) => t.updatedAt, render: (t) => <span className="text-ink-muted">{fmtDate(t.updatedAt)}</span> },
          ]}
          getKey={(t) => t.id}
          searchText={(t) => `${t.name} ${t.trigger} ${t.subject}`}
          searchPlaceholder="Cari template…"
          emptyText="Belum ada template"
          rowActions={(t) => (
            <>
              <RowAction icon="edit" label={`Ubah ${t.name}`} onClick={() => setTplEdit(t)} />
              <RowAction icon="send" label={`Gunakan ${t.name} untuk broadcast`} onClick={() => applyTemplate(t)} />
            </>
          )}
        />
      )}

      <p className="text-xs text-ink-muted">Data demo — pengiriman disimulasikan di halaman ini (belum tersambung ke API-NTF-05). Broadcast massal diaudit.</p>

      {/* Detail broadcast */}
      <SidePanel open={detail !== null} onClose={() => setDetail(null)} title={detail?.title ?? ""} subtitle={detail?.audienceLabel}>
        {detail && (() => {
          const b = history.find((x) => x.id === detail.id) ?? detail;
          const total = b.recipients * b.channels.length;
          const stats: [string, string][] = [
            ["Penerima", b.recipients.toLocaleString("id-ID")],
            ["Total pesan", total.toLocaleString("id-ID")],
            ["Terkirim", b.sent.toLocaleString("id-ID")],
            ["Gagal", b.failed.toLocaleString("id-ID")],
            ["Dibuka/dibaca", b.opened.toLocaleString("id-ID")],
            ["Tingkat baca", b.sent ? `${Math.round((b.opened / b.sent) * 100)}%` : "—"],
          ];
          return (
            <div className="flex flex-col gap-5">
              <div className="flex flex-wrap items-center gap-2">
                <StatusPill status={b.status} />
                <span className="text-sm text-ink-muted">{b.channels.map((x) => channelLabel[x]).join(" + ")} · oleh {b.createdBy}</span>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {stats.map(([k, v]) => (
                  <div key={k} className="rounded-2xl bg-canvas p-3">
                    <span className="block text-xs text-ink-muted">{k}</span>
                    <span className="tabular text-lg font-semibold tracking-tight">{v}</span>
                  </div>
                ))}
              </div>
              <div className="flex flex-col gap-1.5">
                <span className="text-xs text-ink-muted">Progres pengiriman</span>
                <ProgressBar value={b.sent + b.failed} max={total || 1} label="Progres pengiriman" />
              </div>
              <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
                <dt className="text-ink-muted">Dibuat</dt>
                <dd>{fmtDate(b.createdAt, true)}</dd>
                {b.scheduledAt && (
                  <>
                    <dt className="text-ink-muted">Jadwal kirim</dt>
                    <dd>{fmtDate(b.scheduledAt, true)}</dd>
                  </>
                )}
              </dl>
              <div className="rounded-2xl border border-line-soft p-4 text-sm leading-relaxed whitespace-pre-line">{fill(b.body)}</div>
            </div>
          );
        })()}
      </SidePanel>

      {/* Edit template */}
      <SidePanel
        open={tplEdit !== null}
        onClose={() => setTplEdit(null)}
        title={tplEdit ? `Template: ${tplEdit.name}` : ""}
        subtitle={tplEdit ? `Pemicu: ${tplEdit.trigger}` : undefined}
        footer={
          <>
            <AdminButton onClick={() => setTplEdit(null)}>Batal</AdminButton>
            <AdminButton
              variant="primary"
              icon="check"
              onClick={() => {
                if (!tplEdit) return;
                const bad = invalidVars(`${tplEdit.subject} ${tplEdit.body}`);
                if (bad.length) {
                  toast(`Template tidak valid: ${bad.join(", ")}`, "danger");
                  return;
                }
                if (!tplEdit.subject.trim() || !tplEdit.body.trim()) {
                  toast("Subjek dan isi template wajib diisi", "danger");
                  return;
                }
                setTemplates((l) => l.map((x) => (x.id === tplEdit.id ? { ...tplEdit, updatedAt: new Date().toISOString() } : x)));
                toast(`Template "${tplEdit.name}" disimpan`, "success");
                setTplEdit(null);
              }}
            >
              Simpan template
            </AdminButton>
          </>
        }
      >
        {tplEdit && (
          <div className="flex flex-col gap-4">
            <Field label="Subjek">
              {(id) => <TextInput id={id} value={tplEdit.subject} onChange={(e) => setTplEdit({ ...tplEdit, subject: e.target.value })} />}
            </Field>
            <Field
              label="Isi"
              hint={
                invalidVars(tplEdit.body).length ? (
                  <span className="text-danger">Template tidak valid: {invalidVars(tplEdit.body).join(", ")}</span>
                ) : (
                  `Variabel: ${TEMPLATE_VARS.map((v) => `{{${v}}}`).join(" ")}`
                )
              }
            >
              {(id) => <TextArea id={id} rows={6} value={tplEdit.body} onChange={(e) => setTplEdit({ ...tplEdit, body: e.target.value })} />}
            </Field>
            <div className="flex flex-col gap-2">
              <span className="text-[13px] font-medium">Pratinjau</span>
              <div className="rounded-2xl bg-canvas p-4 text-sm leading-relaxed">
                <span className="block font-medium">{fill(tplEdit.subject)}</span>
                <span className="text-ink-muted">{fill(tplEdit.body)}</span>
              </div>
            </div>
          </div>
        )}
      </SidePanel>

      <ConfirmDialog
        open={confirmSend}
        onClose={() => setConfirmSend(false)}
        title={c.mode === "now" ? "Kirim broadcast sekarang?" : "Jadwalkan broadcast?"}
        text={`${recipients.toLocaleString("id-ID")} penerima (${audienceSummary(c)}) melalui ${channels.map((x) => channelLabel[x]).join(" + ")}${c.mode === "schedule" && c.when ? ` pada ${fmtDate(`${c.when}:00+07:00`, true)}` : ""}. Tindakan ini dicatat di audit log.`}
        confirmLabel={c.mode === "now" ? "Kirim" : "Jadwalkan"}
        onConfirm={doSend}
      />
      <ConfirmDialog
        open={cancelTarget !== null}
        onClose={() => setCancelTarget(null)}
        title="Batalkan broadcast terjadwal?"
        text={cancelTarget ? `"${cancelTarget.title}" tidak akan dikirim.` : undefined}
        confirmLabel="Batalkan jadwal"
        danger
        requireReason
        onConfirm={() => {
          if (!cancelTarget) return;
          setHistory((l) => l.map((b) => (b.id === cancelTarget.id ? { ...b, status: "CANCELLED" } : b)));
          toast(`Jadwal "${cancelTarget.title}" dibatalkan`, "warning");
        }}
      />
    </>
  );
}
