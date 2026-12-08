# PRODUCT REQUIREMENTS DOCUMENT (PRD)
# AKSARA CHAMPION — ONLINE OLYMPIAD PLATFORM

| Atribut | Keterangan |
|---|---|
| Proyek | Aksara Champion — Online Olympiad & Competition Management Platform |
| Dokumen | Product Requirements Document (PRD) |
| Versi | 1.0-draft |
| Tanggal | 9 Desember 2026 |
| Penyusun | Tim Analis Proyek |
| Status | Draft — menunggu review client |
| Acuan | [Requirement-Baseline.md](../00-AUDIT/Requirement-Baseline.md) v1.0-draft (single source of truth), BRD v1.0-draft |

### Revision History

| Versi | Tanggal | Perubahan | Oleh |
|---|---|---|---|
| 1.0-draft | 09-12-2026 | Penyusunan awal PRD berdasarkan Requirement Baseline | Tim Analis Proyek |

### Konvensi Status

| Status | Arti dalam PRD |
|---|---|
| CONFIRMED | Berasal dari flowchart client (baseline proses) atau keputusan eksplisit, tanpa konflik |
| PROVISIONAL | Nilai kerja dari catatan client (*Daftar Keputusan Olimpiade.pdf*) yang belum disahkan; wajib dapat dikonfigurasi |
| CONFLICT | Terdapat perbedaan antar-sumber; nilai kerja dipakai sampai diputuskan |
| TBD | Belum ada informasi; dirujuk ke DEC-ID |
| RECOMMENDED | Usulan tim analis; tidak berlaku sebelum disetujui client |

> **Catatan penting:** Seluruh angka bisnis (harga, jumlah soal, durasi, batas mapel, bobot) dalam PRD ini adalah **nilai kerja** (WV) dari Requirement Baseline. PDF client menyatakan seluruh 25 butir keputusan belum final. Produk dirancang agar nilai tersebut dapat diubah melalui admin panel tanpa perubahan kode.

---

## 1. Product Overview

Aksara Champion adalah platform olimpiade online berbasis web untuk peserta SD/MI, SMP/MTs, SMA/SMK, dan Perguruan Tinggi dari seluruh Indonesia (WV-03, WV-05). Produk ini menangani siklus kompetisi dari ujung ke ujung dalam satu aplikasi:

1. **Discovery & akun** — pengunjung membuka website aksarachampions.com (WV-02, TBD DEC-22), membaca informasi, mendaftar akun, dan login (FC-01, FC-02).
2. **Pendaftaran event** — dari dashboard, peserta memilih event, membaca buku panduan, memilih mata pelajaran, lalu memilih jenis pendaftaran Gratis (melengkapi syarat) atau VIP (membayar via QRIS) (FC-04).
3. **Pelaksanaan ujian** — peserta mengerjakan soal di exam room dengan timer server, autosave, dan pemulihan sesi (FC-07).
4. **Hasil** — penilaian otomatis, ranking dengan tie-breaker waktu, pengumuman H+1, unduh sertifikat/piagam (FC-08).
5. **Engagement** — tawaran merchandise setelah unduh sertifikat (FC-09), katalog merchandise via Orderonline.id (FC-05), dan leaderboard poin loyalti (FC-06).
6. **Administrasi** — dashboard untuk Super Admin, Panitia, dan Examiner dengan hak akses terpisah.

| Aspek | Ringkasan |
|---|---|
| Jenis produk | Web application responsif (desktop, laptop, tablet, smartphone) |
| Model kompetisi | 1 babak per event, tanpa kuota kelulusan (WV-15, PROVISIONAL) |
| Model pendaftaran | Gratis bersyarat & VIP berbayar Rp30.000 (WV-07, WV-08, PROVISIONAL) |
| Format ujian | 30 soal per mapel, 120 menit (Penalaran 90 menit) (WV-16, WV-17, PROVISIONAL) |
| Target kapasitas | 3.000 peserta ujian bersamaan, wajib dibuktikan dengan load test (WV-32, TBD DEC-08) |
| Arsitektur | Modular monolith (RECOMMENDED; rincian di FSD dan System Architecture) |

---

## 2. Product Vision

> **Menjadi platform olimpiade online yang adil, andal, dan mudah diakses oleh pelajar dan mahasiswa di seluruh Indonesia, dari perangkat apa pun.**

Visi ini diturunkan menjadi tiga prinsip produk:

| Prinsip | Makna untuk produk |
|---|---|
| Adil | Penilaian otomatis yang konsisten, waktu dan ranking berbasis server, hasil dapat diaudit |
| Andal | Jawaban tidak hilang meski koneksi terputus; ujian dapat dilanjutkan tanpa bantuan teknis live (WV-30) |
| Mudah diakses | Berjalan baik di smartphone kelas menengah dan jaringan seluler; alur pendaftaran singkat |

## 3. Product Mission

1. Menyediakan alur pendaftaran, pembayaran, dan ujian yang dapat diselesaikan peserta secara mandiri.
2. Memberi panitia alat untuk mengelola event, soal, hasil, dan sertifikat tanpa pengolahan manual di luar sistem.
3. Menjamin integritas data ujian (jawaban, waktu, nilai, ranking) dari awal hingga publikasi.
4. Membangun keterlibatan peserta di luar ujian melalui merchandise dan loyalty point, terpisah dari ranking kompetisi.

## 4. Product Objectives

| Obj ID | Objective | BR terkait | Status |
|---|---|---|---|
| PO-01 | Peserta dapat menyelesaikan registrasi akun hingga pendaftaran event tanpa bantuan panitia | BR-002, BR-006, BR-007, BR-008 | CONFIRMED (alur) |
| PO-02 | Pembayaran VIP tercatat sah hanya melalui verifikasi server atau verifikasi manual staf yang teraudit | BR-009 | PROVISIONAL |
| PO-03 | Ujian berjalan stabil untuk target 3.000 peserta bersamaan tanpa kehilangan jawaban | BR-013, BR-028 | TBD (DEC-08) |
| PO-04 | Nilai dan ranking dihitung otomatis dan dapat dipublikasikan H+1 | BR-015, BR-016, BR-017 | PROVISIONAL |
| PO-05 | Seluruh peserta dapat mengunduh sertifikat; pemenang mendapat piagam | BR-018, BR-019 | PROVISIONAL |
| PO-06 | Panitia dapat mengelola event berikutnya (jadwal akhir bulan, WV-24) dengan konfigurasi, bukan perubahan kode | BR-004, BR-005 | PROVISIONAL |
| PO-07 | Menyediakan kanal merchandise dan loyalty sesuai flowchart client | BR-021, BR-022, BR-023 | CONFIRMED (alur) / TBD (mekanisme) |

---

## 5. Product Success Metrics / KPI

Seluruh target di bawah adalah **usulan** dan berstatus "Perlu disepakati" kecuali disebut lain. Angka dasar (baseline) pengguna belum tersedia, sehingga tidak ada klaim statistik historis.

| KPI ID | Metrik | Definisi Pengukuran | Target Usulan | Status |
|---|---|---|---|---|
| KPI-01 | Registration completion rate | Akun terverifikasi ÷ akun yang memulai form registrasi | ≥ 70% | Perlu disepakati |
| KPI-02 | Event registration completion | Pendaftaran berstatus aktif (Gratis disetujui / VIP PAID) ÷ pendaftaran yang dibuat | ≥ 60% | Perlu disepakati |
| KPI-03 | Payment success rate | Pembayaran PAID ÷ pembayaran dibuat (tidak termasuk CANCELLED oleh peserta) | ≥ 85% | Perlu disepakati |
| KPI-04 | Waktu konfirmasi pembayaran | Selisih waktu pembayaran dibuat hingga PAID (otomatis via webhook) | P95 ≤ 2 menit (jika QRIS dinamis, DEC-06) | TBD |
| KPI-05 | Exam start success | Sesi berhasil dimulai ÷ percobaan mulai ujian dalam jendela waktu | ≥ 99,5% | Perlu disepakati |
| KPI-06 | Answer persistence | Jawaban yang diterima server ÷ jawaban yang dikirim klien (termasuk sinkron ulang) | 100% untuk jawaban sebelum deadline + grace period (DEC-33) | Perlu disepakati |
| KPI-07 | Exam completion rate | Sesi tersubmit (manual/auto) ÷ sesi dimulai | ≥ 99% | Perlu disepakati |
| KPI-08 | Recovery success | Sesi yang berhasil dilanjutkan setelah refresh/putus koneksi ÷ sesi yang mengalami gangguan | ≥ 98% | Perlu disepakati |
| KPI-09 | Ketepatan waktu pengumuman | Ranking terpublikasi ≤ H+1 setelah pelaksanaan (WV-25) | 100% event | PROVISIONAL |
| KPI-10 | Certificate availability | Peserta eligible yang sertifikatnya tersedia saat pengumuman | 100% | Perlu disepakati |
| KPI-11 | Kinerja halaman ujian | P95 latency API autosave (API-ANS-01) pada 3.000 VU | ≤ 500 ms | Perlu disepakati (lihat NFR di FSD) |
| KPI-12 | Availability selama jendela ujian | Uptime layanan ujian selama event | ≥ 99,9% per jendela ujian | Perlu disepakati |
| KPI-13 | Merchandise click-through | Klik "Beli" ke Orderonline.id ÷ tampilan tawaran merchandise | Diukur, belum ada target | TBD (DEC-20) |
| KPI-14 | Data integrity incidents | Jumlah koreksi ranking setelah publikasi karena kesalahan sistem | 0 | Perlu disepakati |

---

## 6. Target Audience

| Segmen | Jenjang | Mapel (WV-04) | Karakteristik Produk yang Relevan |
|---|---|---|---|
| Siswa SD/MI | SD | B. Indonesia, B. Inggris, Matematika, IPA, IPS, Pancasila | Sering dibantu orang tua/guru untuk registrasi dan pembayaran; perlu bahasa antarmuka sederhana |
| Siswa SMP/MTs | SMP | Sama dengan SD | Umumnya memakai smartphone sendiri atau keluarga |
| Siswa SMA/SMK | SMA/SMK | B. Indonesia, B. Inggris, Matematika, Fisika, Kimia, Biologi, Ekonomi, Sejarah, Geografi, Sosiologi | Familiar dengan ujian berbasis komputer; sensitif terhadap kecepatan dan keadilan ranking |
| Mahasiswa | Perguruan Tinggi | Daftar SMA/SMK + Penalaran | Mandiri; Penalaran berdurasi 90 menit |
| Orang tua/wali | — | — | Pendamping peserta SD/SMP; pihak pemberi persetujuan data (DEC-27, RECOMMENDED) |
| Panitia | — | — | Operasional event, verifikasi, publikasi |
| Examiner | — | — | Penyusun dan pengelola soal |
| Super Admin | — | — | Pemilik sistem, konfigurasi, keamanan |

Batas usia tidak divalidasi; peserta memilih jenjang sendiri (WV-06, DEC-28, PROVISIONAL).

---

## 7. User Personas

Persona berikut adalah ilustrasi kebutuhan berdasarkan karakteristik segmen, **bukan hasil riset pengguna**. Riset pengguna (wawancara/uji usability) direkomendasikan pada fase UI/UX.

### 7.1 Persona P-01 — Siswa SD didampingi orang tua

| Atribut | Deskripsi |
|---|---|
| Profil | Siswa kelas 5 SD, didampingi ibunya. Mengakses dari smartphone milik orang tua |
| Tujuan | Ikut olimpiade Matematika dan IPA, mendapat sertifikat |
| Kebutuhan | Langkah pendaftaran jelas, bahasa sederhana, instruksi pembayaran QRIS yang mudah, pengingat jadwal |
| Hambatan | Orang tua tidak familiar dengan istilah teknis; anak dapat panik jika halaman ujian error |
| Implikasi produk | Panduan visual per langkah, tombol besar, pesan error dalam bahasa awam, autosave yang terlihat ("Tersimpan"), persetujuan orang tua (F-049) |

### 7.2 Persona P-02 — Siswa SMP

| Atribut | Deskripsi |
|---|---|
| Profil | Siswa kelas 8, memakai smartphone sendiri dengan kuota terbatas |
| Tujuan | Ikut 3 mapel secara Gratis |
| Kebutuhan | Kejelasan syarat Gratis, status pendaftaran yang jelas, hemat data |
| Hambatan | Jaringan seluler tidak stabil |
| Implikasi produk | Paket soal dimuat sekali di awal, antrean jawaban offline, indikator koneksi |

### 7.3 Persona P-03 — Siswa SMA/SMK

| Atribut | Deskripsi |
|---|---|
| Profil | Siswa kelas 11 yang aktif mengikuti kompetisi akademik |
| Tujuan | Masuk peringkat juara Fisika dan Kimia |
| Kebutuhan | Ranking yang adil dan transparan, tie-breaker jelas, akses hasil cepat |
| Hambatan | Kekhawatiran ranking dipengaruhi kecurangan peserta lain |
| Implikasi produk | Aturan dan tie-breaker dipublikasikan, timestamp server, log aktivitas ujian |

### 7.4 Persona P-04 — Mahasiswa

| Atribut | Deskripsi |
|---|---|
| Profil | Mahasiswa tahun kedua, mengakses dari laptop |
| Tujuan | Mengikuti Penalaran dan B. Inggris; sertifikat untuk portofolio |
| Kebutuhan | Sertifikat yang dapat diverifikasi pihak ketiga |
| Implikasi produk | Nomor sertifikat unik dan QR verifikasi (F-036) |

### 7.5 Persona P-05 — Panitia

| Atribut | Deskripsi |
|---|---|
| Profil | Anggota tim operasional penyelenggara |
| Tujuan | Event berjalan tepat jadwal, pengumuman H+1 terpenuhi |
| Kebutuhan | Daftar peserta & pembayaran yang mudah difilter, review syarat Gratis massal, monitoring ujian, ekspor spreadsheet |
| Hambatan | Volume pendaftar besar; tidak ada tim bantuan teknis saat ujian (WV-30) |
| Implikasi produk | Bulk action, dashboard statistik, monitoring live (F-045), ekspor (F-032, F-046) |

### 7.6 Persona P-06 — Examiner

| Atribut | Deskripsi |
|---|---|
| Profil | Guru/dosen penyusun soal mapel tertentu |
| Tujuan | Menyusun 30 soal per mapel sesuai komposisi tingkat kesulitan |
| Kebutuhan | Editor soal dengan gambar dan notasi matematika (DEC-14), impor massal, validasi komposisi otomatis |
| Implikasi produk | Validasi paket (F-028); tidak dapat melihat data pembayaran |

### 7.7 Persona P-07 — Super Admin

| Atribut | Deskripsi |
|---|---|
| Profil | Penanggung jawab sistem di pihak penyelenggara |
| Tujuan | Sistem aman, konfigurasi benar, perubahan dapat ditelusuri |
| Kebutuhan | Manajemen user staf, MFA, audit log, pengaturan sistem, aksi kritis (anulir soal, perpanjangan waktu) |
| Implikasi produk | F-008, F-044, F-047, F-048, F-051 |

---

## 8. User Journey

### 8.1 Journey Utama Peserta (mengikuti FC-01 s.d. FC-09)

```mermaid
flowchart TD
    S([Mulai]) --> W[Masuk website aksarachampions.com]
    W --> Q1{Sudah punya akun?}
    Q1 -- Belum --> R[Registrasi<br/>email, nama, alamat, WA,<br/>sekolah/kampus, password]
    R --> V[Verifikasi email<br/>RECOMMENDED]
    V --> L[Log in]
    Q1 -- Sudah --> L
    L --> D[Dashboard]
    D --> E1[Pilih Event]
    D --> M1[Menu Merchandise]
    D --> LY[Leaderboard Poin Loyalti]
    E1 --> E2[Baca Buku Panduan Event]
    E2 --> E3[Pilih Mata Pelajaran<br/>maks. 5]
    E3 --> E4{Pilih Jenis Pendaftaran}
    E4 -- Gratis --> G1[Lengkapi syarat<br/>pendaftaran Gratis]
    E4 -- VIP --> P1[Melakukan Pembayaran VIP<br/>QRIS]
    G1 --> MC[Masuk My Competition]
    P1 --> MC
    MC --> X1[Mengerjakan soal di exam room]
    X1 --> X2[Peserta menyelesaikan event]
    X2 --> H1[Pengumuman Hasil H+1]
    H1 --> H2[Unduh Sertifikat/Piagam]
    H2 --> O1([Tawaran Upgrade Merchandise])
    O1 --> O2{Tertarik?}
    O2 -- Ya --> M1
    O2 -- Tidak --> BD[Kembali ke Dashboard]
    M1 --> M2[Product Merchandise]
    M2 --> M3[Alihkan ke Orderonline.id]
    M3 --> M4[Checkout dan Payment<br/>di Orderonline.id]
    M4 --> M5[Pesanan diproses]
    M5 --> BD
    LY --> LY2([Live count dari seluruh peserta])
    LY2 --> LY3[Pengumuman di Instagram<br/>dan kontak via WhatsApp]
    LY3 --> LY4[Pesanan Diproses<br/>makna TBD DEC-21]
```

### 8.2 Journey Emosional Peserta Saat Ujian

```mermaid
journey
    title Pengalaman Peserta pada Hari Ujian
    section Sebelum ujian
      Menerima pengingat jadwal: 4: Peserta
      Membuka My Competition: 4: Peserta
      Membaca aturan & cek perangkat: 3: Peserta
    section Ujian berlangsung
      Menekan Mulai, soal tampil: 4: Peserta
      Menjawab, melihat status Tersimpan: 5: Peserta
      Koneksi terputus, jawaban masuk antrean: 2: Peserta
      Koneksi pulih, sesi berlanjut: 4: Peserta
      Submit atau waktu habis otomatis: 4: Peserta
    section Setelah ujian
      Menunggu pengumuman H+1: 3: Peserta
      Melihat hasil dan ranking: 4: Peserta
      Mengunduh sertifikat: 5: Peserta
      Melihat tawaran merchandise: 3: Peserta
```

### 8.3 Journey Panitia per Event

```mermaid
flowchart LR
    A[Buat event &<br/>atur jadwal] --> B[Tambah mapel per jenjang<br/>durasi, jumlah soal]
    B --> C[Atur syarat Gratis<br/>& harga VIP]
    C --> D[Examiner menyusun<br/>paket soal]
    D --> E[Validasi & kunci paket]
    E --> F[Publikasi event]
    F --> G[Review syarat Gratis<br/>& pantau pembayaran]
    G --> H[Monitoring ujian live]
    H --> I[Scoring otomatis]
    I --> J[Hitung ranking<br/>snapshot]
    J --> K[Publikasi H+1<br/>+ ekspor spreadsheet]
    K --> L[Generate sertifikat<br/>& piagam]
```

---

## 9. Product Scope

### 9.1 In Scope

| Area | Cakupan | Status |
|---|---|---|
| Website publik | Landing, informasi event, jenjang & mapel, jadwal, aturan, FAQ, kontak, verifikasi sertifikat | CONFIRMED / PROVISIONAL (konten) |
| Akun | Registrasi 6 data FC-02, verifikasi email, login, reset password, profil | CONFIRMED / RECOMMENDED |
| Pendaftaran event | Pilih event, buku panduan, pilih mapel, Gratis bersyarat, VIP berbayar | CONFIRMED (alur) / PROVISIONAL (nilai) |
| Pembayaran VIP | QRIS by Dana via adapter provider; verifikasi manual sebagai fallback | PROVISIONAL / TBD (DEC-06) |
| Ujian online | My Competition, persiapan, exam room, autosave, recovery, submit, auto-submit, log aktivitas | CONFIRMED |
| Penilaian & ranking | Scoring otomatis, ranking snapshot, tie-breaker, publikasi, ekspor | PROVISIONAL |
| Sertifikat | Partisipasi & piagam juara, unduh PDF, verifikasi publik | CONFIRMED / RECOMMENDED |
| Merchandise | Katalog, tawaran pasca-sertifikat, pengalihan ke Orderonline.id | CONFIRMED |
| Loyalty point | Leaderboard, live count, ledger poin, ekspor untuk pengumuman IG/WA | CONFIRMED (alur) / TBD (mekanisme) |
| Administrasi | Master data, event, soal, peserta, pembayaran, hasil, sertifikat, pengumuman, user staf, audit, pengaturan, laporan | CONFIRMED |
| Notifikasi | Email & in-app | RECOMMENDED |

### 9.2 Out of Scope (untuk rilis ini)

| Item | Alasan | Status |
|---|---|---|
| Banding/sanggahan nilai (F-050) | PDF D2: keputusan final tidak dapat diganggu gugat | Won't |
| Refund pembayaran | PDF B6: tidak ada refund (WV-14) | Won't |
| Koreksi nilai manual per peserta | PDF D1 (WV-26) | Won't |
| Bantuan teknis live (chat/telepon) saat ujian | PDF D5 (WV-30) | Won't |
| Babak penyisihan/semifinal/final & kualifikasi | WV-15 (1 babak) | Won't (model data tetap dapat dikembangkan) |
| Notifikasi WhatsApp otomatis (F-042) | Kanal belum diputuskan (DEC-17) | Won't (for now) |
| Pemrosesan checkout merchandise di dalam platform | Checkout dilakukan di Orderonline.id (FC-05) | Out of scope |
| Riwayat pesanan merchandise di platform | Bergantung pada API Orderonline.id (DEC-20) | Ditunda |
| Verifikasi sekolah | PDF B3 (WV-11) | Won't |
| Proctoring kamera/AI | Tidak ada di sumber client | Out of scope |
| Aplikasi mobile native | Tidak ada di sumber client; web responsif mencukupi | Out of scope |
| Voucher (F-018) | "(soon)" — mekanisme belum ditentukan (DEC-19) | Could (rilis lanjutan) |

---

## 10. Product Modules

| M ID | Modul | Fitur | Pengguna Utama | Catatan |
|---|---|---|---|---|
| M-01 | Public Website | F-001, F-002, F-003 | GUEST | Konten dikelola admin |
| M-02 | Authentication & Account | F-004–F-008, F-049 | Semua | MFA untuk staf |
| M-03 | Participant Profile & Dashboard | F-009, F-010 | PESERTA | Dashboard 3 cabang sesuai FC-03 |
| M-04 | Master Data (Jenjang & Mapel) | F-025 | SUPER_ADMIN, PANITIA | Tidak di-hardcode |
| M-05 | Competition (Event) Management | F-011, F-026 | PANITIA, PESERTA | Jadwal, buku panduan |
| M-06 | Registration (Gratis/VIP) | F-012–F-014 | PESERTA, PANITIA | Batas mapel configurable |
| M-07 | Payment | F-015–F-018 | PESERTA, PANITIA | Terpisah dari merchandise |
| M-08 | Question Bank & Exam Package | F-027, F-028 | EXAMINER | Paket nomor tetap 1–30 |
| M-09 | Examination Engine | F-019–F-024, F-045 | PESERTA, PANITIA | Prioritas reliability |
| M-10 | Scoring | F-029, F-033, F-051 | SYSTEM, SUPER_ADMIN | Deterministik, berversi |
| M-11 | Ranking & Result Publication | F-030–F-032 | PANITIA, PESERTA | Snapshot berversi |
| M-12 | Certificate | F-034–F-036 | PANITIA, PESERTA, GUEST | PDF + QR |
| M-13 | Announcement & Notification | F-040–F-042 | PANITIA, PESERTA | Email + in-app |
| M-14 | Merchandise | F-037, F-038 | PESERTA, PANITIA | Redirect ke Orderonline.id |
| M-15 | Loyalty Point | F-039 | PESERTA, PANITIA | Terpisah dari ranking nilai |
| M-16 | Administration | F-043, F-044, F-046–F-048 | Staf | RBAC, audit, laporan |

```mermaid
flowchart LR
    M01[M-01 Public] --> M02[M-02 Auth]
    M02 --> M03[M-03 Dashboard]
    M04[M-04 Master Data] --> M05[M-05 Event]
    M05 --> M06[M-06 Registration]
    M03 --> M06
    M06 --> M07[M-07 Payment]
    M04 --> M08[M-08 Question Bank]
    M05 --> M08
    M06 --> M09[M-09 Exam Engine]
    M07 --> M09
    M08 --> M09
    M09 --> M10[M-10 Scoring]
    M10 --> M11[M-11 Ranking]
    M11 --> M12[M-12 Certificate]
    M12 --> M14[M-14 Merchandise]
    M03 --> M14
    M03 --> M15[M-15 Loyalty]
    M13[M-13 Notification] -.-> M03
    M16[M-16 Admin] -.-> M04 & M05 & M08 & M11
```

---
## 11. Functional Feature Catalogue

Format setiap fitur: deskripsi, user benefit, user story, acceptance criteria (Given/When/Then), prioritas (MoSCoW sesuai baseline), dependencies, dan status. Kode AC ditulis `F-xxx-ACn` agar dapat dirujuk oleh test case.

### 11.1 M-01 Public Website

#### F-001 — Landing Page & Informasi Kompetisi

| Atribut | Isi |
|---|---|
| Deskripsi | Halaman utama aksarachampions.com berisi identitas Aksara Champion (branding client), ringkasan kompetisi, event yang sedang dibuka, keunggulan, CTA "Daftar" dan "Masuk" |
| User benefit | Pengunjung memahami kompetisi dan dapat langsung mendaftar |
| User story | Sebagai pengunjung, saya ingin melihat informasi kompetisi di halaman utama, agar saya dapat memutuskan untuk ikut mendaftar |
| Prioritas | Must |
| Status | CONFIRMED (FC-01) / PROVISIONAL (nama & domain: WV-01, WV-02, DEC-22) |
| BR / Modul | BR-001 / M-01 |
| Dependencies | API-COMP-01, API-NTF-03; aset branding dari client (WV-01, A2) |

**Acceptance Criteria**
- F-001-AC1: Given pengunjung membuka domain utama, When halaman dimuat, Then tampil logo client, nama "Aksara Champion", ringkasan kompetisi, dan tombol "Daftar" serta "Masuk".
- F-001-AC2: Given terdapat event berstatus terbit, When landing page dimuat, Then event tersebut tampil dengan nama, jadwal (dengan label zona waktu), dan status pendaftaran.
- F-001-AC3: Given tidak ada event terbit, When landing page dimuat, Then tampil pesan "Belum ada event yang dibuka" tanpa error.
- F-001-AC4: Given pengunjung sudah login, When membuka landing page, Then tombol "Masuk" diganti tautan "Dashboard".

#### F-002 — Informasi Jenjang & Mata Pelajaran Publik

| Atribut | Isi |
|---|---|
| Deskripsi | Halaman yang menampilkan jenjang dan mapel aktif dari master data (bukan hardcode) beserta durasi dan jumlah soal per mapel pada event berjalan |
| User benefit | Calon peserta mengetahui mapel yang dapat diikuti sesuai jenjangnya |
| User story | Sebagai calon peserta SMA, saya ingin melihat daftar mapel untuk jenjang SMA/SMK, agar saya dapat merencanakan mapel yang akan saya pilih |
| Prioritas | Must |
| Status | PROVISIONAL (WV-03, WV-04) |
| BR / Modul | BR-001, BR-004 / M-01 |
| Dependencies | F-025, API-SUBJ-01, API-SUBJ-02 |

**Acceptance Criteria**
- F-002-AC1: Given master data berisi 4 jenjang aktif, When pengunjung membuka halaman jenjang, Then keempat jenjang tampil sesuai urutan yang diatur admin.
- F-002-AC2: Given admin menonaktifkan suatu mapel, When halaman dimuat ulang, Then mapel tersebut tidak lagi tampil tanpa perubahan kode.
- F-002-AC3: Given jenjang Perguruan Tinggi dipilih, When daftar mapel tampil, Then Penalaran tampil dengan durasi yang dikonfigurasi (nilai kerja 90 menit, WV-17).

#### F-003 — Jadwal, Aturan, FAQ, dan Kontak

| Atribut | Isi |
|---|---|
| Deskripsi | Halaman jadwal event, aturan & tata tertib (termasuk tanpa refund, tanpa banding, tanpa bantuan teknis live), FAQ teknis ujian, dan kontak penyelenggara |
| User benefit | Peserta memahami aturan sebelum mendaftar dan dapat menyelesaikan kendala secara mandiri |
| User story | Sebagai peserta, saya ingin membaca aturan dan FAQ teknis ujian, agar saya siap mengikuti ujian tanpa membutuhkan bantuan teknis |
| Prioritas | Must |
| Status | PROVISIONAL (WV-14, WV-27, WV-30) |
| BR / Modul | BR-001, BR-031 / M-01 |
| Dependencies | F-040 (konten dikelola), DEC-11 (jadwal), DEC-07 (sanksi pelanggaran) |

**Acceptance Criteria**
- F-003-AC1: Given event memiliki jadwal per mapel, When halaman jadwal dibuka, Then setiap mapel tampil dengan tanggal, jam mulai/akhir, dan label zona waktu (WIB default, WV-33).
- F-003-AC2: Given halaman aturan dibuka, When konten tampil, Then memuat pernyataan tanpa refund, keputusan final tanpa banding, dan tidak tersedia bantuan teknis saat ujian.
- F-003-AC3: Given FAQ dibuka, When peserta mencari topik "koneksi terputus", Then tersedia jawaban langkah pemulihan sesi ujian.
- F-003-AC4: Given konten diubah admin, When disimpan, Then perubahan tercatat di audit log (F-047).

### 11.2 M-02 Authentication & Account

#### F-004 — Registrasi Akun

| Atribut | Isi |
|---|---|
| Deskripsi | Form registrasi dengan 6 data sesuai FC-02: email, nama lengkap, alamat lengkap, nomor WhatsApp, asal sekolah/kampus (teks bebas), password. Field tambahan jenjang & kelas mengikuti DEC-16 (RECOMMENDED) dan persetujuan data mengikuti F-049 |
| User benefit | Peserta memiliki akun untuk mendaftar event dan menyimpan riwayat |
| User story | Sebagai calon peserta, saya ingin membuat akun dengan data diri saya, agar saya dapat mendaftar olimpiade |
| Prioritas | Must |
| Status | CONFIRMED (FC-02) |
| BR / Modul | BR-002 / M-02 |
| Dependencies | API-AUTH-01, F-005, DEC-16, DEC-27 |

**Acceptance Criteria**
- F-004-AC1: Given form diisi lengkap dan valid, When peserta menekan "Daftar", Then akun dibuat dengan status "Belum terverifikasi" dan email verifikasi dikirim.
- F-004-AC2: Given email sudah terdaftar, When peserta mengirim form, Then sistem menolak dengan pesan umum yang tidak mengungkap keberadaan akun secara berlebihan, dan menawarkan "Lupa password".
- F-004-AC3: Given nomor WhatsApp diisi dengan format 08xx, +628xx, atau 628xx, When disimpan, Then nomor dinormalisasi ke format +62; format di luar itu ditolak dengan pesan jelas.
- F-004-AC4: Given password kurang dari 8 karakter atau termasuk daftar password umum, When dikirim, Then form ditolak dengan petunjuk.
- F-004-AC5: Given asal sekolah diisi, When disimpan, Then sistem tidak melakukan verifikasi sekolah (WV-11).

#### F-005 — Verifikasi Email

| Atribut | Isi |
|---|---|
| Deskripsi | Tautan verifikasi bertoken sekali pakai dengan masa berlaku terbatas; dapat dikirim ulang dengan pembatasan frekuensi |
| User benefit | Memastikan email valid untuk pengiriman notifikasi, reset password, dan sertifikat |
| User story | Sebagai peserta, saya ingin memverifikasi email saya, agar akun saya aktif dan saya dapat menerima informasi penting |
| Prioritas | Must |
| Status | RECOMMENDED |
| BR / Modul | BR-003 / M-02 |
| Dependencies | API-AUTH-02, API-AUTH-03, layanan email (EXT-MAIL) |

**Acceptance Criteria**
- F-005-AC1: Given token valid dan belum kedaluwarsa, When tautan dibuka, Then akun menjadi "Terverifikasi" dan token tidak dapat dipakai lagi.
- F-005-AC2: Given token kedaluwarsa, When tautan dibuka, Then tampil opsi "Kirim ulang verifikasi".
- F-005-AC3: Given peserta meminta kirim ulang berkali-kali, When melewati batas frekuensi, Then permintaan ditolak sementara dengan informasi waktu tunggu.
- F-005-AC4: Given akun belum terverifikasi, When peserta mencoba membuat pendaftaran event, Then sistem meminta verifikasi email terlebih dahulu.

#### F-006 — Login, Logout, dan Manajemen Sesi

| Atribut | Isi |
|---|---|
| Deskripsi | Login email + password, sesi server-side yang dapat dicabut, logout, pembatasan percobaan login, pengalihan berdasarkan peran |
| User benefit | Akses aman ke dashboard sesuai peran |
| User story | Sebagai peserta, saya ingin masuk dengan email dan password, agar saya dapat mengakses dashboard saya |
| Prioritas | Must |
| Status | CONFIRMED (FC-01) |
| BR / Modul | BR-003 / M-02 |
| Dependencies | API-AUTH-04, API-AUTH-05, API-AUTH-08, F-008 |

**Acceptance Criteria**
- F-006-AC1: Given kredensial benar, When login, Then peserta diarahkan ke Dashboard peserta dan staf ke Dashboard admin sesuai peran.
- F-006-AC2: Given kredensial salah, When login, Then tampil pesan generik "Email atau password salah".
- F-006-AC3: Given percobaan gagal melewati batas dalam periode tertentu, When login lagi, Then akun/IP dibatasi sementara dan percobaan tercatat.
- F-006-AC4: Given pengguna logout, When menekan tombol kembali di browser, Then halaman terproteksi tidak dapat diakses tanpa login ulang.

#### F-007 — Lupa & Reset Password

| Atribut | Isi |
|---|---|
| Deskripsi | Permintaan reset via email; tautan bertoken sekali pakai; setelah reset seluruh sesi lain dicabut |
| User benefit | Peserta dapat memulihkan akses tanpa menghubungi panitia |
| User story | Sebagai peserta yang lupa password, saya ingin mengatur ulang password melalui email, agar saya tetap dapat mengikuti ujian |
| Prioritas | Must |
| Status | RECOMMENDED |
| BR / Modul | BR-003 / M-02 |
| Dependencies | API-AUTH-06, API-AUTH-07, EXT-MAIL |

**Acceptance Criteria**
- F-007-AC1: Given email dimasukkan, When "Kirim tautan" ditekan, Then sistem selalu menampilkan pesan yang sama, baik email terdaftar maupun tidak.
- F-007-AC2: Given token valid, When password baru yang memenuhi kebijakan disimpan, Then password berubah, token hangus, dan seluruh sesi aktif lain dicabut.
- F-007-AC3: Given token sudah dipakai atau kedaluwarsa, When tautan dibuka, Then reset ditolak dan peserta diarahkan untuk meminta tautan baru.

#### F-008 — MFA untuk Akun Staf

| Atribut | Isi |
|---|---|
| Deskripsi | Multi-factor authentication berbasis TOTP untuk PANITIA, EXAMINER, dan SUPER_ADMIN |
| User benefit | Melindungi akses ke soal, data peserta, pembayaran, dan ranking |
| User story | Sebagai Super Admin, saya ingin seluruh staf memakai MFA, agar akun staf tidak mudah diambil alih |
| Prioritas | Should |
| Status | RECOMMENDED |
| BR / Modul | BR-024, BR-027 / M-02 |
| Dependencies | API-AUTH-09, API-AUTH-10, F-044 |

**Acceptance Criteria**
- F-008-AC1: Given staf login pertama kali dan MFA diwajibkan, When kredensial benar, Then staf diarahkan ke setup MFA sebelum mengakses admin.
- F-008-AC2: Given kode TOTP salah, When diverifikasi, Then akses ditolak dan percobaan dibatasi.
- F-008-AC3: Given Super Admin me-reset MFA staf, When disimpan, Then aksi tercatat di audit log.

#### F-049 — Persetujuan Data & Kebijakan Privasi

| Atribut | Isi |
|---|---|
| Deskripsi | Checkbox persetujuan syarat & ketentuan dan kebijakan privasi saat registrasi; untuk peserta jenjang SD/SMP ditambahkan pernyataan persetujuan orang tua/wali (mengacu UU No. 27/2022 tentang PDP) |
| User benefit | Peserta dan orang tua mengetahui penggunaan data; penyelenggara memiliki dasar pemrosesan data |
| User story | Sebagai orang tua peserta SD, saya ingin mengetahui dan menyetujui penggunaan data anak saya, agar data anak saya diproses secara sah |
| Prioritas | Should |
| Status | RECOMMENDED (DEC-27) |
| BR / Modul | BR-030 / M-02 |
| Dependencies | F-004, DEC-16 (jenjang), DEC-27, review legal client |

**Acceptance Criteria**
- F-049-AC1: Given checkbox persetujuan belum dicentang, When registrasi dikirim, Then form ditolak.
- F-049-AC2: Given jenjang SD/SMP dipilih, When form ditampilkan, Then muncul pernyataan persetujuan orang tua/wali yang wajib dicentang.
- F-049-AC3: Given persetujuan diberikan, When akun dibuat, Then versi dokumen kebijakan dan waktu persetujuan tersimpan.

### 11.3 M-03 Participant Profile & Dashboard

#### F-009 — Profil Peserta

| Atribut | Isi |
|---|---|
| Deskripsi | Lihat dan ubah data profil (nama, alamat, WhatsApp, sekolah/kampus, jenjang & kelas/semester bila DEC-16 disetujui). Email tidak dapat diubah sendiri (RECOMMENDED). Data yang dipakai di sertifikat dikunci setelah sertifikat terbit |
| User benefit | Data peserta akurat untuk sertifikat dan komunikasi |
| User story | Sebagai peserta, saya ingin memperbarui data profil saya, agar nama di sertifikat dan kontak saya benar |
| Prioritas | Must |
| Status | PROVISIONAL (field jenjang: DEC-16) |
| BR / Modul | BR-002, BR-006 / M-03 |
| Dependencies | API-PART-01, API-PART-02, API-PART-03 |

**Acceptance Criteria**
- F-009-AC1: Given peserta membuka profil, When halaman dimuat, Then seluruh data registrasi tampil sesuai yang tersimpan.
- F-009-AC2: Given peserta mengubah nama setelah sertifikat terbit, When disimpan, Then sistem menolak perubahan nama dan menampilkan alasannya.
- F-009-AC3: Given peserta mengubah nomor WhatsApp dengan format tidak valid, When disimpan, Then perubahan ditolak dengan pesan validasi.
- F-009-AC4: Given peserta memiliki pendaftaran aktif, When mengubah jenjang default profil, Then jenjang pada pendaftaran aktif tidak berubah (snapshot).

#### F-010 — Dashboard Peserta

| Atribut | Isi |
|---|---|
| Deskripsi | Halaman setelah login dengan tiga cabang utama sesuai FC-03: Pilih Event, Menu Merchandise, Leaderboard Poin Loyalti; ditambah ringkasan pendaftaran aktif, jadwal ujian terdekat, status pembayaran, pengumuman, dan notifikasi |
| User benefit | Peserta melihat langkah berikutnya dalam satu layar |
| User story | Sebagai peserta, saya ingin melihat status pendaftaran dan jadwal ujian saya di dashboard, agar saya tahu apa yang harus saya lakukan selanjutnya |
| Prioritas | Must |
| Status | CONFIRMED (FC-03) |
| BR / Modul | BR-011, BR-021, BR-023 / M-03 |
| Dependencies | API-PART-04, F-011, F-019, F-037, F-039, F-041 |

**Acceptance Criteria**
- F-010-AC1: Given peserta login, When dashboard dimuat, Then tampil tiga menu utama: Pilih Event, Merchandise, Leaderboard Poin Loyalti.
- F-010-AC2: Given peserta memiliki pendaftaran VIP berstatus PENDING, When dashboard dimuat, Then tampil kartu "Selesaikan pembayaran" dengan tautan ke halaman pembayaran.
- F-010-AC3: Given ujian terdekat dimulai dalam 24 jam, When dashboard dimuat, Then tampil kartu pengingat dengan waktu mulai dan tautan ke My Competition.
- F-010-AC4: Given peserta belum memiliki pendaftaran, When dashboard dimuat, Then tampil empty state dengan CTA "Pilih Event".

### 11.4 M-05 Competition (Event) Management

#### F-011 — Pilih Event & Baca Buku Panduan

| Atribut | Isi |
|---|---|
| Deskripsi | Peserta melihat daftar event terbuka, membuka detail event, dan membaca/mengunduh Buku Panduan Event (PDF yang diunggah panitia) sebelum memilih mapel (FC-04) |
| User benefit | Peserta memahami aturan event sebelum mendaftar |
| User story | Sebagai peserta, saya ingin membaca buku panduan event sebelum memilih mapel, agar saya memahami jadwal dan aturan yang berlaku |
| Prioritas | Must |
| Status | CONFIRMED (FC-04) |
| BR / Modul | BR-005 / M-05 |
| Dependencies | API-COMP-01, API-COMP-02, API-COMP-03, F-026 |

**Acceptance Criteria**
- F-011-AC1: Given event berstatus terbit dan pendaftaran dibuka, When peserta membuka "Pilih Event", Then event tampil dengan tombol "Lihat detail".
- F-011-AC2: Given buku panduan tersedia, When peserta membuka detail event, Then panduan dapat dibaca/diunduh, dan langkah "Pilih Mata Pelajaran" baru aktif setelah peserta mencentang "Saya telah membaca buku panduan".
- F-011-AC3: Given pendaftaran event sudah ditutup, When peserta membuka event, Then tombol daftar nonaktif dengan keterangan "Pendaftaran ditutup".
- F-011-AC4: Given buku panduan belum diunggah, When panitia mencoba menerbitkan event, Then sistem memberi peringatan (aturan blokir: TBD, RECOMMENDED blokir).

#### F-026 — Manajemen Event

| Atribut | Isi |
|---|---|
| Deskripsi | Panitia membuat dan mengelola event: nama, slug, deskripsi, periode pendaftaran, jadwal per mapel (jendela mulai/akhir), durasi, jumlah soal, harga VIP, batas mapel Gratis/VIP, buku panduan, mode review syarat Gratis (otomatis/manual), status (draft, terbit, berlangsung, selesai, diarsipkan) |
| User benefit | Event bulanan (WV-24) dapat dibuat lewat konfigurasi |
| User story | Sebagai panitia, saya ingin membuat event dan mengatur jadwal serta mapelnya, agar event dapat dibuka untuk pendaftaran tanpa bantuan developer |
| Prioritas | Must |
| Status | PROVISIONAL (WV-08, WV-10, WV-15–WV-17, WV-24; DEC-11) |
| BR / Modul | BR-005 / M-05 |
| Dependencies | F-025, API-COMP-04 s.d. API-COMP-08, DEC-11, DEC-18 |

**Acceptance Criteria**
- F-026-AC1: Given panitia membuat event baru, When mapel ditambahkan, Then hanya mapel dari jenjang terkait (master data) yang dapat dipilih, dengan nilai default durasi 120 menit (Penalaran 90 menit) dan 30 soal yang dapat diubah.
- F-026-AC2: Given suatu mapel belum memiliki paket soal yang terkunci, When panitia menerbitkan event, Then sistem menampilkan daftar kekurangan; jadwal ujian mapel tersebut tidak dapat dimulai sampai paket terkunci.
- F-026-AC3: Given event sudah memiliki pendaftar, When panitia mengubah harga VIP, Then harga baru hanya berlaku untuk tagihan baru dan perubahan tercatat di audit log.
- F-026-AC4: Given jendela ujian suatu mapel sudah dimulai, When panitia mencoba mengubah durasi atau paket soal, Then perubahan ditolak.
- F-026-AC5: Given dua mapel dijadwalkan pada jendela yang tumpang tindih, When disimpan, Then sistem menampilkan peringatan bentrok jadwal (aturan blokir bergantung DEC-11).

### 11.5 M-06 Registration (Gratis/VIP)

#### F-012 — Pilih Mata Pelajaran

| Atribut | Isi |
|---|---|
| Deskripsi | Peserta memilih jenjang (snapshot dari profil, dapat dikonfirmasi) lalu memilih mapel yang tersedia untuk jenjang tersebut pada event; batas maksimum mengikuti konfigurasi event (nilai kerja 5 untuk Gratis maupun VIP, WV-10). Pemilihan mapel dilakukan sebelum memilih jenis pendaftaran (FC-04) |
| User benefit | Peserta mengikuti mapel sesuai minat dan jenjang |
| User story | Sebagai peserta SMP, saya ingin memilih hingga 5 mata pelajaran, agar saya dapat berkompetisi di bidang yang saya kuasai |
| Prioritas | Must |
| Status | CONFIRMED (alur FC-04) / PROVISIONAL (batas, WV-10) |
| BR / Modul | BR-006 / M-06 |
| Dependencies | F-011, API-REG-01, API-REG-04, DEC-16, DEC-30, DEC-11 |

**Acceptance Criteria**
- F-012-AC1: Given peserta jenjang SMA/SMK, When membuka pemilihan mapel, Then hanya 10 mapel SMA/SMK aktif pada event yang tampil.
- F-012-AC2: Given batas mapel 5, When peserta mencoba memilih mapel ke-6, Then pilihan ditolak dengan pesan "Maksimal 5 mata pelajaran".
- F-012-AC3: Given peserta sudah memiliki pendaftaran pada event yang sama, When mencoba membuat pendaftaran kedua, Then sistem mengarahkan ke pendaftaran yang sudah ada.
- F-012-AC4: Given pilihan mapel sudah terkunci (DEC-30; nilai kerja: saat pendaftaran disetujui/PAID), When peserta mencoba mengubah, Then perubahan ditolak.
- F-012-AC5: Given dua mapel yang dipilih memiliki jadwal bentrok, When pemilihan disimpan, Then sistem menampilkan peringatan (perilaku final bergantung DEC-11).

#### F-013 — Pilih Jenis Pendaftaran

| Atribut | Isi |
|---|---|
| Deskripsi | Peserta memilih Gratis (melengkapi syarat) atau VIP (membayar). Halaman menampilkan perbandingan Gratis vs VIP; isi benefit VIP menunggu DEC-10 |
| User benefit | Peserta memilih skema yang sesuai |
| User story | Sebagai peserta, saya ingin membandingkan pendaftaran Gratis dan VIP, agar saya dapat memilih yang paling sesuai |
| Prioritas | Must |
| Status | CONFIRMED (FC-04) / TBD (benefit VIP, DEC-10; upgrade, DEC-29) |
| BR / Modul | BR-007, BR-008 / M-06 |
| Dependencies | F-012, F-014, F-015, DEC-02, DEC-09, DEC-10 |

**Acceptance Criteria**
- F-013-AC1: Given mapel telah dipilih, When peserta lanjut, Then tampil dua opsi: Gratis (dengan daftar syarat) dan VIP (dengan harga dari konfigurasi event, nilai kerja Rp30.000).
- F-013-AC2: Given peserta memilih Gratis, When melanjutkan, Then diarahkan ke halaman Lengkapi Syarat (F-014).
- F-013-AC3: Given peserta memilih VIP, When melanjutkan, Then diarahkan ke halaman pembayaran (F-015) dengan ringkasan mapel dan nominal.
- F-013-AC4: Given halaman perbandingan tampil, When dibaca, Then terdapat pernyataan "Pembayaran tidak dapat dikembalikan" (WV-14).

#### F-014 — Lengkapi Syarat Gratis & Review Panitia

| Atribut | Isi |
|---|---|
| Deskripsi | Syarat Gratis dikonfigurasi per event dengan tipe generik (checkbox pernyataan, unggah bukti, tautan, teks). Peserta mengirim bukti; panitia menyetujui/menolak (atau otomatis disetujui jika mode event "otomatis"). Isi syarat menunggu DEC-09 |
| User benefit | Peserta dapat ikut tanpa biaya dengan memenuhi syarat |
| User story | Sebagai peserta, saya ingin mengunggah bukti syarat pendaftaran Gratis, agar saya dapat masuk My Competition tanpa membayar |
| Prioritas | Must |
| Status | PROVISIONAL (mekanisme) / TBD (isi syarat, DEC-09) |
| BR / Modul | BR-007 / M-06 |
| Dependencies | API-REG-05, API-REG-06, API-REG-08, API-REG-09, API-PART-05, DEC-09 |

**Acceptance Criteria**
- F-014-AC1: Given event memiliki 3 syarat wajib, When peserta mengirim pendaftaran dengan 1 syarat kosong, Then pengiriman ditolak dan syarat yang kurang ditandai.
- F-014-AC2: Given seluruh syarat dikirim dan mode review manual, When dikirim, Then status menjadi "Menunggu review" dan peserta menerima notifikasi.
- F-014-AC3: Given panitia menolak dengan alasan, When disimpan, Then peserta menerima notifikasi berisi alasan dan dapat mengirim ulang bukti selama periode pendaftaran masih dibuka.
- F-014-AC4: Given panitia menyetujui, When disimpan, Then pendaftaran aktif, mapel terdaftar muncul di My Competition, dan aksi tercatat di audit log.
- F-014-AC5: Given file unggahan bukan tipe yang diizinkan atau melebihi batas ukuran, When diunggah, Then unggahan ditolak.

### 11.6 M-07 Payment

#### F-015 — Pembayaran VIP via QRIS

| Atribut | Isi |
|---|---|
| Deskripsi | Pembuatan tagihan VIP dengan QRIS (QRIS by Dana, WV-12). Mekanisme teknis (QRIS dinamis + webhook atau QRIS statis + verifikasi manual) menunggu DEC-06; produk menyediakan adapter provider. Status: PENDING, PROCESSING, PAID, FAILED, EXPIRED, CANCELLED. Status PAID hanya dari verifikasi server atau verifikasi manual staf |
| User benefit | Peserta membayar dengan e-wallet/m-banking apa pun yang mendukung QRIS |
| User story | Sebagai peserta VIP, saya ingin membayar biaya pendaftaran dengan QRIS, agar pendaftaran saya segera aktif |
| Prioritas | Must |
| Status | PROVISIONAL (WV-08, WV-12) / TBD (mekanisme, DEC-06) |
| BR / Modul | BR-009 / M-07 |
| Dependencies | API-PAY-01, API-PAY-02, API-PAY-03, F-017, DEC-02, DEC-06 |

**Acceptance Criteria**
- F-015-AC1: Given pendaftaran VIP dibuat, When peserta menekan "Bayar", Then tagihan dibuat dengan nomor referensi unik, nominal sesuai konfigurasi event, QRIS, dan batas waktu pembayaran; permintaan berulang mengembalikan tagihan aktif yang sama (idempotent).
- F-015-AC2: Given peserta kembali dari aplikasi pembayaran (redirect), When halaman status dimuat, Then status tidak berubah menjadi PAID hanya karena redirect; status diperbarui dari verifikasi server.
- F-015-AC3: Given webhook PAID yang valid (signature terverifikasi dan nominal sesuai), When diterima, Then pembayaran menjadi PAID, pendaftaran aktif, notifikasi dikirim; webhook duplikat tidak memproses ulang.
- F-015-AC4: Given batas waktu terlewati tanpa pembayaran, When job expiry berjalan, Then status menjadi EXPIRED dan peserta dapat membuat tagihan baru.
- F-015-AC5: Given webhook dengan signature tidak valid atau nominal berbeda, When diterima, Then ditolak, dicatat, dan status tidak berubah.

#### F-016 — Status, Invoice, dan Riwayat Pembayaran

| Atribut | Isi |
|---|---|
| Deskripsi | Halaman status pembayaran real-time (polling), riwayat transaksi, dan invoice PDF setelah PAID |
| User benefit | Peserta memiliki bukti pembayaran resmi |
| User story | Sebagai peserta, saya ingin mengunduh invoice pembayaran, agar saya memiliki bukti pembayaran |
| Prioritas | Should |
| Status | RECOMMENDED |
| BR / Modul | BR-009 / M-07 |
| Dependencies | API-PAY-02, API-PAY-07 |

**Acceptance Criteria**
- F-016-AC1: Given pembayaran PAID, When peserta membuka riwayat, Then tombol "Unduh invoice" tersedia dengan nomor invoice, tanggal, nominal, dan nama event.
- F-016-AC2: Given pembayaran belum PAID, When peserta membuka riwayat, Then invoice tidak tersedia dan status ditampilkan dengan label yang jelas.
- F-016-AC3: Given peserta lain mencoba mengakses invoice milik peserta lain, When URL dibuka, Then akses ditolak.

#### F-017 — Verifikasi Pembayaran Manual (Fallback)

| Atribut | Isi |
|---|---|
| Deskripsi | Staf berizin memverifikasi pembayaran secara manual (mis. bila QRIS statis atau webhook gagal) dengan mencocokkan mutasi provider; wajib mengisi referensi transaksi provider dan catatan; tercatat di audit log |
| User benefit | Pembayaran yang sah tetap dapat diaktifkan walau integrasi otomatis bermasalah |
| User story | Sebagai panitia, saya ingin memverifikasi pembayaran secara manual berdasarkan laporan transaksi provider, agar peserta yang sudah membayar tidak kehilangan haknya |
| Prioritas | Must |
| Status | RECOMMENDED |
| BR / Modul | BR-009 / M-07 |
| Dependencies | API-PAY-04, API-PAY-05, API-PAY-06, F-047, DEC-06, DEC-32 |

**Acceptance Criteria**
- F-017-AC1: Given pembayaran PENDING, When staf memverifikasi manual dengan referensi provider dan catatan, Then status menjadi PAID dengan metode verifikasi "MANUAL" dan audit log mencatat staf, waktu, serta referensi.
- F-017-AC2: Given referensi provider yang sama sudah dipakai untuk pembayaran lain, When staf memverifikasi, Then sistem menolak (mencegah satu transaksi dipakai ganda).
- F-017-AC3: Given staf tanpa izin verifikasi (mis. EXAMINER), When mencoba verifikasi, Then akses ditolak.
- F-017-AC4: Given screenshot bukti bayar dikirim peserta, When diperiksa, Then screenshot hanya menjadi petunjuk; status tidak berubah tanpa pencocokan dengan data provider.

#### F-018 — Kode Voucher

| Atribut | Isi |
|---|---|
| Deskripsi | Kode voucher potongan harga VIP. PDF B5 menyebut "(soon)"; jenis potongan, kuota, dan masa berlaku belum ditentukan |
| User benefit | Peserta mendapat potongan harga; penyelenggara dapat menjalankan promosi |
| User story | Sebagai peserta, saya ingin memasukkan kode voucher, agar biaya VIP saya berkurang |
| Prioritas | Could |
| Status | TBD (DEC-19) |
| BR / Modul | BR-010 / M-07 |
| Dependencies | F-015, DEC-19; tabel voucher ditunda (Baseline §8.2) |

**Acceptance Criteria (draft, menunggu DEC-19)**
- F-018-AC1: Given voucher valid dan kuota tersedia, When diterapkan, Then nominal tagihan berkurang sesuai aturan voucher.
- F-018-AC2: Given voucher kedaluwarsa atau kuota habis, When diterapkan, Then ditolak dengan pesan jelas.

### 11.7 M-09 Examination Engine

#### F-019 — My Competition

| Atribut | Isi |
|---|---|
| Deskripsi | Daftar event dan mapel terdaftar peserta, dengan status per mapel: Belum dibuka, Dapat dimulai, Sedang dikerjakan (lanjutkan), Selesai, Terlewat, Hasil tersedia. Menampilkan jadwal dengan zona waktu dan hitung mundur |
| User benefit | Peserta mengetahui kapan dan mapel apa yang harus dikerjakan |
| User story | Sebagai peserta, saya ingin melihat semua mapel yang saya ikuti beserta jadwalnya, agar saya tidak melewatkan ujian |
| Prioritas | Must |
| Status | CONFIRMED (FC-04, FC-07) |
| BR / Modul | BR-011 / M-09 |
| Dependencies | API-EXAM-01, API-EXAM-02, F-014, F-015 |

**Acceptance Criteria**
- F-019-AC1: Given pendaftaran aktif (Gratis disetujui atau VIP PAID), When My Competition dibuka, Then seluruh mapel terdaftar tampil dengan status dan jadwal.
- F-019-AC2: Given pendaftaran VIP belum PAID atau Gratis belum disetujui, When My Competition dibuka, Then mapel tampil dengan status "Menunggu aktivasi" dan tombol mulai nonaktif.
- F-019-AC3: Given jendela ujian sedang berlangsung, When peserta membuka My Competition, Then tombol "Mulai" atau "Lanjutkan" aktif sesuai keadaan sesi.
- F-019-AC4: Given jendela ujian sudah berakhir dan peserta tidak memulai, When halaman dibuka, Then status "Terlewat" tampil.

#### F-020 — Persiapan Ujian

| Atribut | Isi |
|---|---|
| Deskripsi | Halaman sebelum exam room: aturan ujian (durasi, jumlah soal, penilaian, tie-breaker waktu, pencatatan aktivitas tab), cek perangkat sederhana (browser didukung, koneksi, sinkron waktu server), dan konfirmasi "Saya siap" |
| User benefit | Mengurangi masalah teknis saat ujian karena tidak ada bantuan teknis live (WV-30) |
| User story | Sebagai peserta, saya ingin memeriksa kesiapan perangkat sebelum ujian, agar ujian saya tidak terganggu masalah teknis |
| Prioritas | Must |
| Status | RECOMMENDED |
| BR / Modul | BR-013, BR-031 / M-09 |
| Dependencies | API-EXAM-02, API-EXAM-08, DEC-07 |

**Acceptance Criteria**
- F-020-AC1: Given peserta membuka persiapan, When halaman dimuat, Then tampil durasi, jumlah soal, aturan penilaian, tie-breaker, dan pemberitahuan bahwa aktivitas pindah tab dicatat.
- F-020-AC2: Given browser tidak didukung atau penyimpanan lokal tidak tersedia, When cek perangkat dijalankan, Then tampil peringatan beserta saran browser yang didukung.
- F-020-AC3: Given koneksi gagal mencapai server, When cek dijalankan, Then tombol "Mulai" tetap nonaktif sampai koneksi berhasil.
- F-020-AC4: Given peserta belum mencentang "Saya telah membaca aturan", When menekan "Mulai", Then tombol tidak aktif.

#### F-021 — Exam Room

| Atribut | Isi |
|---|---|
| Deskripsi | Ruang ujian satu soal per layar dengan navigasi nomor 1–30, penanda "ragu-ragu" (lokal), status tersimpan per soal, hitung mundur yang disinkronkan ke server, dukungan gambar dan notasi matematika (DEC-14). Paket soal dimuat sekali di awal tanpa kunci jawaban |
| User benefit | Peserta dapat fokus mengerjakan soal di perangkat apa pun |
| User story | Sebagai peserta, saya ingin berpindah antar-soal dengan mudah dan melihat sisa waktu, agar saya dapat mengatur waktu pengerjaan |
| Prioritas | Must |
| Status | CONFIRMED (FC-07) / PROVISIONAL (30 soal, durasi) |
| BR / Modul | BR-013 / M-09 |
| Dependencies | API-EXAM-03, API-EXAM-04, API-EXAM-05, API-EXAM-08, F-028, DEC-14, DEC-24 |

**Acceptance Criteria**
- F-021-AC1: Given peserta menekan "Mulai", When sesi dibuat, Then waktu mulai dan deadline ditetapkan server, dan hitung mundur menampilkan sisa waktu dari server.
- F-021-AC2: Given paket soal dimuat, When diperiksa melalui alat pengembang browser, Then tidak ada informasi kunci jawaban di respons.
- F-021-AC3: Given peserta di smartphone layar 360 px, When exam room tampil, Then soal, opsi, dan navigasi dapat digunakan tanpa scroll horizontal.
- F-021-AC4: Given jam perangkat peserta diubah, When hitung mundur berjalan, Then sisa waktu tetap mengikuti waktu server.
- F-021-AC5: Given nomor soal 1–30, When panel navigasi dibuka, Then setiap nomor menunjukkan status: belum dijawab, terjawab-tersimpan, terjawab-menunggu sinkron, ragu-ragu.

#### F-022 — Autosave & Recovery Sesi

| Atribut | Isi |
|---|---|
| Deskripsi | Setiap perubahan jawaban disimpan otomatis ke server (idempotent dengan nomor urut klien). Saat offline, jawaban masuk antrean lokal dan disinkronkan saat koneksi pulih. Setelah refresh, tutup browser, atau ganti perangkat (sesuai DEC-24), sesi dilanjutkan dengan jawaban dan sisa waktu dari server. Waktu tidak berhenti saat offline |
| User benefit | Jawaban tidak hilang tanpa bantuan teknis |
| User story | Sebagai peserta dengan koneksi tidak stabil, saya ingin jawaban saya tersimpan otomatis, agar saya tidak kehilangan jawaban saat koneksi terputus |
| Prioritas | Must |
| Status | CONFIRMED |
| BR / Modul | BR-013, BR-031 / M-09 |
| Dependencies | API-ANS-01, API-ANS-02, API-EXAM-04, DEC-24, DEC-33 |

**Acceptance Criteria**
- F-022-AC1: Given peserta memilih jawaban, When server menerima, Then indikator soal berubah menjadi "Tersimpan" dalam ≤ 2 detik pada koneksi normal (target perlu disepakati).
- F-022-AC2: Given koneksi terputus, When peserta menjawab 5 soal, Then jawaban masuk antrean lokal, indikator "Offline — jawaban akan disinkronkan" tampil, dan saat koneksi pulih kelima jawaban tersinkron.
- F-022-AC3: Given peserta me-refresh halaman, When exam room dimuat ulang, Then semua jawaban tersimpan dan sisa waktu yang benar dipulihkan dari server.
- F-022-AC4: Given dua permintaan untuk soal yang sama tiba tidak berurutan, When diproses, Then server menyimpan jawaban dengan nomor urut klien terbesar.
- F-022-AC5: Given jawaban dikirim setelah deadline melewati grace period (DEC-33), When diterima, Then server menolak jawaban tersebut.

#### F-023 — Submit Manual & Auto-Submit

| Atribut | Isi |
|---|---|
| Deskripsi | Peserta dapat mengumpulkan lebih awal dengan konfirmasi (menampilkan jumlah soal belum dijawab dan yang belum tersinkron). Saat deadline, worker mengumpulkan sesi otomatis. Waktu submit = waktu server dan menjadi dasar tie-breaker |
| User benefit | Pengerjaan cepat tercatat untuk tie-breaker; peserta yang terputus tetap memiliki hasil |
| User story | Sebagai peserta, saya ingin mengumpulkan jawaban setelah selesai, agar waktu penyelesaian saya tercatat |
| Prioritas | Must |
| Status | CONFIRMED |
| BR / Modul | BR-013 / M-09 |
| Dependencies | API-EXAM-06, F-022, F-029 |

**Acceptance Criteria**
- F-023-AC1: Given masih ada jawaban di antrean lokal, When peserta menekan "Kumpulkan", Then sistem menyinkronkan antrean terlebih dahulu sebelum submit final.
- F-023-AC2: Given peserta mengonfirmasi submit, When server memproses, Then status sesi "Submitted (MANUAL)", waktu submit server tersimpan, dan permintaan submit berulang tidak mengubah waktu tersebut.
- F-023-AC3: Given deadline lewat tanpa submit, When worker berjalan, Then sesi berstatus "Submitted (AUTO)" dengan jawaban terakhir yang diterima server sebelum deadline + grace period.
- F-023-AC4: Given sesi sudah submitted, When peserta membuka exam room, Then soal tidak dapat diubah dan peserta diarahkan ke halaman "Ujian selesai".

#### F-024 — Log Aktivitas & Deteksi Pindah Tab

| Atribut | Isi |
|---|---|
| Deskripsi | Mencatat event browser: tab tersembunyi/terlihat, kehilangan fokus, keluar fullscreen, reconnect, refresh. Peringatan ditampilkan kepada peserta. Log dikirim batch dan dapat dilihat panitia. Deteksi tidak dapat mencegah kecurangan sepenuhnya (mis. perangkat kedua) dan hanya berfungsi sebagai bukti pendukung. Sanksi mengikuti DEC-07 |
| User benefit | Meningkatkan keadilan kompetisi; panitia memiliki data untuk evaluasi |
| User story | Sebagai panitia, saya ingin melihat log aktivitas pindah tab per peserta, agar saya memiliki bahan evaluasi integritas ujian |
| Prioritas | Must |
| Status | PROVISIONAL (deteksi) / TBD (sanksi, DEC-07) |
| BR / Modul | BR-014 / M-09 |
| Dependencies | API-EXAM-07, API-ADM-09, DEC-07 |

**Acceptance Criteria**
- F-024-AC1: Given peserta berpindah tab selama ujian, When kembali, Then peringatan tampil dan event tercatat dengan waktu server.
- F-024-AC2: Given koneksi terputus, When log tidak dapat dikirim, Then log disimpan lokal dan dikirim batch saat koneksi pulih tanpa mengganggu autosave jawaban.
- F-024-AC3: Given panitia membuka detail sesi, When log ditampilkan, Then tampil kronologi event beserta jumlah per jenis event.
- F-024-AC4: Given DEC-07 belum diputuskan, When jumlah pindah tab tinggi, Then sistem tidak menjatuhkan sanksi otomatis.

#### F-045 — Monitoring Ujian Live & Perpanjangan Waktu

| Atribut | Isi |
|---|---|
| Deskripsi | Panitia melihat statistik live per mapel: jumlah sesi aktif, submitted, belum mulai, rasio error autosave, peserta dengan banyak event pindah tab. Super Admin dapat memberi perpanjangan waktu (individual atau massal) untuk gangguan sistemik dengan alasan wajib (DEC-34) |
| User benefit | Panitia dapat merespons gangguan sistem meski tidak ada bantuan teknis live untuk peserta |
| User story | Sebagai panitia, saya ingin memantau jalannya ujian secara live, agar saya dapat segera mengetahui gangguan |
| Prioritas | Should |
| Status | RECOMMENDED (DEC-34) |
| BR / Modul | BR-013, BR-031 / M-09 |
| Dependencies | API-ADM-08, API-ADM-09, F-047 |

**Acceptance Criteria**
- F-045-AC1: Given ujian berlangsung, When panitia membuka monitoring, Then statistik diperbarui berkala (mis. setiap 15–30 detik) tanpa membebani database utama.
- F-045-AC2: Given Super Admin memberi perpanjangan 10 menit dengan alasan, When disimpan, Then deadline sesi terkait bertambah, peserta melihat sisa waktu baru, dan aksi tercatat di audit log.
- F-045-AC3: Given PANITIA (bukan Super Admin) mencoba memberi perpanjangan, When disimpan, Then akses ditolak.

### 11.8 M-04 Master Data

#### F-025 — Master Jenjang & Mata Pelajaran

| Atribut | Isi |
|---|---|
| Deskripsi | CRUD jenjang dan mapel per jenjang (satu baris per pasangan jenjang–mapel), urutan tampil, status aktif/nonaktif. Data awal mengikuti WV-03 dan WV-04. Mapel yang sudah dipakai event tidak dapat dihapus, hanya dinonaktifkan |
| User benefit | Panitia dapat menambah atau mengubah mapel tanpa developer |
| User story | Sebagai Super Admin, saya ingin mengelola daftar jenjang dan mapel, agar perubahan kurikulum kompetisi tidak memerlukan perubahan kode |
| Prioritas | Must |
| Status | CONFIRMED (dinamis) / PROVISIONAL (isi) |
| BR / Modul | BR-004 / M-04 |
| Dependencies | API-SUBJ-01 s.d. API-SUBJ-05 |

**Acceptance Criteria**
- F-025-AC1: Given data awal dimuat, When admin membuka master data, Then SD dan SMP masing-masing memiliki 6 mapel, SMA/SMK 10 mapel, dan Perguruan Tinggi 11 mapel.
- F-025-AC2: Given mapel telah dipakai pada event, When admin mencoba menghapus, Then sistem hanya mengizinkan penonaktifan.
- F-025-AC3: Given admin menambah mapel dengan nama yang sudah ada pada jenjang yang sama, When disimpan, Then ditolak sebagai duplikat.

### 11.9 M-08 Question Bank & Exam Package

#### F-027 — Bank Soal & Impor Soal

| Atribut | Isi |
|---|---|
| Deskripsi | Examiner membuat, mengubah, dan meninjau soal per mapel-jenjang dengan tingkat kesulitan (Easy, Medium, Hard, Very Hard), opsi jawaban, satu kunci benar, pembahasan opsional, gambar, dan notasi matematika. Impor massal dari template spreadsheet (format final DEC-14). Soal yang sudah dipakai di paket terkunci tidak dapat diubah langsung; perubahan membuat versi baru |
| User benefit | Penyusunan soal terstruktur dan dapat dipakai ulang |
| User story | Sebagai examiner, saya ingin mengimpor soal dari spreadsheet, agar penyusunan ratusan soal lebih cepat |
| Prioritas | Must |
| Status | PROVISIONAL / TBD (tipe & format soal, DEC-14) |
| BR / Modul | BR-012 / M-08 |
| Dependencies | API-QST-01 s.d. API-QST-04, API-PART-05, DEC-14 |

**Acceptance Criteria**
- F-027-AC1: Given soal pilihan ganda tanpa kunci atau dengan lebih dari satu kunci, When disimpan, Then ditolak (asumsi satu jawaban benar, DEC-14).
- F-027-AC2: Given file impor berisi 100 baris dengan 3 baris tidak valid, When diproses, Then 97 soal tersimpan sebagai draft dan laporan kesalahan per baris tersedia.
- F-027-AC3: Given soal sudah dipakai di paket terkunci, When examiner mengubahnya, Then sistem membuat versi baru dan paket terkunci tetap memakai versi lama.
- F-027-AC4: Given EXAMINER untuk mapel tertentu, When membuka bank soal, Then hanya soal mapel yang ditugaskan kepadanya yang tampil (penugasan per mapel: RECOMMENDED).

#### F-028 — Paket Soal 30 Nomor & Validasi Komposisi

| Atribut | Isi |
|---|---|
| Deskripsi | Penyusunan paket per event-mapel dengan nomor tetap sesuai WV-18: No. 1–8 Easy, 9–16 Medium, 17–24 Hard, 25–30 Very Hard. Validasi memastikan jumlah soal, tingkat kesulitan per rentang nomor, dan total poin sesuai aturan scoring event (nilai kerja 102, CONFLICT DEC-04). Paket dikunci sebelum jadwal dimulai |
| User benefit | Mencegah kesalahan komposisi yang memengaruhi nilai dan ranking |
| User story | Sebagai examiner, saya ingin sistem memvalidasi komposisi paket soal, agar paket yang dipakai sesuai aturan penilaian |
| Prioritas | Must |
| Status | PROVISIONAL (WV-16, WV-18) / CONFLICT (nilai maksimum, DEC-04) |
| BR / Modul | BR-012, BR-015 / M-08 |
| Dependencies | API-QST-05, API-QST-06, API-QST-07, F-027, DEC-03, DEC-04 |

**Acceptance Criteria**
- F-028-AC1: Given paket berisi soal Medium pada nomor 5, When divalidasi, Then validasi gagal dengan pesan "Nomor 5 harus tingkat Easy".
- F-028-AC2: Given paket berisi 29 soal, When divalidasi, Then gagal dengan pesan jumlah soal kurang.
- F-028-AC3: Given paket valid, When divalidasi, Then sistem menampilkan total poin maksimum hasil hitung (102 untuk aturan WV-18) dan mengizinkan penguncian.
- F-028-AC4: Given paket terkunci, When siapa pun mencoba mengubah, Then ditolak kecuali Super Admin membuka kunci sebelum jendela ujian dimulai, dengan audit log.
- F-028-AC5: Given urutan soal (DEC-14 / pengacakan), When paket dipakai, Then nomor soal tetap mengikuti tingkat kesulitan; pengacakan opsi jawaban bersifat opsional (RECOMMENDED).

### 11.10 M-10 Scoring

#### F-029 — Penilaian Otomatis

| Atribut | Isi |
|---|---|
| Deskripsi | Setelah sesi submitted, worker menghitung nilai: jawaban benar mendapat poin sesuai tingkat kesulitan nomor soal; salah/kosong 0 (WV-20). Menyimpan total poin, jumlah benar per tingkat, durasi pengerjaan (server), dan versi aturan scoring. Tidak ada koreksi nilai manual (WV-26) |
| User benefit | Nilai cepat, konsisten, dan bebas kesalahan manual |
| User story | Sebagai panitia, saya ingin nilai dihitung otomatis setelah ujian, agar hasil siap diumumkan H+1 |
| Prioritas | Must |
| Status | PROVISIONAL |
| BR / Modul | BR-015 / M-10 |
| Dependencies | F-023, F-028, API-SCR-01 |

**Acceptance Criteria**
- F-029-AC1: Given peserta menjawab benar seluruh soal No. 1–8 dan salah sisanya, When dinilai, Then total poin = 16.
- F-029-AC2: Given peserta menjawab benar seluruh 30 soal, When dinilai, Then total poin = nilai maksimum aturan aktif (102 dengan WV-18).
- F-029-AC3: Given sesi yang sama dinilai ulang dengan aturan yang sama, When diproses, Then hasil identik (deterministik).
- F-029-AC4: Given sesi tidak memiliki jawaban sama sekali, When dinilai, Then total poin 0 dan sesi tetap tercatat.
- F-029-AC5: Given staf mencoba mengubah nilai peserta secara langsung, When aksi dilakukan, Then tidak tersedia fitur tersebut (WV-26).

#### F-033 — Halaman Hasil Peserta

| Atribut | Isi |
|---|---|
| Deskripsi | Setelah ranking dipublikasikan, peserta melihat hasil per mapel: total poin, jumlah benar per tingkat kesulitan, durasi, dan peringkat. Penampilan kunci jawaban/pembahasan menunggu DEC-26 |
| User benefit | Peserta mengetahui capaian dan posisinya |
| User story | Sebagai peserta, saya ingin melihat nilai dan peringkat saya per mapel, agar saya mengetahui hasil kompetisi |
| Prioritas | Must |
| Status | PROVISIONAL / TBD (visibilitas detail, DEC-26) |
| BR / Modul | BR-017 / M-10 |
| Dependencies | API-SCR-03, F-031, DEC-26 |

**Acceptance Criteria**
- F-033-AC1: Given ranking mapel belum dipublikasikan, When peserta membuka hasil, Then tampil "Hasil akan diumumkan pada [tanggal]" tanpa nilai.
- F-033-AC2: Given ranking dipublikasikan, When peserta membuka hasil, Then tampil total poin, rincian per tingkat, durasi, dan peringkat dari snapshot terpublikasi.
- F-033-AC3: Given peserta lain, When mencoba membuka hasil detail milik peserta lain, Then akses ditolak.

#### F-051 — Anulir Soal Bermasalah & Rescore

| Atribut | Isi |
|---|---|
| Deskripsi | Super Admin dapat menandai soal bermasalah (mis. kunci salah) sebelum publikasi, memilih perlakuan (semua peserta mendapat poin / soal dikeluarkan — TBD), lalu menjalankan rescore untuk seluruh peserta mapel tersebut. Ini berbeda dari koreksi nilai per peserta (WV-26) karena berlaku seragam untuk semua peserta |
| User benefit | Kesalahan soal dapat diperbaiki secara adil dan teraudit |
| User story | Sebagai Super Admin, saya ingin menganulir soal yang kuncinya salah dan menghitung ulang nilai, agar ranking tetap adil |
| Prioritas | Should |
| Status | RECOMMENDED (DEC-23) |
| BR / Modul | BR-015, BR-027 / M-10 |
| Dependencies | API-SCR-02, F-030, F-047, DEC-23 |

**Acceptance Criteria**
- F-051-AC1: Given soal dianulir, When rescore dijalankan, Then seluruh hasil mapel dihitung ulang dengan versi scoring baru dan hasil lama tetap tersimpan.
- F-051-AC2: Given ranking sudah dipublikasikan, When rescore diminta, Then sistem memerlukan konfirmasi ganda dan membuat ranking run baru; run lama berstatus SUPERSEDED.
- F-051-AC3: Given aksi anulir, When disimpan, Then audit log mencatat soal, alasan, aktor, dan waktu.

### 11.11 M-11 Ranking & Result Publication

#### F-030 — Ranking & Tie-Breaker

| Atribut | Isi |
|---|---|
| Deskripsi | Ranking dihitung per event-mapel (lingkup final DEC-12) sebagai snapshot berversi: urut total poin tertinggi, lalu durasi pengerjaan tercepat (`submitted_at − started_at`, waktu server; titik mulai final DEC-13). Tie-breaker kedua TBD (DEC-13); sampai diputuskan, peserta dengan poin dan durasi identik (presisi milidetik) diberi peringkat sama dan ditandai untuk keputusan panitia |
| User benefit | Ranking adil, transparan, dan dapat diaudit |
| User story | Sebagai peserta, saya ingin ranking ditentukan oleh poin dan waktu penyelesaian, agar persaingan adil |
| Prioritas | Must |
| Status | PROVISIONAL (WV-21, WV-22) / TBD (DEC-12, DEC-13) |
| BR / Modul | BR-016 / M-11 |
| Dependencies | F-029, API-RNK-01, API-RNK-02, DEC-12, DEC-13 |

**Acceptance Criteria**
- F-030-AC1: Given peserta A 80 poin dan B 82 poin, When ranking dihitung, Then B di atas A.
- F-030-AC2: Given A dan B sama-sama 80 poin, durasi A 50 menit dan B 45 menit, When ranking dihitung, Then B di atas A.
- F-030-AC3: Given ranking dihitung dua kali dari data yang sama, When dibandingkan, Then urutannya identik.
- F-030-AC4: Given poin dan durasi identik, When ranking dihitung, Then keduanya mendapat peringkat sama dan ditandai "perlu keputusan" (sampai DEC-13).
- F-030-AC5: Given masih ada sesi yang belum selesai dinilai, When panitia menghitung ranking, Then sistem menolak atau memperingatkan dengan jumlah sesi yang belum dinilai.

#### F-031 — Publikasi Hasil & Leaderboard Nilai

| Atribut | Isi |
|---|---|
| Deskripsi | Panitia memeriksa ranking run DRAFT lalu mempublikasikannya (target H+1, WV-25). Leaderboard nilai tampil di dashboard peserta; lingkup tampilan publik (top-N, nama, sekolah) menunggu DEC-12. Leaderboard nilai terpisah total dari leaderboard loyalty |
| User benefit | Peserta mendapat pengumuman resmi tepat waktu |
| User story | Sebagai panitia, saya ingin mempublikasikan ranking setelah diperiksa, agar pengumuman H+1 terpenuhi |
| Prioritas | Must |
| Status | CONFIRMED (FC-08) / PROVISIONAL (H+1) |
| BR / Modul | BR-017 / M-11 |
| Dependencies | F-030, API-RNK-03, API-RNK-05, F-041 |

**Acceptance Criteria**
- F-031-AC1: Given ranking run DRAFT, When panitia menekan "Publikasikan" dan mengonfirmasi, Then run menjadi PUBLISHED, peserta menerima notifikasi, dan hasil tampil di dashboard.
- F-031-AC2: Given ranking belum dipublikasikan, When peserta membuka leaderboard, Then data tidak tampil.
- F-031-AC3: Given ranking dipublikasikan, When dibuka, Then leaderboard nilai tidak memuat data loyalty point.
- F-031-AC4: Given hasil telah dipublikasikan, When dibaca peserta, Then tertera pernyataan bahwa keputusan bersifat final (WV-27).

#### F-032 — Ekspor Hasil / Spreadsheet

| Atribut | Isi |
|---|---|
| Deskripsi | Ekspor ranking run ke XLSX/CSV, dihasilkan dari snapshot yang sama dengan dashboard. Dipakai sebagai fallback spreadsheet (WV-25) bila halaman web belum siap |
| User benefit | Pengumuman tetap dapat dilakukan; data konsisten dengan sistem |
| User story | Sebagai panitia, saya ingin mengekspor ranking ke spreadsheet, agar hasil dapat dibagikan bila dashboard belum siap |
| Prioritas | Must |
| Status | CONFIRMED |
| BR / Modul | BR-017, BR-026 / M-11 |
| Dependencies | API-RNK-04, API-ADM-07 |

**Acceptance Criteria**
- F-032-AC1: Given ranking run tertentu, When diekspor, Then file berisi peringkat, nama, jenjang, sekolah, mapel, poin, durasi, dan ID run.
- F-032-AC2: Given ekspor dan dashboard berasal dari run yang sama, When dibandingkan, Then isinya identik.
- F-032-AC3: Given ekspor diminta, When file dibuat, Then aksi ekspor tercatat di audit log.

### 11.12 M-12 Certificate

#### F-034 — Template Sertifikat

| Atribut | Isi |
|---|---|
| Deskripsi | Panitia mengunggah desain latar (branding client) dan menempatkan field dinamis (nama, jenjang, sekolah, mapel, event, peringkat/kategori juara, nomor sertifikat, tanggal, QR verifikasi). Dua tipe: Sertifikat Partisipasi dan Piagam Juara, per event |
| User benefit | Sertifikat sesuai identitas visual client tanpa desain ulang manual per peserta |
| User story | Sebagai panitia, saya ingin mengatur template sertifikat dan piagam, agar sertifikat dapat dibuat otomatis untuk seluruh peserta |
| Prioritas | Must |
| Status | CONFIRMED |
| BR / Modul | BR-018, BR-019 / M-12 |
| Dependencies | API-CERT-04, API-PART-05, aset branding client, DEC-25 |

**Acceptance Criteria**
- F-034-AC1: Given template diunggah, When panitia menekan "Pratinjau", Then PDF contoh dengan data dummy tampil.
- F-034-AC2: Given template belum memuat field nama dan nomor sertifikat, When disimpan, Then sistem menolak.
- F-034-AC3: Given template sudah dipakai untuk sertifikat terbit, When diubah, Then sertifikat lama tidak berubah; perubahan berlaku untuk penerbitan berikutnya.

#### F-035 — Generate & Unduh Sertifikat/Piagam

| Atribut | Isi |
|---|---|
| Deskripsi | Generate massal asinkron setelah ranking dipublikasikan: sertifikat partisipasi untuk semua peserta eligible (definisi eligible DEC-25; nilai kerja: per mapel yang disubmit) dan piagam juara untuk peserta berkategori juara (jumlah juara DEC-12). Peserta mengunduh PDF dari dashboard (FC-08) |
| User benefit | Peserta memperoleh sertifikat langsung dari website |
| User story | Sebagai peserta, saya ingin mengunduh sertifikat saya dari website, agar saya memiliki bukti keikutsertaan |
| Prioritas | Must |
| Status | CONFIRMED (FC-08) / TBD (DEC-12, DEC-25) |
| BR / Modul | BR-018, BR-019 / M-12 |
| Dependencies | F-031, F-034, API-CERT-01, API-CERT-02, API-CERT-05, API-CERT-06 |

**Acceptance Criteria**
- F-035-AC1: Given ranking dipublikasikan, When panitia menjalankan generate, Then setiap peserta eligible memperoleh sertifikat dengan nomor unik dan job menampilkan progres serta jumlah gagal.
- F-035-AC2: Given generate dijalankan ulang, When diproses, Then tidak terbentuk sertifikat duplikat untuk peserta dan tipe yang sama.
- F-035-AC3: Given peserta membuka menu sertifikat, When sertifikat tersedia, Then tombol "Unduh PDF" menghasilkan file melalui tautan berbatas waktu.
- F-035-AC4: Given peserta juara, When membuka menu sertifikat, Then tersedia sertifikat partisipasi dan piagam juara.
- F-035-AC5: Given sertifikat berhasil diunduh, When peserta kembali ke dashboard, Then tawaran merchandise (F-038) dapat ditampilkan sesuai FC-09.

#### F-036 — Verifikasi Sertifikat Publik (QR)

| Atribut | Isi |
|---|---|
| Deskripsi | Halaman publik untuk memeriksa keaslian sertifikat melalui QR atau input nomor/kode verifikasi; menampilkan data minimum (nama, event, mapel, tipe, tanggal terbit, status valid/dicabut) |
| User benefit | Pihak ketiga (sekolah, kampus) dapat memverifikasi keaslian sertifikat |
| User story | Sebagai pihak sekolah, saya ingin memindai QR pada sertifikat, agar saya dapat memastikan sertifikat tersebut asli |
| Prioritas | Should |
| Status | RECOMMENDED |
| BR / Modul | BR-020 / M-12 |
| Dependencies | API-CERT-03 |

**Acceptance Criteria**
- F-036-AC1: Given kode valid, When halaman verifikasi dibuka, Then tampil status "Valid" dan data minimum sertifikat tanpa email, alamat, atau WhatsApp.
- F-036-AC2: Given kode tidak ditemukan, When dibuka, Then tampil "Sertifikat tidak ditemukan".
- F-036-AC3: Given permintaan verifikasi berulang dalam jumlah besar dari satu sumber, When melewati batas, Then rate limit diterapkan.

### 11.13 M-14 Merchandise

#### F-037 — Katalog Merchandise & Pengalihan ke Orderonline.id

| Atribut | Isi |
|---|---|
| Deskripsi | Menu Merchandise berisi daftar dan detail produk (nama, foto, harga tampilan, deskripsi). Tombol "Beli" mencatat klik lalu mengalihkan ke URL checkout Orderonline.id di tab baru. Checkout & payment terjadi di Orderonline.id (FC-05), terpisah dari pembayaran VIP. Status/riwayat pesanan di platform ditunda sampai ada kepastian API (DEC-20) |
| User benefit | Peserta dapat membeli merchandise resmi |
| User story | Sebagai peserta, saya ingin melihat merchandise dan membelinya, agar saya memiliki suvenir Aksara Champion |
| Prioritas | Should |
| Status | CONFIRMED (FC-05) |
| BR / Modul | BR-021 / M-14 |
| Dependencies | API-MERCH-01 s.d. API-MERCH-04, DEC-20 |

**Acceptance Criteria**
- F-037-AC1: Given produk aktif, When peserta membuka Menu Merchandise, Then produk tampil dengan foto, nama, dan harga.
- F-037-AC2: Given peserta menekan "Beli", When diproses, Then klik tercatat dan peserta dialihkan ke URL Orderonline.id produk tersebut dengan pemberitahuan bahwa transaksi dilakukan di situs pihak ketiga.
- F-037-AC3: Given produk dinonaktifkan admin, When katalog dimuat, Then produk tidak tampil.
- F-037-AC4: Given URL checkout kosong atau tidak valid, When admin menyimpan produk aktif, Then ditolak.

#### F-038 — Tawaran Upgrade Merchandise Pasca-Sertifikat

| Atribut | Isi |
|---|---|
| Deskripsi | Setelah peserta mengunduh sertifikat/piagam, tampil penawaran "Upgrade Merchandise" (FC-09) dengan pilihan "Tertarik" (menuju Menu Merchandise) atau "Tidak" (kembali ke Dashboard). Isi dan makna "upgrade" menunggu DEC-20 |
| User benefit | Peserta mendapat penawaran relevan pada momen pencapaian |
| User story | Sebagai peserta yang baru mengunduh sertifikat, saya ingin melihat penawaran merchandise, agar saya dapat memiliki kenang-kenangan kompetisi |
| Prioritas | Should |
| Status | CONFIRMED (alur FC-09) / TBD (isi, DEC-20) |
| BR / Modul | BR-022 / M-14 |
| Dependencies | F-035, F-037, DEC-20 |

**Acceptance Criteria**
- F-038-AC1: Given sertifikat berhasil diunduh, When peserta kembali ke halaman sertifikat, Then tampil penawaran dengan tombol "Lihat Merchandise" dan "Tidak, kembali ke Dashboard".
- F-038-AC2: Given peserta memilih "Tidak", When diproses, Then peserta kembali ke Dashboard dan penawaran tidak tampil berulang untuk sertifikat yang sama (frekuensi: RECOMMENDED).
- F-038-AC3: Given tidak ada produk aktif, When syarat tampil terpenuhi, Then penawaran tidak ditampilkan.

### 11.14 M-15 Loyalty Point

#### F-039 — Leaderboard & Ledger Loyalty Point

| Atribut | Isi |
|---|---|
| Deskripsi | Leaderboard poin loyalti dengan live count dari seluruh peserta (FC-06), riwayat poin peserta, dan ekspor untuk pengumuman di Instagram serta kontak via WhatsApp (manual oleh panitia). Poin disimpan sebagai ledger immutable; penyesuaian manual wajib alasan dan tercatat. Sumber perolehan poin, penukaran, dan makna "Pesanan Diproses" pada alur loyalty menunggu DEC-15 dan DEC-21. Terpisah total dari ranking nilai olimpiade |
| User benefit | Peserta termotivasi untuk aktif di platform |
| User story | Sebagai peserta, saya ingin melihat posisi poin loyalti saya di leaderboard, agar saya terdorong untuk terus berpartisipasi |
| Prioritas | Should |
| Status | CONFIRMED (alur FC-06) / TBD (mekanisme, DEC-15, DEC-21) |
| BR / Modul | BR-023 / M-15 |
| Dependencies | API-LOY-01 s.d. API-LOY-04, DEC-15, DEC-21 |

**Acceptance Criteria**
- F-039-AC1: Given terdapat transaksi poin, When peserta membuka leaderboard, Then peringkat berdasarkan saldo ledger tampil bersama total peserta (live count) dan posisi peserta sendiri.
- F-039-AC2: Given panitia melakukan penyesuaian poin tanpa alasan, When disimpan, Then ditolak.
- F-039-AC3: Given transaksi poin sudah tercatat, When siapa pun mencoba mengubah/menghapusnya, Then tidak diizinkan; koreksi dilakukan dengan transaksi pembalik.
- F-039-AC4: Given panitia mengekspor leaderboard, When file dibuat, Then berisi peringkat, nama, dan nomor WhatsApp hanya untuk peserta peringkat yang dipilih, dan ekspor tercatat di audit log.
- F-039-AC5: Given leaderboard loyalty dibuka, When tampil, Then tidak memuat nilai ujian atau peringkat olimpiade.

### 11.15 M-13 Announcement & Notification

#### F-040 — Manajemen Pengumuman

| Atribut | Isi |
|---|---|
| Deskripsi | Panitia membuat pengumuman (judul, isi, lampiran, target: publik/peserta event/jenjang, jadwal tayang). Tampil di website publik dan dashboard |
| User benefit | Informasi resmi tersampaikan di satu tempat |
| User story | Sebagai panitia, saya ingin menerbitkan pengumuman untuk peserta event tertentu, agar informasi penting tersampaikan tepat sasaran |
| Prioritas | Must |
| Status | RECOMMENDED |
| BR / Modul | BR-025 / M-13 |
| Dependencies | API-NTF-03, API-NTF-04 |

**Acceptance Criteria**
- F-040-AC1: Given pengumuman dijadwalkan, When waktu tayang tiba, Then pengumuman tampil otomatis.
- F-040-AC2: Given target "peserta event X", When peserta event lain membuka dashboard, Then pengumuman tidak tampil.
- F-040-AC3: Given isi pengumuman mengandung skrip berbahaya, When disimpan dan ditampilkan, Then konten disanitasi.

#### F-041 — Notifikasi Email & In-App

| Atribut | Isi |
|---|---|
| Deskripsi | Notifikasi otomatis untuk: verifikasi akun, reset password, status syarat Gratis, status pembayaran, pengingat jadwal ujian, publikasi hasil, sertifikat tersedia. Kanal: email dan in-app (kanal otomatis lain DEC-17). Broadcast manual oleh panitia |
| User benefit | Peserta tidak melewatkan langkah penting |
| User story | Sebagai peserta, saya ingin menerima pengingat sebelum ujian, agar saya tidak terlambat |
| Prioritas | Must |
| Status | RECOMMENDED |
| BR / Modul | BR-025 / M-13 |
| Dependencies | API-NTF-01, API-NTF-02, API-NTF-05, EXT-MAIL, DEC-17 |

**Acceptance Criteria**
- F-041-AC1: Given pembayaran menjadi PAID, When diproses, Then notifikasi in-app dan email konfirmasi terkirim.
- F-041-AC2: Given pengiriman email gagal, When dicoba ulang, Then sistem melakukan retry terbatas dan status kegagalan tercatat.
- F-041-AC3: Given peserta membuka notifikasi, When ditandai dibaca, Then jumlah notifikasi belum dibaca berkurang.
- F-041-AC4: Given broadcast ke ribuan peserta, When dikirim, Then proses berjalan asinkron tanpa memperlambat aplikasi.

#### F-042 — Notifikasi WhatsApp Otomatis

| Atribut | Isi |
|---|---|
| Deskripsi | Notifikasi otomatis via WhatsApp Business API. Tidak termasuk rilis ini; kontak WA pada alur loyalty dilakukan manual oleh panitia (FC-06) |
| User benefit | Jangkauan notifikasi lebih tinggi |
| User story | Sebagai peserta, saya ingin menerima pengingat lewat WhatsApp, agar informasi lebih cepat saya baca |
| Prioritas | Won't (for now) |
| Status | TBD (DEC-17) |
| BR / Modul | BR-025 / M-13 |
| Dependencies | DEC-17, biaya WA Business API |

**Acceptance Criteria:** ditetapkan bila DEC-17 memutuskan fitur ini masuk cakupan.

### 11.16 M-16 Administration

#### F-043 — Manajemen Peserta & Pendaftaran

| Atribut | Isi |
|---|---|
| Deskripsi | Daftar peserta dan pendaftaran dengan pencarian dan filter (event, jenjang, mapel, tipe, status pembayaran, status syarat), detail peserta, review syarat Gratis (termasuk bulk), penonaktifan akun dengan alasan |
| User benefit | Panitia dapat menangani ribuan pendaftar dengan efisien |
| User story | Sebagai panitia, saya ingin memfilter pendaftar yang menunggu review syarat Gratis, agar review dapat diselesaikan sebelum ujian |
| Prioritas | Must |
| Status | CONFIRMED |
| BR / Modul | BR-024 / M-16 |
| Dependencies | API-ADM-02, API-ADM-03, API-REG-07, API-REG-08 |

**Acceptance Criteria**
- F-043-AC1: Given 3.000 pendaftar, When panitia memfilter "Menunggu review", Then hasil tampil dengan pagination dalam waktu yang wajar (target di NFR).
- F-043-AC2: Given panitia memilih 50 pendaftar dan menyetujui massal, When diproses, Then semua berubah status dan setiap perubahan tercatat di audit log.
- F-043-AC3: Given akun peserta dinonaktifkan, When peserta mencoba login, Then ditolak dengan pesan untuk menghubungi penyelenggara.
- F-043-AC4: Given EXAMINER, When mencoba membuka daftar peserta, Then akses ditolak.

#### F-044 — Manajemen User Staf & RBAC

| Atribut | Isi |
|---|---|
| Deskripsi | Super Admin membuat akun staf, menetapkan peran (PANITIA, EXAMINER, SUPER_ADMIN), menonaktifkan, me-reset MFA. Hak akses mengikuti matriks peran di FSD. Peran FINANCE terpisah bersifat opsional (DEC-32) |
| User benefit | Pemisahan tugas mencegah penyalahgunaan akses |
| User story | Sebagai Super Admin, saya ingin memberi peran Examiner hanya kepada penyusun soal, agar mereka tidak dapat mengakses data pembayaran |
| Prioritas | Must |
| Status | CONFIRMED (pemisahan) / PROVISIONAL (rincian) |
| BR / Modul | BR-024 / M-16 |
| Dependencies | API-ADM-04, F-008, DEC-32 |

**Acceptance Criteria**
- F-044-AC1: Given Super Admin membuat akun EXAMINER, When examiner login, Then menu yang tampil hanya bank soal dan paket soal.
- F-044-AC2: Given PANITIA mencoba membuat akun staf, When aksi dilakukan, Then ditolak.
- F-044-AC3: Given peran staf diubah, When disimpan, Then sesi staf tersebut dicabut dan perubahan tercatat di audit log.
- F-044-AC4: Given hanya tersisa satu Super Admin aktif, When ia mencoba menonaktifkan dirinya, Then ditolak.

#### F-046 — Laporan & Ekspor

| Atribut | Isi |
|---|---|
| Deskripsi | Laporan dan ekspor asinkron (CSV/XLSX): peserta, pendaftaran per event/jenjang/mapel, pembayaran & rekonsiliasi, hasil, ranking, sertifikat, loyalty. Ekspor berisi data pribadi dibatasi peran dan tercatat |
| User benefit | Kebutuhan pelaporan penyelenggara terpenuhi tanpa query manual |
| User story | Sebagai panitia, saya ingin mengekspor daftar peserta per mapel, agar saya dapat menyiapkan laporan event |
| Prioritas | Must |
| Status | CONFIRMED |
| BR / Modul | BR-026 / M-16 |
| Dependencies | API-ADM-07, API-PAY-06, API-RNK-04, API-LOY-04 |

**Acceptance Criteria**
- F-046-AC1: Given ekspor besar diminta, When diproses, Then berjalan sebagai job dengan status dan tautan unduh berbatas waktu.
- F-046-AC2: Given ekspor selesai, When diunduh, Then jumlah baris sesuai filter yang dipilih.
- F-046-AC3: Given ekspor berisi data pribadi, When diminta, Then aksi tercatat di audit log beserta filter yang dipakai.

#### F-047 — Audit Log

| Atribut | Isi |
|---|---|
| Deskripsi | Pencatatan otomatis aksi penting: login staf, perubahan event/harga/konfigurasi, review syarat, verifikasi pembayaran manual, perubahan soal & paket, perpanjangan waktu, rescore, publikasi ranking, generate sertifikat, penyesuaian poin, ekspor data, perubahan peran. Hanya-baca, dapat difilter |
| User benefit | Setiap perubahan penting dapat ditelusuri |
| User story | Sebagai Super Admin, saya ingin melihat siapa yang mengubah harga VIP dan kapan, agar perubahan dapat dipertanggungjawabkan |
| Prioritas | Must |
| Status | CONFIRMED |
| BR / Modul | BR-027 / M-16 |
| Dependencies | API-ADM-05 |

**Acceptance Criteria**
- F-047-AC1: Given panitia mengubah harga VIP, When disimpan, Then audit log mencatat aktor, waktu, nilai sebelum dan sesudah, serta alamat IP.
- F-047-AC2: Given siapa pun, When mencoba mengubah atau menghapus entri audit log melalui aplikasi, Then tidak tersedia aksi tersebut.
- F-047-AC3: Given Super Admin memfilter berdasarkan aktor dan rentang tanggal, When dicari, Then entri yang sesuai tampil.

#### F-048 — Pengaturan Sistem

| Atribut | Isi |
|---|---|
| Deskripsi | Konfigurasi global: nilai default event (harga VIP, batas mapel, durasi, jumlah soal), grace period jaringan (DEC-33), kebijakan sesi tunggal (DEC-24), masa berlaku tagihan, konten kebijakan privasi & S&K, kontak, mode pemeliharaan |
| User benefit | Perubahan aturan bisnis yang masih provisional dapat diterapkan tanpa developer |
| User story | Sebagai Super Admin, saya ingin mengubah nilai default event dari pengaturan, agar keputusan client yang berubah dapat segera diterapkan |
| Prioritas | Must |
| Status | CONFIRMED |
| BR / Modul | BR-024 / M-16 |
| Dependencies | API-ADM-06 |

**Acceptance Criteria**
- F-048-AC1: Given Super Admin mengubah nilai default batas mapel, When event baru dibuat, Then nilai default baru terpakai; event lama tidak berubah.
- F-048-AC2: Given nilai di luar rentang valid (mis. durasi 0), When disimpan, Then ditolak.
- F-048-AC3: Given mode pemeliharaan diaktifkan, When peserta membuka website, Then tampil halaman pemeliharaan, kecuali sesi ujian yang sedang berlangsung (aktivasi diblokir saat ada ujian aktif).

### 11.17 Fitur Won't Have

#### F-050 — Banding/Sanggahan Nilai

| Atribut | Isi |
|---|---|
| Deskripsi | Mekanisme bagi peserta untuk mengajukan keberatan atas nilai atau soal |
| User benefit | — |
| User story | Sebagai peserta, saya ingin mengajukan banding atas nilai saya, agar kesalahan dapat diperbaiki |
| Prioritas | Won't |
| Status | Ditolak oleh PDF D2 ("Keputusan final tidak bisa diganggu gugat", WV-27) |
| BR / Modul | BR-032 / — |
| Dependencies | — |

**Catatan:** Kesalahan soal yang ditemukan penyelenggara sendiri ditangani melalui F-051 (RECOMMENDED, DEC-23), bukan melalui banding peserta.

---
## 12. Feature Prioritization

### 12.1 Ringkasan MoSCoW

| Prioritas | Jumlah | Feature ID |
|---|---:|---|
| Must Have | 39 | F-001–F-007, F-009–F-015, F-017, F-019–F-035, F-040, F-041, F-043, F-044, F-046–F-048 |
| Should Have | 9 | F-008, F-016, F-036, F-037, F-038, F-039, F-045, F-049, F-051 |
| Could Have | 1 | F-018 |
| Won't Have (for now) | 2 | F-042, F-050 |
| **Total** | **51** | |

### 12.2 Dasar Penentuan Prioritas

| Kriteria | Penjelasan |
|---|---|
| Must | Tanpa fitur ini event pertama tidak dapat berjalan dari pendaftaran hingga sertifikat, atau fitur ini menjaga integritas data ujian dan pembayaran |
| Should | Bernilai tinggi dan ada di flowchart/rekomendasi, tetapi event dapat berjalan tanpa fitur ini atau mekanismenya belum diputuskan (merchandise, loyalty) |
| Could | Diminta client sebagai rencana ("soon") tetapi belum memiliki spesifikasi |
| Won't | Ditolak oleh catatan client atau belum ada keputusan kanal/biaya |

> Merchandise (F-037, F-038) dan loyalty (F-039) **tetap berada dalam cakupan** sesuai flowchart client. Prioritas Should hanya menunjukkan urutan rilis, bukan penghapusan fitur.

### 12.3 Fitur Must yang Masih Terblokir Keputusan

| Feature | Keputusan yang dibutuhkan | Dampak jika tertunda |
|---|---|---|
| F-014 | DEC-09 syarat Gratis | Mekanisme generik tetap dibangun; konten syarat diisi saat diputuskan |
| F-015 | DEC-06 mekanisme QRIS | Integrasi otomatis tidak dapat diselesaikan; fallback F-017 tetap tersedia |
| F-026, F-012 | DEC-11 jadwal & mode waktu | Validasi bentrok jadwal dan kapasitas puncak belum final |
| F-027 | DEC-14 tipe & format soal | Editor dan template impor belum final |
| F-028, F-029 | DEC-04 nilai maksimum | Validasi paket memakai aturan konfigurasi; nilai final perlu disahkan |
| F-030, F-035 | DEC-12, DEC-13, DEC-25 | Lingkup ranking, juara, dan eligibilitas sertifikat belum final |

---

## 13. Public Website Requirements

| Req | Kebutuhan | Feature | Status |
|---|---|---|---|
| PW-01 | Halaman: Landing, Tentang Kompetisi, Informasi Event, Jenjang, Mapel, Jadwal, Aturan & Panduan, FAQ, Kontak, Login, Register, Verifikasi Sertifikat | F-001–F-003, F-036 | CONFIRMED / RECOMMENDED |
| PW-02 | Seluruh konten dinamis (event, jenjang, mapel, jadwal, pengumuman) berasal dari data admin | F-002, F-040 | CONFIRMED |
| PW-03 | Branding mengikuti aset client; tidak membuat identitas visual baru | F-001 | PROVISIONAL (aset belum diterima) |
| PW-04 | Jadwal selalu menampilkan label zona waktu (WIB default) | F-003 | RECOMMENDED (WV-33) |
| PW-05 | Halaman publik di-cache melalui CDN agar tetap cepat saat lonjakan trafik | — | RECOMMENDED |
| PW-06 | Metadata SEO dasar dan pratinjau tautan media sosial (untuk pengumuman Instagram/WhatsApp) | F-001 | RECOMMENDED |

**State halaman publik**

| State | Perilaku |
|---|---|
| Loading | Skeleton untuk kartu event dan daftar mapel |
| Empty | "Belum ada event yang dibuka" + tautan media sosial resmi |
| Error | Pesan umum + tombol muat ulang; konten statis tetap tampil |

## 14. Authentication Requirements

| Req | Kebutuhan | Feature | Status |
|---|---|---|---|
| AU-01 | Registrasi dengan 6 data FC-02; field jenjang/kelas bila DEC-16 disetujui | F-004 | CONFIRMED / RECOMMENDED |
| AU-02 | Verifikasi email sebelum dapat mendaftar event | F-005 | RECOMMENDED |
| AU-03 | Login email + password; sesi server-side yang dapat dicabut | F-006 | CONFIRMED |
| AU-04 | Reset password via email; seluruh sesi lain dicabut setelah reset | F-007 | RECOMMENDED |
| AU-05 | Kebijakan password: minimal 8 karakter, cek daftar password umum, tanpa aturan komposisi yang menyulitkan anak | F-004 | RECOMMENDED |
| AU-06 | Pembatasan percobaan login dan permintaan email | F-005–F-007 | RECOMMENDED |
| AU-07 | MFA wajib untuk staf | F-008 | RECOMMENDED |
| AU-08 | Pesan error tidak membocorkan apakah email terdaftar (kecuali pada registrasi, dengan pesan terbatas) | F-004, F-007 | RECOMMENDED |
| AU-09 | Persetujuan S&K, kebijakan privasi, dan persetujuan orang tua/wali untuk SD/SMP | F-049 | RECOMMENDED (DEC-27) |

## 15. Participant Dashboard Requirements

| Req | Kebutuhan | Status |
|---|---|---|
| PD-01 | Tiga menu utama sesuai FC-03: Pilih Event, Merchandise, Leaderboard Poin Loyalti | CONFIRMED |
| PD-02 | Kartu "langkah berikutnya" kontekstual: verifikasi email → lengkapi profil → pilih event → selesaikan syarat/pembayaran → ujian → hasil → sertifikat | RECOMMENDED |
| PD-03 | Ringkasan pendaftaran aktif: event, mapel, tipe, status | CONFIRMED |
| PD-04 | Jadwal ujian terdekat dengan hitung mundur dan label zona waktu | RECOMMENDED |
| PD-05 | Pengumuman terbaru dan jumlah notifikasi belum dibaca | RECOMMENDED |
| PD-06 | Menu sekunder: Profil, My Competition, Hasil, Sertifikat, Riwayat Pembayaran, Notifikasi, Pengaturan Akun | CONFIRMED |
| PD-07 | Dashboard tidak memuat data berat; setiap kartu dimuat terpisah agar satu kegagalan tidak menggagalkan seluruh halaman | RECOMMENDED |

## 16. Registration Requirements

| Req | Kebutuhan | Status |
|---|---|---|
| RG-01 | Urutan wajib FC-04: Pilih Event → Baca Buku Panduan → Pilih Mapel → Pilih Jenis Pendaftaran → Gratis/VIP → My Competition | CONFIRMED |
| RG-02 | Satu pendaftaran per peserta per event | RECOMMENDED |
| RG-03 | Jenjang pendaftaran disalin (snapshot) dari profil saat pendaftaran dibuat | RECOMMENDED |
| RG-04 | Mapel hanya dari jenjang terkait; maksimal sesuai konfigurasi event (nilai kerja 5 untuk Gratis dan VIP) | PROVISIONAL (WV-10) |
| RG-05 | Syarat Gratis dikonfigurasi per event; mode review manual atau otomatis | PROVISIONAL / TBD (DEC-09) |
| RG-06 | Status pendaftaran (label UI): Draf, Menunggu Pembayaran, Menunggu Review, Ditolak, Aktif, Dibatalkan. Kode sistem resmi: DRAFT, AWAITING_PAYMENT, PENDING_REVIEW, REJECTED, ACTIVE, CANCELLED (Baseline §12.1). Diagram di bawah memakai label UI | RECOMMENDED |
| RG-07 | Pilihan mapel terkunci saat pendaftaran AKTIF (nilai kerja, DEC-30) | TBD |
| RG-08 | Upgrade Gratis → VIP tidak didukung pada rilis ini (nilai kerja, DEC-29) | TBD |
| RG-09 | Penutupan pendaftaran otomatis sesuai periode yang diatur panitia | RECOMMENDED |

```mermaid
stateDiagram-v2
    [*] --> DRAFT
    DRAFT --> MENUNGGU_REVIEW: Gratis - syarat dikirim
    DRAFT --> MENUNGGU_PEMBAYARAN: VIP - tagihan dibuat
    MENUNGGU_REVIEW --> AKTIF: Disetujui
    MENUNGGU_REVIEW --> DITOLAK: Ditolak
    DITOLAK --> MENUNGGU_REVIEW: Kirim ulang (periode masih dibuka)
    MENUNGGU_PEMBAYARAN --> AKTIF: Pembayaran PAID
    MENUNGGU_PEMBAYARAN --> DRAFT: Tagihan EXPIRED/FAILED
    DRAFT --> DIBATALKAN: Dibatalkan peserta/periode ditutup
    AKTIF --> [*]
```

## 17. Payment Requirements

| Req | Kebutuhan | Status |
|---|---|---|
| PY-01 | Pembayaran VIP terpisah dari merchandise (Orderonline.id) | CONFIRMED |
| PY-02 | Metode QRIS by Dana; mekanisme statis/dinamis DEC-06; desain adapter agar provider dapat diganti | PROVISIONAL / TBD |
| PY-03 | Status: PENDING, PROCESSING, PAID, FAILED, EXPIRED, CANCELLED | CONFIRMED |
| PY-04 | Status PAID hanya dari webhook bertanda tangan yang terverifikasi (+ inquiry) atau verifikasi manual staf ber-audit | CONFIRMED |
| PY-05 | Satu tagihan aktif per pendaftaran; pembuatan tagihan idempotent | RECOMMENDED |
| PY-06 | Nominal diambil dari konfigurasi event saat tagihan dibuat; tidak dapat dimanipulasi dari klien | RECOMMENDED |
| PY-07 | Tanpa refund; dicantumkan sebelum pembayaran | PROVISIONAL (WV-14) |
| PY-08 | Masa berlaku tagihan configurable (nilai usulan 60 menit, perlu disepakati — DEC-36) | TBD |
| PY-09 | Rekonsiliasi harian/per event antara data sistem dan laporan provider | RECOMMENDED |
| PY-10 | Biaya transaksi (MDR) ditanggung penyelenggara atau peserta | TBD |

```mermaid
stateDiagram-v2
    [*] --> PENDING: Tagihan dibuat
    PENDING --> PROCESSING: Provider melaporkan proses
    PENDING --> PAID: Webhook valid / verifikasi manual
    PROCESSING --> PAID: Webhook valid / inquiry
    PROCESSING --> FAILED: Provider gagal
    PENDING --> EXPIRED: Lewat batas waktu
    PENDING --> CANCELLED: Dibatalkan peserta
    PAID --> [*]
    FAILED --> [*]
    EXPIRED --> [*]
    CANCELLED --> [*]
```

**Perilaku tampilan pembayaran:** QRIS ditampilkan besar dengan nominal, nomor referensi, hitung mundur batas waktu, instruksi langkah per langkah, tombol "Cek status" (dengan pembatasan frekuensi), dan pernyataan tanpa refund. Pada smartphone, tersedia tombol "Simpan QR" agar peserta dapat memindai dari aplikasi pembayaran di perangkat yang sama.

## 18. Competition Management Requirements

| Req | Kebutuhan | Status |
|---|---|---|
| CM-01 | Event 1 babak tanpa kualifikasi (WV-15) | PROVISIONAL |
| CM-02 | Event memiliki periode pendaftaran, jadwal per mapel, buku panduan, harga VIP, batas mapel, syarat Gratis | PROVISIONAL |
| CM-03 | Mapel event mengikuti master data jenjang; durasi default 120 menit (Penalaran 90 menit), 30 soal; configurable | PROVISIONAL |
| CM-04 | Jendela ujian per mapel mendukung mode serentak maupun fleksibel (DEC-11) | TBD |
| CM-05 | Event tidak dapat dimulai bila paket soal mapel belum terkunci | RECOMMENDED |
| CM-06 | Event berulang (jadwal "akhir bulan", WV-24) dapat dibuat dengan menduplikasi konfigurasi event sebelumnya | RECOMMENDED |
| CM-07 | Status event (label UI): Draf, Terbit, Pendaftaran Ditutup, Berlangsung, Selesai, Diarsipkan. Kode sistem resmi: DRAFT, PUBLISHED, REGISTRATION_CLOSED, ONGOING, COMPLETED, ARCHIVED (Baseline §12.1) | RECOMMENDED |

## 19. Examination Requirements

| Req | Kebutuhan | Status |
|---|---|---|
| EX-01 | Timer dan seluruh timestamp berbasis server | CONFIRMED |
| EX-02 | Paket soal dimuat sekali di awal sesi, tanpa kunci jawaban | RECOMMENDED |
| EX-03 | Autosave per jawaban, idempotent, dengan antrean offline | CONFIRMED |
| EX-04 | Recovery setelah refresh, tutup browser, atau putus koneksi; waktu tetap berjalan | CONFIRMED |
| EX-05 | Auto-submit saat deadline oleh worker | CONFIRMED |
| EX-06 | Satu sesi aktif per peserta per mapel; kebijakan perangkat ganda DEC-24 | TBD |
| EX-07 | Log aktivitas tab/fokus/fullscreen; peringatan ke peserta; sanksi DEC-07 | PROVISIONAL / TBD |
| EX-08 | Grace period jaringan setelah deadline (usulan 30 detik, DEC-33) | TBD |

### 19.1 UX Ujian pada Smartphone dan Jaringan Lemah (tanpa bantuan teknis live, WV-30)

| Kondisi | Perilaku Produk |
|---|---|
| Koneksi lambat saat mulai | Paket soal dimuat sekali dengan indikator progres; gambar soal dimuat bertahap dan dapat dicoba ulang per gambar |
| Koneksi terputus | Banner "Offline — jawaban tersimpan di perangkat dan akan dikirim otomatis"; peserta tetap dapat menjawab; timer tetap berjalan |
| Koneksi pulih | Antrean tersinkron otomatis; banner "Tersambung kembali — semua jawaban tersimpan" |
| Refresh / browser tertutup | Membuka kembali My Competition → "Lanjutkan" → jawaban dan sisa waktu dipulihkan |
| Baterai/ponsel mati | Peserta dapat melanjutkan dari perangkat lain bila DEC-24 mengizinkan; waktu tetap berjalan |
| Sisa waktu 5 menit dan 1 menit | Peringatan visual (dan getar bila didukung) |
| Jawaban belum tersinkron saat submit | Submit menunggu sinkronisasi dan menampilkan jumlah jawaban tertunda |
| Error tak terduga | Pesan bahasa awam + langkah mandiri (muat ulang, periksa koneksi) + tautan FAQ; tanpa kode error teknis mentah |
| Layar kecil | Satu soal per layar, opsi berupa area sentuh besar (≥ 44×44 px), navigasi nomor dalam panel lipat |

## 20. Scoring Requirements

| Req | Kebutuhan | Status |
|---|---|---|
| SC-01 | Poin per nomor sesuai aturan scoring event (WV-18): Easy 2, Medium 3, Hard 4, Very Hard 5 | PROVISIONAL |
| SC-02 | Salah/kosong = 0; tanpa nilai negatif | PROVISIONAL |
| SC-03 | Nilai maksimum adalah hasil hitung aturan aktif (102); angka 98 dari brief tidak dipakai sampai DEC-04 | CONFLICT |
| SC-04 | Scoring asinkron, deterministik, berversi | RECOMMENDED |
| SC-05 | Tidak ada koreksi nilai manual per peserta | PROVISIONAL (WV-26) |
| SC-06 | Anulir soal & rescore seragam oleh Super Admin | RECOMMENDED (DEC-23) |

## 21. Ranking Requirements

| Req | Kebutuhan | Status |
|---|---|---|
| RK-01 | Urutan: poin tertinggi → durasi tercepat (waktu server) | PROVISIONAL |
| RK-02 | Lingkup ranking: per event-mapel (lingkup jenjang/agregat DEC-12) | TBD |
| RK-03 | Tie-breaker kedua (DEC-13); sementara peringkat sama + tanda "perlu keputusan" | TBD |
| RK-04 | Ranking disimpan sebagai snapshot berversi; publikasi manual oleh panitia | RECOMMENDED |
| RK-05 | Publikasi H+1 setelah pelaksanaan | PROVISIONAL (WV-25) |
| RK-06 | Ekspor spreadsheet dari snapshot yang sama | CONFIRMED |
| RK-07 | Tampilan leaderboard publik (top-N, nama, sekolah) mengikuti DEC-12; data pribadi lain tidak ditampilkan | TBD |
| RK-08 | Leaderboard nilai terpisah dari leaderboard loyalty | CONFIRMED |

## 22. Certificate Requirements

| Req | Kebutuhan | Status |
|---|---|---|
| CT-01 | Sertifikat partisipasi untuk semua peserta eligible (DEC-25) | PROVISIONAL / TBD |
| CT-02 | Piagam juara sesuai kategori juara (DEC-12) | PROVISIONAL / TBD |
| CT-03 | Nomor sertifikat unik dan kode verifikasi yang tidak mudah ditebak | RECOMMENDED |
| CT-04 | Unduh PDF melalui dashboard; tautan unduhan berbatas waktu | CONFIRMED |
| CT-05 | QR menuju halaman verifikasi publik dengan data minimum | RECOMMENDED |
| CT-06 | Riwayat sertifikat peserta lintas event | RECOMMENDED |
| CT-07 | Nama pada sertifikat diambil dari profil saat generate; peserta diingatkan memeriksa nama sebelum pengumuman | RECOMMENDED |

## 23. Merchandise Requirements

| Req | Kebutuhan | Status |
|---|---|---|
| MR-01 | Alur FC-05 dan FC-09 dipertahankan apa adanya | CONFIRMED |
| MR-02 | Katalog dikelola admin: nama, foto, harga tampilan, deskripsi, URL Orderonline.id, status | CONFIRMED |
| MR-03 | Checkout & pembayaran di Orderonline.id; platform tidak memproses pembayaran merchandise | CONFIRMED |
| MR-04 | Harga di platform hanya informatif; harga final mengikuti Orderonline.id (disclaimer) | RECOMMENDED |
| MR-05 | Status & riwayat pesanan hanya bila API Orderonline.id tersedia (DEC-20) | TBD |
| MR-06 | Klik "Beli" dicatat untuk analitik konversi | RECOMMENDED |

## 24. Loyalty Point Requirements

| Req | Kebutuhan | Status |
|---|---|---|
| LP-01 | Leaderboard poin loyalti dengan live count seluruh peserta (FC-06) | CONFIRMED (alur) |
| LP-02 | Sumber perolehan poin (mis. pendaftaran, partisipasi, pembelian merchandise) | TBD (DEC-15) |
| LP-03 | Ledger immutable; saldo dihitung dari ledger; koreksi dengan transaksi pembalik | RECOMMENDED |
| LP-04 | Penyesuaian manual hanya oleh staf berizin, wajib alasan, tercatat | RECOMMENDED |
| LP-05 | Pengumuman pemenang loyalty di Instagram dan kontak via WhatsApp dilakukan manual; sistem menyediakan ekspor | CONFIRMED (FC-06) |
| LP-06 | Makna "Pesanan Diproses" pada alur loyalty (penukaran hadiah?) | TBD (DEC-21) |
| LP-07 | "Live count" diperbarui mendekati real-time melalui cache (interval usulan ≤ 60 detik) | RECOMMENDED |
| LP-08 | Tidak bercampur dengan ranking olimpiade | CONFIRMED |

## 25. Admin Dashboard Requirements

| Req | Kebutuhan | Peran | Status |
|---|---|---|---|
| AD-01 | Statistik: pendaftar per event/jenjang/mapel/tipe, pembayaran per status, syarat menunggu review, sesi ujian aktif | PANITIA, SUPER_ADMIN | RECOMMENDED |
| AD-02 | Menu sesuai peran; menu tanpa izin tidak ditampilkan dan endpoint tetap menolak akses | Semua staf | CONFIRMED |
| AD-03 | Examiner hanya melihat bank soal dan paket soal mapel yang ditugaskan | EXAMINER | RECOMMENDED |
| AD-04 | Aksi kritis (publikasi ranking, rescore, perpanjangan waktu, verifikasi manual, ubah harga) memerlukan konfirmasi eksplisit | Sesuai izin | RECOMMENDED |
| AD-05 | Tabel data besar memakai pagination server-side, pencarian, filter, dan ekspor | PANITIA, SUPER_ADMIN | RECOMMENDED |
| AD-06 | Admin area dioptimalkan untuk desktop; tetap dapat dibuka di tablet | Semua staf | RECOMMENDED |

Daftar halaman admin lengkap mengikuti FSD bagian D (Admin Area).

## 26. Notification Requirements

| Pemicu | In-app | Email | Status |
|---|:-:|:-:|---|
| Registrasi (verifikasi email) | — | ✓ | RECOMMENDED |
| Reset password | — | ✓ | RECOMMENDED |
| Syarat Gratis disetujui/ditolak | ✓ | ✓ | RECOMMENDED |
| Tagihan VIP dibuat / akan kedaluwarsa | ✓ | ✓ | RECOMMENDED |
| Pembayaran PAID / EXPIRED | ✓ | ✓ | RECOMMENDED |
| Pengingat ujian (H-1 dan 1 jam sebelum; perlu disepakati) | ✓ | ✓ | RECOMMENDED |
| Hasil dipublikasikan | ✓ | ✓ | RECOMMENDED |
| Sertifikat tersedia | ✓ | ✓ | RECOMMENDED |
| Pengumuman baru (sesuai target) | ✓ | Opsional | RECOMMENDED |
| WhatsApp otomatis | — | — | Won't (for now), DEC-17 |

Aturan: notifikasi dikirim asinkron; email transaksional tidak boleh tertunda oleh broadcast massal (antrean terpisah, RECOMMENDED); peserta tidak dapat menonaktifkan email transaksional.

## 27. Responsive Design Requirements

Bagian ini menurunkan **BR-029** (akses multi-perangkat: desktop, laptop, tablet, smartphone; CONFIRMED) dan diukur melalui NFR-CMP-01..04 pada FSD bagian H.

| Breakpoint (usulan) | Target perangkat | Perilaku utama |
|---|---|---|
| < 480 px | Smartphone | Navigasi bawah/hamburger, satu kolom, exam room satu soal per layar, panel nomor soal lipat |
| 480–1023 px | Tablet / smartphone landscape | Dua kolom pada halaman informasi; exam room dengan panel nomor samping bila cukup |
| ≥ 1024 px | Laptop / desktop | Tata letak penuh; admin area dioptimalkan |

| Req | Kebutuhan | Status |
|---|---|---|
| RS-01 | Lebar minimum yang didukung 360 px tanpa scroll horizontal | RECOMMENDED |
| RS-02 | Browser target: dua versi terakhir Chrome, Safari (iOS), Firefox, Edge, dan Samsung Internet (daftar final perlu disepakati) | RECOMMENDED |
| RS-03 | Mobile-first untuk area peserta; desktop-first untuk admin | RECOMMENDED |
| RS-04 | Gambar responsif dan terkompresi melalui CDN | RECOMMENDED |

## 28. Accessibility Requirements

Target: **WCAG 2.1 level AA** (RECOMMENDED, perlu disepakati).

| Req | Kebutuhan |
|---|---|
| AC-01 | Kontras teks minimum 4,5:1 (warna branding client disesuaikan bila perlu, dengan persetujuan client) |
| AC-02 | Seluruh fungsi dapat dioperasikan dengan keyboard, termasuk exam room (pilih opsi, pindah soal) |
| AC-03 | Label form eksplisit, pesan error terhubung ke field, tidak hanya mengandalkan warna |
| AC-04 | Gambar soal memiliki teks alternatif bila tersedia dari examiner |
| AC-05 | Timer diumumkan ke pembaca layar secara berkala (tidak setiap detik) |
| AC-06 | Teks dapat diperbesar hingga 200% tanpa kehilangan fungsi |
| AC-07 | Bahasa antarmuka Bahasa Indonesia sederhana; istilah teknis diminimalkan pada area peserta |

## 29. User Experience Requirements

| Req | Kebutuhan | Status |
|---|---|---|
| UX-01 | Setiap halaman memiliki loading state (skeleton), empty state (dengan CTA), dan error state (pesan awam + aksi pemulihan) | RECOMMENDED |
| UX-02 | Indikator progres pada alur pendaftaran: Event → Panduan → Mapel → Jenis → Syarat/Bayar → Selesai | RECOMMENDED |
| UX-03 | Konfirmasi untuk aksi tidak dapat dibatalkan (submit ujian, bayar, publikasi ranking) | RECOMMENDED |
| UX-04 | Status selalu terlihat: status pendaftaran, pembayaran, tersimpan/offline di ujian | RECOMMENDED |
| UX-05 | Pesan error tidak menyalahkan pengguna dan selalu memberi langkah berikutnya | RECOMMENDED |
| UX-06 | Bahasa dan ilustrasi ramah untuk peserta SD tanpa terkesan kekanak-kanakan bagi mahasiswa | RECOMMENDED |
| UX-07 | Tidak ada pop-up yang mengganggu selama ujian kecuali peringatan waktu dan peringatan pindah tab | RECOMMENDED |
| UX-08 | Seluruh desain visual mengikuti branding client dan diturunkan dari flowchart; tidak ada desain acak | CONFIRMED |

**Pola state standar**

| Area | Loading | Empty | Error |
|---|---|---|---|
| My Competition | Skeleton kartu mapel | "Belum ada mapel terdaftar" + CTA Pilih Event | "Gagal memuat — coba lagi" |
| Pembayaran | Spinner + "Menyiapkan QRIS" | — | "Tagihan gagal dibuat, coba lagi"; jika berulang, tampil instruksi kontak |
| Exam room | Progres pemuatan paket soal | — | Banner offline / pesan muat ulang; jawaban lokal tidak dihapus |
| Hasil | Skeleton | "Hasil diumumkan pada [tanggal]" | "Gagal memuat hasil" |
| Sertifikat | Skeleton | "Sertifikat belum tersedia" | "Unduhan gagal — coba lagi" |
| Merchandise | Skeleton kartu produk | "Belum ada produk" | "Gagal memuat katalog" |
| Leaderboard loyalty | Skeleton | "Belum ada poin tercatat" | "Gagal memuat leaderboard" |

---

## 30. Product Analytics

Prinsip: analitik memakai ID pseudonim, tidak mengirim nama, email, alamat, nomor WhatsApp, atau isi jawaban ke alat analitik pihak ketiga. Event ujian yang kritis (jawaban, waktu) **tidak** bergantung pada alat analitik; sumbernya tetap database sistem.

| Event | Properti | Tujuan |
|---|---|---|
| `registration_started` / `registration_completed` | jenjang (bila ada) | KPI-01 |
| `email_verified` | — | Funnel aktivasi |
| `event_viewed` / `guidebook_opened` | event_id | Minat event |
| `subjects_selected` | event_id, jumlah mapel | Pola pemilihan mapel |
| `registration_type_selected` | event_id, tipe | Rasio Gratis vs VIP |
| `free_requirements_submitted` / `reviewed` | event_id, hasil | Beban review |
| `payment_created` / `payment_paid` / `payment_expired` | event_id, metode verifikasi | KPI-03, KPI-04 |
| `exam_precheck_failed` | jenis kegagalan, kategori browser | Kesiapan perangkat |
| `exam_started` / `exam_resumed` / `exam_submitted` | competition_subject_id, submit_type | KPI-05, KPI-07, KPI-08 |
| `exam_offline_period` | durasi offline (dibulatkan) | Kualitas jaringan peserta |
| `answer_sync_failed` | kode error | KPI-06 |
| `results_viewed` | competition_subject_id | Engagement hasil |
| `certificate_downloaded` | tipe | KPI-10 |
| `merch_offer_shown` / `merch_offer_accepted` / `merch_checkout_redirect` | product_id | KPI-13 |
| `loyalty_leaderboard_viewed` | — | Engagement loyalty |

Alat analitik spesifik belum dipilih (RECOMMENDED: alat yang dapat di-self-host atau menyimpan data di region yang sesuai; keputusan di dokumen teknis).

---

## 31. Release Plan

Tidak ada tanggal pasti; urutan ditentukan oleh dependency dan keputusan client. Jadwal event client "akhir bulan" (WV-24) menjadi target yang harus dikonfirmasi bersama kapasitas tim (DEC-18).

| Rilis | Cakupan | Syarat Masuk | Syarat Keluar |
|---|---|---|---|
| R0 — Foundation | Struktur aplikasi, auth dasar, master data, RBAC, audit log | BRD/PRD/FSD disetujui | Login staf & peserta berjalan; master data terisi |
| R1 — MVP Event Pertama | Seluruh **Must** (39 fitur): website publik, akun, pendaftaran Gratis/VIP, pembayaran + fallback manual, event, bank & paket soal, exam engine, scoring, ranking, publikasi, ekspor, sertifikat, pengumuman, notifikasi, admin inti | DEC-01–DEC-06, DEC-09, DEC-11, DEC-12, DEC-14 diputuskan atau diterima sebagai nilai kerja tertulis | Lulus functional, security, load test 3.000 VU (+uji 4.500 VU), UAT, simulasi kompetisi |
| R2 — Engagement | Should: F-037, F-038 (merchandise), F-039 (loyalty, setelah DEC-15/DEC-21), F-036 (verifikasi QR), F-016, F-045, F-051, F-008, F-049 | DEC-15, DEC-20, DEC-21, DEC-23, DEC-27 | UAT modul terkait |
| R3 — Lanjutan | Could: F-018 voucher; evaluasi F-042 WhatsApp; riwayat pesanan merchandise bila API tersedia | DEC-17, DEC-19, DEC-20 | UAT modul terkait |

> **Rekomendasi (bukan keputusan):** F-008 (MFA staf), F-049 (persetujuan data), F-045 (monitoring), dan F-051 (anulir soal) sebaiknya ditarik ke R1 karena berhubungan dengan keamanan, kepatuhan, dan respons gangguan pada event pertama. Merchandise dapat ikut R1 bila sumber daya memungkinkan karena alurnya sederhana (katalog + link keluar).

---

## 32. Product Acceptance Criteria

Produk dinyatakan siap rilis (R1) bila seluruh kriteria berikut terpenuhi:

| PAC ID | Kriteria | Cara Verifikasi |
|---|---|---|
| PAC-01 | Seluruh acceptance criteria fitur Must lulus pengujian fungsional | Test-Cases (05-QA) |
| PAC-02 | Alur FC-01 s.d. FC-09 dapat dijalankan end-to-end sesuai flowchart client | UAT skenario end-to-end |
| PAC-03 | Load test 3.000 VU pada skenario ujian memenuhi target NFR; uji 4.500 VU dijalankan dan hasilnya didokumentasikan (bukan klaim kapasitas) | Laporan load test |
| PAC-04 | Tidak ada jawaban hilang pada uji putus koneksi, refresh, dan auto-submit | Recovery testing |
| PAC-05 | Status pembayaran tidak dapat menjadi PAID tanpa verifikasi server atau verifikasi manual ber-audit | Payment & security testing |
| PAC-06 | Kunci jawaban tidak pernah terkirim ke browser peserta | Security testing |
| PAC-07 | Hasil scoring dan ranking deterministik dan identik dengan ekspor spreadsheet | Functional testing |
| PAC-08 | Tidak ada temuan keamanan berisiko tinggi/kritis yang terbuka | Security test report |
| PAC-09 | Simulasi kompetisi (dry run) dengan peserta uji berhasil dari pendaftaran hingga sertifikat | Simulasi Phase 14 |
| PAC-10 | Seluruh nilai PROVISIONAL yang dipakai di produksi telah disahkan client atau diterima tertulis sebagai nilai kerja | Decision Register |
| PAC-11 | Halaman peserta lolos uji responsif pada lebar 360 px dan browser target | Responsive testing |
| PAC-12 | Audit log mencatat seluruh aksi kritis yang tercantum di F-047 | Functional testing |

---

## Lampiran A — Ringkasan Keputusan Terbuka yang Memengaruhi Produk

| DEC | Topik | Fitur terdampak |
|---|---|---|
| DEC-02 | Harga & basis VIP | F-013, F-015 |
| DEC-04 | Nilai maksimum (102 vs 98) | F-028, F-029 |
| DEC-06 | Mekanisme QRIS by Dana | F-015, F-017 |
| DEC-07 | Sanksi pelanggaran ujian | F-020, F-024 |
| DEC-09 | Syarat Gratis | F-014 |
| DEC-10 | Benefit VIP | F-013 |
| DEC-11 | Jadwal & mode waktu ujian | F-012, F-019, F-026 |
| DEC-12 | Lingkup ranking & jumlah juara | F-030, F-031, F-035 |
| DEC-13 | Tie-breaker | F-030 |
| DEC-14 | Tipe & format soal | F-021, F-027, F-028 |
| DEC-15, DEC-21 | Mekanisme loyalty | F-039 |
| DEC-16 | Field jenjang & kelas | F-004, F-009, F-012 |
| DEC-17 | Kanal notifikasi | F-041, F-042 |
| DEC-19 | Voucher | F-018 |
| DEC-20 | Makna upgrade merchandise & API Orderonline | F-037, F-038 |
| DEC-22 | Domain | F-001 |
| DEC-23 | Anulir soal | F-051 |
| DEC-24 | Single active session | F-021, F-022 |
| DEC-25 | Eligibilitas sertifikat | F-035 |
| DEC-26 | Visibilitas hasil | F-033 |
| DEC-27 | Persetujuan data | F-049 |
| DEC-29, DEC-30 | Upgrade Gratis→VIP, penguncian mapel | F-012, F-013 |
| DEC-33 | Grace period | F-022, F-023 |
| DEC-34 | Perpanjangan waktu | F-045 |

## Lampiran B — Usulan Penambahan ke Baseline

Item berikut muncul dalam penyusunan PRD tetapi belum memiliki F-ID di Requirement Baseline. Item **tidak** diberi ID sendiri; diusulkan untuk ditambahkan ke baseline setelah review.

| No | Usulan | Alasan | Usulan penempatan |
|---|---|---|---|
| U-01 | Duplikasi konfigurasi event (clone event) | Mendukung jadwal berulang "akhir bulan" (WV-24) | Bagian dari F-026 atau fitur baru M-05 |
| U-02 | Penugasan examiner per mapel | Membatasi akses soal sesuai prinsip least privilege | Bagian dari F-044 / F-027 |
| U-03 | Halaman riwayat sertifikat lintas event | Peserta mengikuti event bulanan berulang | Bagian dari F-035 |
| U-04 | Pengingat untuk memeriksa nama sebelum generate sertifikat | Mencegah sertifikat salah nama (nama dikunci setelah terbit) | Bagian dari F-009 / F-041 |
| U-05 | Kebijakan frekuensi tampil tawaran merchandise | Menghindari penawaran berulang yang mengganggu | Bagian dari F-038 |
| U-06 | Mode pemeliharaan yang tidak dapat diaktifkan saat ujian berlangsung | Melindungi sesi ujian aktif | Bagian dari F-048 |
