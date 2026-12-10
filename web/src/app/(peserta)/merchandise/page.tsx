import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { Icon } from "@/components/ui/icon";
import { Badge, IconTile } from "@/components/ui/primitives";
import { ProductCatalog } from "./product-catalog";

export const metadata: Metadata = { title: "Merchandise" };

export default function MerchandisePage() {
  return (
    <>
      <PageHeader
        title="Merchandise"
        subtitle="Pembelian dan pembayaran dilakukan di Orderonline.id, bukan di platform ini."
      />

      <section className="relative flex flex-wrap items-center justify-between gap-5 overflow-hidden rounded-3xl bg-brand-navy p-6 text-white sm:p-7">
        <span
          aria-hidden="true"
          className="bg-brand-gradient absolute -right-8 -bottom-20 size-60 rounded-full opacity-55"
        />
        <div className="relative flex max-w-[520px] flex-col gap-2">
          <Badge tone="lime" className="self-start font-semibold">
            EDISI DESEMBER 2026
          </Badge>
          <h2 className="text-xl leading-snug font-semibold sm:text-2xl">
            Rayakan prestasimu dengan medali dan kaos Aksara Champion
          </h2>
          <p className="text-sm text-brand-mist">
            Peserta VIP mendapat poin loyalti untuk setiap pembelian. [Mekanisme
            poin — TBD panitia]
          </p>
        </div>
      </section>

      <ProductCatalog />

      <section className="flex flex-wrap items-center gap-3 rounded-[20px] border border-line bg-surface px-5 py-[18px]">
        <IconTile className="size-10">
          <Icon name="info" />
        </IconTile>
        <p className="flex-[1_1_260px] text-[13px] leading-relaxed text-ink-muted">
          Tombol &quot;Beli&quot; membuka halaman produk di Orderonline.id pada tab
          baru. Status pesanan, pengiriman, dan pengembalian diurus oleh
          Orderonline.id. Pertanyaan lain: hubungi panitia via WhatsApp.
        </p>
      </section>
    </>
  );
}
