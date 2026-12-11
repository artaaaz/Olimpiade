import Link from "next/link";
import { getAdminWhatsAppHref } from "@/lib/admin-whatsapp";

/** Footer area peserta. */
export function SiteFooter() {
  const helpUrl = getAdminWhatsAppHref();
  return (
    <footer className="mt-10 flex flex-col gap-4 rounded-[28px] bg-surface px-5 py-4 sm:px-6 text-sm text-ink-muted sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-2.5">
        <span className="bg-brand-gradient flex size-8 items-center justify-center rounded-[9px] text-xs font-semibold text-white">
          AC
        </span>
        <span>
          © 2026 <b className="text-ink">Aksara Champion</b> · Platform olimpiade online
        </span>
      </div>
      <nav aria-label="Tautan footer" className="flex flex-wrap gap-x-5 gap-y-1">
        <Link href="/event" className="inline-flex min-h-11 items-center font-semibold hover:text-ink">
          Pilih Event
        </Link>
        <Link href="/kompetisi#panduan" className="inline-flex min-h-11 items-center font-semibold hover:text-ink">
          Aturan ujian
        </Link>
        {helpUrl ? (
          <a href={helpUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center font-semibold hover:text-ink">
            Bantuan WhatsApp
          </a>
        ) : (
          <span className="inline-flex min-h-11 items-center text-ink-muted" title="Nomor WhatsApp admin belum dikonfigurasi">
            Bantuan WhatsApp belum tersedia
          </span>
        )}
      </nav>
    </footer>
  );
}
