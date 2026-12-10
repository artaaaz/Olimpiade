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
  Segmented,
  SelectInput,
  SidePanel,
  StatusPill,
  TextInput,
  Toggle,
  useToast,
  type Column,
} from "@/components/admin/kit";
import { adminLevels, adminSubjects, type AdminSubject } from "@/lib/sample/admin-data/master";

type Draft = Omit<AdminSubject, "id" | "usedInEvents" | "bankItems"> & { id?: string };

const levelOptions = adminLevels
  .slice()
  .sort((a, b) => a.sortOrder - b.sortOrder)
  .map((l) => ({ value: l.id, label: l.name }));

export function SubjectManager() {
  const toast = useToast();
  const [subjects, setSubjects] = useState<AdminSubject[]>(adminSubjects);
  const [levelId, setLevelId] = useState<string>("lvl-sma");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [deactivate, setDeactivate] = useState<AdminSubject[] | null>(null);
  const [remove, setRemove] = useState<AdminSubject | null>(null);
  const [seq, setSeq] = useState(1);

  const level = adminLevels.find((l) => l.id === levelId)!;
  const rows = subjects.filter((s) => s.levelId === levelId).sort((a, b) => a.sortOrder - b.sortOrder);
  const activeAll = subjects.filter((s) => s.active).length;
  const usedAll = subjects.filter((s) => s.usedInEvents > 0).length;
  const bankAll = subjects.reduce((n, s) => n + s.bankItems, 0);

  const openCreate = () => {
    setErrors({});
    setDraft({
      levelId,
      code: `${level.code}-`,
      name: "",
      sortOrder: Math.max(0, ...rows.map((r) => r.sortOrder)) + 1,
      duration: 120,
      questionCount: 30,
      active: true,
    });
  };
  const openEdit = (s: AdminSubject) => {
    setErrors({});
    setDraft({ ...s });
  };

  const setActive = (list: AdminSubject[], value: boolean) => {
    const ids = new Set(list.map((s) => s.id));
    setSubjects((all) => all.map((s) => (ids.has(s.id) ? { ...s, active: value } : s)));
    toast(
      list.length === 1
        ? `${list[0].name} ${value ? "diaktifkan" : "dinonaktifkan"}`
        : `${list.length} mapel ${value ? "diaktifkan" : "dinonaktifkan"}`,
      value ? "success" : "warning",
    );
  };

  const tryRemove = (s: AdminSubject) => {
    if (s.usedInEvents > 0 || s.bankItems > 0) {
      toast(
        `${s.name} tidak dapat dihapus: dipakai ${s.usedInEvents} event dan ${s.bankItems} butir soal. Nonaktifkan saja.`,
        "danger",
      );
      return;
    }
    setRemove(s);
  };

  const save = () => {
    if (!draft) return;
    const e: Record<string, string> = {};
    const name = draft.name.trim();
    const code = draft.code.trim().toUpperCase();
    const sameLevel = subjects.filter((s) => s.levelId === draft.levelId && s.id !== draft.id);
    if (name.length < 2 || name.length > 100) e.name = "Nama 2–100 karakter.";
    if (code.length < 2 || code.length > 20) e.code = "Kode 2–20 karakter.";
    if (sameLevel.some((s) => s.name.toLowerCase() === name.toLowerCase())) e.name = "Nama mapel sudah ada di jenjang ini.";
    if (sameLevel.some((s) => s.code.toLowerCase() === code.toLowerCase())) e.code = "Kode mapel sudah ada di jenjang ini.";
    if (draft.duration < 1 || draft.duration > 300) e.duration = "Durasi 1–300 menit.";
    if (draft.questionCount < 1) e.questionCount = "Minimal 1 soal.";
    setErrors(e);
    if (Object.keys(e).length) {
      toast("Periksa kembali isian formulir", "warning");
      return;
    }
    if (draft.id) {
      setSubjects((all) => all.map((s) => (s.id === draft.id ? { ...s, ...draft, name, code, id: s.id } : s)));
      toast(`Mapel ${name} diperbarui`);
    } else {
      const id = `sub-new-${seq}`;
      setSeq((n) => n + 1);
      setSubjects((all) => [...all, { ...draft, name, code, id, usedInEvents: 0, bankItems: 0 }]);
      toast(`Mapel ${name} ditambahkan ke ${adminLevels.find((l) => l.id === draft.levelId)?.name}`);
    }
    if (draft.levelId !== levelId) setLevelId(draft.levelId);
    setDraft(null);
  };

  const columns: Column<AdminSubject>[] = [
    { key: "sortOrder", header: "No.", sortable: true, render: (s) => <span className="tabular text-ink-muted">{s.sortOrder}</span> },
    { key: "code", header: "Kode", sortable: true, render: (s) => <span className="font-mono text-[13px]">{s.code}</span> },
    { key: "name", header: "Nama mapel", sortable: true, render: (s) => <span className="font-semibold">{s.name}</span> },
    {
      key: "duration",
      header: "Durasi",
      align: "right",
      sortable: true,
      render: (s) => <span className="tabular">{s.duration} menit</span>,
    },
    {
      key: "questionCount",
      header: "Soal",
      align: "right",
      sortable: true,
      render: (s) => <span className="tabular">{s.questionCount}</span>,
    },
    {
      key: "bankItems",
      header: "Bank soal",
      align: "right",
      sortable: true,
      secondary: true,
      render: (s) => <span className="tabular">{s.bankItems} butir</span>,
    },
    {
      key: "usedInEvents",
      header: "Dipakai di event",
      align: "right",
      sortable: true,
      render: (s) => <span className="tabular">{s.usedInEvents ? `${s.usedInEvents} event` : "—"}</span>,
    },
    {
      key: "active",
      header: "Status",
      value: (s) => (s.active ? "Aktif" : "Nonaktif"),
      render: (s) => (
        <span className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
          <Toggle
            checked={s.active}
            onChange={(v) => (v ? setActive([s], true) : setDeactivate([s]))}
            label={`Status ${s.name}`}
          />
          <StatusPill status={s.active ? "ACTIVE" : "INACTIVE"} />
        </span>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Mata Pelajaran"
        subtitle="Kelola mapel per jenjang: kode, durasi, dan jumlah soal bawaan untuk event baru."
        showBack={false}
      >
        <AdminButton variant="primary" icon="plus" onClick={openCreate}>
          Tambah mapel
        </AdminButton>
      </PageHeader>

      <section aria-label="Ringkasan mapel" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <AdminStat label="Total mapel" value={subjects.length} hint={`${adminLevels.length} jenjang`} icon="book" tone="navy" />
        <AdminStat label="Mapel aktif" value={activeAll} hint={`${subjects.length - activeAll} nonaktif`} icon="check" tone="green" />
        <AdminStat label="Dipakai di event" value={usedAll} hint="Tidak dapat dihapus" icon="calendar" />
        <AdminStat label="Butir bank soal" value={bankAll.toLocaleString("id-ID")} icon="layers" tone="lime" />
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented
          id="mapel-jenjang"
          label="Pilih jenjang"
          value={levelId}
          onChange={setLevelId}
          options={levelOptions.map((o) => ({
            value: o.value,
            label: o.label,
            count: subjects.filter((s) => s.levelId === o.value).length,
          }))}
        />
        <span className="text-sm text-ink-muted">
          {level.unit} {level.from}–{level.to} · {level.active ? "jenjang aktif" : "jenjang nonaktif"}
        </span>
      </div>

      {rows.length === 0 ? (
        <Card className="flex flex-col items-center gap-3 py-14 text-center">
          <Icon name="book" size={28} className="text-ink-muted" />
          <p className="font-semibold">Belum ada mapel untuk jenjang ini</p>
          <AdminButton variant="primary" icon="plus" onClick={openCreate}>
            Tambah mapel {level.name}
          </AdminButton>
        </Card>
      ) : (
        <DataTable
          key={levelId}
          rows={rows}
          columns={columns}
          getKey={(s) => s.id}
          searchText={(s) => `${s.name} ${s.code}`}
          searchPlaceholder={`Cari mapel ${level.name}…`}
          filters={[
            {
              key: "status",
              label: "Status",
              options: [
                { value: "ACTIVE", label: "Aktif" },
                { value: "INACTIVE", label: "Nonaktif" },
              ],
              get: (s) => (s.active ? "ACTIVE" : "INACTIVE"),
            },
          ]}
          pageSize={12}
          emptyText="Tidak ada mapel sesuai filter"
          exportName={`mapel-${level.code.toLowerCase()}`}
          onRowClick={openEdit}
          selectable
          bulkActions={(sel, clear) => (
            <>
              <AdminButton
                variant="lime"
                icon="check"
                onClick={() => {
                  setActive(sel, true);
                  clear();
                }}
              >
                Aktifkan
              </AdminButton>
              <AdminButton
                variant="secondary"
                icon="eyeOff"
                onClick={() => {
                  setDeactivate(sel);
                  clear();
                }}
              >
                Nonaktifkan
              </AdminButton>
            </>
          )}
          rowActions={(s) => (
            <>
              <RowAction icon="edit" label={`Ubah ${s.name}`} onClick={() => openEdit(s)} />
              <RowAction icon="trash" label={`Hapus ${s.name}`} tone="danger" onClick={() => tryRemove(s)} />
            </>
          )}
        />
      )}

      <Note>
        Satu baris mapel per pasangan jenjang–mapel. Mapel nonaktif tidak muncul pada pilihan event baru; event dan
        pendaftaran lama tetap utuh. Bawaan: 30 soal, 120 menit (Penalaran 90 menit). Data contoh.
      </Note>

      <SidePanel
        open={draft !== null}
        onClose={() => setDraft(null)}
        title={draft?.id ? "Ubah mapel" : "Tambah mapel"}
        subtitle="Kode dan nama harus unik dalam satu jenjang."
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
            <Field label="Jenjang">
              {(id) => (
                <SelectInput
                  id={id}
                  value={draft.levelId}
                  options={levelOptions}
                  disabled={!!draft.id}
                  onChange={(e) => setDraft({ ...draft, levelId: e.target.value })}
                />
              )}
            </Field>
            <div className="grid gap-4 sm:grid-cols-[1fr_2fr]">
              <Field label="Kode" hint={errors.code && <span className="text-danger">{errors.code}</span>}>
                {(id) => (
                  <TextInput
                    id={id}
                    value={draft.code}
                    maxLength={20}
                    onChange={(e) => setDraft({ ...draft, code: e.target.value.toUpperCase().replace(/\s/g, "") })}
                  />
                )}
              </Field>
              <Field label="Nama mapel" hint={errors.name && <span className="text-danger">{errors.name}</span>}>
                {(id) => (
                  <TextInput
                    id={id}
                    value={draft.name}
                    maxLength={100}
                    placeholder="mis. Matematika"
                    onChange={(e) => {
                      const name = e.target.value;
                      setDraft({ ...draft, name, duration: !draft.id && name.trim() === "Penalaran" ? 90 : draft.duration });
                    }}
                  />
                )}
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Durasi (menit)" hint={errors.duration && <span className="text-danger">{errors.duration}</span>}>
                {(id) => (
                  <TextInput
                    id={id}
                    type="number"
                    min={1}
                    max={300}
                    value={draft.duration}
                    onChange={(e) => setDraft({ ...draft, duration: Number(e.target.value) })}
                  />
                )}
              </Field>
              <Field label="Jumlah soal" hint={errors.questionCount ? <span className="text-danger">{errors.questionCount}</span> : "Bawaan 30"}>
                {(id) => (
                  <TextInput
                    id={id}
                    type="number"
                    min={1}
                    value={draft.questionCount}
                    onChange={(e) => setDraft({ ...draft, questionCount: Number(e.target.value) })}
                  />
                )}
              </Field>
              <Field label="Urutan">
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
            {draft.questionCount !== 30 && (
              <Note tone="warning">
                Jumlah soal harus sama dengan total aturan scoring event (bawaan 30 soal, WV-16).
              </Note>
            )}
            <div className="flex items-center justify-between gap-3 rounded-2xl bg-canvas p-4">
              <span className="flex flex-col">
                <span className="text-sm font-medium">Aktif</span>
                <span className="text-xs text-ink-muted">Mapel aktif dapat ditambahkan ke event baru.</span>
              </span>
              <Toggle checked={draft.active} onChange={(v) => setDraft({ ...draft, active: v })} label="Mapel aktif" />
            </div>
          </div>
        )}
      </SidePanel>

      <ConfirmDialog
        open={deactivate !== null}
        onClose={() => setDeactivate(null)}
        title={
          deactivate && deactivate.length > 1 ? `Nonaktifkan ${deactivate.length} mapel?` : `Nonaktifkan ${deactivate?.[0]?.name ?? ""}?`
        }
        text="Mapel tidak akan muncul pada pilihan event baru. Event dan pendaftaran yang sudah ada tetap utuh."
        confirmLabel="Nonaktifkan"
        danger
        onConfirm={() => deactivate && setActive(deactivate, false)}
      />
      <ConfirmDialog
        open={remove !== null}
        onClose={() => setRemove(null)}
        title={`Hapus ${remove?.name ?? ""}?`}
        text="Mapel belum dipakai event maupun bank soal, sehingga dapat dihapus permanen."
        confirmLabel="Hapus"
        danger
        onConfirm={() => {
          if (!remove) return;
          setSubjects((all) => all.filter((s) => s.id !== remove.id));
          toast(`${remove.name} dihapus`, "warning");
        }}
      />
    </>
  );
}
