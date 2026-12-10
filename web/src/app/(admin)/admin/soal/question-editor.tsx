"use client";

import { useRef, useState } from "react";
import {
  AdminButton,
  ConfirmDialog,
  Field,
  Segmented,
  SelectInput,
  SidePanel,
  StatusPill,
  TextArea,
  fmtDate,
  useToast,
} from "@/components/admin/kit";
import { Icon } from "@/components/ui/icon";
import { Note, cx } from "@/components/ui/primitives";
import {
  DIFFICULTIES,
  LEVELS,
  SUBJECTS_BY_LEVEL,
  difficultyLabel,
  pointsOf,
  type Difficulty,
  type Level,
} from "@/lib/sample/admin-data/event-mapel";
import type { Question } from "@/lib/sample/admin-data/soal";
import { QuestionPreview } from "./_shared/shared";

export type QuestionDraft = {
  id: string | null;
  level: Level;
  subject: string;
  difficulty: Difficulty;
  stem: string;
  options: string[];
  correct: number;
  explanation: string;
};

export type EditorAction = "save" | "submit" | "approve" | "return" | "archive" | "restore";

type Tab = "edit" | "preview" | "history";

const SYMBOLS = ["²", "³", "√", "π", "×", "÷", "≤", "≥", "≠", "±", "½", "→"];

function validate(d: QuestionDraft) {
  const errs: string[] = [];
  if (d.stem.trim().length < 10) errs.push("Stem soal minimal 10 karakter.");
  if (d.options.length < 4 || d.options.length > 5) errs.push("Jumlah opsi harus 4–5.");
  if (d.options.some((o) => !o.trim())) errs.push("Semua opsi wajib diisi.");
  const norm = d.options.map((o) => o.trim().toLowerCase());
  if (new Set(norm).size !== norm.length) errs.push("Opsi jawaban tidak boleh sama.");
  if (d.correct < 0 || d.correct >= d.options.length) errs.push("Tandai tepat satu jawaban benar.");
  return errs;
}

export function QuestionEditor({
  open,
  question,
  initialTab,
  defaults,
  lockedIn,
  usedIn,
  onClose,
  onSave,
}: {
  open: boolean;
  question: Question | null;
  initialTab: Tab;
  defaults?: { level: Level; subject: string };
  lockedIn: string[];
  usedIn: string[];
  onClose: () => void;
  onSave: (d: QuestionDraft, action: EditorAction, reason?: string) => void;
}) {
  const toast = useToast();
  const stemRef = useRef<HTMLTextAreaElement>(null);
  const [tab, setTab] = useState<Tab>(question ? initialTab : "edit");
  const [d, setD] = useState<QuestionDraft>(() =>
    question
      ? {
          id: question.id,
          level: question.level,
          subject: question.subject,
          difficulty: question.difficulty,
          stem: question.stem,
          options: [...question.options],
          correct: question.correct,
          explanation: question.explanation,
        }
      : {
          id: null,
          level: defaults?.level ?? "SMA/SMK",
          subject: defaults?.subject ?? "Matematika",
          difficulty: "EASY",
          stem: "",
          options: ["", "", "", ""],
          correct: 0,
          explanation: "",
        },
  );
  const [image, setImage] = useState<string | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [askReturn, setAskReturn] = useState(false);
  const [askArchive, setAskArchive] = useState(false);
  const [dirty, setDirty] = useState(false);

  const status = question?.status ?? "DRAFT";
  const locked = lockedIn.length > 0;

  const patch = (p: Partial<QuestionDraft>) => {
    setD((x) => ({ ...x, ...p }));
    setDirty(true);
    if (errors.length) setErrors([]);
  };

  const run = (action: EditorAction, reason?: string) => {
    if (action !== "archive" && action !== "return") {
      const errs = validate(d);
      if (errs.length) {
        setErrors(errs);
        setTab("edit");
        toast(`Soal belum valid: ${errs[0]}`, "danger");
        return;
      }
    }
    onSave(d, action, reason);
  };

  const insertSymbol = (s: string) => {
    const el = stemRef.current;
    const pos = el ? el.selectionStart : d.stem.length;
    const next = d.stem.slice(0, pos) + s + d.stem.slice(pos);
    patch({ stem: next });
    requestAnimationFrame(() => {
      if (!el) return;
      el.focus();
      el.setSelectionRange(pos + s.length, pos + s.length);
    });
  };

  const footer = (
    <>
      <AdminButton onClick={onClose}>Tutup</AdminButton>
      {status === "ARCHIVED" ? (
        <AdminButton variant="primary" icon="refresh" onClick={() => run("restore")}>
          Pulihkan ke draf
        </AdminButton>
      ) : (
        <>
          {question && status !== "REVIEW" && (
            <AdminButton variant="ghost" icon="trash" onClick={() => setAskArchive(true)}>
              Arsipkan
            </AdminButton>
          )}
          {status === "REVIEW" && (
            <AdminButton variant="ghost" onClick={() => setAskReturn(true)}>
              Kembalikan ke draf
            </AdminButton>
          )}
          <AdminButton icon="check" onClick={() => run("save")}>
            {locked && dirty ? "Simpan sebagai versi baru" : question ? "Simpan" : "Simpan draf"}
          </AdminButton>
          {status === "DRAFT" && (
            <AdminButton variant="primary" icon="send" onClick={() => run("submit")}>
              Ajukan tinjauan
            </AdminButton>
          )}
          {status === "REVIEW" && (
            <AdminButton variant="lime" icon="check" onClick={() => run("approve")}>
              Setujui (READY)
            </AdminButton>
          )}
        </>
      )}
    </>
  );

  return (
    <SidePanel
      open={open}
      onClose={onClose}
      wide
      title={question ? `Sunting ${question.code}` : "Soal baru"}
      subtitle={
        <span className="inline-flex flex-wrap items-center gap-2">
          <StatusPill status={status} />
          {question && <span>Versi {question.version}</span>}
          {dirty && <span className="text-warning">· Perubahan belum disimpan</span>}
        </span>
      }
      footer={footer}
    >
      <div className="flex flex-col gap-5">
        <Segmented
          id="editor-tab"
          label="Bagian editor"
          value={tab}
          onChange={setTab}
          options={[
            { value: "edit", label: "Editor" },
            { value: "preview", label: "Pratinjau peserta" },
            { value: "history", label: "Riwayat versi", count: question?.history.length ?? 0 },
          ]}
        />

        {locked && (
          <Note tone="warning">
            Soal ini dipakai di paket terkunci <b>{lockedIn.join(", ")}</b>. Perubahan disimpan sebagai versi baru dan tidak
            memengaruhi paket terkunci (FR-08-06).
          </Note>
        )}

        {errors.length > 0 && (
          <div role="alert" className="rounded-2xl bg-danger-soft p-4 text-sm text-danger">
            <p className="mb-1 font-semibold">Periksa kembali:</p>
            <ul className="list-disc pl-5">
              {errors.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          </div>
        )}

        {tab === "edit" && (
          <div className="flex flex-col gap-5">
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Jenjang">
                {(id) => (
                  <SelectInput
                    id={id}
                    value={d.level}
                    disabled={!!question}
                    onChange={(e) => {
                      const level = e.target.value as Level;
                      patch({ level, subject: SUBJECTS_BY_LEVEL[level].includes(d.subject) ? d.subject : SUBJECTS_BY_LEVEL[level][0] });
                    }}
                    options={LEVELS.map((l) => ({ value: l, label: l }))}
                  />
                )}
              </Field>
              <Field label="Mata pelajaran">
                {(id) => (
                  <SelectInput
                    id={id}
                    value={d.subject}
                    disabled={!!question}
                    onChange={(e) => patch({ subject: e.target.value })}
                    options={SUBJECTS_BY_LEVEL[d.level].map((s) => ({ value: s, label: s }))}
                  />
                )}
              </Field>
              <Field label="Tingkat kesulitan" hint={`Bobot ${pointsOf(d.difficulty)} poin (scoring rule WV-18)`}>
                {(id) => (
                  <SelectInput
                    id={id}
                    value={d.difficulty}
                    onChange={(e) => patch({ difficulty: e.target.value as Difficulty })}
                    options={DIFFICULTIES.map((x) => ({ value: x, label: `${difficultyLabel[x]} · ${pointsOf(x)} poin` }))}
                  />
                )}
              </Field>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="stem" className="text-[13px] font-medium">
                Stem soal
              </label>
              <div className="flex flex-wrap gap-1.5" aria-label="Sisipkan simbol matematika">
                {SYMBOLS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => insertSymbol(s)}
                    className="flex size-10 items-center justify-center rounded-xl bg-canvas text-sm hover:bg-line-soft"
                    aria-label={`Sisipkan ${s}`}
                  >
                    {s}
                  </button>
                ))}
              </div>
              <textarea
                id="stem"
                ref={stemRef}
                rows={5}
                value={d.stem}
                onChange={(e) => patch({ stem: e.target.value })}
                placeholder="Tulis pertanyaan… (mendukung notasi matematika)"
                className="min-h-32 w-full rounded-2xl border border-transparent bg-canvas px-4 py-3 text-sm leading-relaxed text-ink outline-none transition placeholder:text-ink-muted focus:border-brand-blue focus:bg-surface focus:ring-4 focus:ring-brand-blue/10"
              />
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-line px-4 text-sm hover:bg-canvas">
                  <Icon name="image" size={18} />
                  {image ? "Ganti gambar" : "Lampirkan gambar"}
                  <input
                    type="file"
                    accept="image/png,image/jpeg"
                    className="sr-only"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      if (f.size > 2 * 1024 * 1024) return toast("Gambar maksimal 2 MB.", "danger");
                      setImage(f.name);
                      setDirty(true);
                      toast(`Gambar ${f.name} dilampirkan (demo, disimpan di storage privat).`);
                    }}
                  />
                </label>
                {image && (
                  <span className="inline-flex items-center gap-2 rounded-full bg-canvas px-3 py-2 text-xs">
                    {image}
                    <button type="button" aria-label="Hapus gambar" onClick={() => { setImage(null); toast("Gambar dihapus.", "info"); }}>
                      <Icon name="close" size={14} />
                    </button>
                  </span>
                )}
              </div>
            </div>

            <fieldset className="flex flex-col gap-2.5">
              <legend className="mb-1.5 text-[13px] font-medium">Opsi jawaban (pilih satu yang benar)</legend>
              {d.options.map((o, i) => (
                <div key={i} className={cx("flex items-center gap-2 rounded-2xl p-1.5", d.correct === i && "bg-success-soft")}>
                  <label className="flex size-11 flex-none cursor-pointer items-center justify-center" title="Tandai sebagai jawaban benar">
                    <input
                      type="radio"
                      name="correct"
                      checked={d.correct === i}
                      onChange={() => patch({ correct: i })}
                      className="size-5 accent-success"
                      aria-label={`Opsi ${String.fromCharCode(65 + i)} benar`}
                    />
                  </label>
                  <span className="w-5 text-sm font-semibold text-ink-muted">{String.fromCharCode(65 + i)}</span>
                  <input
                    value={o}
                    onChange={(e) => patch({ options: d.options.map((x, k) => (k === i ? e.target.value : x)) })}
                    placeholder={`Opsi ${String.fromCharCode(65 + i)}`}
                    aria-label={`Teks opsi ${String.fromCharCode(65 + i)}`}
                    className="h-11 min-w-0 flex-1 rounded-xl border border-transparent bg-surface px-3 text-sm outline-none focus:border-brand-blue"
                  />
                  {d.options.length > 4 && (
                    <button
                      type="button"
                      aria-label={`Hapus opsi ${String.fromCharCode(65 + i)}`}
                      onClick={() => {
                        const options = d.options.filter((_, k) => k !== i);
                        patch({ options, correct: d.correct === i ? 0 : d.correct > i ? d.correct - 1 : d.correct });
                        toast(`Opsi ${String.fromCharCode(65 + i)} dihapus.`, "info");
                      }}
                      className="flex size-11 items-center justify-center rounded-full text-danger hover:bg-danger-soft"
                    >
                      <Icon name="trash" size={18} />
                    </button>
                  )}
                </div>
              ))}
              {d.options.length < 5 && (
                <AdminButton
                  variant="ghost"
                  icon="plus"
                  className="self-start"
                  onClick={() => {
                    patch({ options: [...d.options, ""] });
                    toast("Opsi E ditambahkan (maksimal 5 opsi, DEC-14).", "info");
                  }}
                >
                  Tambah opsi E
                </AdminButton>
              )}
            </fieldset>

            <Field label="Pembahasan (opsional)" hint="Tidak pernah dikirim ke peserta sebelum hasil dipublikasikan.">
              {(id) => (
                <TextArea id={id} rows={3} value={d.explanation} onChange={(e) => patch({ explanation: e.target.value })} placeholder="Langkah penyelesaian…" />
              )}
            </Field>

            {usedIn.length > 0 && <p className="text-xs text-ink-muted">Dipakai di paket: {usedIn.join(", ")}</p>}
          </div>
        )}

        {tab === "preview" && (
          <div className="flex flex-col gap-3">
            <p className="text-sm text-ink-muted">Tampilan seperti di halaman ujian peserta. Kunci jawaban tidak dikirim ke peserta.</p>
            <QuestionPreview q={d} />
          </div>
        )}

        {tab === "history" && (
          <ol className="flex flex-col gap-3">
            {(question?.history ?? []).map((h, i) => (
              <li key={`${h.at}-${i}`} className="flex gap-3 rounded-2xl border border-line-soft p-4">
                <span className="flex size-9 flex-none items-center justify-center rounded-full bg-canvas text-xs font-semibold">v{h.version}</span>
                <span className="flex flex-col gap-0.5 text-sm">
                  <span className="font-medium">{h.note}</span>
                  <span className="text-xs text-ink-muted">
                    {h.by} · {fmtDate(h.at, true)}
                  </span>
                </span>
              </li>
            ))}
            {!question && <p className="text-sm text-ink-muted">Riwayat muncul setelah soal disimpan.</p>}
          </ol>
        )}
      </div>

      <ConfirmDialog
        open={askReturn}
        onClose={() => setAskReturn(false)}
        title="Kembalikan ke draf?"
        text="Penulis soal akan menerima catatan alasan dan dapat memperbaiki soal sebelum diajukan lagi."
        confirmLabel="Kembalikan"
        requireReason
        onConfirm={(reason) => run("return", reason)}
      />
      <ConfirmDialog
        open={askArchive}
        onClose={() => setAskArchive(false)}
        title="Arsipkan soal?"
        text={locked ? "Soal dipakai di paket terkunci sehingga tidak dapat diarsipkan." : "Soal yang diarsipkan tidak muncul di pemilih paket. Dapat dipulihkan kapan saja."}
        confirmLabel="Arsipkan"
        danger
        onConfirm={() => {
          if (locked) return toast("Soal dalam paket terkunci tidak dapat diarsipkan.", "danger");
          run("archive");
        }}
      />
    </SidePanel>
  );
}
