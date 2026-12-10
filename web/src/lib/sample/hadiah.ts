// DATA CONTOH: hadiah milik siswa yang sedang login (belum terhubung ke backend).
// Produksi: hadiah dibagikan panitia per siswa dan dicatat di database.

export type Gift = {
  id: string;
  title: string;
  items: string[];
  from: string;
};

export const myGift: Gift = {
  id: "gift-2026-12-partisipasi",
  title: "Hadiah partisipasi Desember 2026",
  items: ["+250 poin loyalti", "Voucher merchandise 10%"],
  from: "Panitia Aksara Champion",
};
