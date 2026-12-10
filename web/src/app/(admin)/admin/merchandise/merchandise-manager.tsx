"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { PageHeader } from "@/components/layout/page-header";
import {
  AdminButton,
  AdminStat,
  ConfirmDialog,
  DataTable,
  Field,
  RowAction,
  Segmented,
  SelectInput,
  SidePanel,
  StatusPill,
  TextArea,
  TextInput,
  Toggle,
  fmtDate,
  rupiah,
  useToast,
  type Column,
} from "@/components/admin/kit";
import { Card, Note, ProgressBar, cx } from "@/components/ui/primitives";
import { Icon } from "@/components/ui/icon";
import {
  CHECKOUT_ALLOWLIST,
  adminMerchProducts,
  isAllowedCheckoutUrl,
  merchCategories,
  type AdminMerchProduct,
  type MerchCategory,
  type MerchStatus,
  type MerchTint,
} from "@/lib/sample/admin-data/merchandise";

type Product = AdminMerchProduct & { photoUrl?: string };
type Tab = "ALL" | MerchStatus;
type View = "grid" | "table";

type Draft = {
  id: string | null;
  name: string;
  description: string;
  category: MerchCategory;
  displayPrice: string;
  checkoutUrl: string;
  isUpgradeOffer: boolean;
  images: number;
  photoUrl?: string;
};

const emptyDraft: Draft = {
  id: null,
  name: "",
  description: "",
  category: "Medali",
  displayPrice: "",
  checkoutUrl: "https://aksarachampion.orderonline.id/",
  isUpgradeOffer: false,
  images: 0,
};

const tintCls: Record<MerchTint, string> = {
  lime: "bg-[linear-gradient(135deg,#f6ffc8,#e3ff3b)] text-brand-navy",
  blue: "bg-[linear-gradient(135deg,#eef0ff,#c7ccff)] text-brand-blue-deep",
  sky: "bg-[linear-gradient(135deg,#e6f4ff,#a9d8fd)] text-[#0f5f9c]",
  mist: "bg-[linear-gradient(135deg,#f1f2f6,#dee0ed)] text-ink-muted",
  navy: "bg-[linear-gradient(135deg,#3a3f63,#252943)] text-brand-lime",
};
const tints: MerchTint[] = ["lime", "blue", "sky", "mist", "navy"];

function ProductPhoto({ p, className }: { p: Pick<Product, "tint" | "photoUrl" | "name">; className?: string }) {
  return (
    <div className={cx("relative flex items-center justify-center overflow-hidden", tintCls[p.tint], className)}>
      {p.photoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- pratinjau lokal (object URL)
        <img src={p.photoUrl} alt={`Foto ${p.name}`} className="absolute inset-0 size-full object-cover" />
      ) : (
        <Icon name="bag" size={36} />
      )}
    </div>
  );
}

function copy(text: string, done: () => void, fail: () => void) {
  if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, fail);
  else fail();
}

export function MerchandiseManager() {
  const toast = useToast();
  const [items, setItems] = useState<Product[]>(adminMerchProducts);
  const [tab, setTab] = useState<Tab>("ALL");
  const [view, setView] = useState<View>("grid");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [touched, setTouched] = useState(false);
  const [upload, setUpload] = useState<{ name: string; pct: number } | null>(null);
  const [archiveTarget, setArchiveTarget] = useState<Product | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [checking, setChecking] = useState(false);

  const now = () => new Date().toISOString();
  const patch = (id: string, p: Partial<Product>) =>
    setItems((l) => l.map((x) => (x.id === id ? { ...x, ...p, updatedAt: now(), updatedBy: "Anda" } : x)));

  const published = items.filter((p) => p.status === "PUBLISHED");
  const upgrade = published.filter((p) => p.isUpgradeOffer);
  const broken = items.filter((p) => p.status !== "ARCHIVED" && (!p.linkHealthy || !isAllowedCheckoutUrl(p.checkoutUrl)));
  const clicks7d = items.reduce((s, p) => s + p.clicks7d, 0);
  const rows = tab === "ALL" ? items : items.filter((p) => p.status === tab);
  const count = (s: MerchStatus) => items.filter((p) => p.status === s).length;

  /* ---------- aksi ---------- */
  const setPublished = (p: Product, on: boolean) => {
    if (on && !isAllowedCheckoutUrl(p.checkoutUrl)) {
      toast(`"${p.name}" tidak dapat diterbitkan: URL checkout di luar allowlist Orderonline.id`, "danger");
      return;
    }
    patch(p.id, { status: on ? "PUBLISHED" : "DRAFT" });
    toast(on ? `"${p.name}" terbit di katalog peserta` : `"${p.name}" disembunyikan (draf)`, on ? "success" : "info");
  };
  const setUpgrade = (p: Product, on: boolean) => {
    patch(p.id, { isUpgradeOffer: on });
    toast(on ? `"${p.name}" ditandai sebagai Tawaran Upgrade (FC-09)` : `"${p.name}" dihapus dari Tawaran Upgrade`, "info");
  };
  const restore = (p: Product) => {
    patch(p.id, { status: "DRAFT" });
    toast(`"${p.name}" dipulihkan sebagai draf`, "info");
  };
  const copyLink = (p: Product) =>
    copy(
      p.checkoutUrl,
      () => toast("Tautan Orderonline.id disalin", "success"),
      () => toast(`Tautan: ${p.checkoutUrl}`, "info"),
    );
  const checkLinks = () => {
    setChecking(true);
    toast("Memeriksa tautan checkout semua produk…", "info");
    setTimeout(() => {
      setChecking(false);
      setItems((l) => l.map((p) => (p.status === "ARCHIVED" ? p : { ...p, linkHealthy: isAllowedCheckoutUrl(p.checkoutUrl) && p.id !== "mrc-07" })));
      toast("Pemeriksaan selesai — 1 tautan tidak dapat diakses, 1 di luar allowlist", "warning");
    }, 1400);
  };

  const openCreate = () => {
    setDraft(emptyDraft);
    setTouched(false);
    setUpload(null);
  };
  const openEdit = (p: Product) => {
    setDraft({
      id: p.id,
      name: p.name,
      description: p.description,
      category: p.category,
      displayPrice: String(p.displayPrice),
      checkoutUrl: p.checkoutUrl,
      isUpgradeOffer: p.isUpgradeOffer,
      images: p.images,
      photoUrl: p.photoUrl,
    });
    setTouched(false);
    setUpload(null);
  };

  const onFile = (file: File | undefined) => {
    if (!file || !draft) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      toast("Foto tidak valid: gunakan JPG, PNG, atau WebP", "danger");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast("Foto tidak valid: ukuran maksimal 2 MB per gambar", "danger");
      return;
    }
    const url = URL.createObjectURL(file);
    setUpload({ name: file.name, pct: 0 });
    let pct = 0;
    const timer = setInterval(() => {
      pct += 20;
      setUpload({ name: file.name, pct });
      if (pct >= 100) {
        clearInterval(timer);
        setDraft((d) => (d ? { ...d, photoUrl: url, images: d.images + 1 } : d));
        toast("Foto berhasil diunggah", "success");
      }
    }, 180);
  };

  const errors = draft
    ? {
        name: draft.name.trim().length < 3 ? "Nama minimal 3 karakter" : draft.name.length > 150 ? "Nama maksimal 150 karakter" : "",
        description: draft.description.trim().length === 0 ? "Deskripsi wajib diisi" : "",
        price: draft.displayPrice === "" || Number(draft.displayPrice) < 0 || !Number.isFinite(Number(draft.displayPrice)) ? "Harga tampilan wajib ≥ 0" : "",
        url: !isAllowedCheckoutUrl(draft.checkoutUrl) ? `URL harus HTTPS dan berdomain ${CHECKOUT_ALLOWLIST.join(", ")}` : "",
        images: draft.images < 1 ? "Minimal 1 foto produk" : "",
      }
    : null;
  const valid = errors ? Object.values(errors).every((e) => !e) : false;

  const save = (publish: boolean) => {
    if (!draft) return;
    setTouched(true);
    if (!valid) {
      toast("Periksa kembali isian formulir", "danger");
      return;
    }
    const base = {
      name: draft.name.trim(),
      description: draft.description.trim(),
      category: draft.category,
      displayPrice: Number(draft.displayPrice),
      checkoutUrl: draft.checkoutUrl.trim(),
      isUpgradeOffer: draft.isUpgradeOffer,
      images: draft.images,
      photoUrl: draft.photoUrl,
    };
    if (draft.id) {
      const id = draft.id;
      setItems((l) =>
        l.map((x) =>
          x.id === id
            ? { ...x, ...base, status: publish ? "PUBLISHED" : x.status === "ARCHIVED" ? "DRAFT" : x.status, linkHealthy: true, updatedAt: now(), updatedBy: "Anda" }
            : x,
        ),
      );
      toast(publish ? `"${base.name}" disimpan dan diterbitkan` : `Perubahan "${base.name}" disimpan`, "success");
    } else {
      setItems((l) => {
        const product: Product = {
          ...base,
          id: `mrc-${String(l.length + 1).padStart(2, "0")}-${l.length}`,
          status: publish ? "PUBLISHED" : "DRAFT",
          clicks: 0,
          clicks7d: 0,
          tint: tints[l.length % tints.length],
          linkHealthy: true,
          updatedAt: now(),
          updatedBy: "Anda",
        };
        return [product, ...l];
      });
      toast(publish ? `Produk "${base.name}" ditambahkan dan terbit` : `Produk "${base.name}" disimpan sebagai draf`, "success");
    }
    setDraft(null);
  };

  /* ---------- tabel ---------- */
  const columns: Column<Product>[] = [
    {
      key: "name",
      header: "Produk",
      sortable: true,
      value: (p) => p.name,
      render: (p) => (
        <span className="flex items-center gap-3">
          <ProductPhoto p={p} className="size-11 flex-none rounded-xl [&_svg]:size-5" />
          <span className="flex min-w-0 flex-col">
            <span className="font-medium">{p.name}</span>
            <span className="text-xs text-ink-muted">{p.category}</span>
          </span>
        </span>
      ),
    },
    { key: "price", header: "Harga tampilan", sortable: true, align: "right", value: (p) => p.displayPrice, render: (p) => <span className="tabular">{rupiah(p.displayPrice)}</span> },
    { key: "status", header: "Status", value: (p) => p.status, render: (p) => <StatusPill status={p.status} /> },
    {
      key: "upgrade",
      header: "Upgrade (FC-09)",
      value: (p) => (p.isUpgradeOffer ? "Ya" : "Tidak"),
      render: (p) => (
        <span onClick={(e) => e.stopPropagation()}>
          <Toggle checked={p.isUpgradeOffer} onChange={(v) => setUpgrade(p, v)} label={`Tawaran upgrade ${p.name}`} />
        </span>
      ),
    },
    { key: "clicks", header: "Klik", sortable: true, align: "right", value: (p) => p.clicks, render: (p) => <span className="tabular">{p.clicks.toLocaleString("id-ID")}</span> },
    {
      key: "url",
      header: "URL Orderonline.id",
      secondary: true,
      value: (p) => p.checkoutUrl,
      render: (p) => <LinkState p={p} />,
    },
    { key: "updated", header: "Diperbarui", secondary: true, sortable: true, value: (p) => p.updatedAt, render: (p) => <span className="text-ink-muted">{fmtDate(p.updatedAt)}</span> },
  ];

  const actions = (p: Product) => (
    <>
      <RowAction icon="edit" label={`Ubah ${p.name}`} onClick={() => openEdit(p)} />
      <RowAction icon="arrowUpRight" label="Salin tautan checkout" onClick={() => copyLink(p)} />
      {p.status === "ARCHIVED" ? (
        <RowAction icon="refresh" label={`Pulihkan ${p.name}`} onClick={() => restore(p)} />
      ) : (
        <RowAction icon="trash" tone="danger" label={`Arsipkan ${p.name}`} onClick={() => setArchiveTarget(p)} />
      )}
    </>
  );

  return (
    <>
      <PageHeader title="Merchandise" subtitle="Katalog produk, tautan checkout Orderonline.id, dan Tawaran Upgrade setelah unduh sertifikat." showBack={false}>
        <AdminButton icon="refresh" onClick={checkLinks} disabled={checking}>
          {checking ? "Memeriksa…" : "Cek tautan"}
        </AdminButton>
        <AdminButton variant="primary" icon="plus" onClick={openCreate}>
          Tambah produk
        </AdminButton>
      </PageHeader>

      <section aria-label="Ringkasan merchandise" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <AdminStat label="Produk terbit" value={published.length} hint={`${count("DRAFT")} draf · ${count("ARCHIVED")} arsip`} icon="bag" tone="blue" />
        <AdminStat label="Tawaran upgrade aktif" value={upgrade.length} hint="Tampil setelah unduh sertifikat (FC-09)" icon="star" tone="lime" />
        <AdminStat label="Klik 7 hari terakhir" value={clicks7d.toLocaleString("id-ID")} hint="Klik “Beli di Orderonline”" icon="arrowUpRight" tone="navy" />
        <AdminStat label="Tautan bermasalah" value={broken.length} hint={broken.length ? "Perlu diperbaiki" : "Semua tautan sehat"} icon="warning" tone={broken.length ? "red" : "green"} />
      </section>

      <Note>
        Harga di katalog bersifat informasi. Checkout dan pembayaran merchandise sepenuhnya di Orderonline.id dan terpisah dari pembayaran VIP. Status pesanan belum ditampilkan sampai integrasi Orderonline.id dipastikan (DEC-20).
      </Note>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented
          id="merch-status"
          label="Status produk"
          value={tab}
          onChange={setTab}
          options={[
            { value: "ALL", label: "Semua", count: items.length },
            { value: "PUBLISHED", label: "Terbit", count: count("PUBLISHED") },
            { value: "DRAFT", label: "Draf", count: count("DRAFT") },
            { value: "ARCHIVED", label: "Arsip", count: count("ARCHIVED") },
          ]}
        />
        <Segmented
          id="merch-view"
          label="Tampilan"
          value={view}
          onChange={setView}
          options={[
            { value: "grid", label: "Grid" },
            { value: "table", label: "Tabel" },
          ]}
        />
      </div>

      {view === "grid" ? (
        rows.length === 0 ? (
          <Card className="flex flex-col items-center gap-3 py-14 text-center">
            <Icon name="bag" size={28} className="text-ink-muted" />
            <p className="font-medium">Belum ada produk</p>
            <AdminButton variant="primary" icon="plus" onClick={openCreate}>
              Tambah produk
            </AdminButton>
          </Card>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
            {rows.map((p, i) => (
              <motion.article
                key={p.id}
                layout
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(i, 8) * 0.03 }}
                className={cx(
                  "flex flex-col overflow-hidden rounded-[28px] bg-surface shadow-[0_1px_2px_rgba(37,41,67,0.04),0_8px_24px_rgba(37,41,67,0.04)]",
                  p.status === "ARCHIVED" && "opacity-70",
                )}
              >
                <div className="relative">
                  <ProductPhoto p={p} className="aspect-[4/3] w-full" />
                  <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                    <StatusPill status={p.status} />
                    {p.isUpgradeOffer && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-brand-navy px-2.5 py-1 text-xs font-semibold text-brand-lime">
                        <Icon name="star" size={12} /> Upgrade
                      </span>
                    )}
                  </div>
                  <span className="absolute right-3 bottom-3 rounded-full bg-white/85 px-2.5 py-1 text-xs font-medium text-ink backdrop-blur">
                    {p.images} foto
                  </span>
                </div>
                <div className="flex flex-1 flex-col gap-3 p-5">
                  <div className="flex flex-col gap-0.5">
                    <span className="text-xs text-ink-muted">{p.category}</span>
                    <h3 className="font-semibold tracking-tight">{p.name}</h3>
                    <p className="line-clamp-2 text-sm text-ink-muted">{p.description}</p>
                  </div>
                  <div className="flex items-end justify-between gap-2">
                    <span className="tabular text-lg font-semibold tracking-tight">{rupiah(p.displayPrice)}</span>
                    <span className="text-xs text-ink-muted">{p.clicks.toLocaleString("id-ID")} klik</span>
                  </div>
                  <LinkState p={p} />
                  <div className="mt-auto flex flex-col gap-2.5 border-t border-line-soft pt-3">
                    {p.status !== "ARCHIVED" && (
                      <>
                        <label className="flex min-h-11 items-center justify-between gap-3 text-sm">
                          <span>Tampil di katalog</span>
                          <Toggle checked={p.status === "PUBLISHED"} onChange={(v) => setPublished(p, v)} label={`Tampilkan ${p.name} di katalog`} />
                        </label>
                        <label className="flex min-h-11 items-center justify-between gap-3 text-sm">
                          <span>Tawaran upgrade (FC-09)</span>
                          <Toggle checked={p.isUpgradeOffer} onChange={(v) => setUpgrade(p, v)} label={`Tawaran upgrade ${p.name}`} />
                        </label>
                      </>
                    )}
                    <div className="flex items-center gap-1">
                      <AdminButton icon="edit" className="flex-1" onClick={() => openEdit(p)}>
                        Ubah
                      </AdminButton>
                      <RowAction icon="arrowUpRight" label="Salin tautan checkout" onClick={() => copyLink(p)} />
                      {p.status === "ARCHIVED" ? (
                        <RowAction icon="refresh" label={`Pulihkan ${p.name}`} onClick={() => restore(p)} />
                      ) : (
                        <RowAction icon="trash" tone="danger" label={`Arsipkan ${p.name}`} onClick={() => setArchiveTarget(p)} />
                      )}
                    </div>
                  </div>
                </div>
              </motion.article>
            ))}
          </div>
        )
      ) : (
        <DataTable
          rows={rows}
          columns={columns}
          getKey={(p) => p.id}
          searchText={(p) => `${p.name} ${p.category} ${p.checkoutUrl}`}
          searchPlaceholder="Cari produk atau URL…"
          filters={[
            { key: "cat", label: "Kategori", options: merchCategories.map((c) => ({ value: c, label: c })), get: (p) => p.category },
            { key: "up", label: "Upgrade", options: [{ value: "y", label: "Ya" }, { value: "n", label: "Tidak" }], get: (p) => (p.isUpgradeOffer ? "y" : "n") },
          ]}
          emptyText="Belum ada produk"
          rowActions={actions}
          onRowClick={openEdit}
          exportName="merchandise-aksara-champion"
        />
      )}

      {/* Pratinjau FC-09 */}
      <Card className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-col gap-0.5">
            <h2 className="text-lg font-semibold tracking-tight">Tawaran Upgrade Merchandise (FC-09)</h2>
            <p className="text-sm text-ink-muted">Ditampilkan kepada peserta setelah mengunduh sertifikat. Urutan mengikuti jumlah klik.</p>
          </div>
          <AdminButton icon="eye" onClick={() => setPreviewOpen(true)} disabled={upgrade.length === 0}>
            Pratinjau tampilan peserta
          </AdminButton>
        </div>
        {upgrade.length === 0 ? (
          <p className="text-sm text-ink-muted">Belum ada produk terbit yang ditandai sebagai tawaran upgrade.</p>
        ) : (
          <ul className="flex gap-3 overflow-x-auto pb-1">
            {[...upgrade].sort((a, b) => b.clicks - a.clicks).map((p) => (
              <li key={p.id} className="flex w-56 flex-none items-center gap-3 rounded-2xl border border-line-soft p-3">
                <ProductPhoto p={p} className="size-12 flex-none rounded-xl [&_svg]:size-5" />
                <span className="flex min-w-0 flex-col">
                  <span className="truncate text-sm font-medium">{p.name}</span>
                  <span className="text-xs text-ink-muted">{rupiah(p.displayPrice)}</span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <p className="text-xs text-ink-muted">Data demo — perubahan hanya tersimpan di halaman ini (belum tersambung ke API-MERCH-04).</p>

      {/* Form tambah/ubah */}
      <SidePanel
        open={draft !== null}
        onClose={() => setDraft(null)}
        title={draft?.id ? "Ubah produk" : "Tambah produk"}
        subtitle="Produk dengan URL di luar Orderonline.id tidak dapat diterbitkan."
        footer={
          <>
            <AdminButton onClick={() => setDraft(null)}>Batal</AdminButton>
            <AdminButton icon="check" onClick={() => save(false)}>
              Simpan
            </AdminButton>
            <AdminButton variant="primary" icon="send" onClick={() => save(true)}>
              Simpan & terbitkan
            </AdminButton>
          </>
        }
      >
        {draft && errors && (
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <span className="text-[13px] font-medium">Foto produk</span>
              <ProductPhoto
                p={{ name: draft.name || "produk", photoUrl: draft.photoUrl, tint: items.find((x) => x.id === draft.id)?.tint ?? "blue" }}
                className="aspect-[16/10] w-full rounded-2xl"
              />
              {upload && upload.pct < 100 && (
                <div className="flex flex-col gap-1">
                  <span className="text-xs text-ink-muted">Mengunggah {upload.name}… {upload.pct}%</span>
                  <ProgressBar value={upload.pct} label="Progres unggah foto" />
                </div>
              )}
              <label className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full border border-line bg-surface px-4 text-sm font-medium hover:bg-canvas">
                <Icon name="image" size={18} />
                Unggah foto ({draft.images} terpasang)
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  onChange={(e) => {
                    onFile(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
              </label>
              <span className="text-xs text-ink-muted">JPG/PNG/WebP, maks. 2 MB per gambar.</span>
              {touched && errors.images && <span className="text-xs text-danger">{errors.images}</span>}
            </div>
            <Field label="Nama produk" hint={touched && errors.name ? <span className="text-danger">{errors.name}</span> : undefined}>
              {(id) => <TextInput id={id} value={draft.name} maxLength={150} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="mis. Medali Juara Emas" />}
            </Field>
            <Field label="Deskripsi" hint={touched && errors.description ? <span className="text-danger">{errors.description}</span> : undefined}>
              {(id) => <TextArea id={id} value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} placeholder="Bahan, ukuran, varian…" />}
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Kategori">
                {(id) => (
                  <SelectInput
                    id={id}
                    value={draft.category}
                    onChange={(e) => setDraft({ ...draft, category: e.target.value as MerchCategory })}
                    options={merchCategories.map((c) => ({ value: c, label: c }))}
                  />
                )}
              </Field>
              <Field label="Harga tampilan (Rp)" hint={touched && errors.price ? <span className="text-danger">{errors.price}</span> : "Informasi; harga berlaku di Orderonline.id"}>
                {(id) => <TextInput id={id} inputMode="numeric" value={draft.displayPrice} onChange={(e) => setDraft({ ...draft, displayPrice: e.target.value.replace(/\D/g, "") })} placeholder="85000" />}
              </Field>
            </div>
            <Field
              label="URL checkout Orderonline.id"
              hint={
                errors.url ? (
                  <span className="text-danger">{errors.url}</span>
                ) : (
                  <span className="text-success">URL sesuai allowlist</span>
                )
              }
            >
              {(id) => <TextInput id={id} type="url" value={draft.checkoutUrl} onChange={(e) => setDraft({ ...draft, checkoutUrl: e.target.value })} />}
            </Field>
            <div className="flex min-h-11 items-center justify-between gap-3 rounded-2xl bg-canvas px-4 py-3">
              <span className="flex flex-col">
                <span className="text-sm font-medium">Tandai sebagai tawaran upgrade</span>
                <span className="text-xs text-ink-muted">Ditampilkan setelah peserta mengunduh sertifikat (FC-09)</span>
              </span>
              <Toggle checked={draft.isUpgradeOffer} onChange={(v) => setDraft({ ...draft, isUpgradeOffer: v })} label="Tawaran upgrade" />
            </div>
          </div>
        )}
      </SidePanel>

      {/* Pratinjau FC-09 */}
      <SidePanel open={previewOpen} onClose={() => setPreviewOpen(false)} title="Pratinjau Tawaran Upgrade" subtitle="Tampilan peserta setelah unduh sertifikat">
        <div className="flex flex-col gap-4">
          <div className="flex flex-col items-center gap-2 rounded-[24px] bg-brand-navy p-6 text-center text-white">
            <Icon name="medal" size={32} className="text-brand-lime" />
            <h3 className="text-lg font-semibold tracking-tight">Sertifikat berhasil diunduh!</h3>
            <p className="text-sm text-white/75">Abadikan prestasimu dengan merchandise resmi Aksara Champion. Tertarik?</p>
          </div>
          <ul className="flex flex-col gap-2">
            {upgrade.map((p) => (
              <li key={p.id} className="flex items-center gap-3 rounded-2xl border border-line-soft p-3">
                <ProductPhoto p={p} className="size-14 flex-none rounded-xl" />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="text-sm font-medium">{p.name}</span>
                  <span className="text-xs text-ink-muted">{rupiah(p.displayPrice)}</span>
                </span>
              </li>
            ))}
          </ul>
          <div className="grid grid-cols-2 gap-2">
            <AdminButton onClick={() => toast("Simulasi: peserta memilih “Tidak” → kembali ke Dashboard", "info")}>Tidak, terima kasih</AdminButton>
            <AdminButton variant="lime" onClick={() => toast("Simulasi: peserta memilih “Ya” → Menu Merchandise", "success")}>Ya, lihat produk</AdminButton>
          </div>
        </div>
      </SidePanel>

      <ConfirmDialog
        open={archiveTarget !== null}
        onClose={() => setArchiveTarget(null)}
        title="Arsipkan produk?"
        text={archiveTarget ? `"${archiveTarget.name}" akan hilang dari katalog dan tawaran upgrade. Data klik tetap tersimpan.` : undefined}
        confirmLabel="Arsipkan"
        danger
        onConfirm={() => {
          if (!archiveTarget) return;
          patch(archiveTarget.id, { status: "ARCHIVED", isUpgradeOffer: false });
          toast(`"${archiveTarget.name}" diarsipkan`, "warning");
        }}
      />
    </>
  );
}

function LinkState({ p }: { p: Product }) {
  const allowed = isAllowedCheckoutUrl(p.checkoutUrl);
  const host = (() => {
    try {
      return new URL(p.checkoutUrl).host + new URL(p.checkoutUrl).pathname;
    } catch {
      return p.checkoutUrl;
    }
  })();
  return (
    <span className={cx("flex min-w-0 items-center gap-1.5 text-xs", !allowed || !p.linkHealthy ? "text-danger" : "text-ink-muted")}>
      <Icon name={!allowed || !p.linkHealthy ? "warning" : "check"} size={14} className="flex-none" />
      <span className="truncate">{!allowed ? "Di luar allowlist · " : !p.linkHealthy ? "Tidak dapat diakses · " : ""}{host}</span>
    </span>
  );
}
