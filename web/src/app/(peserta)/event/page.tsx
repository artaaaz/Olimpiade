import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/ui/icon";
import { Badge, IconTile } from "@/components/ui/primitives";
import { formatRupiah, openEvent } from "@/lib/sample/event";
import { GuideCard, SubjectsByLevel } from "./event-interactive";
import { MySubjectsCard } from "./my-subjects-card";
import { Breadcrumb, Steps } from "./steps";
import { ParticipantAgenda } from "./participant-agenda";

export const metadata: Metadata = { title: "Pilih Event" };

export default function EventPage() {
  return (
    <>
      <header className="flex flex-col gap-1">
        <Breadcrumb items={[{ label: "Beranda", href: "/beranda" }, { label: "Pilih Event" }]} />
        <h1 className="text-2xl font-semibold tracking-tight sm:text-[28px]">Pilih Event</h1>
        <p className="text-sm text-ink-muted">
          Pilih event, baca buku panduan, lalu lanjutkan ke pendaftaran.
        </p>
      </header>

      <Steps
        label="Tahapan pendaftaran"
        steps={[
          { label: "Pilih event", state: "current" },
          { label: "Baca buku panduan", state: "next" },
          { label: "Pilih mapel", state: "next" },
          { label: "Jenis pendaftaran", state: "next" },
        ]}
      />

      <ParticipantAgenda />

      <section className="grid items-stretch gap-5 xl:grid-cols-[2fr_1fr]">
        <article className="flex flex-col overflow-hidden rounded-3xl border border-line bg-surface">
          <div className="bg-hero-gradient relative flex flex-col gap-2.5 overflow-hidden p-6 text-white sm:p-7">
            <span aria-hidden="true" className="absolute -top-[70px] -right-[50px] size-60 rounded-full bg-white/12" />
            <Badge tone="lime" className="relative self-start">Pendaftaran dibuka</Badge>
            <h2 className="relative text-2xl font-semibold tracking-tight sm:text-[28px]">
              {openEvent.name}
            </h2>
            <p className="relative text-sm font-medium">{openEvent.tagline}</p>
          </div>

          <div className="flex flex-1 flex-col gap-5 p-5 sm:px-7 sm:py-6">
            <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {openEvent.facts.map((f) => (
                <div key={f.label} className="flex flex-col gap-1 rounded-2xl bg-canvas px-4 py-3.5">
                  <dt className="text-xs font-semibold text-ink-muted">{f.label}</dt>
                  <dd className="text-[15px] font-bold">{f.value}</dd>
                </div>
              ))}
            </dl>

            <div className="grid gap-3 sm:grid-cols-2">
              <Link
                href="/event/daftar?jenis=gratis"
                className="group flex flex-col gap-1.5 rounded-2xl border border-line p-4 transition hover:border-brand-blue hover:shadow-sm"
              >
                <span className="flex items-center justify-between">
                  <span className="text-[15px] font-bold">Gratis</span>
                  <span className="tabular text-lg font-semibold">Rp0</span>
                </span>
                <span className="text-[13px] leading-normal text-ink-muted">
                  {openEvent.maxSubjects} mapel. Syarat: follow Instagram, unggah twibbon, tag minimal 5 teman di
                  komentar, share poster ke Story, dan bagikan ke 3 grup. Ditinjau panitia. Tambah mapel +
                  {formatRupiah(openEvent.vipExtra)}/mapel.
                </span>
                <span className="mt-auto inline-flex items-center gap-1 pt-1 text-[13px] font-bold text-brand-blue-deep group-hover:underline">
                  Daftar Gratis <Icon name="arrowRight" size={15} />
                </span>
              </Link>
              <Link
                href="/event/daftar?jenis=vip"
                className="group flex flex-col gap-1.5 rounded-2xl border-2 border-brand-blue bg-brand-blue-tint p-[15px] transition hover:shadow-sm"
              >
                <span className="flex items-center justify-between">
                  <span className="text-[15px] font-bold">VIP</span>
                  <span className="tabular text-lg font-semibold text-brand-blue-deep">
                    {formatRupiah(openEvent.vipPrice)}
                  </span>
                </span>
                <span className="text-[13px] leading-normal text-ink-muted">
                  Sudah dapat {openEvent.vipIncluded} mapel, +{formatRupiah(openEvent.vipExtra)} tiap tambah 1 mapel
                  (maks. {openEvent.maxSubjectsVip}). Bayar dengan QRIS, langsung aktif setelah lunas.
                </span>
                <span className="mt-auto inline-flex items-center gap-1 pt-1 text-[13px] font-bold text-brand-blue-deep group-hover:underline">
                  Daftar VIP <Icon name="arrowRight" size={15} />
                </span>
              </Link>
            </div>

            <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-brand-lime-soft p-4 text-brand-navy">
              <span className="flex size-10 flex-none items-center justify-center rounded-xl bg-brand-lime">
                <Icon name="book" size={20} />
              </span>
              <span className="flex min-w-0 flex-[1_1_220px] flex-col gap-0.5">
                <span className="text-sm font-bold">
                  Bonus kisi-kisi gratis untuk {openEvent.kisi.quota} pendaftar pertama!
                </span>
                <span className="text-[13px]">
                  VIP dapat {openEvent.kisi.vip} mapel, Gratis {openEvent.kisi.free} mapel — pilih sendiri mapelnya.
                </span>
              </span>
              <span className="tabular rounded-full bg-brand-navy px-3 py-1.5 text-xs font-bold text-white">
                Sisa {openEvent.kisi.quota - openEvent.kisi.granted} kuota
              </span>
            </div>

            <p className="text-xs text-ink-muted">
              Mapel Penalaran (Perguruan Tinggi) berdurasi 90 menit. Pembayaran tidak dapat
              dikembalikan.
            </p>
          </div>
        </article>

        <GuideCard />
      </section>

      <MySubjectsCard />

      <SubjectsByLevel />

      <section className="flex flex-wrap items-center gap-4 rounded-3xl border border-dashed border-line-strong bg-surface p-6 sm:p-7">
        <IconTile tone="gray" className="size-12 rounded-[14px]">
          <Icon name="calendar" />
        </IconTile>
        <span className="flex flex-[1_1_240px] flex-col gap-0.5">
          <span className="text-[15px] font-bold">Belum ada event lain yang dibuka</span>
          <span className="text-[13px] text-ink-muted">
            Event berikutnya akan diumumkan di Beranda dan media sosial Aksara Champion.
          </span>
        </span>
      </section>
    </>
  );
}
