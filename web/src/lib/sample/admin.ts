// DATA CONTOH dashboard admin (deterministik, tanpa Math.random).
// Akan diganti agregat dari database pada modul Admin.

export type Period = "harian" | "mingguan" | "bulanan";

export const periods: { key: Period; label: string; compareLabel: string }[] = [
  { key: "harian", label: "Harian", compareLabel: "vs kemarin" },
  { key: "mingguan", label: "Mingguan", compareLabel: "vs minggu lalu" },
  { key: "bulanan", label: "Bulanan", compareLabel: "vs 12 bulan sebelumnya" },
];

export type Kpi = {
  key: "pendaftar" | "vip" | "pendapatan" | "peserta";
  label: string;
  value: number;
  change: number; // persen vs periode sebelumnya
  format: "number" | "rupiah";
};

export type PeriodData = {
  kpis: Kpi[];
  chartTitle: string;
  chart: { label: string; value: number }[];
  types: { gratis: number; vip: number };
  payments: { lunas: number; menunggu: number; gagal: number };
};

const VIP_PRICE = 30000;

const kpis = (
  pendaftar: number,
  vip: number,
  peserta: number,
  changes: [number, number, number, number],
): Kpi[] => [
  { key: "pendaftar", label: "Pendaftar baru", value: pendaftar, change: changes[0], format: "number" },
  { key: "vip", label: "Pembayaran VIP lunas", value: vip, change: changes[1], format: "number" },
  { key: "pendapatan", label: "Pendapatan", value: vip * VIP_PRICE, change: changes[2], format: "rupiah" },
  { key: "peserta", label: "Peserta mengikuti ujian", value: peserta, change: changes[3], format: "number" },
];

export const periodData: Record<Period, PeriodData> = {
  harian: {
    kpis: kpis(148, 61, 0, [12.4, 8.9, 8.9, 0]),
    chartTitle: "Pendaftar per 2 jam (hari ini)",
    chart: [
      { label: "00", value: 3 },
      { label: "02", value: 1 },
      { label: "04", value: 2 },
      { label: "06", value: 9 },
      { label: "08", value: 18 },
      { label: "10", value: 22 },
      { label: "12", value: 16 },
      { label: "14", value: 19 },
      { label: "16", value: 21 },
      { label: "18", value: 17 },
      { label: "20", value: 14 },
      { label: "22", value: 6 },
    ],
    types: { gratis: 87, vip: 61 },
    payments: { lunas: 61, menunggu: 12, gagal: 4 },
  },
  mingguan: {
    kpis: kpis(912, 384, 0, [18.2, 21.5, 21.5, 0]),
    chartTitle: "Pendaftar per hari (7 hari terakhir)",
    chart: [
      { label: "Sen", value: 104 },
      { label: "Sel", value: 121 },
      { label: "Rab", value: 138 },
      { label: "Kam", value: 117 },
      { label: "Jum", value: 142 },
      { label: "Sab", value: 162 },
      { label: "Min", value: 128 },
    ],
    types: { gratis: 528, vip: 384 },
    payments: { lunas: 384, menunggu: 47, gagal: 19 },
  },
  bulanan: {
    kpis: kpis(2874, 1206, 1932, [-4.1, 6.3, 6.3, 14.8]),
    chartTitle: "Pendaftar per bulan (12 bulan terakhir)",
    chart: [
      { label: "Jan", value: 120 },
      { label: "Feb", value: 96 },
      { label: "Mar", value: 140 },
      { label: "Apr", value: 158 },
      { label: "Mei", value: 175 },
      { label: "Jun", value: 162 },
      { label: "Jul", value: 210 },
      { label: "Agu", value: 236 },
      { label: "Sep", value: 248 },
      { label: "Okt", value: 301 },
      { label: "Nov", value: 386 },
      { label: "Des", value: 642 },
    ],
    types: { gratis: 1668, vip: 1206 },
    payments: { lunas: 1206, menunggu: 88, gagal: 57 },
  },
};

export type RecentRegistration = {
  name: string;
  level: string;
  type: "VIP" | "Gratis";
  status: "Aktif" | "Menunggu bayar" | "Ditinjau" | "Ditolak";
  time: string;
};

export const recentRegistrations: RecentRegistration[] = [
  { name: "Raka Pratama", level: "SMA/SMK", type: "VIP", status: "Aktif", time: "10.42 WIB" },
  { name: "Salsa Amelia", level: "SMP", type: "Gratis", status: "Ditinjau", time: "10.37 WIB" },
  { name: "Dimas Ardian", level: "SMA/SMK", type: "VIP", status: "Menunggu bayar", time: "10.21 WIB" },
  { name: "Aulia Rahma", level: "SD", type: "Gratis", status: "Aktif", time: "10.05 WIB" },
  { name: "Bima Saputra", level: "SMP", type: "VIP", status: "Aktif", time: "09.58 WIB" },
  { name: "Citra Lestari", level: "SMA/SMK", type: "Gratis", status: "Ditolak", time: "09.44 WIB" },
];

export function formatRupiah(n: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(n);
}

/** Notifikasi khusus panel admin (terpisah dari notifikasi peserta). */
export const adminNotifications: import("@/lib/sample-data").AppNotification[] = [
  {
    title: "12 pembayaran VIP menunggu",
    body: "QRIS belum terkonfirmasi lebih dari 1 jam.",
    unread: true,
    href: "/admin",
  },
  {
    title: "3 pendaftaran gratis perlu ditinjau",
    body: "Syarat sudah diunggah peserta.",
    unread: true,
    href: "/admin",
  },
];
