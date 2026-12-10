"use client";

import { useState, type Dispatch, type SetStateAction } from "react";
import {
  AdminButton,
  ConfirmDialog,
  SelectInput,
  SidePanel,
  StatusPill,
  Toggle,
  fmtDate,
  useToast,
} from "@/components/admin/kit";
import { Icon } from "@/components/ui/icon";
import { Card, Note, ProgressBar, cx } from "@/components/ui/primitives";
import {
  EVENT_SUBJECTS,
  QUESTION_COUNT,
  SCORING_RULE,
  difficultyForNumber,
  difficultyLabel,
} from "@/lib/sample/admin-data/event-mapel";
import type { ExamPackage, PackageStatus, Question } from "@/lib/sample/admin-data/soal";
import { DifficultyBadge, diffBar, filledCount, nowIso, validatePackage, type SlotIssue } from "./_shared/shared";

const ACTOR = "Anda (Panitia)";

const statusLabel: Record<PackageStatus, string> = {
  DRAFT: "Draf",
  REVIEW: "Ditinjau",
  APPROVED: "Disetujui",
  LOCKED: "Terkunci",
};

/** Isi nomor kosong dari soal disetujui sesuai rentang kesulitan. */
function fillEmpty(p: ExamPackage, questions: Question[]) {
  const slots = [...p.slots];
  const used = new Set(slots.filter(Boolean) as string[]);
  let filled = 0;
  for (let i = 0; i < QUESTION_COUNT; i++) {
    if (slots[i]) continue;
    const need = difficultyForNumber(i + 1);
    const q = questions.find(
      (x) => x.level === p.level && x.subject === p.subject && x.difficulty === need && x.status === "APPROVED" && !used.has(x.id),
    );
    if (q) {
      slots[i] = q.id;
      used.add(q.id);
      filled++;
    }
  }
  return { slots, filled };
}

export function PackageComposer({
  packages,
  setPackages,
  questions,
  qmap,
  initialId,
  isSuper,
  onOpenQuestion,
}: {
  packages: ExamPackage[];
  setPackages: Dispatch<SetStateAction<ExamPackage[]>>;
  questions: Question[];
  qmap: Map<string, Question>;
  initialId?: string;
  isSuper: boolean;
  onOpenQuestion: (id: string) => void;
}) {
  const toast = useToast();
  const [selectedId, setSelectedId] = useState(
    packages.some((p) => p.id === initialId) ? initialId! : packages.find((p) => p.status !== "LOCKED")?.id ?? packages[0].id,
  );
  const [check, setCheck] = useState<{ id: string; issues: SlotIssue[] } | null>(null);
  const [picker, setPicker] = useState<number | null>(null);
  const [allLevels, setAllLevels] = useState(false);
  const [pickQuery, setPickQuery] = useState("");
  const [confirm, setConfirm] = useState<"lock" | "unlock" | null>(null);

  const p = packages.find((x) => x.id === selectedId)!;
  const es = EVENT_SUBJECTS.find((e) => e.id === p.eventSubjectId)!;
  const locked = p.status === "LOCKED";
  const issues = check?.id === p.id ? check.issues : null;
  const issueMap = new Map<number, string[]>();
  issues?.forEach((i) => issueMap.set(i.n, [...(issueMap.get(i.n) ?? []), i.msg]));
  const filled = filledCount(p.slots);
  const unlockedCount = packages.filter((x) => x.status !== "LOCKED").length;

  const update = (patch: Partial<ExamPackage>, note?: string) => {
    setPackages((list) => list.map((x) => (x.id === p.id ? { ...x, ...patch, updatedAt: nowIso(), updatedBy: ACTOR } : x)));
    setCheck(null);
    if (note) toast(note);
  };

  const guardLocked = () => {
    if (!locked) return false;
    toast("Paket terkunci tidak dapat diubah. Minta Super Admin membuka kunci (dengan alasan).", "warning");
    return true;
  };

  const runValidate = () => {
    const res = validatePackage(p, qmap);
    setCheck({ id: p.id, issues: res });
    if (res.length === 0) toast(`${p.code} valid: 30 nomor terisi sesuai rentang kesulitan.`);
    else toast(`${new Set(res.map((r) => r.n)).size} nomor bermasalah — lihat sorotan merah.`, "danger");
    return res;
  };

  const advance = (to: PackageStatus) => {
    if (guardLocked()) return;
    if (to !== "DRAFT") {
      const res = runValidate();
      if (res.length) return;
    }
    const notes: Record<PackageStatus, string> = {
      DRAFT: `${p.code} dikembalikan ke draf.`,
      REVIEW: `${p.code} diajukan untuk ditinjau.`,
      APPROVED: `${p.code} disetujui — siap dikunci oleh panitia.`,
      LOCKED: "",
    };
    setPackages((list) => list.map((x) => (x.id === p.id ? { ...x, status: to, updatedAt: nowIso(), updatedBy: ACTOR } : x)));
    toast(notes[to]);
  };

  const tryLock = () => {
    if (guardLocked()) return;
    if (p.status !== "APPROVED") return toast("Paket harus disetujui sebelum dikunci.", "warning");
    const res = runValidate();
    if (res.length) return;
    const other = packages.find((x) => x.eventSubjectId === p.eventSubjectId && x.status === "LOCKED");
    if (other) return toast(`${es.subject} · ${es.level} sudah memakai paket terkunci ${other.code}. Buka kuncinya dulu.`, "warning");
    setConfirm("lock");
  };

  const assign = (n: number, id: string | null) => {
    const slots = [...p.slots];
    slots[n - 1] = id;
    update({ slots });
    setPicker(null);
    toast(id ? `Nomor ${n} diisi ${qmap.get(id)?.code}.` : `Nomor ${n} dikosongkan.`, id ? "success" : "info");
  };

  const need = picker ? difficultyForNumber(picker) : null;
  const candidates = picker
    ? questions
        .filter((q) => q.level === p.level && q.subject === p.subject && q.status !== "ARCHIVED")
        .filter((q) => allLevels || q.difficulty === need)
        .filter((q) => !pickQuery.trim() || `${q.code} ${q.stem}`.toLowerCase().includes(pickQuery.trim().toLowerCase()))
    : [];

  return (
    <div className="flex flex-col gap-5">
      <Note className="lg:hidden">Penyusunan paket paling nyaman di layar desktop; di HP fitur ini terbatas.</Note>
      {unlockedCount > 0 && (
        <Note tone="warning">
          {unlockedCount} paket belum terkunci. Jendela ujian pertama dimulai {fmtDate("2026-12-27T08:00:00+07:00", true)} WIB — kunci paket paling
          lambat H-1 (FR-08-09).
        </Note>
      )}

      <Card className="flex flex-col gap-5">
        <div className="flex flex-wrap items-end gap-4">
          <label className="flex min-w-0 flex-[1_1_320px] flex-col gap-1.5">
            <span className="text-[13px] font-medium">Paket</span>
            <SelectInput
              value={selectedId}
              onChange={(e) => {
                setSelectedId(e.target.value);
                setCheck(null);
              }}
              options={packages.map((x) => ({
                value: x.id,
                label: `${x.code} — ${x.subject} · ${x.level} (${statusLabel[x.status]})`,
              }))}
            />
          </label>
          <div className="flex flex-wrap gap-2">
            <AdminButton icon="layers" onClick={() => {
              if (guardLocked()) return;
              const { slots, filled: n } = fillEmpty(p, questions);
              const left = QUESTION_COUNT - filledCount(slots);
              update({ slots });
              if (n === 0 && left > 0) toast(`Tidak ada soal disetujui yang tersisa untuk ${left} nomor kosong. Tambah/setujui soal di bank.`, "warning");
              else if (left > 0) toast(`${n} nomor diisi otomatis; ${left} nomor masih kosong (kekurangan soal disetujui).`, "warning");
              else toast(n ? `${n} nomor diisi otomatis dari soal disetujui.` : "Semua nomor sudah terisi.", n ? "success" : "info");
            }}>
              Isi otomatis
            </AdminButton>
            <AdminButton icon="check" onClick={runValidate}>
              Validasi
            </AdminButton>
            {p.status === "DRAFT" && (
              <AdminButton variant="primary" icon="send" onClick={() => advance("REVIEW")}>
                Ajukan tinjauan
              </AdminButton>
            )}
            {p.status === "REVIEW" && (
              <>
                <AdminButton variant="ghost" onClick={() => advance("DRAFT")}>
                  Kembalikan ke draf
                </AdminButton>
                <AdminButton variant="primary" icon="check" onClick={() => advance("APPROVED")}>
                  Setujui paket
                </AdminButton>
              </>
            )}
            {p.status === "APPROVED" && (
              <AdminButton variant="lime" icon="lock" onClick={tryLock}>
                Kunci paket
              </AdminButton>
            )}
            {locked && (
              <AdminButton
                variant="danger"
                icon="lock"
                onClick={() => (isSuper ? setConfirm("unlock") : toast("Buka kunci hanya oleh Super Admin (FR-08-07).", "warning"))}
              >
                Buka kunci
              </AdminButton>
            )}
          </div>
        </div>

        <div className="grid gap-4 border-t border-line-soft pt-5 sm:grid-cols-2 xl:grid-cols-4">
          <Info label="Status">
            <StatusPill status={p.status} />
          </Info>
          <Info label="Event-mapel">
            {es.subject} · {es.level}
            <span className="block text-xs text-ink-muted">Mulai {fmtDate(es.windowStart, true)} · {es.durationMin} menit</span>
          </Info>
          <Info label="Terisi">
            <span className="tabular">{filled}/30</span>
            <ProgressBar value={filled} max={QUESTION_COUNT} label="Nomor terisi" className="mt-1.5" barClassName={filled === 30 ? "bg-success" : "bg-brand-blue"} />
          </Info>
          <Info label={locked ? "Dikunci" : "Diperbarui"}>
            {fmtDate(locked && p.lockedAt ? p.lockedAt : p.updatedAt, true)}
            <span className="block text-xs text-ink-muted">{locked ? p.lockedBy : p.updatedBy}</span>
          </Info>
        </div>

        {issues && (
          <div
            role="status"
            className={cx("rounded-2xl p-4 text-sm", issues.length ? "bg-danger-soft text-danger" : "bg-success-soft text-success")}
          >
            {issues.length ? (
              <>
                <p className="mb-1.5 font-semibold">Validasi gagal — {issues.length} masalah:</p>
                <ul className="grid gap-x-6 gap-y-1 sm:grid-cols-2">
                  {issues.slice(0, 12).map((i, k) => (
                    <li key={k}>
                      No. {i.n}: {i.msg}
                    </li>
                  ))}
                  {issues.length > 12 && <li>… dan {issues.length - 12} lainnya</li>}
                </ul>
              </>
            ) : (
              <p className="font-semibold">Validasi lolos: 30 soal unik, semua disetujui, tingkat kesulitan sesuai rentang.</p>
            )}
          </div>
        )}
      </Card>

      {SCORING_RULE.map((rule) => (
        <section key={rule.difficulty} aria-label={`Nomor ${rule.from}–${rule.to}`} className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className={cx("size-2.5 rounded-full", diffBar[rule.difficulty])} />
            <h2 className="text-base font-semibold tracking-tight">
              No. {rule.from}–{rule.to} · {difficultyLabel[rule.difficulty]}
            </h2>
            <span className="text-sm text-ink-muted">
              {rule.count} soal × {rule.points} poin = {rule.count * rule.points}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 xl:grid-cols-8">
            {Array.from({ length: rule.count }, (_, k) => {
              const n = rule.from + k;
              const id = p.slots[n - 1];
              const q = id ? qmap.get(id) : undefined;
              const errs = issueMap.get(n);
              return (
                <button
                  key={n}
                  type="button"
                  onClick={() => {
                    if (locked) {
                      if (q) onOpenQuestion(q.id);
                      else guardLocked();
                      return;
                    }
                    setPickQuery("");
                    setAllLevels(false);
                    setPicker(n);
                  }}
                  title={errs?.join(" · ")}
                  className={cx(
                    "flex min-h-[104px] flex-col gap-1.5 rounded-2xl border p-3 text-left transition",
                    q ? "border-line-soft bg-surface hover:border-ink-muted" : "border-dashed border-line bg-canvas/60 hover:bg-canvas",
                    errs && "border-danger ring-2 ring-danger/30",
                  )}
                >
                  <span className="flex items-center justify-between gap-1 text-xs">
                    <span className="font-semibold">No. {n}</span>
                    {errs ? (
                      <Icon name="warning" size={14} className="text-danger" />
                    ) : locked ? (
                      <Icon name="lock" size={14} className="text-ink-muted" />
                    ) : q ? (
                      <span className={cx("size-2 rounded-full", diffBar[q.difficulty])} />
                    ) : null}
                  </span>
                  {q ? (
                    <>
                      <span className="text-xs font-medium text-ink">{q.code}</span>
                      <span className="line-clamp-2 text-[11px] leading-snug text-ink-muted">{q.stem}</span>
                    </>
                  ) : (
                    <span className="mt-auto flex items-center gap-1 text-xs text-ink-muted">
                      <Icon name="plus" size={14} /> Pilih soal
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </section>
      ))}

      <SidePanel
        open={picker !== null}
        onClose={() => setPicker(null)}
        title={picker ? `Pilih soal untuk nomor ${picker}` : ""}
        subtitle={need ? `Wajib ${difficultyLabel[need]} · ${p.subject} · ${p.level}` : undefined}
        footer={
          <>
            {picker && p.slots[picker - 1] && (
              <AdminButton variant="ghost" icon="trash" onClick={() => assign(picker, null)}>
                Kosongkan nomor
              </AdminButton>
            )}
            <AdminButton onClick={() => setPicker(null)}>Tutup</AdminButton>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <label className="flex h-11 items-center gap-2 rounded-full bg-canvas px-4 text-ink-muted">
            <Icon name="search" size={18} />
            <span className="sr-only">Cari soal</span>
            <input
              value={pickQuery}
              onChange={(e) => setPickQuery(e.target.value)}
              placeholder="Cari kode atau isi soal…"
              className="w-full bg-transparent text-sm text-ink outline-none"
            />
          </label>
          <div className="flex items-center justify-between gap-3 text-sm">
            <span>Tampilkan semua tingkat kesulitan</span>
            <Toggle checked={allLevels} onChange={setAllLevels} label="Tampilkan semua tingkat kesulitan" />
          </div>
          {candidates.length === 0 && (
            <div className="rounded-2xl bg-canvas p-6 text-center text-sm text-ink-muted">
              Belum ada soal {need ? difficultyLabel[need].toLowerCase() : ""} untuk {p.subject} · {p.level}. Tambah atau impor soal di bank.
            </div>
          )}
          <ul className="flex flex-col gap-2">
            {candidates.map((q) => {
              const at = p.slots.indexOf(q.id);
              const current = picker !== null && p.slots[picker - 1] === q.id;
              return (
                <li key={q.id} className={cx("flex flex-col gap-2 rounded-2xl border p-3.5", current ? "border-brand-navy" : "border-line-soft")}>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-semibold">{q.code}</span>
                    <DifficultyBadge d={q.difficulty} />
                    <StatusPill status={q.status} />
                    {at >= 0 && <span className="text-ink-muted">· dipakai di No. {at + 1}</span>}
                  </div>
                  <p className="line-clamp-3 text-sm leading-snug">{q.stem}</p>
                  <div className="flex flex-wrap gap-2">
                    <AdminButton
                      variant={current ? "secondary" : "primary"}
                      disabled={current}
                      onClick={() => {
                        if (q.difficulty !== need) toast(`Peringatan: ${q.code} bertingkat ${difficultyLabel[q.difficulty]}; validasi akan menolak.`, "warning");
                        if (q.status !== "APPROVED") toast(`${q.code} belum disetujui; paket tidak dapat dikunci.`, "warning");
                        assign(picker!, q.id);
                      }}
                    >
                      {current ? "Terpilih" : "Pilih"}
                    </AdminButton>
                    <AdminButton variant="ghost" icon="eye" onClick={() => onOpenQuestion(q.id)}>
                      Pratinjau
                    </AdminButton>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </SidePanel>

      <ConfirmDialog
        open={confirm === "lock"}
        onClose={() => setConfirm(null)}
        title={`Kunci ${p.code}?`}
        text={`Soal dalam paket menjadi tidak dapat diubah dan sistem menyiapkan cache paket tanpa kunci jawaban untuk ujian ${es.subject} · ${es.level}. Buka kunci hanya oleh Super Admin sebelum sesi dimulai.`}
        confirmLabel="Kunci paket"
        onConfirm={() => {
          setPackages((list) =>
            list.map((x) => (x.id === p.id ? { ...x, status: "LOCKED", lockedAt: nowIso(), lockedBy: ACTOR, updatedAt: nowIso() } : x)),
          );
          toast(`${p.code} dikunci. Cache paket ujian disiapkan.`);
        }}
      />
      <ConfirmDialog
        open={confirm === "unlock"}
        onClose={() => setConfirm(null)}
        title={`Buka kunci ${p.code}?`}
        text="Hanya diizinkan sebelum ada sesi ujian dimulai. Paket kembali ke status Disetujui dan aksi tercatat di audit log."
        confirmLabel="Buka kunci"
        danger
        requireReason
        onConfirm={(reason) => {
          setPackages((list) =>
            list.map((x) => (x.id === p.id ? { ...x, status: "APPROVED", lockedAt: undefined, lockedBy: undefined, updatedAt: nowIso(), updatedBy: ACTOR } : x)),
          );
          toast(`${p.code} dibuka kuncinya. Alasan dicatat: "${reason}".`, "warning");
        }}
      />
    </div>
  );
}

function Info({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <span className="text-xs text-ink-muted">{label}</span>
      <div className="text-sm font-medium">{children}</div>
    </div>
  );
}
