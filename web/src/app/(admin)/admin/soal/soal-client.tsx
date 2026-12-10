"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  AdminButton,
  AdminStat,
  DataTable,
  RowAction,
  Segmented,
  StatusPill,
  fmtDate,
  useToast,
  type Column,
} from "@/components/admin/kit";
import { PageHeader } from "@/components/layout/page-header";
import { useSessionUser } from "@/components/layout/session-user";
import { Icon } from "@/components/ui/icon";
import {
  DIFFICULTIES,
  LEVELS,
  SUBJECTS_BY_LEVEL,
  difficultyLabel,
  levelShort,
  type Level,
} from "@/lib/sample/admin-data/event-mapel";
import {
  AUTHORS,
  PACKAGES,
  QUESTIONS,
  subjectCode,
  type ExamPackage,
  type Question,
  type QuestionStatus,
} from "@/lib/sample/admin-data/soal";
import { DifficultyBadge, nowIso } from "./_shared/shared";
import { QuestionEditor, type EditorAction, type QuestionDraft } from "./question-editor";
import { PackageComposer } from "./package-composer";

type View = "soal" | "paket";
type StatusTab = "ALL" | QuestionStatus;

const ACTOR = "Anda (Examiner)";

const statusTabs: { value: StatusTab; label: string }[] = [
  { value: "ALL", label: "Semua" },
  { value: "DRAFT", label: "Draf" },
  { value: "REVIEW", label: "Ditinjau" },
  { value: "APPROVED", label: "Disetujui" },
  { value: "ARCHIVED", label: "Diarsipkan" },
];

const allSubjects = Array.from(new Set(LEVELS.flatMap((l) => SUBJECTS_BY_LEVEL[l])));

export function SoalClient({
  initialTab,
  initialPackageId,
  initialLevel,
  initialSubject,
}: {
  initialTab: View;
  initialPackageId?: string;
  initialLevel?: string;
  initialSubject?: string;
}) {
  const toast = useToast();
  const { role } = useSessionUser();
  const isSuper = role === "SUPER_ADMIN";

  const [questions, setQuestions] = useState<Question[]>(QUESTIONS);
  const [packages, setPackages] = useState<ExamPackage[]>(PACKAGES);
  const [view, setView] = useState<View>(initialTab);
  const [statusTab, setStatusTab] = useState<StatusTab>("ALL");
  const [scope, setScope] = useState<{ level: string; subject: string } | null>(
    initialLevel && initialSubject ? { level: initialLevel, subject: initialSubject } : null,
  );
  const [editor, setEditor] = useState<{ id: string | null; tab: "edit" | "preview" | "history"; nonce: number } | null>(null);

  const qmap = useMemo(() => new Map(questions.map((q) => [q.id, q])), [questions]);
  const usage = useMemo(() => {
    const m = new Map<string, { code: string; locked: boolean }[]>();
    packages.forEach((p) =>
      p.slots.forEach((id) => {
        if (!id) return;
        const l = m.get(id) ?? [];
        if (!l.some((x) => x.code === p.code)) l.push({ code: p.code, locked: p.status === "LOCKED" });
        m.set(id, l);
      }),
    );
    return m;
  }, [packages]);
  const isLocked = (id: string) => (usage.get(id) ?? []).some((u) => u.locked);

  const scoped = scope ? questions.filter((q) => q.level === scope.level && q.subject === scope.subject) : questions;
  const shown = statusTab === "ALL" ? scoped : scoped.filter((q) => q.status === statusTab);
  const count = (s: QuestionStatus) => scoped.filter((q) => q.status === s).length;

  const openEditor = (id: string | null, tab: "edit" | "preview" | "history" = "edit") => {
    setEditor({ id, tab, nonce: Date.now() });
  };

  const setStatus = (ids: string[], status: QuestionStatus, note: string) => {
    const at = nowIso();
    setQuestions((list) =>
      list.map((q) =>
        ids.includes(q.id)
          ? { ...q, status, updatedAt: at, history: [{ version: q.version, at, by: ACTOR, note }, ...q.history] }
          : q,
      ),
    );
  };

  const transition = (q: Question, to: QuestionStatus) => {
    if (to === "REVIEW" && q.status !== "DRAFT") return toast("Hanya soal draf yang dapat diajukan untuk ditinjau.", "warning");
    if (to === "APPROVED" && q.status !== "REVIEW") return toast("Soal harus berstatus Ditinjau sebelum disetujui.", "warning");
    if (to === "ARCHIVED" && isLocked(q.id)) return toast(`${q.code} dipakai di paket terkunci dan tidak dapat diarsipkan.`, "danger");
    const note = { REVIEW: "Diajukan untuk ditinjau", APPROVED: "Disetujui (READY)", ARCHIVED: "Diarsipkan", DRAFT: "Dikembalikan ke draf" }[to];
    setStatus([q.id], to, note);
    toast(`${q.code}: ${note.toLowerCase()}.`);
  };

  const bulk = (rows: Question[], to: QuestionStatus, clear: () => void) => {
    const from: Partial<Record<QuestionStatus, QuestionStatus>> = { REVIEW: "DRAFT", APPROVED: "REVIEW" };
    const ok = rows.filter((q) => {
      if (to === "ARCHIVED") return !isLocked(q.id) && q.status !== "ARCHIVED";
      return q.status === from[to];
    });
    const skipped = rows.length - ok.length;
    if (!ok.length) return toast("Tidak ada soal terpilih yang memenuhi syarat untuk aksi ini.", "warning");
    const note = { REVIEW: "Diajukan untuk ditinjau (massal)", APPROVED: "Disetujui (massal)", ARCHIVED: "Diarsipkan (massal)", DRAFT: "" }[to];
    setStatus(ok.map((q) => q.id), to, note);
    clear();
    toast(`${ok.length} soal diperbarui${skipped ? `, ${skipped} dilewati (status tidak sesuai / terkunci)` : ""}.`, skipped ? "warning" : "success");
  };

  const save = (draft: QuestionDraft, action: EditorAction, reason?: string) => {
    const at = nowIso();
    const nextStatus = (cur: QuestionStatus): QuestionStatus => {
      if (action === "submit") return "REVIEW";
      if (action === "approve") return "APPROVED";
      if (action === "return") return "DRAFT";
      if (action === "archive") return "ARCHIVED";
      if (action === "restore") return "DRAFT";
      return cur === "APPROVED" ? "REVIEW" : cur;
    };
    if (!draft.id) {
      const sameSubj = questions.filter((q) => q.level === draft.level && q.subject === draft.subject).length + 1;
      const code = `${subjectCode(draft.subject)}-${levelShort[draft.level]}-${String(sameSubj).padStart(3, "0")}`;
      const q: Question = {
        id: `q-new-${at}`,
        code,
        level: draft.level,
        subject: draft.subject,
        difficulty: draft.difficulty,
        stem: draft.stem,
        options: draft.options,
        correct: draft.correct,
        explanation: draft.explanation,
        status: nextStatus("DRAFT"),
        version: 1,
        author: ACTOR,
        updatedAt: at,
        history: [{ version: 1, at, by: ACTOR, note: action === "submit" ? "Soal dibuat & diajukan untuk ditinjau" : "Soal dibuat" }],
      };
      setQuestions((l) => [q, ...l]);
      setEditor(null);
      toast(`${code} dibuat sebagai ${action === "submit" ? "soal yang ditinjau" : "draf"}.`);
      return;
    }
    const cur = qmap.get(draft.id)!;
    const locked = isLocked(cur.id);
    const contentChanged =
      cur.stem !== draft.stem ||
      cur.explanation !== draft.explanation ||
      cur.correct !== draft.correct ||
      cur.difficulty !== draft.difficulty ||
      cur.options.join("\u0000") !== draft.options.join("\u0000");
    const bump = contentChanged && (locked || cur.status === "APPROVED");
    const version = bump ? cur.version + 1 : cur.version;
    const status = nextStatus(cur.status);
    const notes: string[] = [];
    if (contentChanged) notes.push(bump ? `Versi baru v${version}${locked ? " (paket terkunci tetap memakai v" + cur.version + ")" : ""}` : "Isi soal diperbarui");
    if (status !== cur.status) notes.push(`Status → ${statusText[status]}`);
    if (reason) notes.push(`Alasan: ${reason}`);
    if (!notes.length) {
      toast("Tidak ada perubahan untuk disimpan.", "info");
      return;
    }
    setQuestions((l) =>
      l.map((q) =>
        q.id === cur.id
          ? {
              ...q,
              ...draft,
              id: q.id,
              status,
              version,
              updatedAt: at,
              history: [{ version, at, by: ACTOR, note: notes.join(" · ") }, ...q.history],
            }
          : q,
      ),
    );
    setEditor(null);
    toast(`${cur.code} disimpan — ${notes.join(", ").toLowerCase()}.`);
  };

  const columns: Column<Question>[] = [
    {
      key: "code",
      header: "Kode",
      sortable: true,
      render: (q) => (
        <span className="flex flex-col">
          <span className="flex items-center gap-1.5 font-medium whitespace-nowrap">
            {q.code}
            {isLocked(q.id) && <Icon name="lock" size={14} className="text-ink-muted" aria-label="Terkunci" />}
          </span>
          <span className="text-xs text-ink-muted">v{q.version}</span>
        </span>
      ),
    },
    {
      key: "stem",
      header: "Soal",
      render: (q) => <span className="line-clamp-2 max-w-[380px] text-[13px] leading-snug text-ink">{q.stem}</span>,
      className: "min-w-[260px]",
    },
    {
      key: "subject",
      header: "Mapel",
      sortable: true,
      value: (q) => `${q.subject} ${q.level}`,
      render: (q) => (
        <span className="flex flex-col whitespace-nowrap">
          <span>{q.subject}</span>
          <span className="text-xs text-ink-muted">{q.level}</span>
        </span>
      ),
    },
    {
      key: "difficulty",
      header: "Kesulitan",
      sortable: true,
      value: (q) => DIFFICULTIES.indexOf(q.difficulty),
      render: (q) => <DifficultyBadge d={q.difficulty} showPoints />,
    },
    { key: "status", header: "Status", sortable: true, value: (q) => statusText[q.status], render: (q) => <StatusPill status={q.status} /> },
    {
      key: "usage",
      header: "Dipakai di",
      secondary: true,
      value: (q) => (usage.get(q.id) ?? []).map((u) => u.code).join(" "),
      render: (q) => {
        const u = usage.get(q.id) ?? [];
        return u.length ? (
          <span className="text-xs text-ink-muted">{u.map((x) => x.code).join(", ")}</span>
        ) : (
          <span className="text-xs text-ink-muted">—</span>
        );
      },
    },
    { key: "updatedAt", header: "Diperbarui", sortable: true, secondary: true, render: (q) => <span className="whitespace-nowrap text-ink-muted">{fmtDate(q.updatedAt)}</span> },
  ];

  const editing = editor?.id ? qmap.get(editor.id) ?? null : null;

  return (
    <>
      <PageHeader title="Kelola Soal" subtitle="Sunting soal, tinjau & setujui, lalu susun paket 30 nomor per event-mapel." showBack={false}>
        <Link
          href="/admin/bank-soal"
          className="inline-flex min-h-11 items-center gap-2 rounded-full border border-line bg-surface px-4 text-sm font-medium hover:bg-canvas"
        >
          <Icon name="layers" size={18} />
          Bank soal
        </Link>
        <AdminButton variant="primary" icon="plus" onClick={() => openEditor(null)}>
          Soal baru
        </AdminButton>
      </PageHeader>

      <section aria-label="Ringkasan soal" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <AdminStat label="Total soal" value={scoped.length} hint={scope ? `${scope.subject} · ${scope.level}` : "Semua mapel"} icon="book" />
        <AdminStat label="Draf" value={count("DRAFT")} hint="Belum diajukan" icon="edit" tone="navy" />
        <AdminStat label="Menunggu tinjauan" value={count("REVIEW")} hint="Perlu keputusan reviewer" icon="clock" tone="amber" />
        <AdminStat label="Disetujui (READY)" value={count("APPROVED")} hint="Siap dipakai di paket" icon="check" tone="green" />
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented
          id="soal-view"
          label="Tampilan"
          value={view}
          onChange={setView}
          options={[
            { value: "soal", label: "Daftar soal", count: scoped.length },
            { value: "paket", label: "Penyusun paket", count: packages.length },
          ]}
        />
        {scope && (
          <button
            type="button"
            onClick={() => {
              setScope(null);
              toast("Filter mapel dihapus.", "info");
            }}
            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-brand-navy px-4 text-sm text-white"
          >
            {scope.subject} · {scope.level}
            <Icon name="close" size={16} />
          </button>
        )}
      </div>

      {view === "soal" ? (
        <>
          <Segmented
            id="soal-status"
            label="Status soal"
            value={statusTab}
            onChange={setStatusTab}
            options={statusTabs.map((t) => ({ ...t, count: t.value === "ALL" ? scoped.length : count(t.value as QuestionStatus) }))}
          />
          <DataTable
            rows={shown}
            columns={columns}
            getKey={(q) => q.id}
            searchText={(q) => `${q.code} ${q.stem} ${q.subject} ${q.author}`}
            searchPlaceholder="Cari kode, isi soal, atau penulis…"
            filters={[
              { key: "level", label: "Jenjang", options: LEVELS.map((l) => ({ value: l, label: l })), get: (q) => q.level },
              { key: "subject", label: "Mapel", options: allSubjects.map((s) => ({ value: s, label: s })), get: (q) => q.subject },
              { key: "difficulty", label: "Kesulitan", options: DIFFICULTIES.map((d) => ({ value: d, label: difficultyLabel[d] })), get: (q) => q.difficulty },
            ]}
            emptyText={scope ? "Belum ada soal untuk mapel ini" : "Tidak ada soal sesuai filter"}
            exportName="daftar-soal"
            onRowClick={(q) => openEditor(q.id)}
            selectable
            bulkActions={(rows, clear) => (
              <>
                <AdminButton variant="ghost" className="text-white hover:bg-white/10 hover:text-white" onClick={() => bulk(rows, "REVIEW", clear)}>
                  Ajukan tinjauan
                </AdminButton>
                <AdminButton variant="lime" onClick={() => bulk(rows, "APPROVED", clear)}>
                  Setujui
                </AdminButton>
                <AdminButton variant="ghost" className="text-white hover:bg-white/10 hover:text-white" onClick={() => bulk(rows, "ARCHIVED", clear)}>
                  Arsipkan
                </AdminButton>
              </>
            )}
            rowActions={(q) => (
              <>
                <RowAction icon="eye" label="Pratinjau peserta" onClick={() => openEditor(q.id, "preview")} />
                <RowAction icon="edit" label="Sunting" onClick={() => openEditor(q.id)} />
                {q.status === "DRAFT" && <RowAction icon="send" label="Ajukan tinjauan" onClick={() => transition(q, "REVIEW")} />}
                {q.status === "REVIEW" && <RowAction icon="check" label="Setujui" onClick={() => transition(q, "APPROVED")} />}
                {q.status === "ARCHIVED" && <RowAction icon="refresh" label="Pulihkan ke draf" onClick={() => transition(q, "DRAFT")} />}
              </>
            )}
            toolbar={
              <AdminButton icon="plus" onClick={() => openEditor(null)}>
                Soal baru
              </AdminButton>
            }
          />
        </>
      ) : (
        <PackageComposer
          packages={packages}
          setPackages={setPackages}
          questions={questions}
          qmap={qmap}
          initialId={initialPackageId}
          isSuper={isSuper}
          onOpenQuestion={(id) => openEditor(id, "preview")}
        />
      )}

      <QuestionEditor
        key={editor ? `${editor.id ?? "new"}-${editor.nonce}` : "closed"}
        open={!!editor}
        question={editing}
        initialTab={editor?.tab ?? "edit"}
        defaults={scope && LEVELS.includes(scope.level as Level) ? { level: scope.level as Level, subject: scope.subject } : undefined}
        lockedIn={editing ? (usage.get(editing.id) ?? []).filter((u) => u.locked).map((u) => u.code) : []}
        usedIn={editing ? (usage.get(editing.id) ?? []).map((u) => u.code) : []}
        onClose={() => setEditor(null)}
        onSave={save}
      />

      <p className="text-xs text-ink-muted">
        Data contoh — perubahan hanya tersimpan di peramban ini. Penulis soal contoh: {AUTHORS.slice(0, 3).join(", ")}, dll.
      </p>
    </>
  );
}

export const statusText: Record<QuestionStatus, string> = {
  DRAFT: "Draf",
  REVIEW: "Ditinjau",
  APPROVED: "Disetujui",
  ARCHIVED: "Diarsipkan",
};
