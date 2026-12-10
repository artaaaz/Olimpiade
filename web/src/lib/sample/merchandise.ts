// DATA CONTOH katalog merchandise (belum terhubung ke backend).
// Harga ditampilkan sebagai [HARGA] sampai ditetapkan panitia.

export const merchCategories = ["Semua", "Medali", "Apparel", "Aksesori"] as const;

export type MerchCategory = (typeof merchCategories)[number];

export type MerchProduct = {
  name: string;
  desc: string;
  category: Exclude<MerchCategory, "Semua">;
  /** Warna latar placeholder gambar. */
  tint: "lime" | "blue" | "sky" | "mist";
  /** Link produk di Orderonline.id (placeholder). */
  url: string;
};

const ORDERONLINE_URL = "https://orderonline.id";

export const merchProducts: MerchProduct[] = [
  { name: "Medali Juara", desc: "Medali logam dengan ukiran mapel", category: "Medali", tint: "lime", url: ORDERONLINE_URL },
  { name: "Kaos Champion", desc: "Katun combed 30s, S–XXL", category: "Apparel", tint: "blue", url: ORDERONLINE_URL },
  { name: "Hoodie Aksara", desc: "Fleece, bordir logo", category: "Apparel", tint: "sky", url: ORDERONLINE_URL },
  { name: "Plakat Akrilik", desc: "Nama dan peringkat tercetak", category: "Medali", tint: "mist", url: ORDERONLINE_URL },
  { name: "Tumbler", desc: "Stainless 500 ml", category: "Aksesori", tint: "lime", url: ORDERONLINE_URL },
  { name: "Totebag", desc: "Kanvas tebal, sablon", category: "Aksesori", tint: "blue", url: ORDERONLINE_URL },
];
