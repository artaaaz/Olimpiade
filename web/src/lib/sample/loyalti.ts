// DATA CONTOH halaman Loyalti Poin (belum terhubung ke backend).
// Besaran poin per aktivitas masih TBD panitia (DEC-15).

export const loyaltySummary = {
  points: 1240,
  rank: 18,
  totalParticipants: 2874,
};

export const waysToEarn = [
  "Daftar sebagai peserta VIP [poin TBD]",
  "Ikut ujian tiap mapel [poin TBD]",
  "Beli merchandise di Orderonline.id [poin TBD]",
];

export type LoyaltyRow = {
  rank: number;
  name: string;
  school: string;
  points: number;
  isMe?: boolean;
};

/** Top 3 lalu posisi peserta yang login (#18) dan tetangganya. */
export const loyaltyTop: LoyaltyRow[] = [
  { rank: 1, name: "Raka Pratama", school: "SMAN 2 Makassar", points: 3910 },
  { rank: 2, name: "Ayu Lestari", school: "SMAN 3 Denpasar", points: 3620 },
  { rank: 3, name: "Kevin Wijaya", school: "SMA Kristen 1 Kupang", points: 3405 },
];

export const loyaltyAroundMe: LoyaltyRow[] = [
  { rank: 18, name: "", school: "SMAN 1 Yogyakarta", points: 1240, isMe: true },
  { rank: 19, name: "Dimas Aditya", school: "SMKN 4 Medan", points: 1210 },
];

export const pointHistory = [
  { what: "Ujian Matematika selesai", when: "27 Des 2026", points: 200 },
  { what: "Ujian Fisika selesai", when: "27 Des 2026", points: 200 },
  { what: "Pendaftaran VIP", when: "2 Des 2026", points: 500 },
  { what: "Bonus 5 mapel", when: "2 Des 2026", points: 250 },
  { what: "Lengkapi profil", when: "1 Des 2026", points: 90 },
];

/** Placeholder: nomor WhatsApp panitia belum ditetapkan. */
// Nomor WhatsApp panitia: TBD. Tanpa nomor, wa.me membuka pilihan kontak dengan pesan terisi.
export const WHATSAPP_URL =
  "https://wa.me/?text=" +
  encodeURIComponent("Halo panitia Aksara Champion, saya ingin bertanya tentang poin loyalti saya.");
