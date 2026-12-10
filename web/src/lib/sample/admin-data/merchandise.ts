// DATA CONTOH panel admin — Merchandise Management (UI-ADM-15, M-14).
// Belum terhubung ke backend (API-MERCH-04). Harga = harga tampilan (informasi);
// harga yang berlaku adalah harga di Orderonline.id (FRL-MER-01).

export type MerchStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED";
export type MerchCategory = "Medali" | "Apparel" | "Aksesori" | "Paket Sertifikat" | "Alat Tulis";
export type MerchTint = "lime" | "blue" | "sky" | "mist" | "navy";

export type AdminMerchProduct = {
  id: string;
  name: string;
  description: string;
  category: MerchCategory;
  displayPrice: number;
  checkoutUrl: string;
  status: MerchStatus;
  /** Ditandai sebagai Tawaran Upgrade setelah unduh sertifikat (FC-09). */
  isUpgradeOffer: boolean;
  /** Jumlah klik "Beli di Orderonline" (API-MERCH-03). */
  clicks: number;
  clicks7d: number;
  images: number;
  tint: MerchTint;
  /** Hasil pemeriksaan tautan berkala (RECOMMENDED, E1). */
  linkHealthy: boolean;
  updatedAt: string;
  updatedBy: string;
};

/** Domain checkout yang diizinkan (FR-14-04, AC-14-2). */
export const CHECKOUT_ALLOWLIST = ["orderonline.id"];

export function isAllowedCheckoutUrl(raw: string): boolean {
  try {
    const u = new URL(raw.trim());
    if (u.protocol !== "https:") return false;
    return CHECKOUT_ALLOWLIST.some((d) => u.hostname === d || u.hostname.endsWith(`.${d}`));
  } catch {
    return false;
  }
}

export const merchCategories: MerchCategory[] = ["Medali", "Apparel", "Aksesori", "Paket Sertifikat", "Alat Tulis"];

const base = "https://aksarachampion.orderonline.id";

export const adminMerchProducts: AdminMerchProduct[] = [
  { id: "mrc-01", name: "Medali Juara Emas", description: "Medali logam zinc alloy berlapis emas dengan ukiran mapel dan jenjang, pita biru navy.", category: "Medali", displayPrice: 85000, checkoutUrl: `${base}/medali-emas`, status: "PUBLISHED", isUpgradeOffer: true, clicks: 1284, clicks7d: 212, images: 3, tint: "lime", linkHealthy: true, updatedAt: "2026-12-08T10:12:00+07:00", updatedBy: "Dewi Anggraini" },
  { id: "mrc-02", name: "Medali Partisipasi", description: "Medali kenang-kenangan untuk seluruh peserta Aksara Champion Desember 2026.", category: "Medali", displayPrice: 55000, checkoutUrl: `${base}/medali-partisipasi`, status: "PUBLISHED", isUpgradeOffer: true, clicks: 962, clicks7d: 148, images: 2, tint: "mist", linkHealthy: true, updatedAt: "2026-12-07T14:40:00+07:00", updatedBy: "Dewi Anggraini" },
  { id: "mrc-03", name: "Sertifikat Cetak + Map Eksklusif", description: "Sertifikat dicetak di art carton 260 gsm, dilengkapi map hard cover berlogo emboss.", category: "Paket Sertifikat", displayPrice: 65000, checkoutUrl: `${base}/sertifikat-cetak`, status: "PUBLISHED", isUpgradeOffer: true, clicks: 1530, clicks7d: 301, images: 4, tint: "blue", linkHealthy: true, updatedAt: "2026-12-09T09:05:00+07:00", updatedBy: "Rizky Maulana" },
  { id: "mrc-04", name: "Bundel Juara (Medali + Sertifikat + Plakat)", description: "Paket lengkap untuk peraih peringkat: medali, sertifikat cetak berbingkai, dan plakat akrilik.", category: "Paket Sertifikat", displayPrice: 245000, checkoutUrl: `${base}/bundel-juara`, status: "PUBLISHED", isUpgradeOffer: true, clicks: 708, clicks7d: 96, images: 5, tint: "navy", linkHealthy: true, updatedAt: "2026-12-06T16:22:00+07:00", updatedBy: "Rizky Maulana" },
  { id: "mrc-05", name: "Kaos Champion", description: "Kaos katun combed 30s, sablon plastisol, ukuran S–XXL.", category: "Apparel", displayPrice: 99000, checkoutUrl: `${base}/kaos-champion`, status: "PUBLISHED", isUpgradeOffer: false, clicks: 845, clicks7d: 77, images: 4, tint: "blue", linkHealthy: true, updatedAt: "2026-11-28T11:00:00+07:00", updatedBy: "Dewi Anggraini" },
  { id: "mrc-06", name: "Hoodie Aksara", description: "Hoodie fleece cotton 280 gsm dengan bordir logo Aksara Champion di dada.", category: "Apparel", displayPrice: 189000, checkoutUrl: `${base}/hoodie-aksara`, status: "PUBLISHED", isUpgradeOffer: false, clicks: 611, clicks7d: 54, images: 3, tint: "sky", linkHealthy: true, updatedAt: "2026-11-27T13:30:00+07:00", updatedBy: "Dewi Anggraini" },
  { id: "mrc-07", name: "Plakat Akrilik Nama", description: "Plakat akrilik 5 mm, nama peserta dan peringkat dicetak UV.", category: "Medali", displayPrice: 120000, checkoutUrl: `${base}/plakat-akrilik`, status: "PUBLISHED", isUpgradeOffer: false, clicks: 402, clicks7d: 39, images: 2, tint: "mist", linkHealthy: false, updatedAt: "2026-11-25T08:45:00+07:00", updatedBy: "Rizky Maulana" },
  { id: "mrc-08", name: "Tumbler Stainless 500 ml", description: "Tumbler double wall, tahan panas/dingin 8 jam, grafir logo.", category: "Aksesori", displayPrice: 89000, checkoutUrl: `${base}/tumbler`, status: "PUBLISHED", isUpgradeOffer: false, clicks: 377, clicks7d: 31, images: 2, tint: "lime", linkHealthy: true, updatedAt: "2026-11-20T15:10:00+07:00", updatedBy: "Dewi Anggraini" },
  { id: "mrc-09", name: "Totebag Kanvas", description: "Totebag kanvas 12 oz dengan sablon ilustrasi maskot.", category: "Aksesori", displayPrice: 59000, checkoutUrl: `${base}/totebag`, status: "PUBLISHED", isUpgradeOffer: false, clicks: 298, clicks7d: 22, images: 2, tint: "blue", linkHealthy: true, updatedAt: "2026-11-20T15:12:00+07:00", updatedBy: "Dewi Anggraini" },
  { id: "mrc-10", name: "Pin Enamel Set (3 pcs)", description: "Tiga pin enamel bertema Matematika, Sains, dan Bahasa.", category: "Aksesori", displayPrice: 45000, checkoutUrl: `${base}/pin-enamel`, status: "PUBLISHED", isUpgradeOffer: false, clicks: 214, clicks7d: 18, images: 1, tint: "sky", linkHealthy: true, updatedAt: "2026-11-18T10:00:00+07:00", updatedBy: "Rizky Maulana" },
  { id: "mrc-11", name: "Buku Latihan Soal SD/MI", description: "Kumpulan 300 soal latihan olimpiade SD/MI beserta pembahasan.", category: "Alat Tulis", displayPrice: 79000, checkoutUrl: `${base}/buku-sd`, status: "PUBLISHED", isUpgradeOffer: false, clicks: 520, clicks7d: 63, images: 3, tint: "lime", linkHealthy: true, updatedAt: "2026-11-15T09:20:00+07:00", updatedBy: "Sri Wahyuni" },
  { id: "mrc-12", name: "Buku Latihan Soal SMP/MTs", description: "Kumpulan 300 soal latihan olimpiade SMP/MTs beserta pembahasan.", category: "Alat Tulis", displayPrice: 89000, checkoutUrl: `${base}/buku-smp`, status: "PUBLISHED", isUpgradeOffer: false, clicks: 488, clicks7d: 58, images: 3, tint: "blue", linkHealthy: true, updatedAt: "2026-11-15T09:24:00+07:00", updatedBy: "Sri Wahyuni" },
  { id: "mrc-13", name: "Buku Latihan Soal SMA/SMK", description: "Kumpulan 300 soal latihan olimpiade SMA/SMK beserta pembahasan.", category: "Alat Tulis", displayPrice: 99000, checkoutUrl: `${base}/buku-sma`, status: "PUBLISHED", isUpgradeOffer: false, clicks: 455, clicks7d: 49, images: 3, tint: "sky", linkHealthy: true, updatedAt: "2026-11-15T09:30:00+07:00", updatedBy: "Sri Wahyuni" },
  { id: "mrc-14", name: "Notebook & Pulpen Champion", description: "Notebook A5 dot grid 120 halaman dan pulpen gel bertinta biru.", category: "Alat Tulis", displayPrice: 49000, checkoutUrl: `${base}/notebook`, status: "DRAFT", isUpgradeOffer: false, clicks: 0, clicks7d: 0, images: 1, tint: "mist", linkHealthy: true, updatedAt: "2026-12-09T17:05:00+07:00", updatedBy: "Rizky Maulana" },
  { id: "mrc-15", name: "Jaket Varsity Edisi Desember", description: "Jaket varsity edisi terbatas Aksara Champion Desember 2026.", category: "Apparel", displayPrice: 275000, checkoutUrl: `${base}/varsity-desember`, status: "DRAFT", isUpgradeOffer: false, clicks: 0, clicks7d: 0, images: 2, tint: "navy", linkHealthy: true, updatedAt: "2026-12-10T08:15:00+07:00", updatedBy: "Dewi Anggraini" },
  { id: "mrc-16", name: "Bingkai Sertifikat Kayu", description: "Bingkai kayu jati belanda ukuran A4 dengan kaca akrilik.", category: "Paket Sertifikat", displayPrice: 75000, checkoutUrl: "https://tokoku.example.com/bingkai", status: "DRAFT", isUpgradeOffer: false, clicks: 0, clicks7d: 0, images: 1, tint: "mist", linkHealthy: false, updatedAt: "2026-12-05T12:00:00+07:00", updatedBy: "Sri Wahyuni" },
  { id: "mrc-17", name: "Kaos Edisi Juli 2026", description: "Kaos edisi Aksara Champion Juli 2026 (stok habis).", category: "Apparel", displayPrice: 95000, checkoutUrl: `${base}/kaos-juli-2026`, status: "ARCHIVED", isUpgradeOffer: false, clicks: 1120, clicks7d: 0, images: 3, tint: "blue", linkHealthy: false, updatedAt: "2026-09-01T10:00:00+07:00", updatedBy: "Dewi Anggraini" },
  { id: "mrc-18", name: "Medali Edisi Juli 2026", description: "Medali peraih peringkat Aksara Champion Juli 2026.", category: "Medali", displayPrice: 80000, checkoutUrl: `${base}/medali-juli-2026`, status: "ARCHIVED", isUpgradeOffer: false, clicks: 930, clicks7d: 0, images: 2, tint: "lime", linkHealthy: false, updatedAt: "2026-09-01T10:05:00+07:00", updatedBy: "Dewi Anggraini" },
];
