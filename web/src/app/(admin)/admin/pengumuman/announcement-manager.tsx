"use client";

import { useState } from "react";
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
import { Badge, Note, cx } from "@/components/ui/primitives";
import { Icon } from "@/components/ui/icon";
import {
  adminAnnouncements,
  adminEventOptions,
  announcementCategories,
  audienceLabel,
  eventName,
  jenjangList,
  type AdminAnnouncement,
  type AnnouncementCategory,
  type AnnouncementStatus,
  type Audience,
  type JenjangKey,
} from "@/lib/sample/admin-data/pengumuman";

type Tab = "ALL" | AnnouncementStatus;
type Mode = "now" | "schedule" | "draft";

type Draft = {
  id: string | null;
  title: string;
  body: string;
  category: AnnouncementCategory;
  audience: Audience;
  eventId: string;
  jenjang: JenjangKey[];
  pinned: boolean;
  mode: Mode;
  /** Nilai input datetime-local (WIB). */
  when: string;
};

const blank: Draft = {
  id: null,
  title: "",
  body: "",
  category: "Umum",
  audience: "EVENT_PARTICIPANTS",
  eventId: "evt-des26",
  jenjang: [],
  pinned: false,
  mode: "draft",
  when: "",
};

const statusLabel: Partial<Record<AnnouncementStatus, string>> = { ARCHIVED: "Ditarik" };

/** ISO (+07:00) → nilai datetime-local WIB. */
function toLocalInput(iso: string | null) {
  if (!iso) return "";
  const d = new Date(new Date(iso).getTime() + 7 * 3600 * 1000);
  return d.toISOString().slice(0, 16);
}

function audienceText(a: AdminAnnouncement | Draft) {
  const ev = a.audience === "EVENT_PARTICIPANTS" ? ` · ${eventName(a.eventId || null)}` : "";
  const jj = a.jenjang.length ? ` · ${a.jenjang.join(", ")}` : "";
  return `${audienceLabel[a.audience]}${ev}${jj}`;
}

export function AnnouncementManager() {
  const toast = useToast();
  const [items, setItems] = useState<AdminAnnouncement[]>(adminAnnouncements);
  const [tab, setTab] = useState<Tab>("ALL");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [pane, setPane] = useState<"edit" | "preview">("edit");
  const [touched, setTouched] = useState(false);
  const [withdraw, setWithdraw] = useState<AdminAnnouncement | null>(null);
  const [remove, setRemove] = useState<AdminAnnouncement | null>(null);

  const count = (s: AnnouncementStatus) => items.filter((a) => a.status === s).length;
  const views = items.reduce((s, a) => s + a.views, 0);
  const pinnedCount = items.filter((a) => a.pinned && a.status === "PUBLISHED").length;
  const rows = (tab === "ALL" ? items : items.filter((a) => a.status === tab)).slice().sort((a, b) => Number(b.pinned) - Number(a.pinned));

  const patch = (id: string, p: Partial<AdminAnnouncement>) =>
    setItems((l) => l.map((a) => (a.id === id ? { ...a, ...p, updatedAt: new Date().toISOString() } : a)));

  /* ---------- aksi baris ---------- */
  const togglePin = (a: AdminAnnouncement) => {
    patch(a.id, { pinned: !a.pinned });
    toast(a.pinned ? `"${a.title}" tidak lagi disematkan` : `"${a.title}" disematkan di atas`, "info");
  };
  const publishNow = (a: AdminAnnouncement) => {
    if (a.audience === "EVENT_PARTICIPANTS" && !a.eventId) {
      toast("Event wajib dipilih untuk audiens Peserta event", "danger");
      return;
    }
    patch(a.id, { status: "PUBLISHED", publishAt: new Date().toISOString() });
    toast(`"${a.title}" diterbitkan`, "success");
  };
  const duplicate = (a: AdminAnnouncement) => {
    setItems((l) => [
      { ...a, id: `ann-copy-${l.length + 1}`, title: `${a.title} (salinan)`, status: "DRAFT", publishAt: null, views: 0, pinned: false, author: "Anda", updatedAt: new Date().toISOString() },
      ...l,
    ]);
    toast("Salinan dibuat sebagai draf", "success");
  };

  const openNew = () => {
    setDraft(blank);
    setPane("edit");
    setTouched(false);
  };
  const openEdit = (a: AdminAnnouncement) => {
    setDraft({
      id: a.id,
      title: a.title,
      body: a.body,
      category: a.category,
      audience: a.audience,
      eventId: a.eventId ?? "",
      jenjang: a.jenjang,
      pinned: a.pinned,
      mode: a.status === "SCHEDULED" ? "schedule" : a.status === "PUBLISHED" ? "now" : "draft",
      when: a.status === "SCHEDULED" ? toLocalInput(a.publishAt) : "",
    });
    setPane("edit");
    setTouched(false);
  };

  const errors = draft
    ? {
        title: draft.title.trim().length < 3 ? "Judul 3–150 karakter" : "",
        body: draft.body.trim() ? "" : "Isi pengumuman wajib diisi",
        event: draft.audience === "EVENT_PARTICIPANTS" && !draft.eventId ? "Event wajib untuk audiens Peserta event" : "",
        when: draft.mode === "schedule" && !draft.when ? "Pilih tanggal & jam tayang" : "",
      }
    : null;

  const save = () => {
    if (!draft || !errors) return;
    setTouched(true);
    if (Object.values(errors).some(Boolean)) {
      toast(errors.event || "Periksa kembali isian pengumuman", "danger");
      setPane("edit");
      return;
    }
    let status: AnnouncementStatus = "DRAFT";
    let publishAt: string | null = null;
    if (draft.mode === "schedule") {
      publishAt = `${draft.when}:00+07:00`;
      if (new Date(publishAt).getTime() <= Date.now()) {
        toast("Jadwal tayang harus setelah waktu sekarang", "danger");
        return;
      }
      status = "SCHEDULED";
    } else if (draft.mode === "now") {
      status = "PUBLISHED";
      publishAt = new Date().toISOString();
    }
    const data = {
      title: draft.title.trim(),
      body: draft.body.trim(),
      category: draft.category,
      audience: draft.audience,
      eventId: draft.audience === "EVENT_PARTICIPANTS" ? draft.eventId : draft.eventId || null,
      jenjang: draft.jenjang,
      pinned: draft.pinned,
      status,
      publishAt,
      updatedAt: new Date().toISOString(),
    };
    if (draft.id) {
      const id = draft.id;
      setItems((l) => l.map((a) => (a.id === id ? { ...a, ...data, publishAt: status === "PUBLISHED" && a.status === "PUBLISHED" ? a.publishAt : data.publishAt } : a)));
    } else {
      setItems((l) => [{ ...data, id: `ann-new-${l.length + 1}`, author: "Anda", views: 0 }, ...l]);
    }
    toast(
      status === "PUBLISHED" ? `"${data.title}" diterbitkan` : status === "SCHEDULED" ? `"${data.title}" dijadwalkan tayang ${fmtDate(publishAt!, true)}` : `"${data.title}" disimpan sebagai draf`,
      "success",
    );
    setDraft(null);
  };

  /* ---------- kolom ---------- */
  const columns: Column<AdminAnnouncement>[] = [
    {
      key: "title",
      header: "Judul",
      sortable: true,
      value: (a) => a.title,
      render: (a) => (
        <span className="flex min-w-0 items-start gap-2">
          {a.pinned && <Icon name="flag" size={16} className="mt-0.5 flex-none text-brand-blue" />}
          <span className="flex min-w-0 flex-col">
            <span className="font-medium">{a.title}</span>
            <span className="text-xs text-ink-muted">{a.category} · {a.author}</span>
          </span>
        </span>
      ),
    },
    { key: "aud", header: "Audiens", value: (a) => audienceText(a), render: (a) => <span className="text-ink-muted">{audienceText(a)}</span> },
    { key: "status", header: "Status", value: (a) => a.status, render: (a) => <StatusPill status={a.status} label={statusLabel[a.status]} /> },
    { key: "at", header: "Jadwal tayang", sortable: true, value: (a) => a.publishAt ?? "", render: (a) => <span className="text-ink-muted">{a.publishAt ? fmtDate(a.publishAt, true) : "—"}</span> },
    { key: "views", header: "Dilihat", align: "right", sortable: true, secondary: true, value: (a) => a.views, render: (a) => <span className="tabular">{a.views.toLocaleString("id-ID")}</span> },
  ];

  const rowActions = (a: AdminAnnouncement) => (
    <>
      <RowAction icon="edit" label={`Ubah ${a.title}`} onClick={() => openEdit(a)} />
      <RowAction icon="flag" label={a.pinned ? "Lepas sematan" : "Sematkan"} onClick={() => togglePin(a)} />
      {a.status === "PUBLISHED" ? (
        <RowAction icon="eyeOff" tone="danger" label="Tarik pengumuman" onClick={() => setWithdraw(a)} />
      ) : (
        <RowAction icon="send" label="Terbitkan sekarang" onClick={() => publishNow(a)} />
      )}
      <RowAction icon="layers" label="Duplikat" onClick={() => duplicate(a)} />
      {a.status !== "PUBLISHED" && <RowAction icon="trash" tone="danger" label="Hapus" onClick={() => setRemove(a)} />}
    </>
  );

  return (
    <>
      <PageHeader title="Pengumuman" subtitle="Buat, jadwalkan, terbitkan, dan tarik pengumuman per audiens, event, dan jenjang." showBack={false}>
        <AdminButton variant="primary" icon="plus" onClick={openNew}>
          Buat pengumuman
        </AdminButton>
      </PageHeader>

      <section aria-label="Ringkasan pengumuman" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <AdminStat label="Terbit" value={count("PUBLISHED")} hint={`${pinnedCount} disematkan`} icon="bell" tone="blue" />
        <AdminStat label="Terjadwal" value={count("SCHEDULED")} hint="Terbit otomatis oleh worker" icon="clock" tone="lime" />
        <AdminStat label="Draf" value={count("DRAFT")} hint={`${count("ARCHIVED")} ditarik`} icon="edit" tone="amber" />
        <AdminStat label="Total dilihat" value={views.toLocaleString("id-ID")} hint="Seluruh pengumuman" icon="eye" tone="navy" />
      </section>

      <Segmented
        id="ann-status"
        label="Status pengumuman"
        value={tab}
        onChange={setTab}
        options={[
          { value: "ALL", label: "Semua", count: items.length },
          { value: "PUBLISHED", label: "Terbit", count: count("PUBLISHED") },
          { value: "SCHEDULED", label: "Terjadwal", count: count("SCHEDULED") },
          { value: "DRAFT", label: "Draf", count: count("DRAFT") },
          { value: "ARCHIVED", label: "Ditarik", count: count("ARCHIVED") },
        ]}
      />

      <DataTable
        rows={rows}
        columns={columns}
        getKey={(a) => a.id}
        searchText={(a) => `${a.title} ${a.body} ${a.author} ${a.category}`}
        searchPlaceholder="Cari judul, isi, penulis…"
        filters={[
          { key: "aud", label: "Audiens", options: (Object.keys(audienceLabel) as Audience[]).map((k) => ({ value: k, label: audienceLabel[k] })), get: (a) => a.audience },
          { key: "evt", label: "Event", options: adminEventOptions.map((e) => ({ value: e.id, label: e.name })), get: (a) => a.eventId ?? "" },
          { key: "jj", label: "Jenjang", options: [{ value: "ALL", label: "Semua jenjang" }, ...jenjangList.map((j) => ({ value: j, label: j }))], get: (a) => (a.jenjang.length ? a.jenjang[0] : "ALL") },
        ]}
        emptyText="Belum ada pengumuman"
        onRowClick={openEdit}
        rowActions={rowActions}
        exportName="pengumuman-aksara-champion"
      />

      <p className="text-xs text-ink-muted">Data demo — perubahan hanya tersimpan di halaman ini (belum tersambung ke API-NTF-04). Isi pengumuman disanitasi saat disimpan di server.</p>

      {/* Editor */}
      <SidePanel
        open={draft !== null}
        onClose={() => setDraft(null)}
        wide
        title={draft?.id ? "Ubah pengumuman" : "Pengumuman baru"}
        subtitle={draft ? audienceText(draft) : undefined}
        footer={
          draft && (
            <>
              <AdminButton onClick={() => setDraft(null)}>Batal</AdminButton>
              <AdminButton variant="primary" icon={draft.mode === "now" ? "send" : draft.mode === "schedule" ? "clock" : "check"} onClick={save}>
                {draft.mode === "now" ? "Terbitkan sekarang" : draft.mode === "schedule" ? "Jadwalkan" : "Simpan draf"}
              </AdminButton>
            </>
          )
        }
      >
        {draft && errors && (
          <div className="flex flex-col gap-5">
            <Segmented
              id="ann-pane"
              label="Mode editor"
              value={pane}
              onChange={setPane}
              options={[
                { value: "edit", label: "Tulis" },
                { value: "preview", label: "Pratinjau" },
              ]}
            />
            {pane === "edit" ? (
              <div className="flex flex-col gap-4">
                <Field label="Judul" hint={touched && errors.title ? <span className="text-danger">{errors.title}</span> : `${draft.title.length}/150`}>
                  {(id) => <TextInput id={id} value={draft.title} maxLength={150} onChange={(e) => setDraft({ ...draft, title: e.target.value })} placeholder="mis. Jadwal ujian 27–29 Desember 2026" />}
                </Field>
                <Field label="Isi" hint={touched && errors.body ? <span className="text-danger">{errors.body}</span> : "Teks biasa; tautan dan format akan disanitasi."}>
                  {(id) => <TextArea id={id} rows={7} value={draft.body} onChange={(e) => setDraft({ ...draft, body: e.target.value })} placeholder="Tulis isi pengumuman…" />}
                </Field>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Kategori">
                    {(id) => (
                      <SelectInput id={id} value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value as AnnouncementCategory })} options={announcementCategories.map((c) => ({ value: c, label: c }))} />
                    )}
                  </Field>
                  <Field label="Audiens">
                    {(id) => (
                      <SelectInput
                        id={id}
                        value={draft.audience}
                        onChange={(e) => setDraft({ ...draft, audience: e.target.value as Audience })}
                        options={(Object.keys(audienceLabel) as Audience[]).map((k) => ({ value: k, label: audienceLabel[k] }))}
                      />
                    )}
                  </Field>
                </div>
                <Field
                  label={draft.audience === "EVENT_PARTICIPANTS" ? "Event (wajib)" : "Event terkait (opsional)"}
                  hint={touched && errors.event ? <span className="text-danger">{errors.event}</span> : draft.audience === "EVENT_PARTICIPANTS" ? "Hanya peserta event ini yang melihat pengumuman." : undefined}
                >
                  {(id) => (
                    <SelectInput
                      id={id}
                      value={draft.eventId}
                      onChange={(e) => setDraft({ ...draft, eventId: e.target.value })}
                      options={[{ value: "", label: "— Tidak ada —" }, ...adminEventOptions.map((e) => ({ value: e.id, label: e.name }))]}
                    />
                  )}
                </Field>
                <fieldset className="flex flex-col gap-2">
                  <legend className="mb-1.5 text-[13px] font-medium">Jenjang target</legend>
                  <div className="flex flex-wrap gap-2">
                    {jenjangList.map((j) => {
                      const on = draft.jenjang.includes(j);
                      return (
                        <button
                          key={j}
                          type="button"
                          aria-pressed={on}
                          onClick={() => setDraft({ ...draft, jenjang: on ? draft.jenjang.filter((x) => x !== j) : [...draft.jenjang, j] })}
                          className={cx("min-h-11 rounded-full border px-4 text-sm transition", on ? "border-brand-navy bg-brand-navy text-white" : "border-line bg-surface hover:bg-canvas")}
                        >
                          {j}
                        </button>
                      );
                    })}
                  </div>
                  <span className="text-xs text-ink-muted">{draft.jenjang.length ? `${draft.jenjang.length} jenjang dipilih` : "Kosong = semua jenjang"}</span>
                </fieldset>
                <div className="flex min-h-11 items-center justify-between gap-3 rounded-2xl bg-canvas px-4 py-3">
                  <span className="flex flex-col">
                    <span className="text-sm font-medium">Sematkan di atas</span>
                    <span className="text-xs text-ink-muted">Tampil paling atas di website/dashboard</span>
                  </span>
                  <Toggle checked={draft.pinned} onChange={(v) => setDraft({ ...draft, pinned: v })} label="Sematkan pengumuman" />
                </div>
                <div className="flex flex-col gap-3">
                  <span className="text-[13px] font-medium">Penerbitan</span>
                  <Segmented
                    id="ann-mode"
                    label="Mode penerbitan"
                    value={draft.mode}
                    onChange={(m) => setDraft({ ...draft, mode: m })}
                    options={[
                      { value: "draft", label: "Draf" },
                      { value: "now", label: "Terbitkan sekarang" },
                      { value: "schedule", label: "Jadwalkan" },
                    ]}
                  />
                  {draft.mode === "schedule" && (
                    <Field label="Tanggal & jam tayang (WIB)" hint={touched && errors.when ? <span className="text-danger">{errors.when}</span> : "Harus setelah waktu sekarang."}>
                      {(id) => <TextInput id={id} type="datetime-local" value={draft.when} onChange={(e) => setDraft({ ...draft, when: e.target.value })} />}
                    </Field>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                <Note>Pratinjau tampilan di dashboard peserta. Audiens: {audienceText(draft)}.</Note>
                <article className="flex flex-col gap-3 rounded-[24px] border border-line-soft p-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="blue">{draft.category}</Badge>
                    {draft.pinned && (
                      <Badge tone="lime">
                        <Icon name="flag" size={12} /> Disematkan
                      </Badge>
                    )}
                    {draft.audience === "EVENT_PARTICIPANTS" && draft.eventId && <Badge tone="gray">{eventName(draft.eventId)}</Badge>}
                  </div>
                  <h3 className="text-xl font-semibold tracking-tight">{draft.title || "Judul pengumuman"}</h3>
                  <span className="text-xs text-ink-muted">
                    {draft.mode === "schedule" && draft.when ? `Tayang ${fmtDate(`${draft.when}:00+07:00`, true)}` : draft.mode === "now" ? "Tayang segera setelah diterbitkan" : "Draf — belum tayang"}
                  </span>
                  <div className="flex flex-col gap-3 text-sm leading-relaxed whitespace-pre-line text-ink">
                    {draft.body || <span className="text-ink-muted">Isi pengumuman akan tampil di sini.</span>}
                  </div>
                </article>
              </div>
            )}
          </div>
        )}
      </SidePanel>

      <ConfirmDialog
        open={withdraw !== null}
        onClose={() => setWithdraw(null)}
        title="Tarik pengumuman?"
        text={withdraw ? `"${withdraw.title}" tidak akan tampil lagi di website/dashboard peserta.` : undefined}
        confirmLabel="Tarik"
        danger
        requireReason
        onConfirm={(reason) => {
          if (!withdraw) return;
          patch(withdraw.id, { status: "ARCHIVED", pinned: false });
          toast(`"${withdraw.title}" ditarik — alasan dicatat: ${reason}`, "warning");
        }}
      />
      <ConfirmDialog
        open={remove !== null}
        onClose={() => setRemove(null)}
        title="Hapus pengumuman?"
        text={remove ? `"${remove.title}" akan dihapus permanen.` : undefined}
        confirmLabel="Hapus"
        danger
        onConfirm={() => {
          if (!remove) return;
          setItems((l) => l.filter((a) => a.id !== remove.id));
          toast(`"${remove.title}" dihapus`, "warning");
        }}
      />
    </>
  );
}
