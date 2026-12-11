import { db } from "@/server/db";

const categoryLabels: Record<string, string> = {
  REGISTRATION_OPENING: "Pembukaan pendaftaran", REGISTRATION_CLOSING: "Penutupan pendaftaran", PAYMENT_PERIOD: "Periode pembayaran", SUBJECT_SELECTION: "Pemilihan mata pelajaran", PARTICIPANT_ANNOUNCEMENT: "Pengumuman peserta", COMPETITION_EXAM: "Jadwal perlombaan / ujian", RESULT_ANNOUNCEMENT: "Pengumuman hasil", CERTIFICATE_DISTRIBUTION: "Pembagian sertifikat", OTHER: "Agenda Aksara Champion",
};

export async function ParticipantAgenda() {
  const agendas = await db.calendarAgenda.findMany({
    where: { audience: "PARTICIPANTS", status: { in: ["SCHEDULED", "IN_PROGRESS"] }, endAt: { gte: new Date() } },
    select: { id: true, title: true, category: true, startAt: true, endAt: true, description: true },
    orderBy: { startAt: "asc" }, take: 4,
  });
  if (agendas.length === 0) return null;
  return (
    <section aria-labelledby="participant-agenda-title" className="flex flex-col gap-3 rounded-3xl border border-line bg-surface p-5 sm:p-6">
      <div><h2 id="participant-agenda-title" className="text-lg font-bold">Jadwal mendatang</h2><p className="text-sm text-ink-muted">Agenda yang dibagikan panitia kepada peserta.</p></div>
      <ul className="grid gap-3 md:grid-cols-2">
        {agendas.map((agenda) => <li key={agenda.id} className="flex gap-3 rounded-2xl bg-canvas p-4"><span className="flex size-12 flex-none flex-col items-center justify-center rounded-xl bg-brand-blue-soft text-brand-blue-deep"><span className="text-lg font-bold leading-none">{new Intl.DateTimeFormat("id-ID", { day: "2-digit", timeZone: "Asia/Jakarta" }).format(agenda.startAt)}</span><span className="text-[9px] font-bold uppercase">{new Intl.DateTimeFormat("id-ID", { month: "short", timeZone: "Asia/Jakarta" }).format(agenda.startAt)}</span></span><div className="min-w-0"><p className="text-[11px] font-bold text-brand-blue-deep">{categoryLabels[agenda.category] ?? "Agenda"}</p><h3 className="font-semibold">{agenda.title}</h3><p className="text-xs text-ink-muted">{new Intl.DateTimeFormat("id-ID", { dateStyle: "full", timeStyle: "short", timeZone: "Asia/Jakarta" }).format(agenda.startAt)} WIB</p>{agenda.description && <p className="mt-1 text-sm text-ink-muted">{agenda.description}</p>}</div></li>)}
      </ul>
    </section>
  );
}
