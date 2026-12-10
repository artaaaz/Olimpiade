"use client";

import { useState } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, Note } from "@/components/ui/primitives";
import { Icon } from "@/components/ui/icon";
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
  TextArea,
  TextInput,
  Toggle,
  useToast,
  type Column,
} from "@/components/admin/kit";
import { adminLevels, adminSubjects, type AdminLevel, type LevelUnit } from "@/lib/sample/admin-data/master";

type Draft = Omit<AdminLevel, "id" | "participants"> & { id?: string };

const emptyDraft = (order: number): Draft => ({
  code: "",
  name: "",
  sortOrder: order,
  unit: "Kelas",
  from: 1,
  to: 6,
  active: true,
  description: "",
});

const subjectCount = (levelId: string) => adminSubjects.filter((s) => s.levelId === levelId).length;

export function LevelManager() {
  const toast = useToast();
  const [levels, setLevels] = useState<AdminLevel[]>(adminLevels);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [deactivate, setDeactivate] = useState<AdminLevel | null>(null);
  const [remove, setRemove] = useState<AdminLevel | null>(null);
  const [seq, setSeq] = useState(1);

  const sorted = [...levels].sort((a, b) => a.sortOrder - b.sortOrder);
  const active = levels.filter((l) => l.active).length;
  const totalSubjects = levels.reduce((n, l) => n + subjectCount(l.id), 0);
  const participants = levels.reduce((n, l) => n + l.participants, 0);

  const openCreate = () => {
    setErrors({});
    setDraft(emptyDraft(Math.max(0, ...levels.map((l) => l.sortOrder)) + 1));
  };
  const openEdit = (l: AdminLevel) => {
    setErrors({});
    setDraft({ ...l });
  };

  const move = (l: AdminLevel, dir: -1 | 1) => {
    const idx = sorted.findIndex((x) => x.id === l.id);
    const other = sorted[idx + dir];
    if (!other) {
      toast(dir < 0 ? `${l.name} sudah di urutan teratas` : `${l.name} sudah di urutan terbawah`, "info");
      return;
    }
    setLevels((list) =>
      list.map((x) =>
        x.id === l.id ? { ...x, sortOrder: other.sortOrder } : x.id === other.id ? { ...x, sortOrder: l.sortOrder } : x,
      ),
    );
    toast(`Urutan ${l.name} dipindah ${dir < 0 ? "naik" : "turun"}`);
  };

  const setActive = (l: AdminLevel, value: boolean) => {
    if (!value) {
      setDeactivate(l);
      return;
    }
    setLevels((list) => list.map((x) => (x.id === l.id ? { ...x, active: true } : x)));
    toast(`${l.name} diaktifkan — tersedia untuk event baru`);
  };

  const tryRemove = (l: AdminLevel) => {
    const refs = subjectCount(l.id);
    if (refs > 0 || l.participants > 0) {
      toast(
        `${l.name} tidak dapat dihapus: dipakai ${refs} mapel dan ${l.participants.toLocaleString("id-ID")} peserta. Nonaktifkan saja.`,
        "danger",
      );
      return;
    }
    setRemove(l);
  };

  const save = () => {
    if (!draft) return;
    const e: Record<string, string> = {};
    const name = draft.name.trim();
    const code = draft.code.trim().toUpperCase();
    if (name.length < 2 || name.length > 50) e.name = "Nama 2–50 karakter.";
    if (!/^[A-Z0-9]{2,10}$/.test(code)) e.code = "Kode 2–10 huruf kapital/angka.";
    if (levels.some((l) => l.id !== draft.id && l.name.toLowerCase() === name.toLowerCase()))
      e.name = "Nama jenjang sudah dipakai (duplikat).";
    if (levels.some((l) => l.id !== draft.id && l.code === code)) e.code = "Kode jenjang sudah dipakai (duplikat).";
    if (!Number.isInteger(draft.sortOrder) || draft.sortOrder < 0) e.sortOrder = "Urutan minimal 0.";
    if (draft.from < 1 || draft.to < draft.from) e.range = "Rentang tidak valid (awal ≤ akhir).";
    setErrors(e);
    if (Object.keys(e).length) {
      toast("Periksa kembali isian formulir", "warning");
      return;
    }
    if (draft.id) {
      setLevels((list) => list.map((l) => (l.id === draft.id ? { ...l, ...draft, name, code, id: l.id } : l)));
      toast(`Jenjang ${name} diperbarui (tercatat di audit log)`);
    } else {
      const id = `lvl-new-${seq}`;
      setSeq((n) => n + 1);
      setLevels((list) => [...list, { ...draft, name, code, id, participants: 0 }]);
      toast(`Jenjang ${name} ditambahkan`);
    }
    setDraft(null);
  };

  const columns: Column<AdminLevel>[] = [
    {
      key: "sortOrder",
      header: "Urutan",
      sortable: true,
      render: (l) => (
        <span className="flex items-center gap-1">
          <span className="tabular w-6 text-center font-semibold">{l.sortOrder}</span>
          <span className="flex">
            <button
              type="button"
              aria-label={`Naikkan ${l.name}`}
              onClick={(e) => {
                e.stopPropagation();
                move(l, -1);
              }}
              className="flex size-9 items-center justify-center rounded-full text-ink-muted hover:bg-canvas hover:text-ink"
            >
              <Icon name="chevronLeft" size={16} className="rotate-90" />
            </button>
            <button
              type="button"
              aria-label={`Turunkan ${l.name}`}
              onClick={(e) => {
                e.stopPropagation();
                move(l, 1);
              }}
              className="flex size-9 items-center justify-center rounded-full text-ink-muted hover:bg-canvas hover:text-ink"
            >
              <Icon name="chevronRight" size={16} className="rotate-90" />
            </button>
          </span>
        </span>
      ),
    },
    { key: "code", header: "Kode", sortable: true, render: (l) => <span className="font-mono text-[13px]">{l.code}</span> },
    {
      key: "name",
      header: "Nama jenjang",
      sortable: true,
      render: (l) => (
        <span className="flex flex-col">
          <span className="font-semibold">{l.name}</span>
          <span className="text-xs text-ink-muted">{l.description}</span>
        </span>
      ),
    },
    {
      key: "range",
      header: "Rentang",
      value: (l) => `${l.unit} ${l.from}–${l.to}`,
      render: (l) => `${l.unit} ${l.from}–${l.to}`,
    },
    {
      key: "subjects",
      header: "Jumlah mapel",
      align: "right",
      sortable: true,
      value: (l) => subjectCount(l.id),
      render: (l) => <span className="tabular">{subjectCount(l.id)}</span>,
    },
    {
      key: "participants",
      header: "Peserta",
      align: "right",
      sortable: true,
      secondary: true,
      render: (l) => <span className="tabular">{l.participants.toLocaleString("id-ID")}</span>,
    },
    {
      key: "status",
      header: "Status",
      value: (l) => (l.active ? "Aktif" : "Nonaktif"),
      render: (l) => (
        <span className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
          <Toggle checked={l.active} onChange={(v) => setActive(l, v)} label={`Status ${l.name}`} />
          <StatusPill status={l.active ? "ACTIVE" : "INACTIVE"} />
        </span>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Jenjang Pendidikan"
        subtitle="Master jenjang yang dapat dilombakan. Urutan menentukan tampilan di website dan pendaftaran."
        showBack={false}
      >
        <AdminButton variant="primary" icon="plus" onClick={openCreate}>
          Tambah jenjang
        </AdminButton>
      </PageHeader>

      <section aria-label="Ringkasan jenjang" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <AdminStat label="Total jenjang" value={levels.length} icon="layers" tone="navy" />
        <AdminStat label="Jenjang aktif" value={active} hint={`${levels.length - active} nonaktif`} icon="check" tone="green" />
        <AdminStat label="Mapel terhubung" value={totalSubjects} hint="Lihat Mata Pelajaran" icon="book" href="/admin/mapel" />
        <AdminStat label="Peserta terdaftar" value={participants.toLocaleString("id-ID")} icon="user" tone="lime" />
      </section>

      {levels.length === 0 ? (
        <Card className="flex flex-col items-center gap-3 py-14 text-center">
          <Icon name="layers" size={28} className="text-ink-muted" />
          <p className="font-semibold">Belum ada jenjang</p>
          <AdminButton variant="primary" icon="plus" onClick={openCreate}>
            Tambah jenjang
          </AdminButton>
        </Card>
      ) : (
        <DataTable
          rows={sorted}
          columns={columns}
          getKey={(l) => l.id}
          searchText={(l) => `${l.name} ${l.code} ${l.description}`}
          searchPlaceholder="Cari nama atau kode jenjang…"
          filters={[
            {
              key: "status",
              label: "Status",
              options: [
                { value: "ACTIVE", label: "Aktif" },
                { value: "INACTIVE", label: "Nonaktif" },
              ],
              get: (l) => (l.active ? "ACTIVE" : "INACTIVE"),
            },
          ]}
          emptyText="Belum ada jenjang sesuai pencarian"
          exportName="jenjang-pendidikan"
          onRowClick={openEdit}
          rowActions={(l) => (
            <>
              <RowAction icon="edit" label={`Ubah ${l.name}`} onClick={() => openEdit(l)} />
              <RowAction icon="trash" label={`Hapus ${l.name}`} tone="danger" onClick={() => tryRemove(l)} />
            </>
          )}
        />
      )}

      <Note>
        Jenjang yang sudah dipakai mapel, event, atau peserta tidak dapat dihapus — hanya dinonaktifkan (FSD C.4 E2).
        Jenjang nonaktif tidak muncul pada event baru, data lama tetap utuh. Data contoh.
      </Note>

      <SidePanel
        open={draft !== null}
        onClose={() => setDraft(null)}
        title={draft?.id ? "Ubah jenjang" : "Tambah jenjang"}
        subtitle="Perubahan master tercatat di audit log."
        footer={
          <>
            <AdminButton onClick={() => setDraft(null)}>Batal</AdminButton>
            <AdminButton variant="primary" icon="check" onClick={save}>
              Simpan
            </AdminButton>
          </>
        }
      >
        {draft && (
          <div className="flex flex-col gap-4">
            <Field label="Nama jenjang" hint={errors.name && <span className="text-danger">{errors.name}</span>}>
              {(id) => (
                <TextInput
                  id={id}
                  value={draft.name}
                  maxLength={50}
                  placeholder="mis. SMA/SMK"
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                />
              )}
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label="Kode"
                hint={errors.code ? <span className="text-danger">{errors.code}</span> : "Huruf kapital, unik."}
              >
                {(id) => (
                  <TextInput
                    id={id}
                    value={draft.code}
                    maxLength={10}
                    placeholder="SMA"
                    onChange={(e) => setDraft({ ...draft, code: e.target.value.toUpperCase().replace(/\s/g, "") })}
                  />
                )}
              </Field>
              <Field label="Urutan tampil" hint={errors.sortOrder && <span className="text-danger">{errors.sortOrder}</span>}>
                {(id) => (
                  <TextInput
                    id={id}
                    type="number"
                    min={0}
                    value={draft.sortOrder}
                    onChange={(e) => setDraft({ ...draft, sortOrder: Number(e.target.value) })}
                  />
                )}
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Satuan">
                {(id) => (
                  <SelectInput
                    id={id}
                    value={draft.unit}
                    options={[
                      { value: "Kelas", label: "Kelas" },
                      { value: "Semester", label: "Semester" },
                    ]}
                    onChange={(e) => setDraft({ ...draft, unit: e.target.value as LevelUnit })}
                  />
                )}
              </Field>
              <Field label="Dari">
                {(id) => (
                  <TextInput
                    id={id}
                    type="number"
                    min={1}
                    value={draft.from}
                    onChange={(e) => setDraft({ ...draft, from: Number(e.target.value) })}
                  />
                )}
              </Field>
              <Field label="Sampai">
                {(id) => (
                  <TextInput
                    id={id}
                    type="number"
                    min={1}
                    value={draft.to}
                    onChange={(e) => setDraft({ ...draft, to: Number(e.target.value) })}
                  />
                )}
              </Field>
            </div>
            {errors.range && <p className="-mt-2 text-xs text-danger">{errors.range}</p>}
            <Field label="Keterangan">
              {(id) => (
                <TextArea
                  id={id}
                  value={draft.description}
                  onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                  placeholder="Opsional"
                />
              )}
            </Field>
            <div className="flex items-center justify-between gap-3 rounded-2xl bg-canvas p-4">
              <span className="flex flex-col">
                <span className="text-sm font-medium">Aktif</span>
                <span className="text-xs text-ink-muted">Jenjang aktif dapat dipilih pada event baru.</span>
              </span>
              <Toggle checked={draft.active} onChange={(v) => setDraft({ ...draft, active: v })} label="Jenjang aktif" />
            </div>
          </div>
        )}
      </SidePanel>

      <ConfirmDialog
        open={deactivate !== null}
        onClose={() => setDeactivate(null)}
        title={`Nonaktifkan ${deactivate?.name ?? ""}?`}
        text="Jenjang tidak bisa dipilih pada event baru. Event, pendaftaran, dan mapel yang sudah ada tetap utuh."
        confirmLabel="Nonaktifkan"
        danger
        onConfirm={() => {
          if (!deactivate) return;
          setLevels((list) => list.map((x) => (x.id === deactivate.id ? { ...x, active: false } : x)));
          toast(`${deactivate.name} dinonaktifkan`, "warning");
        }}
      />
      <ConfirmDialog
        open={remove !== null}
        onClose={() => setRemove(null)}
        title={`Hapus ${remove?.name ?? ""}?`}
        text="Jenjang ini belum direferensikan mapel atau peserta, sehingga dapat dihapus permanen."
        confirmLabel="Hapus"
        danger
        onConfirm={() => {
          if (!remove) return;
          setLevels((list) => list.filter((x) => x.id !== remove.id));
          toast(`${remove.name} dihapus`, "warning");
        }}
      />
    </>
  );
}
