import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { Icon } from "@/components/ui/icon";
import { Badge, ButtonLink } from "@/components/ui/primitives";
import {
  announcementCategoryTone,
  announcementsList,
  formatAnnouncementDate,
} from "@/lib/sample/pengumuman";
import { requireParticipant } from "@/server/auth/session";
import { AnnouncementBrowser, type AnnouncementListItem } from "./announcement-browser";

export const metadata: Metadata = { title: "Pengumuman" };

export default async function PengumumanPage() {
  await requireParticipant();

  const sorted = [...announcementsList].sort((a, b) =>
    b.publishedAt.localeCompare(a.publishedAt),
  );
  const featured = sorted.find((a) => a.pinned);
  // Tanggal diformat di server agar teks identik saat hidrasi.
  const items: AnnouncementListItem[] = sorted
    .filter((a) => a !== featured)
    .map((a) => ({
      slug: a.slug,
      title: a.title,
      summary: a.summary,
      event: a.event,
      category: a.category,
      dateLabel: formatAnnouncementDate(a.publishedAt),
    }));

  return (
    <>
      <PageHeader
        title="Pengumuman"
        subtitle="Informasi resmi dari panitia untuk event yang kamu ikuti."
      />

      {featured && (
        <section aria-labelledby="pengumuman-utama">
          <article className="relative overflow-hidden rounded-[28px] bg-brand-navy p-6 text-white sm:p-8">
            <span
              aria-hidden="true"
              className="absolute -top-16 -right-16 size-56 rounded-full bg-brand-lime opacity-[0.16]"
            />
            <span
              aria-hidden="true"
              className="absolute -bottom-24 right-24 size-48 rounded-full bg-brand-blue opacity-30"
            />
            <div className="relative flex flex-col gap-4 lg:max-w-3xl">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="lime">
                  <Icon name="flag" size={12} />
                  Disematkan
                </Badge>
                <Badge tone={announcementCategoryTone[featured.category]}>
                  {featured.category}
                </Badge>
                <span className="text-xs text-brand-mist">
                  {formatAnnouncementDate(featured.publishedAt)} · {featured.event}
                </span>
              </div>
              <h2
                id="pengumuman-utama"
                className="text-2xl leading-tight font-semibold tracking-tight sm:text-[28px]"
              >
                {featured.title}
              </h2>
              <p className="text-sm leading-relaxed text-brand-mist sm:text-[15px]">
                {featured.summary}
              </p>
              <div className="flex flex-wrap gap-2.5 pt-1">
                <ButtonLink href={`/pengumuman/${featured.slug}`} variant="lime">
                  Baca selengkapnya
                  <Icon name="arrowRight" size={18} />
                </ButtonLink>
                {featured.cta && (
                  <ButtonLink href={featured.cta.href} variant="outlineLight">
                    {featured.cta.label}
                  </ButtonLink>
                )}
              </div>
            </div>
          </article>
        </section>
      )}

      <AnnouncementBrowser items={items} />

      <p className="text-center text-xs text-ink-muted">
        Pengumuman Instagram dan WhatsApp tetap dibagikan panitia di kanal resmi.{" "}
        <Link href="/loyalti" className="font-bold text-brand-blue-deep hover:underline">
          Kumpulkan poin dari Instagram
        </Link>
      </p>
    </>
  );
}
