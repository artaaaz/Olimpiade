"use client";

import { useRef, useState } from "react";
import { Icon } from "@/components/ui/icon";
import { Badge, Note, cx } from "@/components/ui/primitives";
import {
  AdminButton,
  Field,
  RowAction,
  Segmented,
  SelectInput,
  SidePanel,
  StatusPill,
  TextArea,
  TextInput,
  rupiah,
  useToast,
} from "@/components/admin/kit";
import { adminLevels, adminSubjects } from "@/lib/sample/admin-data/master";
import type { AdminEvent, CompetitionSubject, FreeMode } from "@/lib/sample/admin-data/events";
import {
  freeModeLabel,
  fromLocalInput,
  reschedule,
  scheduleLocked,
  slugify,
  toLocalInput,
} from "./event-utils";
import { vipTotal } from "@/lib/pricing";

const levelList = adminLevels.filter((l) => l.active).sort((a, b) => a.sortOrder - b.sortOrder);

export function blankEvent(id: string): AdminEvent {
  return {
    id,
    name: "",
    slug: "",
    description: "",
    status: "DRAFT",
    levels: ["SD", "SMP", "SMA", "PT"],
    regOpen: "2027-02-01T08:00:00+07:00",
    regClose: "2027-02-20T23:59:00+07:00",
    vipPrice: 30000,
    vipIncluded: 5,
    vipExtra: 10000,
    kisiQuota: 300,
    kisiVip: 2,
    kisiFree: 1,
    kisiGranted: 0,
    maxFree: 5,
    maxVip: 10,
    freeMode: "REVIEW",
    guidebook: null,
    registrants: 0,
    vip: 0,
    freeRequirements: [],
    noRequirement: false,
    scoringRuleOk: true,
    subjects: [],
    updatedAt: "2026-12-10T09:42:00+07:00",
  };
}

export function EventForm({
  initial,
  isNew,
  takenSlugs,
  onClose,
  onSave,
}: {
  initial: AdminEvent;
  isNew: boolean;
  takenSlugs: string[];
  onClose: () => void;
  onSave: (e: AdminEvent) => void;
}) {
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [d, setD] = useState<AdminEvent>(initial);
  const [slugTouched, setSlugTouched] = useState(!isNew);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pick, setPick] = useState("");
  const locked = scheduleLocked(d.status);

  const available = adminSubjects.filter((s) => {
    const level = adminLevels.find((l) => l.id === s.levelId);
    return s.active && level && d.levels.includes(level.code) && !d.subjects.some((cs) => cs.subjectId === s.id);
  });

  const toCs = (subjectId: string): CompetitionSubject => {
    const s = adminSubjects.find((x) => x.id === subjectId)!;
    const level = adminLevels.find((l) => l.id === s.levelId)!;
    return {
      id: `${d.id}-${s.id}`,
      subjectId: s.id,
      levelCode: level.code,
      levelName: level.name,
      subjectName: s.name,
      windowStart: "",
      startClose: "",
      windowEnd: "",
      duration: s.duration,
      questionCount: s.questionCount,
      packageStatus: "DRAFT",
      windowStatus: "SCHEDULED",
      registered: 0,
      submitted: 0,
    };
  };

  const toggleLevel = (code: string) => {
    if (locked) {
      toast("Jenjang tidak dapat diubah setelah ujian dimulai", "warning");
      return;
    }
    if (d.levels.includes(code)) {
      const removed = d.subjects.filter((s) => s.levelCode === code).length;
      setD({ ...d, levels: d.levels.filter((c) => c !== code), subjects: d.subjects.filter((s) => s.levelCode !== code) });
      if (removed) toast(`${removed} mapel ${code} ikut dilepas dari event`, "info");
    } else {
      setD({ ...d, levels: [...d.levels, code] });
    }
  };

  const updateCs = (id: string, patch: Parameters<typeof reschedule>[1]) =>
    setD({ ...d, subjects: d.subjects.map((cs) => (cs.id === id ? reschedule(cs, patch) : cs)) });

  const addOne = () => {
    if (!pick) {
      toast("Pilih mapel terlebih dahulu", "warning");
      return;
    }
    const cs = toCs(pick);
    setD({ ...d, subjects: [...d.subjects, cs] });
    setPick("");
    toast(`${cs.subjectName} ${cs.levelName} ditambahkan — atur jadwalnya`, "info");
  };

  const addAll = () => {
    if (!available.length) {
      toast("Semua mapel aktif jenjang terpilih sudah ditambahkan", "info");
      return;
    }
    setD({ ...d, subjects: [...d.subjects, ...available.map((s) => toCs(s.id))] });
    toast(`${available.length} mapel ditambahkan`, "info");
  };

  const onFile = (f: File | undefined) => {
    if (!f) return;
    if (f.type !== "application/pdf" && !f.name.toLowerCase().endsWith(".pdf")) {
      toast("Buku panduan harus berformat PDF", "danger");
      return;
    }
    if (f.size > 20 * 1024 * 1024) {
      toast("Ukuran PDF maksimal 20 MB", "danger");
      return;
    }
    setD({ ...d, guidebook: { name: f.name, sizeKb: Math.max(1, Math.round(f.size / 1024)) } });
    toast(`${f.name} siap diunggah (demo)`);
  };

  const submit = () => {
    const e: Record<string, string> = {};
    const name = d.name.trim();
    if (name.length < 3 || name.length > 150) e.name = "Nama 3–150 karakter.";
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(d.slug)) e.slug = "Slug hanya huruf kecil, angka, dan tanda hubung.";
    else if (takenSlugs.includes(d.slug)) e.slug = "Slug sudah dipakai event lain.";
    if (!d.description.trim()) e.description = "Deskripsi wajib diisi.";
    if (!d.levels.length) e.levels = "Pilih minimal satu jenjang.";
    if (!d.regOpen || !d.regClose || d.regOpen >= d.regClose) e.period = "Pembukaan harus sebelum penutupan.";
    if (d.vipPrice < 0) e.vipPrice = "Harga tidak boleh negatif.";
    if (d.vipExtra < 0) e.vipExtra = "Harga tidak boleh negatif.";
    if (d.kisiQuota < d.kisiGranted) e.kisiQuota = `Minimal ${d.kisiGranted} (sudah diberikan).`;
    if (d.vipIncluded < 0 || d.vipIncluded > d.maxVip) e.vipIncluded = `Isi 0–${d.maxVip} mapel.`;
    const maxAllowed = Math.max(1, d.subjects.length || 20);
    if (d.maxFree < 1 || d.maxFree > maxAllowed || d.maxVip < 1 || d.maxVip > maxAllowed)
      e.max = `Batas mapel 1–${maxAllowed}.`;
    if (d.subjects.some((s) => s.duration < 1 || s.duration > 300)) e.subjects = "Durasi tiap mapel 1–300 menit.";
    setErrors(e);
    if (Object.keys(e).length) {
      toast(`Formulir belum lengkap: ${Object.keys(e).length} isian perlu diperbaiki`, "warning");
      return;
    }
    onSave({ ...d, name, description: d.description.trim() });
  };

  const err = (k: string) => errors[k] && <span className="text-danger">{errors[k]}</span>;

  return (
    <SidePanel
      open
      wide
      onClose={onClose}
      title={isNew ? "Buat event" : `Ubah ${initial.name}`}
      subtitle={isNew ? "Event baru tersimpan sebagai Draf sampai dipublikasikan." : <StatusPill status={d.status} />}
      footer={
        <>
          <AdminButton onClick={onClose}>Batal</AdminButton>
          <AdminButton variant="primary" icon="check" onClick={submit}>
            {isNew ? "Simpan sebagai draf" : "Simpan perubahan"}
          </AdminButton>
        </>
      }
    >
      <div className="flex flex-col gap-7">
        {/* Identitas */}
        <section className="flex flex-col gap-4">
          <h3 className="text-sm font-semibold tracking-tight text-ink-muted uppercase">Identitas</h3>
          <Field label="Nama event" hint={err("name")}>
            {(id) => (
              <TextInput
                id={id}
                value={d.name}
                maxLength={150}
                placeholder="mis. Aksara Champion Februari 2027"
                onChange={(ev) => {
                  const name = ev.target.value;
                  setD({ ...d, name, slug: slugTouched ? d.slug : slugify(name) });
                }}
              />
            )}
          </Field>
          <Field label="Slug (alamat halaman)" hint={err("slug") || `aksarachampions.com/event/${d.slug || "…"}`}>
            {(id) => (
              <TextInput
                id={id}
                value={d.slug}
                onChange={(ev) => {
                  setSlugTouched(true);
                  setD({ ...d, slug: ev.target.value.toLowerCase().replace(/\s+/g, "-") });
                }}
              />
            )}
          </Field>
          <Field label="Deskripsi" hint={err("description")}>
            {(id) => (
              <TextArea
                id={id}
                value={d.description}
                onChange={(ev) => setD({ ...d, description: ev.target.value })}
                placeholder="Ringkasan event yang tampil di website publik."
              />
            )}
          </Field>
          <div className="flex flex-col gap-2">
            <span className="text-[13px] font-medium">Jenjang yang dilombakan</span>
            <div className="flex flex-wrap gap-2">
              {levelList.map((l) => {
                const on = d.levels.includes(l.code);
                return (
                  <button
                    key={l.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggleLevel(l.code)}
                    className={cx(
                      "inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-medium transition",
                      on ? "border-brand-navy bg-brand-navy text-white" : "border-line bg-surface text-ink hover:bg-canvas",
                    )}
                  >
                    {on && <Icon name="check" size={16} />}
                    {l.name}
                  </button>
                );
              })}
            </div>
            {errors.levels && <span className="text-xs text-danger">{errors.levels}</span>}
          </div>
        </section>

        {/* Pendaftaran */}
        <section className="flex flex-col gap-4">
          <h3 className="text-sm font-semibold tracking-tight text-ink-muted uppercase">Pendaftaran</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Pendaftaran dibuka" hint={err("period")}>
              {(id) => (
                <TextInput
                  id={id}
                  type="datetime-local"
                  value={toLocalInput(d.regOpen)}
                  onChange={(ev) => setD({ ...d, regOpen: fromLocalInput(ev.target.value) })}
                />
              )}
            </Field>
            <Field label="Pendaftaran ditutup" hint="WIB (UTC+7)">
              {(id) => (
                <TextInput
                  id={id}
                  type="datetime-local"
                  value={toLocalInput(d.regClose)}
                  onChange={(ev) => setD({ ...d, regClose: fromLocalInput(ev.target.value) })}
                />
              )}
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Harga VIP (Rp)" hint={err("vipPrice") || rupiah(d.vipPrice || 0)}>
              {(id) => (
                <TextInput
                  id={id}
                  type="number"
                  min={0}
                  step={1000}
                  value={d.vipPrice}
                  onChange={(ev) => setD({ ...d, vipPrice: Number(ev.target.value) })}
                />
              )}
            </Field>
            <Field label="Maks. mapel Gratis" hint={err("max")}>
              {(id) => (
                <TextInput
                  id={id}
                  type="number"
                  min={1}
                  value={d.maxFree}
                  onChange={(ev) => setD({ ...d, maxFree: Number(ev.target.value) })}
                />
              )}
            </Field>
            <Field label="Maks. mapel VIP">
              {(id) => (
                <TextInput
                  id={id}
                  type="number"
                  min={1}
                  value={d.maxVip}
                  onChange={(ev) => setD({ ...d, maxVip: Number(ev.target.value) })}
                />
              )}
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Mapel termasuk harga VIP" hint={err("vipIncluded") || "Jumlah mapel tanpa biaya tambahan"}>
              {(id) => (
                <TextInput
                  id={id}
                  type="number"
                  min={0}
                  value={d.vipIncluded}
                  onChange={(ev) => setD({ ...d, vipIncluded: Number(ev.target.value) })}
                />
              )}
            </Field>
            <Field label="Biaya per mapel tambahan (Rp)" hint={err("vipExtra") || rupiah(d.vipExtra || 0)}>
              {(id) => (
                <TextInput
                  id={id}
                  type="number"
                  min={0}
                  step={1000}
                  value={d.vipExtra}
                  onChange={(ev) => setD({ ...d, vipExtra: Number(ev.target.value) })}
                />
              )}
            </Field>
            <Field label="Contoh total VIP">
              {() => (
                <span className="tabular flex min-h-11 items-center text-sm font-semibold">
                  {Array.from({ length: Math.max(1, d.maxVip) }, (_, i) => i + 1)
                    .filter((n) => n === Math.max(1, d.vipIncluded) || n === d.vipIncluded + 1 || n === d.maxVip)
                    .map((n) => `${n} mapel ${rupiah(vipTotal(n, { vipPrice: d.vipPrice, vipIncludedSubjects: d.vipIncluded, vipExtraSubjectPrice: d.vipExtra }))}`)
                    .join(" · ")}
                </span>
              )}
            </Field>
          </div>
          <div className="flex flex-col gap-3 rounded-2xl border border-line-soft p-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="text-sm font-semibold">Sub-event kisi-kisi gratis</span>
              <span className="text-xs text-ink-muted">
                Sudah diberikan ke <b className="tabular text-ink">{d.kisiGranted}</b> peserta · sisa{" "}
                <b className="tabular text-ink">{Math.max(0, d.kisiQuota - d.kisiGranted)}</b>
              </span>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Kuota pendaftar pertama" hint={err("kisiQuota") || "Pendaftar aktif terawal yang dapat kisi-kisi"}>
                {(id) => (
                  <TextInput
                    id={id}
                    type="number"
                    min={d.kisiGranted}
                    value={d.kisiQuota}
                    onChange={(ev) => setD({ ...d, kisiQuota: Number(ev.target.value) })}
                  />
                )}
              </Field>
              <Field label="Jatah mapel VIP">
                {(id) => (
                  <TextInput
                    id={id}
                    type="number"
                    min={0}
                    value={d.kisiVip}
                    onChange={(ev) => setD({ ...d, kisiVip: Number(ev.target.value) })}
                  />
                )}
              </Field>
              <Field label="Jatah mapel Gratis">
                {(id) => (
                  <TextInput
                    id={id}
                    type="number"
                    min={0}
                    value={d.kisiFree}
                    onChange={(ev) => setD({ ...d, kisiFree: Number(ev.target.value) })}
                  />
                )}
              </Field>
            </div>
            <span className="text-xs text-ink-muted">
              Kuota dinaikkan → pendaftar aktif berikutnya otomatis ikut dapat. Kuota tidak bisa diturunkan di bawah jumlah
              yang sudah diberikan.
            </span>
          </div>
          {!isNew && (d.vipPrice !== initial.vipPrice || d.vipExtra !== initial.vipExtra || d.vipIncluded !== initial.vipIncluded) && (
            <Note tone="warning">
              Harga VIP baru hanya berlaku untuk tagihan berikutnya. Tagihan QRIS yang sedang berjalan tidak berubah
              (FRL-PAY-03).
            </Note>
          )}
          <div className="flex flex-col gap-2">
            <span className="text-[13px] font-medium">Mode pendaftaran Gratis</span>
            <Segmented<FreeMode>
              id="event-free-mode"
              label="Mode pendaftaran Gratis"
              value={d.freeMode}
              onChange={(v) => setD({ ...d, freeMode: v })}
              options={[
                { value: "REVIEW", label: freeModeLabel.REVIEW },
                { value: "AUTO_APPROVE", label: freeModeLabel.AUTO_APPROVE },
              ]}
            />
            <span className="text-xs text-ink-muted">
              {d.freeMode === "REVIEW"
                ? "Bukti syarat Gratis diperiksa panitia sebelum peserta aktif."
                : "Peserta Gratis langsung aktif setelah mengunggah bukti syarat."}
            </span>
          </div>
        </section>

        {/* Buku panduan */}
        <section className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold tracking-tight text-ink-muted uppercase">Buku panduan</h3>
          <input
            ref={fileRef}
            type="file"
            accept="application/pdf,.pdf"
            className="sr-only"
            tabIndex={-1}
            aria-hidden
            onChange={(ev) => {
              onFile(ev.target.files?.[0]);
              ev.target.value = "";
            }}
          />
          {d.guidebook ? (
            <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-canvas p-4">
              <span className="flex size-11 items-center justify-center rounded-2xl bg-danger-soft text-danger">
                <Icon name="book" size={20} />
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-sm font-medium">{d.guidebook.name}</span>
                <span className="text-xs text-ink-muted">
                  PDF · {(d.guidebook.sizeKb / 1024).toFixed(1).replace(".", ",")} MB
                </span>
              </span>
              <AdminButton icon="refresh" onClick={() => fileRef.current?.click()}>
                Ganti
              </AdminButton>
              <AdminButton
                variant="ghost"
                icon="trash"
                onClick={() => {
                  setD({ ...d, guidebook: null });
                  toast("Buku panduan dilepas dari event", "warning");
                }}
              >
                Hapus
              </AdminButton>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="flex flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-line p-6 text-center transition hover:border-brand-blue hover:bg-brand-blue-soft/40"
            >
              <Icon name="download" size={22} className="rotate-180 text-ink-muted" />
              <span className="text-sm font-medium">Unggah PDF buku panduan</span>
              <span className="text-xs text-ink-muted">Maksimal 20 MB · wajib dibaca peserta sebelum memilih mapel</span>
            </button>
          )}
        </section>

        {/* Jadwal per mapel */}
        <section className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold tracking-tight text-ink-muted uppercase">
              Jadwal per mapel <span className="normal-case">({d.subjects.length})</span>
            </h3>
            {!locked && (
              <AdminButton variant="ghost" icon="layers" onClick={addAll}>
                Tambah semua mapel
              </AdminButton>
            )}
          </div>
          {locked ? (
            <Note tone="warning">
              Ujian sudah dimulai — jadwal, durasi, dan daftar mapel tidak dapat diubah (EXAM_ALREADY_STARTED).
            </Note>
          ) : (
            <div className="flex flex-wrap items-end gap-2">
              <div className="min-w-0 flex-[1_1_240px]">
                <Field label="Tambah mapel">
                  {(id) => (
                    <SelectInput
                      id={id}
                      value={pick}
                      onChange={(ev) => setPick(ev.target.value)}
                      options={[
                        { value: "", label: available.length ? "Pilih mapel…" : "Semua mapel sudah ditambahkan" },
                        ...available.map((s) => ({
                          value: s.id,
                          label: `${s.name} — ${adminLevels.find((l) => l.id === s.levelId)?.name}`,
                        })),
                      ]}
                    />
                  )}
                </Field>
              </div>
              <AdminButton variant="primary" icon="plus" onClick={addOne}>
                Tambah
              </AdminButton>
            </div>
          )}
          {errors.subjects && <span className="text-xs text-danger">{errors.subjects}</span>}
          {d.subjects.length === 0 ? (
            <p className="rounded-2xl bg-canvas p-4 text-center text-sm text-ink-muted">
              Belum ada mapel. Event membutuhkan minimal satu mapel sebelum dipublikasikan.
            </p>
          ) : (
            <ul className="flex flex-col gap-2">
              {d.subjects.map((cs) => (
                <li key={cs.id} className="flex flex-col gap-3 rounded-2xl border border-line-soft p-3.5">
                  <div className="flex items-center gap-2">
                    <Badge tone="gray">{cs.levelCode}</Badge>
                    <span className="min-w-0 flex-1 truncate text-sm font-medium">{cs.subjectName}</span>
                    {!cs.windowStart && <Badge tone="amber">Belum dijadwalkan</Badge>}
                    {!locked && (
                      <RowAction
                        icon="trash"
                        tone="danger"
                        label={`Lepas ${cs.subjectName} ${cs.levelCode}`}
                        onClick={() => {
                          if (cs.registered > 0) {
                            toast(`${cs.subjectName} sudah dipilih ${cs.registered} peserta — tidak dapat dilepas`, "danger");
                            return;
                          }
                          setD({ ...d, subjects: d.subjects.filter((x) => x.id !== cs.id) });
                          toast(`${cs.subjectName} ${cs.levelCode} dilepas dari event`, "warning");
                        }}
                      />
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    <label className="flex flex-col gap-1 text-xs text-ink-muted">
                      Tanggal
                      <TextInput
                        type="date"
                        disabled={locked}
                        value={cs.windowStart.slice(0, 10)}
                        onChange={(ev) => updateCs(cs.id, { date: ev.target.value })}
                        className="h-11"
                      />
                    </label>
                    <label className="flex flex-col gap-1 text-xs text-ink-muted">
                      Mulai (WIB)
                      <TextInput
                        type="time"
                        disabled={locked || !cs.windowStart}
                        value={cs.windowStart.slice(11, 16)}
                        onChange={(ev) => updateCs(cs.id, { time: ev.target.value })}
                        className="h-11"
                      />
                    </label>
                    <label className="flex flex-col gap-1 text-xs text-ink-muted">
                      Durasi (menit)
                      <TextInput
                        type="number"
                        min={1}
                        max={300}
                        disabled={locked}
                        value={cs.duration}
                        onChange={(ev) => updateCs(cs.id, { duration: Number(ev.target.value) })}
                        className="h-11"
                      />
                    </label>
                    <label className="flex flex-col gap-1 text-xs text-ink-muted">
                      Jumlah soal
                      <TextInput
                        type="number"
                        min={1}
                        disabled={locked}
                        value={cs.questionCount}
                        onChange={(ev) => updateCs(cs.id, { questionCount: Number(ev.target.value) })}
                        className="h-11"
                      />
                    </label>
                  </div>
                  {cs.windowStart && (
                    <span className="text-xs text-ink-muted">
                      Jendela {cs.windowStart.slice(11, 16)}–{cs.windowEnd.slice(11, 16)} WIB · batas mulai{" "}
                      {cs.startClose.slice(11, 16)}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </SidePanel>
  );
}
