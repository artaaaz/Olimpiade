"use client";

import { useEffect, useState } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { Badge, Note } from "@/components/ui/primitives";
import {
  AdminButton,
  AdminStat,
  ConfirmDialog,
  DataTable,
  RowAction,
  Segmented,
  StatusPill,
  fmtDate,
  useToast,
  type Column,
} from "@/components/admin/kit";
import { addMinutes } from "@/lib/sample/admin-data/events";
import { examSessions, MONITOR_CLOCK, type ExamSession } from "@/lib/sample/admin-data/exam-monitor";
import { initialWindows, simulate, type ExamWindow } from "./exam-utils";
import { LiveMonitor } from "./live-monitor";

type View = "jendela" | "monitor";
export type Sim = { clock: string; tick: number; sessions: ExamSession[]; windows: ExamWindow[] };

const pkgLabel = { DRAFT: "Draf", REVIEW: "Ditinjau", APPROVED: "Disetujui", LOCKED: "Terkunci" } as const;

function step(s: Sim): Sim {
  const clock = addMinutes(s.clock, 1);
  const tick = s.tick + 1;
  return { ...s, clock, tick, sessions: simulate(s.sessions, s.windows, clock, tick) };
}

export function ExamManager() {
  const toast = useToast();
  const [sim, setSim] = useState<Sim>({ clock: MONITOR_CLOCK, tick: 0, sessions: examSessions, windows: initialWindows });
  const [view, setView] = useState<View>("monitor");
  const [auto, setAuto] = useState(true);
  const [selected, setSelected] = useState<string>("evt-gladi-sub-sma-mat");
  const [pending, setPending] = useState<{ kind: "open" | "close"; w: ExamWindow } | null>(null);

  // Pembaruan berkala (FSD: ±15 detik). setState hanya di callback interval, bukan sinkron di effect.
  useEffect(() => {
    if (!auto) return;
    const t = setInterval(() => setSim((s) => step(s)), 15000);
    return () => clearInterval(t);
  }, [auto]);

  const { windows, sessions } = sim;
  const open = windows.filter((w) => w.windowStatus === "OPEN");
  const upcoming = windows.filter((w) => w.windowStatus === "SCHEDULED");
  const readyUpcoming = upcoming.filter((w) => w.packageStatus === "LOCKED").length;
  const liveSessions = sessions.filter((s) => open.some((w) => w.id === s.windowId));
  const active = liveSessions.filter((s) => s.status === "IN_PROGRESS").length;
  const issues = liveSessions.filter((s) => s.status === "IN_PROGRESS" && s.connection !== "ONLINE").length;

  const submittedOf = (w: ExamWindow) => {
    const list = sessions.filter((s) => s.windowId === w.id);
    return list.length ? list.filter((s) => s.status === "SUBMITTED").length : w.submitted;
  };

  const tryOpen = (w: ExamWindow) => {
    if (w.packageStatus !== "LOCKED") {
      toast(
        `Jendela ${w.subjectName} ${w.levelCode} tidak dapat dibuka: paket soal masih "${pkgLabel[w.packageStatus]}", harus Terkunci`,
        "danger",
      );
      return;
    }
    setPending({ kind: "open", w });
  };

  const monitor = (w: ExamWindow) => {
    setSelected(w.id);
    setView("monitor");
  };

  const eventOptions = Array.from(new Map(windows.map((w) => [w.eventId, w.eventName])).entries()).map(([value, label]) => ({
    value,
    label,
  }));

  const columns: Column<ExamWindow>[] = [
    {
      key: "subjectName",
      header: "Event-mapel",
      sortable: true,
      render: (w) => (
        <span className="flex min-w-0 flex-col">
          <span className="flex items-center gap-2 font-semibold">
            {w.subjectName} <Badge tone="gray">{w.levelCode}</Badge>
          </span>
          <span className="truncate text-xs text-ink-muted">{w.eventName}</span>
        </span>
      ),
    },
    {
      key: "windowStart",
      header: "Jendela (WIB)",
      sortable: true,
      render: (w) => (
        <span className="flex flex-col text-[13px] whitespace-nowrap">
          <span>{fmtDate(w.windowStart)}</span>
          <span className="text-xs text-ink-muted">
            {w.windowStart.slice(11, 16)}–{w.windowEnd.slice(11, 16)} · mulai s.d. {w.startClose.slice(11, 16)}
          </span>
        </span>
      ),
    },
    {
      key: "duration",
      header: "Durasi",
      align: "right",
      sortable: true,
      secondary: true,
      render: (w) => (
        <span className="tabular text-[13px]">
          {w.duration} mnt · {w.questionCount} soal
        </span>
      ),
    },
    {
      key: "packageStatus",
      header: "Paket soal",
      sortable: true,
      render: (w) => <StatusPill status={w.packageStatus} />,
    },
    {
      key: "registered",
      header: "Peserta",
      align: "right",
      sortable: true,
      render: (w) => (
        <span className="flex flex-col items-end">
          <span className="tabular font-semibold">{w.registered.toLocaleString("id-ID")}</span>
          {w.windowStatus !== "SCHEDULED" && (
            <span className="text-xs text-ink-muted">{submittedOf(w).toLocaleString("id-ID")} dikumpulkan</span>
          )}
        </span>
      ),
    },
    { key: "windowStatus", header: "Jendela", sortable: true, render: (w) => <StatusPill status={w.windowStatus} /> },
  ];

  return (
    <>
      <PageHeader
        title="Manajemen Ujian"
        subtitle="Jendela ujian per event-mapel, kesiapan paket soal, dan monitor sesi langsung pada hari ujian."
        showBack={false}
      >
        <AdminButton icon="refresh" onClick={() => {
          setSim((s) => step(s));
          toast("Data monitor diperbarui", "info");
        }}>
          Perbarui
        </AdminButton>
      </PageHeader>

      <section aria-label="Ringkasan ujian" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <AdminStat label="Jendela dibuka" value={open.length} hint={`${upcoming.length} terjadwal`} icon="clock" tone="lime" />
        <AdminStat
          label="Paket siap (terkunci)"
          value={`${readyUpcoming}/${upcoming.length}`}
          hint={`${upcoming.length - readyUpcoming} jendela belum siap`}
          icon="lock"
          tone={readyUpcoming === upcoming.length ? "green" : "amber"}
        />
        <AdminStat label="Sesi sedang mengerjakan" value={active} hint={`Jam simulasi ${sim.clock} WIB`} icon="user" tone="navy" />
        <AdminStat
          label="Gangguan koneksi"
          value={issues}
          hint="Offline / tidak stabil"
          icon="wifi"
          tone={issues ? "red" : "green"}
        />
      </section>

      <Segmented<View>
        id="ujian-view"
        label="Tampilan"
        value={view}
        onChange={setView}
        options={[
          { value: "monitor", label: "Monitor langsung", count: open.length },
          { value: "jendela", label: "Jendela ujian", count: windows.length },
        ]}
      />

      {view === "jendela" ? (
        <DataTable
          rows={windows}
          columns={columns}
          getKey={(w) => w.id}
          searchText={(w) => `${w.subjectName} ${w.levelName} ${w.eventName}`}
          searchPlaceholder="Cari mapel atau event…"
          filters={[
            { key: "event", label: "Event", options: eventOptions, get: (w) => w.eventId },
            {
              key: "status",
              label: "Jendela",
              options: [
                { value: "SCHEDULED", label: "Terjadwal" },
                { value: "OPEN", label: "Dibuka" },
                { value: "CLOSED", label: "Ditutup" },
              ],
              get: (w) => w.windowStatus,
            },
            {
              key: "pkg",
              label: "Paket",
              options: Object.entries(pkgLabel).map(([value, label]) => ({ value, label })),
              get: (w) => w.packageStatus,
            },
            {
              key: "level",
              label: "Jenjang",
              options: [
                { value: "SD", label: "SD/MI" },
                { value: "SMP", label: "SMP/MTs" },
                { value: "SMA", label: "SMA/SMK" },
                { value: "PT", label: "Perguruan Tinggi" },
              ],
              get: (w) => w.levelCode,
            },
          ]}
          pageSize={12}
          emptyText="Tidak ada jendela ujian sesuai filter"
          exportName="jendela-ujian"
          onRowClick={(w) => (w.windowStatus === "SCHEDULED" ? tryOpen(w) : monitor(w))}
          rowActions={(w) => (
            <>
              {w.windowStatus === "SCHEDULED" && (
                <RowAction icon="lock" label={`Buka jendela ${w.subjectName} ${w.levelCode}`} onClick={() => tryOpen(w)} />
              )}
              {w.windowStatus === "OPEN" && (
                <RowAction
                  icon="close"
                  tone="danger"
                  label={`Tutup jendela ${w.subjectName} ${w.levelCode}`}
                  onClick={() => setPending({ kind: "close", w })}
                />
              )}
              <RowAction icon="eye" label={`Monitor ${w.subjectName} ${w.levelCode}`} onClick={() => monitor(w)} />
            </>
          )}
        />
      ) : (
        <LiveMonitor
          sim={sim}
          setSim={setSim}
          selected={selected}
          onSelect={setSelected}
          auto={auto}
          onAuto={setAuto}
          onRefresh={() => {
            setSim((s) => step(s));
            toast("Data monitor diperbarui", "info");
          }}
          onShowWindows={() => setView("jendela")}
        />
      )}

      <Note>
        Simulasi hari-H: gladi bersih 10 Des 2026 pukul {MONITOR_CLOCK} WIB; setiap pembaruan memajukan jam simulasi 1 menit.
        Ujian Aksara Champion Desember 2026 berlangsung 27–29 Des 2026. Data contoh.
      </Note>

      <ConfirmDialog
        open={pending?.kind === "open"}
        onClose={() => setPending(null)}
        title={`Buka jendela ${pending?.w.subjectName ?? ""} ${pending?.w.levelCode ?? ""}?`}
        text="Paket soal sudah terkunci. Peserta terdaftar dapat mulai mengerjakan hingga batas mulai. Biasanya jendela dibuka otomatis sesuai jadwal; gunakan ini hanya untuk penanganan manual."
        confirmLabel="Buka jendela"
        onConfirm={() => {
          if (!pending) return;
          const id = pending.w.id;
          setSim((s) => ({ ...s, windows: s.windows.map((w) => (w.id === id ? { ...w, windowStatus: "OPEN" } : w)) }));
          setSelected(id);
          toast(`Jendela ${pending.w.subjectName} ${pending.w.levelCode} dibuka`);
        }}
      />
      <ConfirmDialog
        open={pending?.kind === "close"}
        onClose={() => setPending(null)}
        title={`Tutup jendela ${pending?.w.subjectName ?? ""} ${pending?.w.levelCode ?? ""} sekarang?`}
        text="Semua sesi yang masih mengerjakan akan dikumpulkan otomatis dengan jawaban tersimpan terakhir. Peserta yang belum mulai ditandai tidak hadir."
        confirmLabel="Tutup jendela"
        danger
        requireReason
        onConfirm={(reason) => {
          if (!pending) return;
          const id = pending.w.id;
          setSim((s) => ({
            ...s,
            windows: s.windows.map((w) => (w.id === id ? { ...w, windowStatus: "CLOSED" } : w)),
            sessions: s.sessions.map((x) => {
              if (x.windowId !== id) return x;
              if (x.status === "IN_PROGRESS") {

                return { ...x, status: "SUBMITTED", submitMode: "AUTO", submittedAt: s.clock };
              }
              if (x.status === "NOT_STARTED") return { ...x, status: "ABSENT" };
              return x;
            }),
          }));
          toast(`Jendela ditutup (alasan: ${reason}). Sesi berjalan dikumpulkan otomatis.`, "warning");
        }}
      />
    </>
  );
}
