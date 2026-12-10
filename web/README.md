# Aksara Champion — Aplikasi Web

Aplikasi Next.js untuk platform olimpiade online Aksara Champion.
Tech stack mengikuti **DEC-42** (status RECOMMENDED, menunggu persetujuan client) di
`../AKSARA-CHAMPION-DOCUMENTATION/07-PROJECT-PLANNING/Decision-Register.md`.

## Stack

- Next.js 16 (App Router) + TypeScript
- Tailwind CSS 4 dengan token warna brand (`src/app/globals.css`) dan font Plus Jakarta Sans
- PostgreSQL 16 + Prisma ORM, Redis + BullMQ
- Zod (validasi), TanStack Query (data di sisi klien)

## Menjalankan secara lokal

1. Pasang dependensi: `npm install`
2. Salin `.env.example` menjadi `.env.local`, lalu isi `SEED_SUPERADMIN_EMAIL` dan `SEED_SUPERADMIN_PASSWORD`
3. Jalankan PostgreSQL: `docker compose up -d postgres`
4. Buat tabel: `npm run db:migrate`
5. Buat akun Super Admin: `npm run db:seed`
6. Jalankan dev server: `npm run dev`, lalu buka http://localhost:3000/login

## Script

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Dev server |
| `npm run build` / `npm start` | Build & jalankan mode produksi |
| `npm run lint` | ESLint |
| `npm run typecheck` | Cek tipe TypeScript |
| `npm run db:migrate` | Buat/terapkan migrasi database (dev) |
| `npm run db:deploy` | Terapkan migrasi di server produksi |
| `npm run db:seed` | Buat/perbarui akun Super Admin dari `.env.local` |
| `npm run db:studio` | Lihat isi database (Prisma Studio) |

## Struktur

```
src/
  app/
    page.tsx              Halaman publik sementara
    (peserta)/            Area peserta dengan sidebar
      beranda/ event/ kompetisi/ hasil/ merchandise/ loyalti/
  components/layout/      Sidebar, ikon menu, placeholder halaman
  lib/                    Navigasi, validasi env
  server/auth/            Login, sesi, hash password
  server/db/              Koneksi Prisma
  proxy.ts                Arahkan ke /login bila belum masuk
prisma/schema.prisma      Skema database
```

Ruang ujian (mode fokus tanpa sidebar) akan dibuat di luar grup `(peserta)`.

## Catatan warna

Teks putih tidak boleh diletakkan di atas `brand-sky` (#33A4FA) karena kontrasnya hanya 2,68:1.
Gunakan `brand-sky` hanya untuk gradien/dekorasi.
