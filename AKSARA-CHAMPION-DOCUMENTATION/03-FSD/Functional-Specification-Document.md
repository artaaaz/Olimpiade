# FUNCTIONAL SPECIFICATION DOCUMENT (FSD)
# AKSARA CHAMPION — ONLINE OLYMPIAD PLATFORM

| Atribut | Keterangan |
|---|---|
| Proyek | Aksara Champion — Online Olympiad & Competition Management Platform |
| Dokumen | Functional Specification Document (FSD) |
| Versi | 1.0-draft |
| Tanggal | 9 Desember 2026 |
| Penyusun | Tim Analis Proyek |
| Status | Draft — menunggu review dan persetujuan |
| Acuan tunggal | [00-AUDIT/Requirement-Baseline.md](../00-AUDIT/Requirement-Baseline.md) v1.0-draft |

### Revision History

| Versi | Tanggal | Perubahan | Oleh |
|---|---|---|---|
| 1.0-draft | 09-12-2026 | Draft awal FSD berdasarkan Requirement Baseline v1.0-draft | Tim Analis Proyek |

### Approval Status

| Peran | Nama | Status | Tanggal |
|---|---|---|---|
| Product Owner / Client | TBD | Belum direview | — |
| Lead Developer | TBD | Belum direview | — |
| QA Lead | TBD | Belum direview | — |

### Konvensi Status

| Status | Arti |
|---|---|
| CONFIRMED | Berasal dari flowchart client (baseline proses) atau keputusan eksplisit |
| PROVISIONAL | Nilai kerja dari catatan client (PDF) yang belum disahkan; dibuat configurable |
| CONFLICT | Terdapat perbedaan antar-sumber; lihat DEC terkait |
| TBD | Belum ditentukan; dirujuk ke DEC-ID |
| RECOMMENDED | Usulan analis; berlaku setelah disetujui client |

> Seluruh nilai bisnis (harga, jumlah soal, durasi, bobot, batas mapel) mengikuti Working Values (WV) pada Requirement Baseline §2. FSD ini tidak menetapkan nilai bisnis baru.

---

## Daftar Isi

- [A. System Overview](#a-system-overview)
  - A.1 System Architecture Overview
  - A.2 System Context Diagram
  - A.3 System Component Diagram
  - A.4 Application Architecture
  - A.5 Integration Architecture
  - A.6 System Actors
  - A.7 Permission Model
- [B. Functional Flow](#b-functional-flow) — FLW-01 s.d. FLW-25
- C. Functional Specification per Modul (M-01 s.d. M-16)
- D. User Interface Specification
- [E. Database Specification (Ringkasan)](#e-database-specification-ringkasan)
- [F. API Specification (Ringkasan)](#f-api-specification-ringkasan)
- [G. Security Specification (Ringkasan)](#g-security-specification-ringkasan)
- [H. Non-Functional Requirements](#h-non-functional-requirements)
- [I. Infrastructure Specification (Ringkasan)](#i-infrastructure-specification-ringkasan)
- [J. Performance & Load Testing (Ringkasan)](#j-performance--load-testing-ringkasan)
- [K. Testing Specification (Ringkasan)](#k-testing-specification-ringkasan)
- [Lampiran — Usulan Penambahan ke Baseline](#lampiran--usulan-penambahan-ke-baseline)

---

# A. System Overview

## A.1 System Architecture Overview

| Aspek | Spesifikasi | Status |
|---|---|---|
| Pola arsitektur | Modular monolith: satu codebase, modul dipisah per domain (M-01 s.d. M-16) | RECOMMENDED |
| Aplikasi web | Next.js (TypeScript) untuk UI publik, area peserta, area admin, serta REST API `/api/v1` | RECOMMENDED |
| Worker | Proses Node.js terpisah dari codebase yang sama untuk job latar belakang (auto-submit, expiry pembayaran, scoring, ranking, sertifikat, email, ekspor) | RECOMMENDED |
| Database | PostgreSQL sebagai sumber kebenaran transaksi (jawaban, pembayaran, hasil, ranking) | RECOMMENDED |
| Cache & queue | Redis untuk cache paket soal, rate limiting, antrean job, cache leaderboard | RECOMMENDED |
| Penyimpanan file | Object storage (kompatibel S3) untuk buku panduan, gambar soal, bukti syarat, sertifikat PDF, foto merchandise | RECOMMENDED |
| Edge | CDN + WAF + DDoS protection di depan aplikasi | RECOMMENDED |
| Waktu | Server menyimpan UTC; tampilan WIB dengan label zona waktu (WV-33) | RECOMMENDED |

**Alasan pemilihan modular monolith:** domain bisnis belum stabil (banyak butir TBD), tim pengembang diperkirakan kecil, dan target beban (3.000 peserta bersamaan) dapat dilayani oleh beberapa instance aplikasi stateless di belakang load balancer. Microservices menambah kompleksitas operasional tanpa manfaat yang sepadan pada tahap ini. Kapasitas tetap harus dibuktikan melalui load testing (lihat bagian J).

**Karakter beban yang menentukan desain (estimasi, perlu divalidasi load test):**

| Momen | Pola beban | Strategi |
|---|---|---|
| Pembukaan pendaftaran | Lonjakan registrasi & login | Rate limit, form ringan, email asinkron |
| Ujian dimulai (mode serentak) | Hingga 3.000 permintaan mulai sesi + ambil paket soal dalam rentang menit | Paket soal di-cache Redis, dikirim sekali per sesi; gambar via CDN |
| Selama ujian | Autosave per perubahan jawaban + heartbeat berkala | Endpoint ringan, idempoten, tulis tunggal per jawaban |
| Akhir window | Lonjakan submit + auto-submit | Submit idempoten; scoring diantrikan ke worker |
| Pengumuman H+1 | Lonjakan akses hasil & leaderboard | Snapshot ranking di-cache; sertifikat sebagai file statis |

## A.2 System Context Diagram

```mermaid
flowchart LR
    G["Pengunjung (GUEST)"] -->|"Informasi, registrasi, verifikasi sertifikat"| SYS
    P["Peserta"] -->|"Pendaftaran, pembayaran, ujian, hasil, sertifikat"| SYS
    ST["Staf: Panitia, Examiner, Super Admin"] -->|"Pengelolaan event, soal, hasil"| SYS
    SYS["Platform Aksara Champion"]
    SYS -->|"Buat tagihan QRIS, inquiry status"| PAY["Provider QRIS (Dana / aggregator) - TBD DEC-06"]
    PAY -->|"Webhook status pembayaran"| SYS
    SYS -->|"Redirect URL checkout"| OO["Orderonline.id"]
    SYS -->|"Email transaksional"| MAIL["Email Service"]
    SYS -->|"Simpan & sajikan file"| OBJ["Object Storage + CDN"]
    ST -.->|"Pengumuman manual"| SOC["Instagram & WhatsApp"]
```

Catatan: interaksi dengan Instagram dan WhatsApp dilakukan manual oleh panitia (FC-06); sistem hanya menyediakan data ekspor (API-LOY-04). Integrasi API Orderonline.id tidak diasumsikan (DEC-20).

## A.3 System Component Diagram

```mermaid
flowchart TB
    subgraph EDGE["Edge"]
        CDN["CDN + WAF + DDoS Protection"]
    end
    subgraph APP["Aplikasi Next.js (N instance, stateless)"]
        UI["UI: Publik, Peserta, Admin"]
        API["REST API /api/v1"]
        subgraph MOD["Modul Domain"]
            M01["M-01 Public"]
            M02["M-02 Auth"]
            M03["M-03 Profile & Dashboard"]
            M04["M-04 Master Data"]
            M05["M-05 Competition"]
            M06["M-06 Registration"]
            M07["M-07 Payment"]
            M08["M-08 Question Bank"]
            M09["M-09 Exam Engine"]
            M10["M-10 Scoring"]
            M11["M-11 Ranking"]
            M12["M-12 Certificate"]
            M13["M-13 Announcement & Notification"]
            M14["M-14 Merchandise"]
            M15["M-15 Loyalty"]
            M16["M-16 Administration"]
        end
    end
    subgraph WRK["Worker Node.js"]
        J1["Auto-submit & expiry"]
        J2["Scoring & Ranking"]
        J3["Sertifikat PDF"]
        J4["Email & Ekspor"]
    end
    LB["Load Balancer"]
    PG[("PostgreSQL + Connection Pooler")]
    RD[("Redis: cache, queue, rate limit")]
    OBJ[("Object Storage")]
    CDN --> LB --> UI
    LB --> API
    API --> MOD
    MOD --> PG
    MOD --> RD
    MOD --> OBJ
    RD --> WRK
    WRK --> PG
    WRK --> OBJ
```

## A.4 Application Architecture

| Lapisan | Tanggung jawab | Aturan |
|---|---|---|
| Presentation (UI) | Halaman publik, peserta, admin; responsive | Tidak menyimpan logika bisnis kritis; tidak pernah menerima kunci jawaban |
| API layer | Autentikasi, otorisasi, validasi input, rate limiting, format respons | Semua endpoint di bawah `/api/v1`, mengikuti katalog API baseline §9 |
| Domain/service layer per modul | Aturan bisnis (BRL), state machine (pendaftaran, pembayaran, sesi ujian, ranking run) | Modul hanya mengakses tabel miliknya; akses lintas modul melalui service, bukan query langsung |
| Data access | ORM/query ke PostgreSQL, transaksi | Transaksi eksplisit untuk perubahan status kritis |
| Job layer (worker) | Proses asinkron dan terjadwal | Job idempoten, dapat diulang, dengan retry & dead-letter |
| Integration adapters | Provider QRIS, email, storage | Adapter dapat diganti tanpa mengubah domain (DEC-06) |

**State machine utama:**

| Entitas | Status | Referensi |
|---|---|---|
| registrations | DRAFT → (FREE: PENDING_REVIEW → ACTIVE / REJECTED; mode AUTO_APPROVE langsung ACTIVE) / (VIP: AWAITING_PAYMENT → ACTIVE setelah PAID) ; CANCELLED. ACTIVE = eligible ujian | FLW-08, FLW-09 |
| payments | PENDING → PROCESSING → PAID / FAILED / EXPIRED / CANCELLED | FLW-10, FLW-11, FLW-12 |
| exam_sessions | (NOT_STARTED = status turunan tampilan, belum ada baris sesi) → IN_PROGRESS → SUBMITTED (submit_type MANUAL/AUTO/ADMIN) → SCORED ; VOID | FLW-14 s.d. FLW-18 |
| ranking_runs | DRAFT → PUBLISHED → SUPERSEDED | FLW-19 |
| certificates | PENDING → ISSUED / FAILED ; ISSUED → REVOKED | FLW-21 |

> Nama status di atas mengikuti daftar status resmi pada Requirement-Baseline §12 (RECOMMENDED); rincian kolom di Database-Specification.

## A.5 Integration Architecture

| Integrasi | Arah | Mekanisme | Data | Status |
|---|---|---|---|---|
| Provider QRIS (Dana / aggregator) | Keluar & masuk | Opsi 1: QRIS dinamis via API provider + webhook bertanda tangan + inquiry status. Opsi 2: QRIS statis + verifikasi manual panitia (API-PAY-05) | Referensi transaksi, nominal, status | TBD (DEC-06); kedua opsi didukung melalui adapter |
| Orderonline.id | Keluar (redirect) | Tautan checkout per produk dibuka di tab baru; klik dicatat (API-MERCH-03) | URL produk | CONFIRMED (FC-05); API status pesanan TBD (DEC-20) |
| Email service | Keluar | API pengiriman email transaksional melalui worker | Verifikasi, reset password, konfirmasi, pengumuman | RECOMMENDED |
| Object storage + CDN | Keluar | Unggah via presigned URL (API-PART-05); unduh via signed URL | File panduan, gambar soal, bukti syarat, PDF sertifikat | RECOMMENDED |
| Instagram & WhatsApp | Manual | Panitia memakai data ekspor (API-LOY-04) | Daftar leaderboard loyalty | CONFIRMED (FC-06), manual |
| WhatsApp API otomatis | — | Tidak dibangun pada rilis awal | — | Won't (for now), TBD (DEC-17) |

```mermaid
sequenceDiagram
    participant P as Peserta
    participant S as Platform
    participant Q as Provider QRIS
    P->>S: Buat tagihan VIP (API-PAY-01)
    S->>Q: Create QRIS (opsi dinamis)
    Q-->>S: QR string + referensi
    S-->>P: Tampilkan QR + batas waktu
    P->>Q: Bayar via aplikasi e-wallet/bank
    Q->>S: Webhook status (API-PAY-03)
    S->>S: Verifikasi signature + idempotency
    S->>Q: Inquiry status (konfirmasi)
    Q-->>S: PAID
    S-->>P: Status PAID (API-PAY-02 / notifikasi)
```

## A.6 System Actors

| Aktor | Kode | Interaksi utama | Status |
|---|---|---|---|
| Pengunjung | GUEST | Website publik, registrasi, login, verifikasi sertifikat | CONFIRMED |
| Peserta | PESERTA | Profil, pendaftaran event, pembayaran, ujian, hasil, sertifikat, merchandise, loyalty | CONFIRMED |
| Panitia | PANITIA | Event, pendaftaran, review syarat Gratis, verifikasi pembayaran manual, monitoring ujian, ranking, sertifikat, pengumuman, merchandise, loyalty, laporan | PROVISIONAL |
| Examiner | EXAMINER | Bank soal dan paket soal; tanpa akses data pembayaran | PROVISIONAL |
| Super Admin | SUPER_ADMIN | Seluruh hak, user staf, pengaturan, audit log, anulir soal, rescore, perpanjangan waktu | PROVISIONAL |
| Sistem | SYSTEM | Job terjadwal dan asinkron | — |
| Provider QRIS | EXT-PAY | Webhook & inquiry | TBD (DEC-06) |
| Orderonline.id | EXT-ORDER | Tujuan redirect | CONFIRMED |
| Email service | EXT-MAIL | Pengiriman email | RECOMMENDED |

## A.7 Permission Model

| Prinsip | Spesifikasi |
|---|---|
| Model | Role-Based Access Control dengan 4 peran tetap (`users.role`) dan matriks izin di kode aplikasi (Baseline §8.2) |
| Least privilege | Setiap endpoint menyatakan peran yang diizinkan (Baseline §9); default menolak |
| Ownership check | Endpoint peserta (registrasi, pembayaran, sesi ujian, sertifikat) memverifikasi bahwa sumber daya milik pengguna yang login |
| Pemisahan tugas | EXAMINER tidak dapat melihat pembayaran/data pribadi lengkap; PANITIA tidak dapat mengubah soal terkunci; aksi kritis (anulir soal, rescore, perpanjangan waktu, kelola user staf) hanya SUPER_ADMIN |
| MFA | Wajib untuk akun staf (F-008, RECOMMENDED) |
| Audit | Seluruh aksi staf yang mengubah data tercatat di `audit_logs` |

Ringkasan hak akses per area:

| Area | GUEST | PESERTA | PANITIA | EXAMINER | SUPER_ADMIN |
|---|:-:|:-:|:-:|:-:|:-:|
| Website publik & verifikasi sertifikat | ✔ | ✔ | ✔ | ✔ | ✔ |
| Pendaftaran, pembayaran, ujian (milik sendiri) | — | ✔ | — | — | — |
| Kelola event & master data | — | — | ✔ | — | ✔ |
| Kelola soal & paket soal | — | — | Lihat status, kunci paket | ✔ | ✔ |
| Review syarat Gratis, verifikasi pembayaran manual | — | — | ✔ | — | ✔ |
| Ranking (hitung, publikasi, ekspor) | — | — | ✔ | — | ✔ |
| Anulir soal, rescore, perpanjangan waktu | — | — | — | — | ✔ |
| User staf, pengaturan, audit log | — | — | — | — | ✔ |

Matriks lengkap per endpoint: lihat **Role Permission Matrix** pada [04-TECHNICAL/Security-Specification.md](../04-TECHNICAL/Security-Specification.md).

---

# B. Functional Flow

Bagian ini mendefinisikan 25 alur fungsional (FLW-01 s.d. FLW-25). Setiap alur memuat starting point, process, decision, success condition, failure condition, alternative flow, ending point, diagram Mermaid, dan rujukan ke fitur (F), API, serta tabel.

**Keterkaitan dengan flowchart client:**

| Flowchart client | Alur FSD |
|---|---|
| FC-01 Discovery, Log in, Register | FLW-01, FLW-02, FLW-03 |
| FC-02 Data registrasi | FLW-02 |
| FC-03 Dashboard (3 cabang) | FLW-05 |
| FC-04 Pilih Event → Panduan → Mapel → Jenis → Gratis/VIP → My Competition | FLW-06, FLW-07, FLW-08, FLW-09, FLW-10, FLW-13 |
| FC-05 Merchandise | FLW-23 |
| FC-06 Loyalty | FLW-24 |
| FC-07 Event berlangsung | FLW-14 s.d. FLW-17 |
| FC-08 Pengumuman hasil & sertifikat | FLW-19, FLW-21 |
| FC-09 Offering merchandise | FLW-23 |

Penambahan langkah di luar flowchart client (mis. verifikasi email, cek perangkat, verifikasi sertifikat) ditandai RECOMMENDED dan tidak mengubah urutan proses client.

---

## FLW-01 — Public Website Flow

| Elemen | Deskripsi |
|---|---|
| Starting point | Pengunjung membuka aksarachampions.com (WV-02, domain TBD DEC-22) |
| Process | Melihat landing page, informasi kompetisi, jenjang & mapel, jadwal, aturan, FAQ, kontak, pengumuman publik |
| Decision | Sudah punya akun? Ingin memverifikasi sertifikat? |
| Success condition | Pengunjung memperoleh informasi dan diarahkan ke Login atau Registrasi |
| Failure condition | Konten event belum diterbitkan → tampil empty state "Event akan segera diumumkan"; gangguan server → halaman error statis dari CDN |
| Alternative flow | Pengunjung memverifikasi sertifikat (FLW-22); pengunjung mengunduh buku panduan event |
| Ending point | Halaman Login, Registrasi, atau keluar |
| Status | CONFIRMED (FC-01); konten PROVISIONAL |
| Rujukan | F-001, F-002, F-003; API-COMP-01, API-COMP-02, API-COMP-03, API-SUBJ-01, API-SUBJ-02, API-NTF-03; tabel competitions, education_levels, subjects, announcements |

```mermaid
flowchart TD
    A(["Mulai"]) --> B["Masuk website aksarachampions.com"]
    B --> C["Landing page"]
    C --> D["Lihat informasi: event, jenjang & mapel, jadwal, aturan, FAQ, kontak"]
    D --> E{"Tindakan pengunjung?"}
    E -->|"Verifikasi sertifikat"| F["Alur verifikasi sertifikat FLW-22"]
    E -->|"Unduh buku panduan"| G["Unduh PDF panduan event"]
    E -->|"Lanjut ke akun"| H{"Sudah punya akun?"}
    H -->|"Belum"| I["Registrasi FLW-02"]
    H -->|"Sudah"| J["Login FLW-03"]
    G --> E
    F --> K(["Selesai"])
    I --> J
    J --> K
```

---

## FLW-02 — Registration Flow (Registrasi Akun)

| Elemen | Deskripsi |
|---|---|
| Starting point | Pengunjung memilih "Daftar" pada FLW-01 |
| Process | Mengisi 6 data FC-02 (email, nama lengkap, alamat lengkap, nomor WhatsApp, asal sekolah/kampus, password) + jenjang & kelas (RECOMMENDED, DEC-16) + persetujuan kebijakan privasi/wali (RECOMMENDED, DEC-27); sistem memvalidasi, membuat akun berstatus PENDING_VERIFICATION, mengirim email verifikasi |
| Decision | Input valid? Email sudah terdaftar? Token verifikasi valid dan belum kedaluwarsa? |
| Success condition | Akun berstatus ACTIVE setelah email diverifikasi |
| Failure condition | Validasi gagal → pesan per field; email terdaftar → pesan generik dan tawaran login/reset; token kedaluwarsa → tawaran kirim ulang; rate limit terlampaui → HTTP 429 |
| Alternative flow | Kirim ulang email verifikasi (API-AUTH-03); peserta di bawah umur mencentang persetujuan wali (DEC-27) |
| Ending point | Halaman login dengan pesan "Akun aktif" |
| Status | CONFIRMED (data FC-02); verifikasi email RECOMMENDED |
| Rujukan | F-004, F-005, F-009, F-049; API-AUTH-01, API-AUTH-02, API-AUTH-03; tabel users, participant_profiles, auth_tokens, audit_logs |

```mermaid
flowchart TD
    A(["Mulai: klik Daftar"]) --> B["Isi form: email, nama, alamat, WhatsApp, sekolah/kampus, password, jenjang & kelas"]
    B --> C{"Validasi input lolos?"}
    C -->|"Tidak"| B1["Tampilkan error per field"] --> B
    C -->|"Ya"| D{"Email sudah terdaftar?"}
    D -->|"Ya"| D1["Pesan: gunakan login atau reset password"] --> Z1(["Selesai"])
    D -->|"Tidak"| E["Buat akun PENDING_VERIFICATION + hash password"]
    E --> F["Kirim email verifikasi (worker)"]
    F --> G["Peserta klik tautan verifikasi"]
    G --> H{"Token valid & belum kedaluwarsa?"}
    H -->|"Tidak"| H1["Tawarkan kirim ulang verifikasi"] --> F
    H -->|"Ya"| I["Akun ACTIVE"]
    I --> J(["Selesai: ke halaman Login"])
```

---

## FLW-03 — Authentication Flow

| Elemen | Deskripsi |
|---|---|
| Starting point | Pengguna membuka halaman Login |
| Process | Memasukkan email & password; sistem memeriksa kredensial, status akun, dan (untuk staf) MFA; membuat sesi server-side (`user_sessions`) dengan cookie HttpOnly |
| Decision | Kredensial valid? Akun ACTIVE? Peran staf (MFA wajib)? Batas percobaan terlampaui? |
| Success condition | Sesi aktif; peserta diarahkan ke Dashboard, staf ke Admin Dashboard |
| Failure condition | Kredensial salah → pesan generik; akun belum terverifikasi → tawaran kirim ulang verifikasi; akun dinonaktifkan → pesan hubungi panitia; percobaan berlebih → penguncian sementara / HTTP 429 |
| Alternative flow | Lupa password (FLW-04); setup MFA pertama kali untuk staf (API-AUTH-09) |
| Ending point | Dashboard sesuai peran, atau tetap di halaman Login |
| Status | CONFIRMED (FC-01); MFA staf RECOMMENDED |
| Rujukan | F-006, F-008; API-AUTH-04, API-AUTH-05, API-AUTH-08, API-AUTH-09, API-AUTH-10; tabel users, user_sessions, audit_logs |

```mermaid
flowchart TD
    A(["Mulai: halaman Login"]) --> B["Input email & password"]
    B --> C{"Rate limit / lockout aktif?"}
    C -->|"Ya"| C1["Tolak sementara (429)"] --> Z(["Selesai"])
    C -->|"Tidak"| D{"Kredensial valid?"}
    D -->|"Tidak"| D1["Pesan generik, catat percobaan gagal"] --> B
    D -->|"Ya"| E{"Status akun?"}
    E -->|"PENDING_VERIFICATION"| E1["Tawarkan kirim ulang verifikasi"] --> Z
    E -->|"SUSPENDED"| E2["Pesan akun dinonaktifkan"] --> Z
    E -->|"ACTIVE"| F{"Peran staf?"}
    F -->|"Ya"| G{"MFA terverifikasi?"}
    G -->|"Tidak"| G1["Minta kode MFA"] --> G
    G -->|"Ya"| H["Buat sesi, ke Admin Dashboard"]
    F -->|"Tidak (PESERTA)"| I["Buat sesi, ke Dashboard Peserta"]
    H --> Z
    I --> Z
```

---

## FLW-04 — Password Reset Flow

| Elemen | Deskripsi |
|---|---|
| Starting point | Pengguna memilih "Lupa password" |
| Process | Memasukkan email; sistem selalu menampilkan pesan netral; jika email terdaftar, token reset (hash disimpan, masa berlaku terbatas) dikirim via email; pengguna menetapkan password baru; seluruh sesi lama dicabut |
| Decision | Email terdaftar? Token valid, belum dipakai, belum kedaluwarsa? Password baru memenuhi kebijakan? |
| Success condition | Password diperbarui, token ditandai terpakai, sesi lama dicabut, email notifikasi perubahan terkirim |
| Failure condition | Token tidak valid/kedaluwarsa → minta tautan baru; password lemah → error validasi; permintaan berlebih → 429 |
| Alternative flow | Pengguna yang sedang login mengganti password melalui Account Settings (API-PART-03) |
| Ending point | Halaman Login |
| Status | RECOMMENDED |
| Rujukan | F-007; API-AUTH-06, API-AUTH-07, API-PART-03; tabel users, auth_tokens, user_sessions, audit_logs |

```mermaid
flowchart TD
    A(["Mulai: Lupa password"]) --> B["Input email"]
    B --> C["Tampilkan pesan netral: jika terdaftar, email dikirim"]
    C --> D{"Email terdaftar & aktif?"}
    D -->|"Tidak"| Z(["Selesai"])
    D -->|"Ya"| E["Buat token reset (hash, kedaluwarsa) dan kirim email"]
    E --> F["Pengguna buka tautan"]
    F --> G{"Token valid?"}
    G -->|"Tidak"| G1["Pesan token tidak valid, minta tautan baru"] --> B
    G -->|"Ya"| H["Input password baru"]
    H --> I{"Memenuhi kebijakan password?"}
    I -->|"Tidak"| H
    I -->|"Ya"| J["Simpan hash baru, tandai token terpakai, cabut semua sesi"]
    J --> K["Kirim email notifikasi perubahan"]
    K --> L(["Selesai: ke Login"])
```

---

## FLW-05 — Participant Dashboard Flow

| Elemen | Deskripsi |
|---|---|
| Starting point | Peserta berhasil login (FLW-03) |
| Process | Sistem menampilkan ringkasan: status pendaftaran, jadwal ujian terdekat, pengumuman, notifikasi, dan tiga cabang utama sesuai FC-03: **Pilih Event**, **Menu Merchandise**, **Leaderboard Poin Loyalti**; serta akses My Competition, hasil, sertifikat, profil |
| Decision | Profil lengkap (jenjang terisi)? Cabang mana yang dipilih? |
| Success condition | Peserta masuk ke alur yang dipilih |
| Failure condition | Data dashboard gagal dimuat → error state dengan tombol coba lagi; sesi kedaluwarsa → kembali ke Login |
| Alternative flow | Profil belum lengkap → banner wajib melengkapi profil sebelum mendaftar event |
| Ending point | FLW-06 (Pilih Event), FLW-23 (Merchandise), FLW-24 (Loyalty), FLW-13 (My Competition), atau halaman lain |
| Status | CONFIRMED (FC-03) |
| Rujukan | F-010, F-009; API-PART-04, API-PART-01, API-NTF-01, API-NTF-03; tabel participant_profiles, registrations, notifications, announcements |

```mermaid
flowchart TD
    A(["Mulai: login berhasil"]) --> B["Muat dashboard: status pendaftaran, jadwal, pengumuman, notifikasi"]
    B --> C{"Profil lengkap?"}
    C -->|"Tidak"| C1["Banner: lengkapi profil"] --> C2["Halaman Profil"] --> B
    C -->|"Ya"| D{"Pilih menu"}
    D -->|"Pilih Event"| E["FLW-06 Competition Selection"]
    D -->|"Menu Merchandise"| F["FLW-23 Merchandise"]
    D -->|"Leaderboard Poin Loyalti"| G["FLW-24 Loyalty"]
    D -->|"My Competition"| H["FLW-13 My Competition"]
    D -->|"Hasil / Sertifikat"| I["Halaman Hasil / Sertifikat"]
    E --> Z(["Selesai"])
    F --> Z
    G --> Z
    H --> Z
    I --> Z
```

---

## FLW-06 — Competition Selection Flow (Pilih Event & Baca Buku Panduan)

| Elemen | Deskripsi |
|---|---|
| Starting point | Peserta memilih "Pilih Event" di dashboard |
| Process | Sistem menampilkan event berstatus terbit dengan pendaftaran terbuka sesuai jenjang peserta; peserta memilih event; sistem menampilkan detail dan **Buku Panduan Event** (FC-04); peserta menyatakan telah membaca panduan |
| Decision | Ada event terbuka? Peserta sudah terdaftar di event ini? Periode pendaftaran masih dibuka? Peserta menyatakan telah membaca panduan? |
| Success condition | Peserta lanjut ke pemilihan mapel (FLW-07) |
| Failure condition | Tidak ada event → empty state; pendaftaran ditutup → pesan dan tombol kembali; sudah terdaftar → diarahkan ke detail pendaftaran/My Competition |
| Alternative flow | Peserta mengunduh panduan dan kembali nanti |
| Ending point | FLW-07 atau Dashboard |
| Status | CONFIRMED (FC-04); konfirmasi baca panduan RECOMMENDED |
| Rujukan | F-011; API-COMP-01, API-COMP-02, API-COMP-03, API-REG-02; tabel competitions, competition_subjects, registrations |

```mermaid
flowchart TD
    A(["Mulai: Pilih Event"]) --> B["Daftar event terbuka sesuai jenjang"]
    B --> C{"Ada event terbuka?"}
    C -->|"Tidak"| C1["Empty state: belum ada event"] --> Z(["Selesai: Dashboard"])
    C -->|"Ya"| D["Peserta memilih event"]
    D --> E{"Sudah terdaftar di event ini?"}
    E -->|"Ya"| E1["Arahkan ke detail pendaftaran / My Competition"] --> Z
    E -->|"Tidak"| F{"Periode pendaftaran dibuka?"}
    F -->|"Tidak"| F1["Pesan pendaftaran ditutup"] --> Z
    F -->|"Ya"| G["Tampilkan detail & Buku Panduan Event"]
    G --> H{"Peserta menyatakan telah membaca panduan?"}
    H -->|"Belum"| G
    H -->|"Ya"| I(["Lanjut FLW-07 Pilih Mapel"])
```

---

## FLW-07 — Subject Selection Flow (Pilih Mata Pelajaran)

| Elemen | Deskripsi |
|---|---|
| Starting point | Peserta selesai membaca panduan (FLW-06) |
| Process | Sistem menampilkan mapel event sesuai jenjang peserta (dari `competition_subjects` × `subjects`); peserta memilih mapel; sistem memvalidasi jumlah terhadap batas (WV-10: Gratis 5, VIP 5, configurable) dan bentrok jadwal; sistem membuat/memperbarui pendaftaran DRAFT |
| Decision | Minimal 1 mapel dipilih? Jumlah ≤ batas? Ada bentrok jadwal antar-mapel? |
| Success condition | Pendaftaran DRAFT tersimpan dengan daftar mapel |
| Failure condition | Melebihi batas → pesan "maksimal N mapel"; bentrok jadwal → peringatan dan blokir (mode serentak) |
| Alternative flow | Peserta mengubah pilihan mapel sebelum terkunci (API-REG-04; titik kunci TBD DEC-30) |
| Ending point | FLW-08 atau FLW-09 melalui pemilihan jenis pendaftaran |
| Status | CONFIRMED (urutan FC-04); batas PROVISIONAL (WV-10); aturan bentrok jadwal TBD (DEC-11) |
| Rujukan | F-012, F-013; API-SUBJ-02, API-REG-01, API-REG-04; tabel competition_subjects, subjects, registrations, registration_subjects |

Catatan: batas mapel Gratis dan VIP sama-sama 5 menurut catatan client; karena batas dapat berbeda per jenis, validasi akhir jumlah mapel dilakukan kembali setelah jenis pendaftaran dipilih.

```mermaid
flowchart TD
    A(["Mulai: dari FLW-06"]) --> B["Tampilkan mapel event sesuai jenjang peserta"]
    B --> C["Peserta memilih mapel"]
    C --> D{"Minimal 1 mapel?"}
    D -->|"Tidak"| C
    D -->|"Ya"| E{"Jumlah <= batas maksimum?"}
    E -->|"Tidak"| E1["Pesan: maksimal N mapel"] --> C
    E -->|"Ya"| F{"Bentrok jadwal?"}
    F -->|"Ya"| F1["Peringatan bentrok, minta ubah pilihan"] --> C
    F -->|"Tidak"| G["Simpan pendaftaran DRAFT + mapel"]
    G --> H{"Pilih jenis pendaftaran"}
    H -->|"Gratis"| I(["FLW-08 Free Registration"])
    H -->|"VIP"| J(["FLW-09 VIP Registration"])
```

---

## FLW-08 — Free Registration Flow (Pendaftaran Gratis)

| Elemen | Deskripsi |
|---|---|
| Starting point | Peserta memilih jenis "Gratis" pada FLW-07 |
| Process | Sistem menampilkan daftar syarat Gratis event (`free_requirements`; tipe checkbox/upload/link/teks); peserta melengkapi syarat (unggahan via presigned URL); peserta mengajukan pendaftaran; sesuai mode event: auto-approve atau review panitia |
| Decision | Semua syarat wajib terpenuhi? Mode review (auto/manual)? Panitia menyetujui? |
| Success condition | Pendaftaran ACTIVE → mapel tampil di My Competition; notifikasi dikirim |
| Failure condition | Syarat belum lengkap → tombol ajukan nonaktif; REJECTED → alasan ditampilkan, peserta dapat memperbaiki dan mengajukan ulang selama periode pendaftaran; file tidak valid (tipe/ukuran) → ditolak |
| Alternative flow | Peserta beralih ke VIP sebelum pengajuan (upgrade setelah pengajuan: TBD DEC-29) |
| Ending point | FLW-13 My Competition, atau tetap di halaman pendaftaran |
| Status | CONFIRMED (FC-04 "Lengkapi syarat"); isi syarat TBD (DEC-09); mode review RECOMMENDED |
| Rujukan | F-013, F-014; API-REG-05, API-REG-06, API-REG-08, API-REG-09, API-PART-05; tabel free_requirements, registration_requirement_submissions, registrations, notifications, audit_logs |

```mermaid
flowchart TD
    A(["Mulai: pilih Gratis"]) --> B["Tampilkan syarat Gratis event"]
    B --> C["Peserta melengkapi syarat dan unggah bukti"]
    C --> D{"Semua syarat wajib lengkap?"}
    D -->|"Tidak"| C
    D -->|"Ya"| E["Ajukan pendaftaran: SUBMITTED"]
    E --> F{"Mode review event?"}
    F -->|"Auto-approve"| G["Status ACTIVE"]
    F -->|"Review panitia"| H["Status PENDING_REVIEW"]
    H --> I{"Panitia menyetujui?"}
    I -->|"Ya"| G
    I -->|"Tidak"| J["Status REJECTED + alasan, notifikasi"]
    J --> K{"Periode pendaftaran masih dibuka?"}
    K -->|"Ya"| C
    K -->|"Tidak"| Z1(["Selesai: tidak terdaftar"])
    G --> L["Notifikasi: pendaftaran disetujui"]
    L --> M(["Selesai: FLW-13 My Competition"])
```

---

## FLW-09 — VIP Registration Flow (Pendaftaran VIP)

| Elemen | Deskripsi |
|---|---|
| Starting point | Peserta memilih jenis "VIP" pada FLW-07 |
| Process | Sistem menampilkan ringkasan pendaftaran (event, mapel, harga VIP Rp30.000 configurable — WV-08), syarat & ketentuan termasuk **tanpa refund** (WV-14); peserta menyetujui S&K dan mengajukan; status AWAITING_PAYMENT; masuk ke FLW-10 |
| Decision | Peserta menyetujui S&K? Pembayaran PAID sebelum batas waktu? |
| Success condition | Pembayaran PAID → pendaftaran ACTIVE → mapel tampil di My Competition |
| Failure condition | S&K tidak disetujui → tidak dapat lanjut; pembayaran gagal/kedaluwarsa → FLW-11 |
| Alternative flow | Voucher (F-018) — TBD DEC-19, tidak aktif pada rilis awal; peserta kembali ke Gratis sebelum membayar |
| Ending point | FLW-13 My Competition atau FLW-11 |
| Status | CONFIRMED (FC-04 "Melakukan Pembayaran VIP"); harga PROVISIONAL (DEC-02); benefit VIP TBD (DEC-10) |
| Rujukan | F-013, F-015, F-018; API-REG-06, API-PAY-01; tabel registrations, registration_subjects, payments |

```mermaid
flowchart TD
    A(["Mulai: pilih VIP"]) --> B["Ringkasan: event, mapel, harga VIP"]
    B --> C["Tampilkan S&K termasuk tanpa refund"]
    C --> D{"Setuju S&K?"}
    D -->|"Tidak"| D1["Kembali ke pemilihan jenis"] --> Z1(["Selesai"])
    D -->|"Ya"| E["Ajukan: status AWAITING_PAYMENT"]
    E --> F["FLW-10 Payment Flow"]
    F --> G{"Pembayaran PAID?"}
    G -->|"Ya"| H["Pendaftaran CONFIRMED + notifikasi"]
    G -->|"Tidak"| I["FLW-11 Payment Failure Flow"]
    H --> J(["Selesai: FLW-13 My Competition"])
    I --> Z1
```

---

## FLW-10 — Payment Flow (Pembayaran VIP via QRIS)

| Elemen | Deskripsi |
|---|---|
| Starting point | Pendaftaran VIP berstatus AWAITING_PAYMENT |
| Process | Peserta menekan "Bayar"; sistem membuat transaksi `payments` (PENDING) dengan referensi unik dan `expires_at` (durasi TBD) secara idempoten (satu transaksi aktif per pendaftaran); adapter provider menghasilkan QRIS; peserta membayar; status diperbarui hanya melalui webhook terverifikasi + inquiry (FLW-12) atau verifikasi manual panitia; halaman pembayaran melakukan polling status (API-PAY-02) |
| Decision | Transaksi aktif sudah ada? Mode provider: QRIS dinamis atau QRIS statis? Status akhir? |
| Success condition | `payments.status = PAID`, invoice terbit, pendaftaran ACTIVE |
| Failure condition | Provider tidak merespons → status tetap PENDING, peserta dapat mencoba lagi; kedaluwarsa → EXPIRED; ditolak → FAILED (FLW-11) |
| Alternative flow | Mode QRIS statis: peserta membayar ke QRIS statis Dana dan mengunggah bukti; panitia memverifikasi dengan mutasi/laporan merchant (API-PAY-05) — bukti dari peserta bukan dasar otomatis status PAID |
| Ending point | Pendaftaran CONFIRMED atau FLW-11 |
| Status | PROVISIONAL (QRIS by Dana, WV-12); mekanisme TBD (DEC-06) |
| Rujukan | F-015, F-016, F-017; API-PAY-01, API-PAY-02, API-PAY-05, API-PAY-07; tabel payments, payment_webhooks, registrations, audit_logs |

```mermaid
flowchart TD
    A(["Mulai: klik Bayar"]) --> B{"Transaksi aktif sudah ada?"}
    B -->|"Ya"| C["Tampilkan transaksi yang sama (idempoten)"]
    B -->|"Tidak"| D["Buat payments PENDING + referensi + expires_at"]
    D --> E{"Mode provider (DEC-06)"}
    E -->|"QRIS dinamis"| F["Adapter minta QR ke provider, status PROCESSING"]
    E -->|"QRIS statis"| G["Tampilkan QRIS statis + instruksi unggah bukti"]
    C --> H["Peserta membayar"]
    F --> H
    G --> H
    H --> I{"Sumber konfirmasi"}
    I -->|"Webhook"| J["FLW-12 Payment Webhook"]
    I -->|"Verifikasi manual panitia"| K["Panitia cocokkan dengan laporan merchant"]
    J --> L{"Status terverifikasi?"}
    K --> L
    L -->|"PAID"| M["Set PAID, terbitkan invoice, pendaftaran ACTIVE"]
    L -->|"FAILED / EXPIRED"| N["FLW-11 Payment Failure"]
    M --> Z(["Selesai"])
    N --> Z
```

---

## FLW-11 — Payment Failure Flow

| Elemen | Deskripsi |
|---|---|
| Starting point | Transaksi berstatus FAILED, EXPIRED, atau CANCELLED |
| Process | Worker menandai transaksi yang melewati `expires_at` sebagai EXPIRED; sistem memberi notifikasi; pendaftaran tetap AWAITING_PAYMENT selama periode pendaftaran; peserta dapat membuat transaksi baru |
| Decision | Periode pendaftaran masih dibuka? Webhook PAID terlambat datang untuk transaksi EXPIRED? |
| Success condition | Peserta membuat transaksi baru dan menyelesaikan pembayaran (kembali ke FLW-10) |
| Failure condition | Periode pendaftaran tutup → pendaftaran CANCELLED, peserta diberi informasi |
| Alternative flow | **Pembayaran terlambat**: webhook PAID untuk transaksi EXPIRED tetap dicatat; transaksi ditandai untuk review panitia (bukan otomatis CONFIRMED jika sudah ada transaksi PAID lain) untuk mencegah pembayaran ganda tanpa penanganan. Karena tanpa refund (WV-14), penanganan pembayaran ganda/terlambat memerlukan SOP panitia (TBD, DEC-06) |
| Ending point | FLW-10 (transaksi baru) atau pendaftaran CANCELLED |
| Status | RECOMMENDED; SOP pembayaran ganda TBD |
| Rujukan | F-015, F-016; API-PAY-01, API-PAY-02, API-PAY-04; tabel payments, payment_webhooks, registrations, notifications |

```mermaid
flowchart TD
    A(["Mulai: transaksi FAILED / EXPIRED / CANCELLED"]) --> B["Kirim notifikasi ke peserta"]
    B --> C{"Periode pendaftaran masih dibuka?"}
    C -->|"Ya"| D["Tampilkan tombol Bayar ulang"]
    D --> E(["FLW-10 transaksi baru"])
    C -->|"Tidak"| F["Pendaftaran CANCELLED"]
    F --> Z(["Selesai"])
    G(["Webhook PAID datang untuk transaksi EXPIRED"]) --> H{"Sudah ada transaksi PAID lain?"}
    H -->|"Tidak"| I["Tandai untuk review panitia, dapat dikonfirmasi manual"]
    H -->|"Ya"| J["Tandai pembayaran ganda, tangani sesuai SOP (TBD)"]
    I --> Z
    J --> Z
```

---

## FLW-12 — Payment Webhook Flow

| Elemen | Deskripsi |
|---|---|
| Starting point | Provider mengirim callback ke API-PAY-03 |
| Process | Simpan payload mentah ke `payment_webhooks`; verifikasi signature/IP sesuai spesifikasi provider; cek idempotensi (ID event provider); cocokkan referensi & nominal; lakukan inquiry status ke provider; terapkan transisi status yang sah dalam satu transaksi database; kembalikan HTTP 2xx |
| Decision | Signature valid? Event sudah pernah diproses? Referensi & nominal cocok? Inquiry mengonfirmasi status? Transisi status sah? |
| Success condition | Status pembayaran diperbarui tepat sekali; pendaftaran ACTIVE jika PAID |
| Failure condition | Signature tidak valid → 401, dicatat, tidak diproses; nominal tidak cocok → tandai anomali untuk review; inquiry gagal → job retry dengan backoff |
| Alternative flow | Event duplikat → kembalikan 200 tanpa perubahan; webhook tidak pernah datang → job inquiry terjadwal untuk transaksi PENDING/PROCESSING |
| Ending point | Respons ke provider; status tersimpan |
| Status | RECOMMENDED; berlaku untuk mode QRIS dinamis (DEC-06) |
| Rujukan | F-015; API-PAY-03; tabel payment_webhooks, payments, registrations, audit_logs |

```mermaid
flowchart TD
    A(["Mulai: callback provider"]) --> B["Simpan payload mentah"]
    B --> C{"Signature valid?"}
    C -->|"Tidak"| C1["Respons 401, catat insiden"] --> Z(["Selesai"])
    C -->|"Ya"| D{"Event sudah diproses?"}
    D -->|"Ya"| D1["Respons 200 tanpa perubahan"] --> Z
    D -->|"Tidak"| E{"Referensi & nominal cocok?"}
    E -->|"Tidak"| E1["Tandai anomali untuk review panitia"] --> R["Respons 200"]
    E -->|"Ya"| F["Inquiry status ke provider"]
    F --> G{"Inquiry berhasil?"}
    G -->|"Tidak"| G1["Jadwalkan retry inquiry"] --> R
    G -->|"Ya"| H{"Transisi status sah?"}
    H -->|"Tidak"| H1["Catat, abaikan transisi"] --> R
    H -->|"Ya"| I["Update payments dalam transaksi DB"]
    I --> J{"Status PAID?"}
    J -->|"Ya"| K["Pendaftaran CONFIRMED, invoice, notifikasi"]
    J -->|"Tidak"| L["Update status saja"]
    K --> R
    L --> R
    R --> Z
```

---

## FLW-13 — My Competition Flow

| Elemen | Deskripsi |
|---|---|
| Starting point | Peserta membuka My Competition (FC-04 "Masuk My Competition") |
| Process | Sistem menampilkan event dan mapel yang terdaftar dengan status: belum dibuka, dapat dimulai, sedang berlangsung, selesai, hasil terbit; menampilkan jadwal dengan label zona waktu; tombol "Persiapan Ujian" aktif saat window mapel dibuka |
| Decision | Pendaftaran berstatus ACTIVE? Window ujian dibuka? Sesi sudah ada? |
| Success condition | Peserta masuk ke persiapan ujian (FLW-14) atau melihat hasil/sertifikat |
| Failure condition | Pendaftaran belum disetujui/dibayar → status dan tindakan yang diperlukan; window belum dibuka → hitung mundur; window ditutup tanpa sesi → status "Tidak mengikuti" |
| Alternative flow | Sesi IN_PROGRESS → tombol "Lanjutkan Ujian" (FLW-16) |
| Ending point | FLW-14, FLW-16, halaman hasil, atau Dashboard |
| Status | CONFIRMED (FC-04) |
| Rujukan | F-019; API-EXAM-01, API-EXAM-02; tabel registrations, registration_subjects, competition_subjects, exam_sessions |

```mermaid
flowchart TD
    A(["Mulai: My Competition"]) --> B["Daftar event & mapel terdaftar"]
    B --> C{"Pendaftaran ACTIVE?"}
    C -->|"Tidak"| C1["Tampilkan status & tindakan: lengkapi syarat / bayar"] --> Z(["Selesai"])
    C -->|"Ya"| D["Pilih mapel"]
    D --> E{"Status mapel"}
    E -->|"Window belum dibuka"| E1["Hitung mundur jadwal"] --> Z
    E -->|"Window dibuka, belum ada sesi"| F(["FLW-14 Examination"])
    E -->|"Sesi IN_PROGRESS"| G(["FLW-16 Exam Recovery"])
    E -->|"Sudah submit, hasil belum terbit"| H["Pesan: hasil diumumkan H+1"] --> Z
    E -->|"Hasil terbit"| I["Halaman hasil & sertifikat"] --> Z
    E -->|"Window ditutup tanpa sesi"| J["Status Tidak mengikuti"] --> Z
```

---

## FLW-14 — Examination Flow

| Elemen | Deskripsi |
|---|---|
| Starting point | Peserta menekan "Persiapan Ujian" pada mapel yang window-nya dibuka |
| Process | Halaman persiapan: aturan ujian, durasi (WV-17), jumlah soal (WV-16), peringatan pencatatan aktivitas, cek perangkat & koneksi (F-020); peserta menekan "Mulai"; server membuat sesi (API-EXAM-03) secara idempoten dan menetapkan `started_at` serta `deadline_at = min(started_at + durasi, window_end_at)`; klien mengambil paket soal sekali (API-EXAM-05) dari cache tanpa kunci jawaban; peserta menjawab (autosave FLW-15), navigasi bebas antar-nomor; heartbeat berkala menyinkronkan sisa waktu (API-EXAM-08); log aktivitas dikirim batch (API-EXAM-07) |
| Decision | Window masih dibuka? Paket soal terkunci (locked)? Sesi sudah ada? Single active session (DEC-24)? Waktu habis? |
| Success condition | Ujian dikumpulkan (FLW-17) dengan seluruh jawaban yang di-ack server tersimpan |
| Failure condition | Window ditutup → tidak dapat mulai; paket belum dikunci → ujian tidak dapat dimulai dan panitia mendapat alert; sesi aktif di perangkat lain → sesuai DEC-24 (tolak atau ambil alih dengan log) |
| Alternative flow | Refresh/putus koneksi → FLW-16; waktu habis → auto-submit (FLW-17); perpindahan tab → dicatat + peringatan (sanksi TBD DEC-07) |
| Ending point | FLW-17 Exam Submission |
| Status | CONFIRMED (FC-07); durasi & jumlah soal PROVISIONAL; sanksi TBD (DEC-07) |
| Rujukan | F-019–F-024; API-EXAM-02 s.d. API-EXAM-08, API-ANS-01; tabel exam_sessions, exam_answers, exam_events, competition_subject_questions, questions, question_options |

```mermaid
flowchart TD
    A(["Mulai: Persiapan Ujian"]) --> B["Tampilkan aturan, durasi, jumlah soal, peringatan log aktivitas"]
    B --> C["Cek perangkat & koneksi"]
    C --> D["Peserta klik Mulai"]
    D --> E{"Window dibuka & paket soal terkunci?"}
    E -->|"Tidak"| E1["Pesan tidak dapat memulai"] --> Z(["Selesai"])
    E -->|"Ya"| F{"Sesi sudah ada?"}
    F -->|"Ya"| G(["FLW-16 Exam Recovery"])
    F -->|"Tidak"| H["Server buat sesi: started_at, deadline_at"]
    H --> I["Ambil paket soal tanpa kunci (sekali, dari cache)"]
    I --> J["Exam room: tampilkan soal & timer tersinkron server"]
    J --> K["Peserta menjawab: FLW-15 Autosave"]
    K --> L{"Peristiwa?"}
    L -->|"Pindah tab / blur"| M["Catat exam_events + peringatan"] --> J
    L -->|"Refresh / putus koneksi"| G
    L -->|"Klik Kumpulkan"| N(["FLW-17 Submission"])
    L -->|"Waktu habis"| N
    L -->|"Lanjut menjawab"| J
```

---

## FLW-15 — Answer Autosave Flow

| Elemen | Deskripsi |
|---|---|
| Starting point | Peserta memilih/mengubah/mengosongkan jawaban pada satu nomor |
| Process | Klien menaikkan `client_seq` per nomor, menyimpan ke antrean lokal (IndexedDB/localStorage), mengirim API-ANS-01; server memvalidasi kepemilikan sesi, status IN_PROGRESS, waktu server ≤ `deadline_at` + grace period (DEC-33), nomor soal 1–30 dan opsi milik soal tersebut, serta `client_seq` lebih besar dari yang tersimpan; server melakukan upsert `exam_answers` dengan waktu server; mengembalikan ack (nomor, seq, waktu server); klien menghapus item antrean yang di-ack |
| Decision | Koneksi tersedia? Sesi masih IN_PROGRESS? Dalam batas waktu? `client_seq` lebih baru? Opsi valid? |
| Success condition | Jawaban tersimpan dan indikator "Tersimpan" tampil |
| Failure condition | Di luar waktu → 409/422, klien menampilkan bahwa waktu telah habis; opsi tidak valid → 422 dan dicatat sebagai anomali; seq lebih lama → diabaikan dengan ack berisi state terkini |
| Alternative flow | Offline → indikator "Belum tersimpan", antrean disinkronkan otomatis via API-ANS-02 saat koneksi pulih |
| Ending point | Jawaban tersimpan atau menunggu sinkronisasi |
| Status | CONFIRMED (Brief); mekanisme RECOMMENDED (Baseline §10.3) |
| Rujukan | F-022; API-ANS-01, API-ANS-02; tabel exam_answers, exam_sessions |

```mermaid
flowchart TD
    A(["Mulai: jawaban berubah"]) --> B["Naikkan client_seq, simpan ke antrean lokal"]
    B --> C{"Koneksi tersedia?"}
    C -->|"Tidak"| C1["Indikator Belum tersimpan, tunggu koneksi"] --> C2["Sinkron batch API-ANS-02 saat online"] --> D
    C -->|"Ya"| D["Kirim ke server"]
    D --> E{"Sesi IN_PROGRESS & dalam batas waktu?"}
    E -->|"Tidak"| E1["Tolak, tampilkan waktu habis / sesi selesai"] --> Z(["Selesai"])
    E -->|"Ya"| F{"Opsi valid untuk nomor soal?"}
    F -->|"Tidak"| F1["Tolak 422, catat anomali"] --> Z
    F -->|"Ya"| G{"client_seq lebih baru dari tersimpan?"}
    G -->|"Tidak"| G1["Abaikan, kirim state terkini"] --> H
    G -->|"Ya"| G2["Upsert exam_answers dengan waktu server"] --> H
    H["Ack ke klien"] --> I["Hapus item antrean, indikator Tersimpan"]
    I --> Z
```

---

## FLW-16 — Exam Recovery Flow

| Elemen | Deskripsi |
|---|---|
| Starting point | Peserta me-refresh halaman, browser tertutup, perangkat mati, atau koneksi terputus saat sesi IN_PROGRESS |
| Process | Peserta login kembali (jika perlu) dan membuka My Competition → "Lanjutkan Ujian"; klien memanggil API-EXAM-04 untuk memperoleh state sesi (sisa waktu menurut server, jawaban tersimpan); klien menggabungkan antrean lokal yang belum di-ack dan menyinkronkannya; paket soal diambil kembali; event "reconnect/resume" dicatat |
| Decision | Sesi masih IN_PROGRESS dan deadline belum lewat? Perangkat berbeda (DEC-24)? Ada antrean lokal? |
| Success condition | Peserta melanjutkan ujian dengan sisa waktu server dan jawaban terakhir yang tersimpan |
| Failure condition | Deadline sudah lewat → sesi telah/akan di-auto-submit; tampil status "Ujian telah dikumpulkan otomatis" |
| Alternative flow | Gangguan sistemik (bukan individual) → Super Admin dapat memberi perpanjangan waktu ber-audit (API-ADM-08; kebijakan TBD DEC-34). Tidak ada bantuan teknis live (WV-30); panduan recovery tersedia di halaman FAQ |
| Ending point | Kembali ke exam room (FLW-14) atau status submitted |
| Status | CONFIRMED (recovery, Brief); kebijakan perpanjangan TBD (DEC-34) |
| Rujukan | F-022, F-045; API-EXAM-03, API-EXAM-04, API-EXAM-05, API-ANS-02, API-ADM-08; tabel exam_sessions, exam_answers, exam_events, audit_logs |

```mermaid
flowchart TD
    A(["Mulai: refresh / putus koneksi"]) --> B{"Sesi login masih aktif?"}
    B -->|"Tidak"| B1["Login ulang FLW-03"] --> C
    B -->|"Ya"| C["Buka sesi ujian: ambil state dari server"]
    C --> D{"Deadline server sudah lewat?"}
    D -->|"Ya"| D1["Tampilkan: ujian sudah dikumpulkan otomatis"] --> Z(["Selesai"])
    D -->|"Tidak"| E{"Perangkat / sesi lain aktif?"}
    E -->|"Ya"| E1["Terapkan kebijakan DEC-24 dan catat event"] --> F
    E -->|"Tidak"| F["Muat ulang paket soal & jawaban tersimpan"]
    F --> G{"Ada antrean lokal belum di-ack?"}
    G -->|"Ya"| G1["Sinkron batch, server pilih client_seq terbaru"] --> H
    G -->|"Tidak"| H["Catat event resume"]
    H --> I(["Kembali ke exam room dengan sisa waktu server"])
```

---

## FLW-17 — Exam Submission Flow

| Elemen | Deskripsi |
|---|---|
| Starting point | Peserta menekan "Kumpulkan", atau deadline terlampaui (auto-submit oleh worker), atau Super Admin melakukan submit administratif |
| Process | Manual: klien menyinkronkan antrean lokal, menampilkan ringkasan (terjawab/kosong), meminta konfirmasi, memanggil API-EXAM-06 (idempoten); server mengunci sesi (status SUBMITTED, `submitted_at` waktu server, `submit_type`); auto-submit: worker memindai sesi IN_PROGRESS yang melewati `deadline_at` + grace period dan men-submit dengan `submitted_at = deadline_at`; setelah submit, job scoring diantrikan (FLW-18) |
| Decision | Masih ada jawaban belum tersinkron? Peserta mengonfirmasi? Sesi sudah SUBMITTED? |
| Success condition | Sesi SUBMITTED tepat sekali; jawaban tidak dapat diubah; job scoring masuk antrean |
| Failure condition | Jaringan gagal saat submit → klien mencoba ulang (idempoten); jika tetap gagal hingga deadline, worker melakukan auto-submit menggunakan jawaban yang sudah di-ack |
| Alternative flow | Submit ganda → respons sama tanpa perubahan |
| Ending point | Halaman konfirmasi "Ujian telah dikumpulkan. Hasil diumumkan H+1" (WV-25) |
| Status | CONFIRMED (FC-07, Brief) |
| Rujukan | F-023; API-EXAM-06, API-ANS-02; tabel exam_sessions, exam_answers, audit_logs |

Catatan tie-breaker: untuk auto-submit, `submitted_at` ditetapkan sama dengan `deadline_at` sehingga peserta yang tidak mengumpulkan tidak memperoleh keuntungan waktu. Definisi titik mulai tie-breaker tetap TBD (DEC-13).

```mermaid
flowchart TD
    A(["Mulai"]) --> B{"Pemicu submit"}
    B -->|"Peserta klik Kumpulkan"| C["Sinkron antrean lokal"]
    C --> D["Ringkasan: terjawab / kosong"]
    D --> E{"Peserta konfirmasi?"}
    E -->|"Tidak"| E1(["Kembali ke exam room"])
    E -->|"Ya"| F["Kirim submit (idempoten)"]
    B -->|"Deadline lewat"| G["Worker auto-submit, submitted_at = deadline_at"]
    B -->|"Submit administratif"| H["Super Admin submit dengan alasan (audit)"]
    F --> I{"Sesi sudah SUBMITTED?"}
    I -->|"Ya"| I1["Kembalikan status sebelumnya tanpa perubahan"] --> K
    I -->|"Tidak"| J["Kunci sesi: SUBMITTED, submitted_at server, submit_type"]
    G --> J
    H --> J
    J --> L["Antrikan job scoring FLW-18"]
    L --> K(["Selesai: konfirmasi hasil diumumkan H+1"])
```

---

## FLW-18 — Automatic Scoring Flow

| Elemen | Deskripsi |
|---|---|
| Starting point | Job scoring diantrikan setelah sesi SUBMITTED |
| Process | Worker memuat paket soal terkunci (`competition_subject_questions`), kunci jawaban (`question_options.is_correct`), dan `scoring_rules` event (WV-18: No. 1–8 = 2 poin, 9–16 = 3, 17–24 = 4, 25–30 = 5); untuk setiap nomor: benar → poin sesuai tingkat, salah/kosong → 0 (WV-20); hitung total, jumlah benar per tingkat, `duration_ms = submitted_at − started_at`; simpan `exam_results` dengan versi scoring; status sesi SCORED |
| Decision | Paket & aturan valid? Hasil versi yang sama sudah ada? Soal dianulir (F-051)? |
| Success condition | `exam_results` tersimpan; total ≤ nilai maksimum (102 menurut WV-19, CONFLICT DEC-04) |
| Failure condition | Data tidak konsisten (mis. aturan tidak menutup 30 nomor) → job gagal, alert ke panitia, tidak ada hasil parsial |
| Alternative flow | Rescore (API-SCR-02) oleh Super Admin setelah anulir soal: membuat versi hasil baru, versi lama disimpan; perlakuan soal anulir (dianggap benar untuk semua atau dikeluarkan) TBD (DEC-23) |
| Ending point | Sesi SCORED; siap untuk ranking |
| Status | PROVISIONAL (WV-18, WV-20); tanpa koreksi manual per peserta (WV-26) |
| Rujukan | F-029, F-051; API-SCR-01, API-SCR-02; tabel exam_results, exam_answers, scoring_rules, competition_subject_questions, question_options, audit_logs |

```mermaid
flowchart TD
    A(["Mulai: job scoring"]) --> B["Muat paket terkunci, kunci jawaban, scoring_rules"]
    B --> C{"Aturan menutup nomor 1-30 & konsisten?"}
    C -->|"Tidak"| C1["Gagal, alert panitia, tanpa hasil parsial"] --> Z(["Selesai"])
    C -->|"Ya"| D["Loop nomor 1 s.d. 30"]
    D --> E{"Jawaban sama dengan kunci?"}
    E -->|"Ya"| F["Tambah poin sesuai tingkat kesulitan"]
    E -->|"Tidak / kosong"| G["0 poin"]
    F --> H{"Nomor terakhir?"}
    G --> H
    H -->|"Belum"| D
    H -->|"Ya"| I["Hitung total, benar per tingkat, duration_ms"]
    I --> J["Simpan exam_results (versi), sesi SCORED"]
    J --> Z
```

---

## FLW-19 — Ranking Calculation Flow

| Elemen | Deskripsi |
|---|---|
| Starting point | Window ujian mapel ditutup dan seluruh sesi telah SUBMITTED & SCORED |
| Process | Panitia memicu perhitungan (API-RNK-01); sistem membuat `ranking_runs` DRAFT berisi parameter (versi scoring, aturan tie-breaker); mengurutkan `exam_results` berdasarkan total poin menurun lalu tie-breaker (FLW-20); menyimpan `ranking_results` beserta kategori juara (jumlah juara TBD, DEC-12); panitia mereview dan mempublikasikan (API-RNK-03) pada H+1 (WV-25); run sebelumnya menjadi SUPERSEDED; ekspor XLSX/CSV dari snapshot yang sama (API-RNK-04) |
| Decision | Masih ada sesi belum SCORED? Hasil review sesuai? Sudah waktunya publikasi? |
| Success condition | Ranking terpublikasi di dashboard dan leaderboard nilai; ekspor identik dengan tampilan |
| Failure condition | Ada sesi belum SCORED → perhitungan ditolak dengan daftar sesi bermasalah; kegagalan job → run tetap DRAFT, dapat diulang |
| Alternative flow | **Fallback spreadsheet** (WV-25): bila halaman web belum siap, panitia membagikan ekspor dari snapshot; perhitungan ulang setelah rescore membuat run baru |
| Ending point | Ranking PUBLISHED; pemicu generate sertifikat (FLW-21) |
| Status | PROVISIONAL (WV-21, WV-25); lingkup ranking TBD (DEC-12) |
| Rujukan | F-030, F-031, F-032; API-RNK-01 s.d. API-RNK-05; tabel ranking_runs, ranking_results, exam_results, audit_logs |

Catatan lingkup: desain dasar menghitung ranking per event-mapel (satu jenjang). Ranking agregat lintas mapel atau per jenjang menunggu DEC-12. Ranking nilai ini terpisah sepenuhnya dari leaderboard loyalty (FLW-24).

```mermaid
flowchart TD
    A(["Mulai: window mapel ditutup"]) --> B["Panitia memicu hitung ranking"]
    B --> C{"Semua sesi SUBMITTED & SCORED?"}
    C -->|"Tidak"| C1["Tolak, tampilkan sesi bermasalah"] --> Z(["Selesai"])
    C -->|"Ya"| D["Buat ranking_runs DRAFT + parameter"]
    D --> E["Urutkan total poin menurun"]
    E --> F["Terapkan tie-breaker FLW-20"]
    F --> G["Simpan ranking_results + kategori juara"]
    G --> H["Panitia review"]
    H --> I{"Disetujui & sudah H+1?"}
    I -->|"Belum"| J["Tetap DRAFT; ekspor untuk fallback spreadsheet bila perlu"] --> Z
    I -->|"Ya"| K["Publish: run lama SUPERSEDED"]
    K --> L["Tampil di dashboard & leaderboard nilai"]
    L --> M(["Selesai: pemicu FLW-21 sertifikat"])
```

---

## FLW-20 — Tie-Breaker Flow

| Elemen | Deskripsi |
|---|---|
| Starting point | Dua peserta atau lebih memiliki total poin sama dalam satu ranking run |
| Process | Bandingkan `duration_ms` (waktu server: `submitted_at − started_at`) — lebih kecil lebih tinggi (WV-22); jika masih sama, terapkan tie-breaker kedua (TBD, DEC-13); jika tidak ada aturan kedua, peserta diberi peringkat sama (shared rank) dan ditandai untuk keputusan panitia |
| Decision | Poin sama? Durasi sama (resolusi milidetik)? Tie-breaker kedua tersedia? |
| Success condition | Urutan deterministik — perhitungan ulang dengan data sama menghasilkan urutan sama |
| Failure condition | Data waktu tidak lengkap (mis. `started_at` kosong) → baris ditandai anomali, run tidak dapat dipublikasikan sebelum direview |
| Alternative flow | Jika DEC-13 menetapkan titik mulai = jam mulai jadwal mapel, durasi dihitung dari `window_start_at` (data tersedia di `competition_subjects`) |
| Ending point | Urutan final dalam `ranking_results` |
| Status | PROVISIONAL (WV-22); titik mulai & tie-breaker kedua TBD (DEC-13) |
| Rujukan | F-030; API-RNK-01; tabel ranking_results, exam_results, exam_sessions |

```mermaid
flowchart TD
    A(["Mulai: poin sama"]) --> B{"Data waktu lengkap?"}
    B -->|"Tidak"| B1["Tandai anomali, blokir publikasi"] --> Z(["Selesai"])
    B -->|"Ya"| C{"duration_ms berbeda?"}
    C -->|"Ya"| D["Durasi tercepat lebih tinggi"] --> Z
    C -->|"Tidak"| E{"Tie-breaker kedua ditetapkan (DEC-13)?"}
    E -->|"Ya"| F["Terapkan tie-breaker kedua"] --> Z
    E -->|"Tidak"| G["Peringkat sama + tandai untuk keputusan panitia"] --> Z
```

---

## FLW-21 — Certificate Generation Flow

| Elemen | Deskripsi |
|---|---|
| Starting point | Ranking event-mapel PUBLISHED, template sertifikat aktif |
| Process | Panitia memicu generate massal (API-CERT-05); worker membuat sertifikat partisipasi untuk setiap peserta yang memenuhi syarat (definisi "peserta": TBD DEC-25, nilai kerja = sesi SUBMITTED) dan piagam juara untuk kategori juara (jumlah TBD DEC-12); setiap sertifikat memperoleh nomor unik dan kode verifikasi + QR (RECOMMENDED); PDF disimpan di object storage; status ISSUED; notifikasi ke peserta; peserta mengunduh via signed URL (API-CERT-02) |
| Decision | Template tersedia? Peserta memenuhi syarat? Sertifikat sudah ada (idempoten)? Termasuk juara? |
| Success condition | Seluruh sertifikat yang berhak berstatus ISSUED dan dapat diunduh |
| Failure condition | Template belum ada → generate ditolak; render PDF gagal → item retry, dilaporkan pada daftar gagal |
| Alternative flow | Ranking direvisi (run baru) → piagam juara yang terdampak di-REVOKE dan diterbitkan ulang, riwayat disimpan |
| Ending point | Sertifikat tersedia di halaman Sertifikat peserta; masuk ke Offering Merchandise (FC-09 → FLW-23) |
| Status | CONFIRMED (FC-08); PROVISIONAL (WV-28, WV-29); per mapel/per event TBD (DEC-25) |
| Rujukan | F-034, F-035, F-036; API-CERT-01, API-CERT-02, API-CERT-04, API-CERT-05, API-CERT-06; tabel certificate_templates, certificates, ranking_results, notifications |

```mermaid
flowchart TD
    A(["Mulai: ranking PUBLISHED"]) --> B{"Template aktif tersedia?"}
    B -->|"Tidak"| B1["Tolak generate, minta template"] --> Z(["Selesai"])
    B -->|"Ya"| C["Panitia memicu generate massal"]
    C --> D["Worker: iterasi peserta"]
    D --> E{"Memenuhi syarat sertifikat (DEC-25)?"}
    E -->|"Tidak"| D
    E -->|"Ya"| F{"Sertifikat sudah ada?"}
    F -->|"Ya"| D
    F -->|"Tidak"| G["Buat nomor unik + kode verifikasi + QR"]
    G --> H{"Termasuk juara?"}
    H -->|"Ya"| I["Render piagam juara + sertifikat partisipasi"]
    H -->|"Tidak"| J["Render sertifikat partisipasi"]
    I --> K["Simpan PDF ke storage, ISSUED"]
    J --> K
    K --> L["Notifikasi peserta"]
    L --> M["Peserta mengunduh via signed URL"]
    M --> N(["Selesai: Tawaran Upgrade Merchandise FLW-23"])
```

---

## FLW-22 — Certificate Verification Flow

| Elemen | Deskripsi |
|---|---|
| Starting point | Pihak mana pun memindai QR pada sertifikat atau memasukkan kode verifikasi di halaman publik |
| Process | Sistem mencari sertifikat berdasarkan kode (API-CERT-03) dan menampilkan data minimum: nama peserta, jenis sertifikat, event, mapel, kategori juara (jika ada), tanggal terbit, status |
| Decision | Kode ditemukan? Status ISSUED atau REVOKED? |
| Success condition | Status "Sah" dengan data minimum |
| Failure condition | Kode tidak ditemukan → "Sertifikat tidak ditemukan"; REVOKED → "Sertifikat telah dicabut/diganti" |
| Alternative flow | Rate limit untuk mencegah enumerasi kode |
| Ending point | Halaman hasil verifikasi |
| Status | RECOMMENDED (BR-020) |
| Rujukan | F-036; API-CERT-03; tabel certificates |

Data yang ditampilkan dibatasi (tanpa email, WhatsApp, alamat) sesuai prinsip minimisasi data (BR-030).

```mermaid
flowchart TD
    A(["Mulai: pindai QR / input kode"]) --> B{"Rate limit terlampaui?"}
    B -->|"Ya"| B1["Tolak sementara (429)"] --> Z(["Selesai"])
    B -->|"Tidak"| C{"Kode ditemukan?"}
    C -->|"Tidak"| C1["Sertifikat tidak ditemukan"] --> Z
    C -->|"Ya"| D{"Status?"}
    D -->|"ISSUED"| E["Tampilkan Sah + data minimum"] --> Z
    D -->|"REVOKED"| F["Tampilkan dicabut / diganti"] --> Z
```

---

## FLW-23 — Merchandise Flow

| Elemen | Deskripsi |
|---|---|
| Starting point | (a) Peserta memilih "Menu Merchandise" di dashboard (FC-03/FC-05), atau (b) setelah mengunduh sertifikat, sistem menampilkan **Tawaran Upgrade Merchandise** (FC-09) |
| Process | Peserta melihat katalog (`merchandise_products`: nama, foto, harga tampilan, deskripsi); memilih produk; sistem mencatat klik dan mengembalikan URL checkout (API-MERCH-03); peserta dialihkan ke **Orderonline.id** di tab baru; checkout & payment dilakukan sepenuhnya di Orderonline.id; pesanan diproses oleh pihak Orderonline/panitia; peserta kembali ke dashboard |
| Decision | Tertarik dengan tawaran? (FC-09) Produk aktif? |
| Success condition | Peserta diarahkan ke halaman checkout Orderonline.id yang benar |
| Failure condition | Produk nonaktif/URL kosong → produk tidak ditampilkan atau tombol dinonaktifkan; katalog kosong → empty state |
| Alternative flow | Peserta menolak tawaran (FC-09 "Tidak") → kembali ke dashboard. Status/riwayat pesanan di platform **tidak tersedia** sampai API Orderonline.id dipastikan (DEC-20) |
| Ending point | Kembali ke Dashboard (FC-09) |
| Status | CONFIRMED (FC-05, FC-09); makna "upgrade" TBD (DEC-20) |
| Rujukan | F-037, F-038; API-MERCH-01, API-MERCH-02, API-MERCH-03, API-MERCH-04; tabel merchandise_products, audit_logs |

Pembayaran merchandise **terpisah** dari pembayaran VIP (WV-31): tidak ada transaksi merchandise di tabel `payments`.

```mermaid
flowchart TD
    A(["Mulai"]) --> B{"Pintu masuk"}
    B -->|"Dashboard: Menu Merchandise"| D["Katalog Product Merchandise"]
    B -->|"Setelah unduh sertifikat"| C["Tawaran Upgrade Merchandise"]
    C --> C1{"Tertarik?"}
    C1 -->|"Tidak"| Z(["Kembali ke Dashboard"])
    C1 -->|"Ya"| D
    D --> E{"Katalog berisi produk aktif?"}
    E -->|"Tidak"| E1["Empty state"] --> Z
    E -->|"Ya"| F["Pilih produk, lihat detail"]
    F --> G["Catat klik, ambil URL checkout"]
    G --> H["Alihkan ke Orderonline.id (tab baru)"]
    H --> I["Checkout & Payment di Orderonline.id"]
    I --> J["Pesanan diproses"]
    J --> Z
```

---

## FLW-24 — Loyalty Point Flow

| Elemen | Deskripsi |
|---|---|
| Starting point | Peserta memilih "Leaderboard Poin Loyalti" di dashboard (FC-03/FC-06), atau sistem/panitia mencatat perolehan poin |
| Process | **Pencatatan:** setiap perolehan/penyesuaian poin dicatat sebagai transaksi immutable di `loyalty_transactions` (sumber, referensi, delta, alasan, pencatat); sumber perolehan poin TBD (DEC-15); penyesuaian manual wajib alasan dan masuk audit log. **Tampilan:** leaderboard dan **live count dari seluruh peserta** (FC-06; makna TBD DEC-15) dihitung dari ledger dan di-cache Redis; peserta melihat riwayat poin. **Pengumuman:** panitia mengekspor leaderboard (API-LOY-04), mengumumkan di Instagram, menghubungi pemenang via WhatsApp (manual), lalu pesanan/hadiah diproses (makna "Pesanan Diproses" TBD DEC-21) |
| Decision | Sumber poin valid & belum pernah dicatat (idempotensi referensi)? Penyesuaian manual memiliki alasan? |
| Success condition | Saldo & peringkat loyalty konsisten dengan ledger; pengumuman memakai data ekspor |
| Failure condition | Duplikasi transaksi untuk referensi sama → ditolak; penyesuaian tanpa alasan → ditolak |
| Alternative flow | Modul belum aktif bila DEC-15 belum diputuskan → menu menampilkan "Segera hadir" (alur FC-06 tetap dipertahankan) |
| Ending point | Leaderboard ditampilkan; pengumuman & proses pesanan dilakukan panitia |
| Status | CONFIRMED (alur FC-06); mekanisme TBD (DEC-15, DEC-21) |
| Rujukan | F-039; API-LOY-01 s.d. API-LOY-04; tabel loyalty_transactions, audit_logs |

Leaderboard loyalty **tidak** digabung dengan ranking nilai olimpiade (FLW-19).

```mermaid
flowchart TD
    A(["Mulai"]) --> B{"Jenis aktivitas"}
    B -->|"Pencatatan poin"| C{"Referensi sumber sudah tercatat?"}
    C -->|"Ya"| C1["Tolak duplikasi"] --> Z(["Selesai"])
    C -->|"Tidak"| D{"Penyesuaian manual?"}
    D -->|"Ya, tanpa alasan"| D1["Tolak"] --> Z
    D -->|"Ya, dengan alasan"| E["Catat transaksi + audit log"]
    D -->|"Tidak (otomatis, DEC-15)"| E
    E --> F["Perbarui cache leaderboard"] --> Z
    B -->|"Peserta buka Leaderboard"| G{"Modul aktif?"}
    G -->|"Tidak"| G1["Tampilkan Segera hadir"] --> Z
    G -->|"Ya"| H["Tampilkan leaderboard + live count + riwayat poin"] --> Z
    B -->|"Pengumuman periode"| I["Panitia ekspor leaderboard"]
    I --> J["Umumkan di Instagram"]
    J --> K["Hubungi pemenang via WhatsApp"]
    K --> L["Pesanan diproses (DEC-21)"] --> Z
```

---

## FLW-25 — Admin Management Flow

| Elemen | Deskripsi |
|---|---|
| Starting point | Staf (Panitia, Examiner, Super Admin) login dengan MFA (FLW-03) |
| Process | Siklus pengelolaan event: (1) Super Admin mengelola user staf & pengaturan; (2) Panitia mengelola master jenjang & mapel, membuat event (jadwal, harga VIP, batas mapel, buku panduan, syarat Gratis, mode review), menambah mapel event; (3) Examiner menyusun bank soal & paket 30 nomor, menjalankan validasi komposisi; (4) Panitia/Super Admin mengunci paket; (5) Panitia menerbitkan event; (6) Panitia mereview syarat Gratis dan memverifikasi pembayaran manual; (7) monitoring ujian live; (8) hitung & publikasi ranking; (9) generate sertifikat; (10) pengumuman, merchandise, loyalty, laporan & ekspor. Setiap perubahan dicatat di audit log |
| Decision | Peran memiliki izin? Validasi event lengkap sebelum terbit? Paket soal lolos validasi? |
| Success condition | Event siap dilaksanakan dan seluruh tahapan pasca-ujian selesai dengan jejak audit |
| Failure condition | Izin tidak cukup → 403; event tidak lengkap → tidak dapat diterbitkan, daftar kekurangan ditampilkan; paket gagal validasi → tidak dapat dikunci |
| Alternative flow | Anulir soal + rescore (Super Admin, DEC-23); perpanjangan waktu (Super Admin, DEC-34); penonaktifan peserta |
| Ending point | Event selesai dan diarsipkan |
| Status | CONFIRMED (pemisahan peran); rincian izin PROVISIONAL |
| Rujukan | F-025, F-026, F-027, F-028, F-040, F-043–F-048; API-ADM-01 s.d. API-ADM-09, API-COMP-04 s.d. API-COMP-08, API-SUBJ-03 s.d. API-SUBJ-05, API-QST-01 s.d. API-QST-07, API-REG-07 s.d. API-REG-09, API-PAY-04 s.d. API-PAY-06, API-RNK-01 s.d. API-RNK-04, API-CERT-04 s.d. API-CERT-06, API-NTF-04, API-NTF-05; tabel seluruh tabel admin + audit_logs, settings |

```mermaid
flowchart TD
    A(["Mulai: staf login + MFA"]) --> B{"Peran"}
    B -->|"SUPER_ADMIN"| C["Kelola user staf, pengaturan, audit log"]
    B -->|"PANITIA"| D["Kelola jenjang & mapel"]
    B -->|"EXAMINER"| G["Susun bank soal"]
    D --> E["Buat event: jadwal, harga, batas mapel, panduan, syarat Gratis"]
    E --> F["Tambah mapel event: window, durasi, jumlah soal"]
    G --> H["Susun paket 30 nomor"]
    F --> H
    H --> I{"Validasi komposisi & bobot lolos?"}
    I -->|"Tidak"| H
    I -->|"Ya"| J["Kunci paket soal"]
    J --> K{"Event lengkap untuk diterbitkan?"}
    K -->|"Tidak"| K1["Tampilkan kekurangan"] --> E
    K -->|"Ya"| L["Terbitkan event"]
    L --> M["Review syarat Gratis & verifikasi pembayaran manual"]
    M --> N["Monitoring ujian live"]
    N --> O["Hitung & publikasi ranking H+1"]
    O --> P["Generate sertifikat"]
    P --> Q["Pengumuman, merchandise, loyalty, laporan"]
    Q --> R(["Selesai: event diarsipkan"])
    C --> R
```

---

# C. Functional Specification

### C.0 Konvensi Bagian C

| Elemen | Keterangan |
|---|---|
| Acuan nilai | Seluruh angka dan status mengikuti `00-AUDIT/Requirement-Baseline.md` (WV, DEC, BR, F, M, tabel §8, API §9, prinsip §10) |
| FR ID | `FR-<nn modul>-nn`. Setiap FR dirumuskan sebagai perilaku yang dapat diuji |
| Functional rule | `FRL-<AREA>-nn` (AREA: REG, PAY, CMP, SCR, RNK, CRT, MER, LOY, OPS, SEC). FRL adalah aturan fungsional/sistem yang diturunkan dari business rule BRD (`BRL-*`). Penomoran FRL berdiri sendiri dan tidak sama dengan penomoran BRL. Jika terjadi perbedaan isi, BRD (BRL) yang berlaku |
| Status | CONFIRMED · PROVISIONAL · CONFLICT · TBD · RECOMMENDED (definisi pada Baseline §1.1) |
| Waktu | Seluruh timestamp memakai waktu server dan disimpan dalam UTC; tampilan memakai WIB beserta label zona (WV-33) |
| Format galat API | Setiap galat mengembalikan `code` (mesin), `message` (Bahasa Indonesia, aman ditampilkan), dan `request_id` untuk penelusuran |

### C.0.1 Katalog Functional Rules (FRL) yang Dirujuk Bagian C

| FRL ID | Aturan | Status | Sumber |
|---|---|---|---|
| FRL-REG-01 | Satu email hanya untuk satu akun | RECOMMENDED | Analis |
| FRL-REG-02 | Asal sekolah/kampus diisi teks bebas tanpa verifikasi | PROVISIONAL | WV-11 |
| FRL-REG-03 | Satu peserta hanya memiliki satu pendaftaran per event | RECOMMENDED | Analis |
| FRL-REG-04 | Mapel yang dapat dipilih hanya mapel aktif pada jenjang pendaftaran dan terdaftar di event | PROVISIONAL | WV-04, FC-04 |
| FRL-REG-05 | Jumlah mapel 1 s.d. batas maksimum (Gratis 5, VIP 5; configurable per event) | PROVISIONAL | WV-10 |
| FRL-REG-06 | Pemilihan mapel dilakukan sebelum memilih jenis pendaftaran | CONFIRMED | FC-04 |
| FRL-REG-07 | Pendaftaran Gratis aktif setelah seluruh syarat wajib terpenuhi dan (jika mode review) disetujui panitia | PROVISIONAL (isi syarat TBD, DEC-09) | WV-07 |
| FRL-REG-08 | Pendaftaran VIP aktif hanya jika pembayaran berstatus PAID | PROVISIONAL | WV-12 |
| FRL-REG-09 | Pilihan mapel terkunci saat pendaftaran berstatus ACTIVE | TBD (DEC-30) | — |
| FRL-REG-10 | Perpindahan Gratis → VIP tidak didukung pada rilis awal | TBD (DEC-29) | — |
| FRL-REG-11 | Pendaftaran hanya dapat dibuat selama periode pendaftaran event terbuka | RECOMMENDED | Analis |
| FRL-PAY-01 | Status PAID hanya ditetapkan oleh webhook terverifikasi + inquiry, atau verifikasi manual staf | CONFIRMED | Brief, Baseline §10.7 |
| FRL-PAY-02 | Tidak ada refund | PROVISIONAL | WV-14 |
| FRL-PAY-03 | Nominal tagihan = harga VIP event saat tagihan dibuat; perubahan harga tidak mengubah tagihan berjalan | RECOMMENDED | Analis |
| FRL-PAY-04 | Satu pendaftaran hanya boleh memiliki satu tagihan aktif (PENDING/PROCESSING) | RECOMMENDED | Analis |
| FRL-PAY-05 | Tagihan PENDING kedaluwarsa setelah batas waktu (durasi TBD, default kerja 60 menit) | TBD | Analis |
| FRL-PAY-06 | Pembayaran merchandise tidak diproses oleh modul pembayaran internal | CONFIRMED | WV-31 |
| FRL-PAY-07 | Pembayaran yang diterima untuk tagihan EXPIRED/CANCELLED ditandai untuk tindak lanjut manual, bukan diabaikan | RECOMMENDED | Analis |
| FRL-CMP-01 | Satu event = satu babak tanpa kuota kelulusan | PROVISIONAL | WV-15 |
| FRL-CMP-02 | Jumlah soal per event-mapel = 30 | PROVISIONAL | WV-16 |
| FRL-CMP-03 | Durasi 120 menit; Penalaran 90 menit | PROVISIONAL | WV-17 |
| FRL-CMP-04 | Paket soal harus lolos validasi komposisi dan terkunci sebelum jendela ujian dibuka | RECOMMENDED | Analis |
| FRL-CMP-05 | Satu sesi ujian per (pendaftaran, mapel); tidak ada pengulangan setelah submit | RECOMMENDED | Analis |
| FRL-CMP-06 | Peserta dapat memulai ujian hanya dalam jendela `window_start_at`–`start_close_at` | PROVISIONAL (mode jadwal DEC-11) | Analis |
| FRL-CMP-07 | Waktu berakhir ujian = min(started_at + durasi, window_end_at) | RECOMMENDED | Baseline §10.1 |
| FRL-CMP-08 | Jawaban yang diterima setelah deadline + grace period ditolak | TBD (grace DEC-33, default kerja 30 detik) | Baseline §10.4 |
| FRL-CMP-09 | Deteksi pindah tab dicatat sebagai bukti; sanksi mengikuti DEC-07 | TBD | Baseline §10.8 |
| FRL-CMP-10 | Tidak ada bantuan teknis live saat ujian; pemulihan bersifat self-service | PROVISIONAL | WV-30 |
| FRL-SCR-01 | Poin per soal: No. 1–8 = 2, 9–16 = 3, 17–24 = 4, 25–30 = 5 | PROVISIONAL | WV-18 |
| FRL-SCR-02 | Jawaban salah atau kosong = 0 poin; tidak ada nilai negatif | PROVISIONAL | WV-20 |
| FRL-SCR-03 | Nilai maksimum = jumlah poin seluruh nomor (kerja: 102) | CONFLICT (DEC-04) | WV-19 |
| FRL-SCR-04 | Tidak ada koreksi nilai manual per peserta | PROVISIONAL | WV-26 |
| FRL-SCR-05 | Anulir soal hanya oleh Super Admin, berlaku untuk seluruh peserta mapel tersebut, wajib alasan dan audit | RECOMMENDED (DEC-23) | Analis |
| FRL-RNK-01 | Urutan: total poin tertinggi | PROVISIONAL | WV-21 |
| FRL-RNK-02 | Tie-breaker 1: durasi `submitted_at − started_at` tercepat (waktu server) | PROVISIONAL (titik mulai DEC-13) | WV-22 |
| FRL-RNK-03 | Tie-breaker 2: belum ditentukan; sementara peserta dengan poin & durasi identik mendapat peringkat sama | TBD (DEC-13) | WV-23 |
| FRL-RNK-04 | Ranking dipublikasikan H+1 setelah pelaksanaan oleh panitia | PROVISIONAL | WV-25 |
| FRL-RNK-05 | Spreadsheet fallback wajib berasal dari ekspor snapshot sistem | RECOMMENDED | Baseline §10.6 |
| FRL-RNK-06 | Hasil yang telah dipublikasikan final; tidak ada banding | PROVISIONAL | WV-27 |
| FRL-RNK-07 | Lingkup ranking: per event-mapel per jenjang (desain); agregat TBD | TBD (DEC-12) | — |
| FRL-CRT-01 | Semua peserta mendapat sertifikat partisipasi | PROVISIONAL (syarat DEC-25) | WV-28 |
| FRL-CRT-02 | Pemenang mendapat sertifikat/piagam juara; jumlah juara TBD | PROVISIONAL (DEC-12) | WV-29 |
| FRL-CRT-03 | Setiap sertifikat memiliki nomor unik dan kode verifikasi yang tidak dapat ditebak | RECOMMENDED | Analis |
| FRL-CRT-04 | Sertifikat juara diterbitkan hanya dari ranking run berstatus PUBLISHED | RECOMMENDED | Analis |
| FRL-MER-01 | Checkout dan pembayaran merchandise dilakukan di Orderonline.id | CONFIRMED | FC-05 |
| FRL-MER-02 | Produk tanpa URL checkout valid tidak dapat diterbitkan | RECOMMENDED | Analis |
| FRL-MER-03 | Tawaran upgrade merchandise ditampilkan setelah unduh sertifikat dan dapat ditolak | CONFIRMED (alur) / isi TBD (DEC-20) | FC-09 |
| FRL-LOY-01 | Leaderboard loyalty terpisah dari ranking nilai | CONFIRMED | Brief |
| FRL-LOY-02 | Poin dicatat sebagai transaksi ledger immutable; saldo = jumlah delta | RECOMMENDED | Analis |
| FRL-LOY-03 | Penyesuaian manual wajib alasan dan tercatat di audit log | RECOMMENDED | Analis |
| FRL-LOY-04 | Sumber perolehan poin | TBD (DEC-15) | — |
| FRL-OPS-01 | Aksi kritis staf (publikasi ranking, verifikasi manual, anulir soal, perpanjangan waktu, perubahan peran) tercatat di audit log | CONFIRMED | Brief |
| FRL-OPS-02 | Perpanjangan waktu sesi hanya oleh Super Admin dan wajib alasan | TBD (DEC-34) | — |

---

### C.1 M-01 — Public Website

| Butir | Spesifikasi |
|---|---|
| Module ID | M-01 |
| Module Name | Public Website |
| Purpose | Menyajikan informasi kompetisi kepada pengunjung tanpa login dan menjadi pintu masuk ke registrasi/login (FC-01) |
| Actors | GUEST, PESERTA (tetap dapat mengakses), PANITIA (pengelola konten melalui M-05/M-13) |
| Preconditions | Event berstatus PUBLISHED untuk ditampilkan; master jenjang dan mapel aktif tersedia |

**Main Flow**
1. Pengunjung membuka domain (WV-02, TBD DEC-22).
2. Sistem menampilkan landing page dengan event terbit (API-COMP-01) dan pengumuman publik (API-NTF-03).
3. Pengunjung membuka detail event (API-COMP-02), jenjang (API-SUBJ-01), mapel per jenjang (API-SUBJ-02), jadwal, aturan, FAQ, dan kontak.
4. Pengunjung mengunduh buku panduan event (API-COMP-03) bila tersedia.
5. Pengunjung memilih "Daftar" (→ M-02 registrasi) atau "Masuk" (→ M-02 login) sesuai keputusan FC-01 "Sudah punya akun?".

**Alternative Flow**
- A1. Pengunjung yang sudah login diarahkan dari tombol "Daftar/Masuk" ke Dashboard (UI-PAR-01).
- A2. Belum ada event terbit: landing page menampilkan informasi umum dan pengumuman tanpa kartu event.

**Exception Flow**
- E1. API konten gagal: halaman menampilkan konten statis dari cache CDN terakhir dan pesan "Informasi terbaru sedang dimuat ulang".
- E2. Slug event tidak ditemukan atau belum terbit: respons 404 dengan tautan kembali ke daftar event.
- E3. Buku panduan belum diunggah: tombol unduh disembunyikan.

**Business Rules:** Konten event mengikuti status event (hanya PUBLISHED/ONGOING/COMPLETED yang tampil). Jadwal ditampilkan beserta label zona waktu (WV-33). Branding memakai aset client (WV-01, PDF A2); tidak membuat identitas visual baru.

**Input Data:** Tidak ada input pengguna selain navigasi dan parameter pencarian/filter event (jenjang, status).

| Field | Tipe | Wajib | Validasi |
|---|---|---|---|
| level_id (filter) | UUID | Tidak | Harus jenjang aktif |
| status (filter) | Enum | Tidak | PUBLISHED, ONGOING, COMPLETED |

**Output Data:** Daftar event (nama, slug, jenjang, periode pendaftaran, jadwal ujian, harga VIP, status), detail event, daftar mapel per jenjang beserta durasi, pengumuman, berkas buku panduan.

**Validation Rules:** Parameter filter yang tidak valid diabaikan (tidak menyebabkan galat). Konten HTML dari admin disanitasi sebelum dirender.

**API Dependency:** API-COMP-01, API-COMP-02, API-COMP-03, API-SUBJ-01, API-SUBJ-02, API-NTF-03.
**Database Dependency:** competitions, competition_subjects, education_levels, subjects, announcements.

**Functional Requirements**

| FR ID | Perilaku yang Dapat Diuji | F-ID | Status |
|---|---|---|---|
| FR-01-01 | Sistem menampilkan seluruh event berstatus PUBLISHED/ONGOING/COMPLETED di landing page, diurutkan berdasarkan tanggal ujian terdekat | F-001 | CONFIRMED |
| FR-01-02 | Sistem tidak menampilkan event berstatus DRAFT/ARCHIVED kepada publik | F-001 | RECOMMENDED |
| FR-01-03 | Sistem menampilkan daftar mapel per jenjang dari master data, bukan dari daftar statis di frontend | F-002 | CONFIRMED |
| FR-01-04 | Sistem menampilkan jadwal setiap event-mapel dengan zona waktu WIB dan labelnya | F-003 | RECOMMENDED |
| FR-01-05 | Sistem menyediakan tombol unduh buku panduan bila berkas tersedia | F-003 | CONFIRMED (FC-04) |
| FR-01-06 | Sistem menampilkan halaman aturan, FAQ (termasuk panduan mandiri karena tidak ada bantuan teknis live, WV-30), dan kontak | F-003 | PROVISIONAL |
| FR-01-07 | Halaman publik tetap dapat dimuat dari cache CDN saat API konten gagal | F-001 | RECOMMENDED |

**Acceptance Criteria**
- AC-01-1: Event DRAFT tidak muncul di landing page dan detail event-nya mengembalikan 404.
- AC-01-2: Menambah mapel baru melalui admin langsung tampil di halaman mapel tanpa deploy ulang.
- AC-01-3: Seluruh halaman publik dapat digunakan pada lebar layar 360 px hingga desktop.

---

### C.2 M-02 — Authentication & Account

| Butir | Spesifikasi |
|---|---|
| Module ID | M-02 |
| Module Name | Authentication & Account |
| Purpose | Registrasi akun peserta, verifikasi email, login/logout, manajemen sesi, reset password, MFA staf, dan persetujuan data |
| Actors | GUEST, PESERTA, PANITIA, EXAMINER, SUPER_ADMIN, EXT-MAIL |
| Preconditions | Email service aktif; kebijakan privasi tersedia (DEC-27) |

**Main Flow — Registrasi (FC-01, FC-02)**
1. Guest membuka halaman Register dan mengisi 6 data FC-02 (email, nama lengkap, alamat lengkap, nomor WhatsApp, asal sekolah/kampus, password) ditambah jenjang dan kelas/semester (RECOMMENDED, DEC-16) serta centang persetujuan data (RECOMMENDED, DEC-27).
2. Sistem memvalidasi input, menormalisasi email (lowercase, trim) dan nomor WhatsApp (format +62).
3. Sistem memastikan email belum terdaftar (FRL-REG-01).
4. Sistem menyimpan `users` (role PESERTA, status PENDING_VERIFICATION, password hash Argon2id) dan `participant_profiles` dalam satu transaksi.
5. Sistem membuat `auth_tokens` tipe EMAIL_VERIFY (disimpan sebagai hash, kedaluwarsa 24 jam) dan mengirim email verifikasi.
6. Peserta mengklik tautan; sistem memvalidasi token (API-AUTH-02), mengubah status menjadi ACTIVE, menandai token terpakai.
7. Peserta diarahkan ke Login.

**Main Flow — Login**
1. Pengguna mengirim email dan password (API-AUTH-04).
2. Sistem memeriksa rate limit per IP dan per akun.
3. Sistem memverifikasi hash password dan status akun ACTIVE.
4. Untuk staf dengan MFA aktif, sistem meminta kode TOTP (API-AUTH-10) sebelum sesi dibuat.
5. Sistem membuat `user_sessions` dan mengirim cookie sesi `HttpOnly`, `Secure`, `SameSite=Lax`.
6. Sistem mengarahkan PESERTA ke Dashboard dan staf ke Admin Dashboard.

**Main Flow — Reset Password**
1. Pengguna mengisi email (API-AUTH-06). Sistem selalu menampilkan pesan netral "Jika email terdaftar, tautan telah dikirim".
2. Jika email terdaftar, sistem membuat token RESET_PASSWORD (hash, kedaluwarsa 60 menit) dan mengirim email.
3. Pengguna membuka tautan dan mengisi password baru (API-AUTH-07).
4. Sistem memvalidasi token, menyimpan hash baru, mencabut seluruh sesi aktif pengguna, menandai token terpakai, dan mengirim notifikasi email perubahan password.

**Alternative Flow**
- A1. Email verifikasi tidak diterima: peserta meminta kirim ulang (API-AUTH-03), dibatasi 1 kali per 60 detik dan 5 kali per hari.
- A2. Login akun PENDING_VERIFICATION: sistem menolak dengan kode `EMAIL_NOT_VERIFIED` dan menawarkan kirim ulang.
- A3. Logout (API-AUTH-05): sesi dicabut di server; cookie dihapus.
- A4. Staf belum mengaktifkan MFA: setelah login pertama diarahkan wajib setup (API-AUTH-09) bila kebijakan MFA wajib aktif (F-008, Should).

**Exception Flow**
- E1. Email sudah terdaftar: galat 409 `EMAIL_ALREADY_REGISTERED`.
- E2. Token kedaluwarsa/terpakai: galat 400 `TOKEN_INVALID` dengan opsi meminta token baru.
- E3. Kredensial salah: galat 401 dengan pesan generik; setelah 5 kegagalan dalam 15 menit akun dikunci sementara 15 menit (nilai configurable).
- E4. Email service gagal: akun tetap tersimpan; pengiriman dimasukkan ke antrean retry; peserta dapat kirim ulang.
- E5. Akun dinonaktifkan admin: login ditolak `ACCOUNT_SUSPENDED`.

**Business Rules:** FRL-REG-01, FRL-REG-02, FRL-OPS-01 (perubahan peran/akun staf diaudit). Tidak ada validasi usia (WV-06, DEC-28). Tidak ada verifikasi sekolah (WV-11).

**Input Data — Registrasi**

| Field | Tipe | Wajib | Validasi | Status |
|---|---|---|---|---|
| email | String (≤254) | Ya | Format RFC 5322 sederhana, lowercase, unik | CONFIRMED (FC-02) |
| full_name | String (2–100) | Ya | Huruf, spasi, tanda petik, titik, tanda hubung | CONFIRMED |
| address | Text (10–500) | Ya | Tidak kosong setelah trim | CONFIRMED |
| whatsapp_number | String | Ya | Dinormalisasi ke +62; 10–15 digit; diawali 8 setelah kode negara | CONFIRMED |
| school_name | String (2–150) | Ya | Teks bebas | CONFIRMED |
| password | String | Ya | Minimal 8 karakter, maksimal 128, tidak termasuk daftar password umum, tidak sama dengan email | CONFIRMED (field) / RECOMMENDED (kebijakan) |
| password_confirmation | String | Ya | Sama dengan password | RECOMMENDED |
| education_level_id | UUID | Ya | Jenjang aktif | RECOMMENDED (DEC-16) |
| grade | String | Tidak | Kelas (SD 1–6, SMP 7–9, SMA/SMK 10–12) atau semester (PT 1–14) | RECOMMENDED (DEC-16) |
| consent_accepted | Boolean | Ya | Harus true | RECOMMENDED (DEC-27) |
| guardian_consent | Boolean | Kondisional | Wajib true jika jenjang SD/SMP | RECOMMENDED (DEC-27) |

**Output Data:** Akun dan profil tersimpan; email verifikasi; sesi login (cookie); data `/auth/me` (id, nama, role, status verifikasi, MFA).

**Validation Rules:** Validasi dilakukan di server (sumber kebenaran) dan diulang di klien untuk UX. Pesan galat per field. Rate limit: registrasi 5/jam/IP, login 10/menit/IP dan 5 kegagalan/15 menit/akun, forgot password 3/jam/email.

**API Dependency:** API-AUTH-01 s.d. API-AUTH-10, API-PART-03.
**Database Dependency:** users, participant_profiles, user_sessions, auth_tokens, audit_logs, notifications.

**Functional Requirements**

| FR ID | Perilaku yang Dapat Diuji | F-ID | Status |
|---|---|---|---|
| FR-02-01 | Sistem menyimpan akun peserta dengan 6 data FC-02 dan menolak registrasi jika salah satu kosong | F-004 | CONFIRMED |
| FR-02-02 | Sistem menolak email yang sudah terdaftar (case-insensitive) | F-004 | RECOMMENDED |
| FR-02-03 | Sistem menormalisasi nomor WhatsApp ke format +62 sebelum disimpan | F-004 | RECOMMENDED |
| FR-02-04 | Sistem menyimpan password hanya dalam bentuk hash Argon2id (atau bcrypt cost ≥ 12) | F-004 | RECOMMENDED |
| FR-02-05 | Sistem mengirim email verifikasi dan mengaktifkan akun hanya setelah token valid digunakan | F-005 | RECOMMENDED |
| FR-02-06 | Token verifikasi dan reset disimpan sebagai hash, sekali pakai, dan memiliki masa berlaku | F-005, F-007 | RECOMMENDED |
| FR-02-07 | Sistem membuat sesi server-side yang dapat dicabut dan mengirim cookie HttpOnly/Secure | F-006 | RECOMMENDED |
| FR-02-08 | Sistem mengunci sementara login setelah 5 kegagalan dalam 15 menit | F-006 | RECOMMENDED |
| FR-02-09 | Respons lupa password tidak membedakan email terdaftar dan tidak terdaftar | F-007 | RECOMMENDED |
| FR-02-10 | Reset password mencabut seluruh sesi aktif pengguna | F-007 | RECOMMENDED |
| FR-02-11 | Staf dengan MFA aktif wajib memasukkan kode TOTP sebelum sesi dibuat | F-008 | RECOMMENDED |
| FR-02-12 | Sistem mewajibkan persetujuan kebijakan privasi, dan persetujuan wali untuk jenjang SD/SMP | F-049 | RECOMMENDED (DEC-27) |
| FR-02-13 | Sistem mengarahkan pengguna ke Dashboard sesuai peran setelah login | F-006 | CONFIRMED (FC-01) |

**Acceptance Criteria**
- AC-02-1: Registrasi dengan email yang sama dalam huruf besar/kecil berbeda ditolak.
- AC-02-2: Akun belum terverifikasi tidak dapat login.
- AC-02-3: Tautan reset tidak dapat dipakai dua kali dan tidak berlaku setelah 60 menit.
- AC-02-4: Tidak ada password plaintext di database, log, maupun email.
- AC-02-5: Setelah logout, cookie sesi lama tidak dapat dipakai untuk API apa pun.

---

### C.3 M-03 — Participant Profile & Dashboard

| Butir | Spesifikasi |
|---|---|
| Module ID | M-03 |
| Module Name | Participant Profile & Dashboard |
| Purpose | Mengelola profil peserta dan menyediakan dashboard sebagai titik percabangan FC-03: Pilih Event, Menu Merchandise, Leaderboard Poin Loyalti |
| Actors | PESERTA |
| Preconditions | Peserta login dengan akun ACTIVE |

**Main Flow**
1. Peserta membuka Dashboard; sistem memuat ringkasan (API-PART-04): status pendaftaran per event, ujian terdekat, status pembayaran tertunda, pengumuman terbaru, notifikasi belum dibaca, sertifikat tersedia, ringkasan poin loyalty.
2. Dashboard menampilkan tiga cabang utama FC-03: **Pilih Event** (→ M-05/M-06), **Menu Merchandise** (→ M-14), **Leaderboard Poin Loyalti** (→ M-15), serta akses ke My Competition (→ M-09).
3. Peserta membuka Profil (API-PART-01) dan memperbarui data (API-PART-02).
4. Sistem menyimpan perubahan dan mencatat perubahan field sensitif (email tidak dapat diubah sendiri pada rilis awal).

**Alternative Flow**
- A1. Profil belum lengkap (mis. jenjang kosong): dashboard menampilkan banner "Lengkapi profil" dan tombol Pilih Event membawa ke profil terlebih dahulu.
- A2. Peserta belum memiliki pendaftaran: kartu "Pilih Event" ditonjolkan sebagai langkah berikutnya.

**Exception Flow**
- E1. Sebagian data dashboard gagal dimuat: masing-masing kartu menampilkan galat lokal dan tombol "Muat ulang" tanpa menggagalkan seluruh halaman.
- E2. Sesi kedaluwarsa: diarahkan ke Login, kembali ke Dashboard setelah login.

**Business Rules:** Perubahan jenjang default profil tidak mengubah jenjang pada pendaftaran yang sudah ada (pendaftaran menyimpan snapshot jenjang dan sekolah). Email adalah identitas login dan tidak diubah melalui profil (perubahan email: TBD, dicatat sebagai usulan).

**Input Data — Ubah Profil**

| Field | Tipe | Wajib | Validasi |
|---|---|---|---|
| full_name | String (2–100) | Ya | Sama dengan registrasi |
| address | Text (10–500) | Ya | — |
| whatsapp_number | String | Ya | Normalisasi +62 |
| school_name | String (2–150) | Ya | Teks bebas |
| education_level_id | UUID | Ya | Jenjang aktif (DEC-16) |
| grade | String | Tidak | Sesuai jenjang |

**Output Data:** Profil terbaru; objek dashboard (pendaftaran, ujian mendatang, tagihan tertunda, pengumuman, notifikasi, sertifikat, poin loyalty).

**Validation Rules:** Sama dengan registrasi. Field yang tidak dikenal diabaikan; `role`, `status`, dan `email` tidak dapat diubah melalui API-PART-02.

**API Dependency:** API-PART-01, API-PART-02, API-PART-03, API-PART-04, API-NTF-01, API-LOY-01 (ringkasan).
**Database Dependency:** users, participant_profiles, registrations, exam_sessions, payments, certificates, notifications, announcements, loyalty_transactions.

**Functional Requirements**

| FR ID | Perilaku yang Dapat Diuji | F-ID | Status |
|---|---|---|---|
| FR-03-01 | Dashboard menampilkan tiga cabang FC-03: Pilih Event, Menu Merchandise, Leaderboard Poin Loyalti | F-010 | CONFIRMED |
| FR-03-02 | Dashboard menampilkan status setiap pendaftaran (DRAFT, AWAITING_PAYMENT, PENDING_REVIEW, ACTIVE, REJECTED, CANCELLED) | F-010 | RECOMMENDED |
| FR-03-03 | Dashboard menampilkan ujian terdekat beserta waktu mulai dalam WIB | F-010 | RECOMMENDED |
| FR-03-04 | Peserta dapat mengubah profil kecuali email, role, dan status | F-009 | PROVISIONAL |
| FR-03-05 | Perubahan profil tidak mengubah snapshot jenjang/sekolah pada pendaftaran yang sudah ada | F-009 | RECOMMENDED |
| FR-03-06 | Kegagalan satu kartu dashboard tidak menggagalkan kartu lain | F-010 | RECOMMENDED |

**Acceptance Criteria**
- AC-03-1: Ketiga cabang FC-03 tampil pada desktop dan mobile.
- AC-03-2: Upaya mengubah `role` melalui API-PART-02 tidak berpengaruh dan tercatat sebagai field diabaikan.
- AC-03-3: Peserta dengan tagihan PENDING melihat kartu "Selesaikan pembayaran" di dashboard.

---

### C.4 M-04 — Master Data (Jenjang & Mata Pelajaran)

| Butir | Spesifikasi |
|---|---|
| Module ID | M-04 |
| Module Name | Master Data (Jenjang & Mapel) |
| Purpose | Mengelola jenjang pendidikan dan mapel per jenjang secara dinamis (tidak di-hardcode) |
| Actors | SUPER_ADMIN, PANITIA |
| Preconditions | Staf login dengan peran berwenang |

**Main Flow**
1. Staf membuka Education Level Management; sistem menampilkan jenjang beserta urutan dan status.
2. Staf menambah/mengubah jenjang (API-SUBJ-03).
3. Staf membuka Subject Management, memilih jenjang, lalu menambah mapel (API-SUBJ-04) dengan nama, kode, urutan, dan status.
4. Sistem menyimpan satu baris `subjects` per pasangan jenjang–mapel (Baseline §8.1 No. 6).
5. Perubahan langsung tersedia untuk website publik dan pendaftaran.

**Data awal (seed, PROVISIONAL WV-03/WV-04):** SD/MI dan SMP/MTs: Bahasa Indonesia, Bahasa Inggris, Matematika, IPA, IPS, Pancasila. SMA/SMK: Bahasa Indonesia, Bahasa Inggris, Matematika, Fisika, Kimia, Biologi, Ekonomi, Sejarah, Geografi, Sosiologi. Perguruan Tinggi: daftar SMA/SMK + Penalaran.

**Alternative Flow**
- A1. Menonaktifkan mapel: mapel tidak dapat dipilih pada event baru, tetapi data event/pendaftaran lama tetap utuh.
- A2. Mengubah urutan tampil jenjang/mapel.

**Exception Flow**
- E1. Kode/nama mapel duplikat dalam jenjang yang sama: galat 409.
- E2. Menghapus mapel yang sudah dipakai event atau soal: ditolak; hanya nonaktif yang diizinkan.

**Business Rules:** Penghapusan fisik tidak diizinkan untuk master yang sudah direferensikan (soft deactivate). Perubahan master tercatat di audit log.

**Input Data**

| Field | Tipe | Wajib | Validasi |
|---|---|---|---|
| level.name | String (2–50) | Ya | Unik |
| level.code | String (2–10) | Ya | Unik, huruf kapital |
| level.sort_order | Integer | Ya | ≥ 0 |
| subject.education_level_id | UUID | Ya | Jenjang ada |
| subject.name | String (2–100) | Ya | Unik per jenjang |
| subject.code | String (2–20) | Ya | Unik per jenjang |
| subject.is_active | Boolean | Ya | — |

**Output Data:** Daftar jenjang dan mapel aktif/nonaktif.

**Validation Rules:** Hanya SUPER_ADMIN dan PANITIA. Nama di-trim; perbandingan keunikan case-insensitive.

**API Dependency:** API-SUBJ-01 s.d. API-SUBJ-05.
**Database Dependency:** education_levels, subjects, audit_logs.

**Functional Requirements**

| FR ID | Perilaku yang Dapat Diuji | F-ID | Status |
|---|---|---|---|
| FR-04-01 | Staf berwenang dapat menambah, mengubah, menonaktifkan jenjang | F-025 | CONFIRMED |
| FR-04-02 | Staf berwenang dapat menambah, mengubah, menonaktifkan mapel per jenjang | F-025 | CONFIRMED |
| FR-04-03 | Sistem menolak penghapusan master yang sudah direferensikan | F-025 | RECOMMENDED |
| FR-04-04 | Mapel nonaktif tidak muncul pada pilihan mapel event baru | F-025 | RECOMMENDED |
| FR-04-05 | Sistem menyediakan data awal sesuai WV-04 | F-025 | PROVISIONAL |

**Acceptance Criteria**
- AC-04-1: Mapel "Penalaran" hanya tersedia untuk jenjang Perguruan Tinggi pada data awal.
- AC-04-2: Menambah mapel baru tidak memerlukan perubahan kode frontend.
- AC-04-3: EXAMINER tidak dapat mengakses API-SUBJ-03..05 (403).

---

### C.5 M-05 — Competition (Event) Management

| Butir | Spesifikasi |
|---|---|
| Module ID | M-05 |
| Module Name | Competition (Event) Management |
| Purpose | Mengelola event kompetisi satu babak (WV-15): identitas, periode pendaftaran, jadwal per mapel, harga VIP, batas mapel, buku panduan, mode pendaftaran Gratis, status siklus hidup |
| Actors | PANITIA, SUPER_ADMIN (kelola); GUEST/PESERTA (lihat, pilih event, baca buku panduan) |
| Preconditions | Master jenjang dan mapel tersedia (M-04) |

**Siklus status event**

| Status | Arti | Transisi berikutnya |
|---|---|---|
| DRAFT | Disusun, tidak tampil publik | PUBLISHED |
| PUBLISHED | Tampil publik; pendaftaran dibuka sesuai periode | REGISTRATION_CLOSED, ONGOING, ARCHIVED |
| REGISTRATION_CLOSED | Periode pendaftaran berakhir; event tetap tampil | ONGOING, ARCHIVED |
| ONGOING | Minimal satu jendela ujian sudah dibuka | COMPLETED |
| COMPLETED | Seluruh jendela ujian berakhir | ARCHIVED |
| ARCHIVED | Disembunyikan dari daftar aktif; data tetap tersimpan | — |

**Main Flow — Panitia membuat event**
1. Panitia membuat event (API-COMP-04): nama, slug, deskripsi, jenjang yang dilombakan, periode pendaftaran, harga VIP (default WV-08 Rp30.000), batas mapel Gratis/VIP (default 5/5), mode pendaftaran Gratis (AUTO_APPROVE atau REVIEW), unggah buku panduan (PDF via API-PART-05).
2. Panitia menambah mapel ke event per jenjang (API-COMP-07) → `competition_subjects`.
3. Panitia mengatur setiap event-mapel (API-COMP-08): `window_start_at`, `start_close_at` (batas terakhir mulai), `window_end_at`, durasi (default 120; Penalaran 90 — WV-17), jumlah soal (default 30 — WV-16).
4. Panitia mengatur syarat Gratis (M-06, API-REG-09).
5. Panitia menerbitkan event (API-COMP-06). Sistem menjalankan pemeriksaan kelayakan publikasi (lihat Validation Rules).
6. Status berubah otomatis ONGOING/COMPLETED oleh worker berdasarkan jendela ujian.

**Main Flow — Peserta memilih event (FC-04)**
1. Peserta memilih "Pilih Event" di dashboard; sistem menampilkan event dengan pendaftaran terbuka yang memiliki mapel untuk jenjang peserta.
2. Peserta membuka detail event dan **membaca Buku Panduan Event** (FC-04). Sistem mencatat bahwa buku panduan telah dibuka/diakui (centang "Saya telah membaca buku panduan") sebelum lanjut ke pemilihan mapel.
3. Peserta melanjutkan ke M-06.

**Alternative Flow**
- A1. Mode jadwal serentak: `window_start_at` = `start_close_at` (+ toleransi keterlambatan masuk, mis. 15 menit) sehingga semua peserta mulai hampir bersamaan. Mode jendela fleksibel: `start_close_at` lebih panjang (TBD DEC-11).
- A2. Event tanpa buku panduan: langkah "Baca Buku Panduan" menampilkan ringkasan aturan dari deskripsi event (RECOMMENDED; buku panduan sebaiknya wajib sebelum publikasi).
- A3. Panitia menutup pendaftaran lebih awal dengan mengubah akhir periode pendaftaran.

**Exception Flow**
- E1. Publikasi gagal karena pemeriksaan kelayakan: sistem menampilkan daftar butir yang belum terpenuhi.
- E2. Perubahan jadwal/durasi setelah ada sesi ujian dimulai: ditolak (409 `EXAM_ALREADY_STARTED`).
- E3. Perubahan harga VIP saat ada tagihan berjalan: diizinkan, tidak mengubah tagihan berjalan (FRL-PAY-03).

**Business Rules:** FRL-CMP-01, FRL-CMP-02, FRL-CMP-03, FRL-CMP-04, FRL-CMP-06, FRL-REG-11. Jadwal "akhir bulan" (WV-24) hanya nilai kerja; tanggal diisi panitia per event (DEC-11, DEC-18).

**Input Data**

| Field | Tipe | Wajib | Validasi | Status |
|---|---|---|---|---|
| name | String (3–150) | Ya | — | — |
| slug | String | Ya | Unik, huruf kecil-angka-tanda hubung | — |
| description | Rich text | Ya | Disanitasi | — |
| registration_open_at / registration_close_at | Timestamp | Ya | open < close | RECOMMENDED |
| vip_price | Integer (Rupiah) | Ya | ≥ 0; default 30.000 | PROVISIONAL (WV-08) |
| max_subjects_free / max_subjects_vip | Integer | Ya | 1–jumlah mapel event; default 5 | PROVISIONAL (WV-10) |
| free_registration_mode | Enum | Ya | AUTO_APPROVE, REVIEW | TBD (DEC-09) |
| guidebook_file_key | String | Disarankan | PDF ≤ 20 MB | CONFIRMED (FC-04) |
| competition_subject.subject_id | UUID | Ya | Mapel aktif | — |
| window_start_at, start_close_at, window_end_at | Timestamp | Ya | start ≤ start_close < end; end − start_close ≥ durasi (RECOMMENDED) | TBD (DEC-11) |
| duration_minutes | Integer | Ya | 1–300; default 120/90 | PROVISIONAL (WV-17) |
| question_count | Integer | Ya | Default 30; harus sama dengan total scoring rule | PROVISIONAL (WV-16) |

**Output Data:** Event dan event-mapel tersimpan; status event; daftar event untuk publik/peserta; berkas buku panduan.

**Validation Rules — Pemeriksaan kelayakan publikasi:** (1) minimal satu event-mapel; (2) setiap event-mapel memiliki jadwal dan durasi lengkap; (3) periode pendaftaran berakhir sebelum jendela ujian pertama dimulai (RECOMMENDED); (4) scoring rule event tersedia dan konsisten dengan `question_count` (M-10); (5) jika mode Gratis REVIEW/AUTO, minimal satu syarat Gratis terdefinisi atau panitia secara eksplisit menyatakan "tanpa syarat" (TBD DEC-09). Pemeriksaan paket soal terkunci dilakukan sebelum jendela ujian dibuka, bukan saat publikasi (FRL-CMP-04).

**API Dependency:** API-COMP-01 s.d. API-COMP-08, API-PART-05, API-REG-09.
**Database Dependency:** competitions, competition_subjects, subjects, education_levels, scoring_rules, free_requirements, audit_logs.

**Functional Requirements**

| FR ID | Perilaku yang Dapat Diuji | F-ID | Status |
|---|---|---|---|
| FR-05-01 | Panitia dapat membuat event berstatus DRAFT dengan parameter pada Input Data | F-026 | PROVISIONAL |
| FR-05-02 | Sistem menolak publikasi event yang tidak lolos pemeriksaan kelayakan dan menampilkan butir yang gagal | F-026 | RECOMMENDED |
| FR-05-03 | Harga VIP, batas mapel, durasi, dan jumlah soal dapat dikonfigurasi per event/event-mapel | F-026 | CONFIRMED (configurable) |
| FR-05-04 | Worker mengubah status event menjadi ONGOING dan COMPLETED sesuai jendela ujian | F-026 | RECOMMENDED |
| FR-05-05 | Peserta hanya melihat event yang memiliki mapel untuk jenjangnya dan pendaftaran sedang terbuka | F-011 | RECOMMENDED |
| FR-05-06 | Peserta wajib membuka/menyetujui buku panduan sebelum melanjutkan ke pemilihan mapel | F-011 | CONFIRMED (FC-04) / mekanisme RECOMMENDED |
| FR-05-07 | Sistem menolak perubahan jadwal/durasi event-mapel setelah ada sesi ujian dimulai | F-026 | RECOMMENDED |
| FR-05-08 | Seluruh perubahan event tercatat di audit log | F-047 | CONFIRMED |

**Acceptance Criteria**
- AC-05-1: Event dengan durasi Penalaran 90 menit dan mapel lain 120 menit dapat dibuat dalam satu event.
- AC-05-2: Peserta jenjang SMP tidak melihat event yang hanya berisi mapel SMA.
- AC-05-3: Tombol "Lanjut pilih mapel" nonaktif sebelum buku panduan diakui.

---

### C.6 M-06 — Registration (Gratis/VIP)

| Butir | Spesifikasi |
|---|---|
| Module ID | M-06 |
| Module Name | Registration (Gratis/VIP) |
| Purpose | Mencatat pendaftaran peserta ke event: pemilihan mapel, pemilihan jenis pendaftaran, pemenuhan syarat Gratis atau pembayaran VIP, sampai pendaftaran aktif dan muncul di My Competition (FC-04) |
| Actors | PESERTA, PANITIA, SUPER_ADMIN, SYSTEM |
| Preconditions | Peserta ACTIVE dengan jenjang terisi; event PUBLISHED dan periode pendaftaran terbuka; buku panduan telah diakui |

**Status pendaftaran**

| Status | Arti |
|---|---|
| DRAFT | Mapel dan/atau jenis dipilih, belum diajukan |
| PENDING_REVIEW | Gratis: bukti syarat dikirim, menunggu review panitia (mode REVIEW) |
| AWAITING_PAYMENT | VIP: menunggu pembayaran PAID |
| ACTIVE | Pendaftaran sah; mapel tampil di My Competition |
| REJECTED | Gratis: syarat ditolak panitia (dapat diperbaiki dan diajukan ulang selama periode terbuka) |
| CANCELLED | Dibatalkan peserta sebelum ACTIVE, atau oleh sistem saat periode pendaftaran ditutup tanpa penyelesaian |

**Main Flow (FC-04)**
1. Peserta memilih mapel (urutan FC-04: mapel dipilih **sebelum** jenis pendaftaran, FRL-REG-06). Sistem menampilkan mapel event untuk jenjang peserta dan membatasi jumlah sesuai batas maksimum yang lebih kecil dari kedua jenis jika jenis belum dipilih; validasi final dilakukan setelah jenis dipilih.
2. Peserta memilih jenis pendaftaran: Gratis atau VIP. Sistem menampilkan perbandingan (harga VIP, syarat Gratis, benefit VIP — TBD DEC-10).
3. Sistem membuat/memperbarui `registrations` (DRAFT) dengan snapshot jenjang dan sekolah, serta `registration_subjects` (API-REG-01/API-REG-04).
4. **Cabang Gratis:** peserta melengkapi setiap syarat (`free_requirements`) — checkbox, unggah berkas, tautan, atau teks — melalui API-REG-05, lalu mengajukan (API-REG-06).
   - Mode AUTO_APPROVE: jika semua syarat wajib terisi dan lolos validasi format, status langsung ACTIVE.
   - Mode REVIEW: status PENDING_REVIEW; panitia memeriksa (API-REG-08) lalu menyetujui (→ ACTIVE) atau menolak dengan alasan (→ REJECTED).
5. **Cabang VIP:** peserta mengajukan (API-REG-06) → AWAITING_PAYMENT → M-07 membuat tagihan. Saat pembayaran PAID, M-07 mengubah pendaftaran menjadi ACTIVE dalam transaksi yang sama.
6. Status ACTIVE → peserta diarahkan ke "Masuk My Competition" (FC-04) dan menerima notifikasi.

**Alternative Flow**
- A1. Peserta mengubah mapel selama DRAFT/REJECTED (API-REG-04). Setelah ACTIVE, perubahan mapel ditolak (FRL-REG-09, TBD DEC-30).
- A2. Peserta berganti jenis dari VIP ke Gratis selama belum ada pembayaran PAID: tagihan aktif dibatalkan (CANCELLED) terlebih dahulu.
- A3. Peserta Gratis ditolak memperbaiki bukti dan mengajukan ulang selama periode terbuka.
- A4. Periode pendaftaran ditutup: pendaftaran DRAFT/REJECTED otomatis CANCELLED oleh worker; PENDING_REVIEW tetap dapat diputuskan panitia hingga batas yang ditentukan (TBD); AWAITING_PAYMENT mengikuti tagihan berjalan sampai kedaluwarsa.

**Exception Flow**
- E1. Pendaftaran ganda ke event yang sama: 409 `ALREADY_REGISTERED` (FRL-REG-03); sistem mengarahkan ke pendaftaran yang ada.
- E2. Jumlah mapel melebihi batas: 422 `SUBJECT_LIMIT_EXCEEDED`.
- E3. Mapel bukan untuk jenjang peserta atau tidak ada di event: 422 `SUBJECT_NOT_ELIGIBLE`.
- E4. Berkas bukti tidak valid (tipe/ukuran): 422 dengan rincian.
- E5. Periode pendaftaran tertutup: 409 `REGISTRATION_CLOSED`.

**Business Rules:** FRL-REG-03 s.d. FRL-REG-11, FRL-PAY-02 (peringatan tanpa refund ditampilkan sebelum memilih VIP).

**Input Data**

| Field | Tipe | Wajib | Validasi | Status |
|---|---|---|---|---|
| competition_id | UUID | Ya | Event PUBLISHED, pendaftaran terbuka | — |
| education_level_id | UUID | Ya | Dari profil; harus dilombakan di event | RECOMMENDED |
| subject_ids | Array UUID | Ya | 1 ≤ n ≤ batas jenis; unik; eligible | PROVISIONAL (WV-10) |
| registration_type | Enum | Ya | FREE, VIP | PROVISIONAL (WV-07) |
| guidebook_acknowledged | Boolean | Ya | true | CONFIRMED (FC-04) |
| requirement_submissions[] | Objek | Kondisional (FREE) | Per syarat: nilai sesuai tipe; berkas PDF/JPG/PNG ≤ 5 MB | TBD (DEC-09) |
| no_refund_acknowledged | Boolean | Ya (VIP) | true | PROVISIONAL (WV-14) |

**Input Data — Syarat Gratis (admin, API-REG-09)**

| Field | Tipe | Wajib | Validasi |
|---|---|---|---|
| title | String (3–150) | Ya | — |
| description | Text | Ya | Instruksi bagi peserta |
| type | Enum | Ya | CHECKBOX, FILE_UPLOAD, URL, TEXT |
| is_required | Boolean | Ya | — |
| sort_order | Integer | Ya | ≥ 0 |

**Output Data:** Pendaftaran dengan status; daftar mapel; status setiap syarat (SUBMITTED, APPROVED, REJECTED + alasan); notifikasi perubahan status.

**Validation Rules:** Seluruh validasi kelayakan diulang di server pada API-REG-06 (tidak mengandalkan validasi klien). Pemeriksaan batas mapel memakai nilai event saat pengajuan. Berkas diunggah via URL presign (API-PART-05) dan diperiksa tipe MIME sebenarnya.

**API Dependency:** API-REG-01 s.d. API-REG-09, API-PART-05, API-PAY-01.
**Database Dependency:** registrations, registration_subjects, free_requirements, registration_requirement_submissions, competitions, competition_subjects, subjects, payments, notifications, audit_logs.

**Functional Requirements**

| FR ID | Perilaku yang Dapat Diuji | F-ID | Status |
|---|---|---|---|
| FR-06-01 | Sistem hanya menampilkan mapel event yang sesuai jenjang peserta | F-012 | PROVISIONAL |
| FR-06-02 | Sistem menolak pilihan mapel yang melebihi batas jenis pendaftaran | F-012 | PROVISIONAL |
| FR-06-03 | Pemilihan mapel dilakukan sebelum pemilihan jenis pendaftaran | F-012, F-013 | CONFIRMED (FC-04) |
| FR-06-04 | Sistem menolak pendaftaran kedua ke event yang sama oleh peserta yang sama | F-013 | RECOMMENDED |
| FR-06-05 | Pendaftaran Gratis menjadi ACTIVE hanya setelah seluruh syarat wajib terpenuhi dan, pada mode REVIEW, disetujui panitia | F-014 | PROVISIONAL (DEC-09) |
| FR-06-06 | Panitia dapat menyetujui atau menolak bukti syarat dengan alasan wajib saat menolak | F-014 | RECOMMENDED |
| FR-06-07 | Pendaftaran VIP menjadi ACTIVE hanya ketika pembayaran berstatus PAID | F-013, F-015 | PROVISIONAL |
| FR-06-08 | Sistem menampilkan pernyataan tanpa refund dan mewajibkan persetujuan sebelum VIP diajukan | F-013 | PROVISIONAL |
| FR-06-09 | Pilihan mapel tidak dapat diubah setelah status ACTIVE | F-012 | TBD (DEC-30) |
| FR-06-10 | Worker membatalkan pendaftaran DRAFT/REJECTED saat periode pendaftaran ditutup | F-013 | RECOMMENDED |
| FR-06-11 | Pendaftaran menyimpan snapshot jenjang dan nama sekolah saat diajukan | F-013 | RECOMMENDED |
| FR-06-12 | Pendaftaran ACTIVE muncul di My Competition beserta seluruh mapel terpilih | F-019 | CONFIRMED (FC-04) |

**Acceptance Criteria**
- AC-06-1: Memilih 6 mapel pada event dengan batas 5 ditolak dengan pesan yang jelas.
- AC-06-2: Pendaftaran VIP tanpa pembayaran PAID tidak muncul di My Competition.
- AC-06-3: Pada mode REVIEW, panitia melihat antrean PENDING_REVIEW dan keputusan tercatat di audit log.
- AC-06-4: Validasi batas mapel tetap berlaku jika request dikirim langsung ke API tanpa UI.

---

### C.7 M-07 — Payment

| Butir | Spesifikasi |
|---|---|
| Module ID | M-07 |
| Module Name | Payment (Pendaftaran VIP) |
| Purpose | Membuat tagihan VIP, menerima konfirmasi pembayaran yang sah, memperbarui status pendaftaran, menyediakan invoice, verifikasi manual, dan rekonsiliasi. Tidak menangani merchandise (FRL-PAY-06) |
| Actors | PESERTA, EXT-PAY (provider QRIS — DEC-06), PANITIA, SUPER_ADMIN, SYSTEM |
| Preconditions | Pendaftaran VIP berstatus AWAITING_PAYMENT; adapter provider terkonfigurasi |

**State machine pembayaran**

```mermaid
stateDiagram-v2
    [*] --> PENDING: Tagihan dibuat (API-PAY-01)
    PENDING --> PROCESSING: Provider melaporkan pembayaran sedang diproses
    PENDING --> PAID: Webhook terverifikasi + inquiry = sukses / verifikasi manual
    PROCESSING --> PAID: Konfirmasi sukses terverifikasi
    PROCESSING --> FAILED: Provider melaporkan gagal
    PENDING --> FAILED: Provider melaporkan gagal
    PENDING --> EXPIRED: Melewati expires_at (worker)
    PENDING --> CANCELLED: Peserta batal / ganti jenis / staf membatalkan
    PAID --> [*]
    FAILED --> [*]
    EXPIRED --> [*]
    CANCELLED --> [*]
```

Status PAID, FAILED, EXPIRED, CANCELLED bersifat final. Setelah FAILED/EXPIRED/CANCELLED peserta dapat membuat tagihan baru (record baru) selama pendaftaran masih AWAITING_PAYMENT dan periode terbuka.

**Main Flow — Pembayaran QRIS dinamis (dengan webhook)**
1. Peserta menekan "Bayar" (API-PAY-01) dengan header `Idempotency-Key`. Sistem memeriksa tidak ada tagihan aktif lain (FRL-PAY-04); jika ada, mengembalikan tagihan yang sama.
2. Sistem membuat `payments` PENDING: referensi unik, nomor invoice, nominal = `vip_price` event (FRL-PAY-03), `expires_at` (FRL-PAY-05).
3. Sistem meminta QRIS ke provider melalui adapter dan menyimpan referensi provider; respons berisi data QR dan waktu kedaluwarsa.
4. Peserta memindai QRIS dengan aplikasi pembayaran. Halaman pembayaran melakukan polling status (API-PAY-02) setiap 5 detik (backoff hingga 30 detik) — polling hanya membaca status, tidak mengubahnya.
5. Provider mengirim webhook (API-PAY-03). Sistem: (a) menyimpan payload mentah ke `payment_webhooks`; (b) memverifikasi signature/token sesuai spesifikasi provider; (c) memeriksa idempotensi (event id provider); (d) melakukan **inquiry** status ke API provider; (e) mencocokkan referensi dan nominal.
6. Jika sukses terverifikasi: dalam satu transaksi database, `payments` → PAID (`verification_method` = WEBHOOK/INQUIRY, `paid_at`), `registrations` → ACTIVE; lalu enqueue notifikasi dan pembuatan invoice.
7. Sistem merespons webhook 2xx setelah data tersimpan, termasuk untuk duplikat.

**Main Flow — QRIS statis / verifikasi manual (fallback, F-017)**
1. Jika DEC-06 menetapkan QRIS statis (tanpa webhook), API-PAY-01 menghasilkan tagihan PENDING dengan instruksi pembayaran dan nominal unik (RECOMMENDED: nominal + kode unik 3 digit agar mudah dicocokkan; TBD).
2. Staf mencocokkan mutasi/laporan merchant dengan tagihan, lalu memverifikasi (API-PAY-05) dengan mengisi referensi transaksi dan mengunggah bukti laporan merchant.
3. Sistem mengubah PAID (`verification_method` = MANUAL, `verified_by`) dan mengaktifkan pendaftaran; aksi dicatat di audit log (FRL-OPS-01).

**Alternative Flow**
- A1. Webhook tidak diterima: worker melakukan inquiry berkala untuk tagihan PENDING/PROCESSING (mis. setiap 2 menit hingga `expires_at` + 30 menit).
- A2. Peserta membatalkan tagihan (CANCELLED) sebelum dibayar.
- A3. Peserta mengunduh invoice (API-PAY-07) setelah PAID.
- A4. Rekonsiliasi harian (API-PAY-06): laporan selisih antara transaksi sistem dan laporan provider.

**Exception Flow**
- E1. Signature webhook tidak valid: payload disimpan dengan status INVALID_SIGNATURE, status pembayaran tidak berubah, respons 401, dan alert keamanan dikirim.
- E2. Nominal tidak cocok: pembayaran tidak diubah menjadi PAID; ditandai `NEEDS_REVIEW` untuk staf.
- E3. Pembayaran sukses diterima untuk tagihan EXPIRED/CANCELLED (FRL-PAY-07): status tagihan tidak diubah otomatis; dicatat sebagai anomali untuk tindak lanjut panitia (kebijakan penanganan TBD, karena tidak ada refund).
- E4. Provider tidak tersedia saat membuat QRIS: 503 `PAYMENT_PROVIDER_UNAVAILABLE`; tidak ada tagihan PENDING yatim (transaksi dibatalkan atau ditandai FAILED).
- E5. Peserta mengunggah screenshot/redirect sukses: tidak mengubah status (FRL-PAY-01).

**Business Rules:** FRL-PAY-01 s.d. FRL-PAY-07, FRL-REG-08, FRL-OPS-01. Biaya MDR: siapa yang menanggung TBD.

**Input Data**

| Field | Tipe | Wajib | Validasi | Status |
|---|---|---|---|---|
| registration_id (path) | UUID | Ya | Milik peserta; status AWAITING_PAYMENT | — |
| Idempotency-Key (header) | String (UUID) | Ya | Unik per peserta per 24 jam | RECOMMENDED |
| voucher_code | String | Tidak | Fitur ditunda (F-018, DEC-19) | TBD |
| webhook payload | JSON | Ya | Signature valid; skema provider | TBD (DEC-06) |
| manual.provider_reference | String | Ya (manual) | Tidak boleh dipakai di pembayaran lain | RECOMMENDED |
| manual.evidence_file_key | String | Ya (manual) | PDF/JPG/PNG ≤ 5 MB | RECOMMENDED |
| manual.note | Text | Ya (manual) | ≥ 10 karakter | RECOMMENDED |

**Output Data:** Objek pembayaran (id, referensi, invoice_number, amount, status, qr_payload/instruksi, expires_at, paid_at); invoice PDF; laporan rekonsiliasi (CSV/XLSX).

**Validation Rules:** Hanya pemilik yang dapat membaca pembayaran. Satu tagihan aktif per pendaftaran. Endpoint webhook tidak memakai autentikasi sesi tetapi wajib verifikasi signature + allowlist IP bila disediakan provider + inquiry. Referensi provider unik di seluruh tabel.

**API Dependency:** API-PAY-01 s.d. API-PAY-07, API-REG-06.
**Database Dependency:** payments, payment_webhooks, registrations, competitions, notifications, audit_logs.

**Functional Requirements**

| FR ID | Perilaku yang Dapat Diuji | F-ID | Status |
|---|---|---|---|
| FR-07-01 | Sistem membuat tagihan PENDING dengan nominal harga VIP event saat pembuatan | F-015 | PROVISIONAL |
| FR-07-02 | Permintaan pembuatan tagihan berulang dengan Idempotency-Key sama mengembalikan tagihan yang sama | F-015 | RECOMMENDED |
| FR-07-03 | Sistem menolak pembuatan tagihan kedua selama tagihan aktif masih ada | F-015 | RECOMMENDED |
| FR-07-04 | Webhook dengan signature tidak valid tidak mengubah status pembayaran | F-015 | CONFIRMED |
| FR-07-05 | Status PAID ditetapkan hanya setelah inquiry ke provider mengonfirmasi sukses dan nominal cocok | F-015 | CONFIRMED |
| FR-07-06 | Webhook duplikat diproses tepat sekali (idempotent) | F-015 | RECOMMENDED |
| FR-07-07 | Perubahan pembayaran ke PAID dan pendaftaran ke ACTIVE terjadi dalam satu transaksi | F-015 | RECOMMENDED |
| FR-07-08 | Worker mengubah tagihan PENDING melewati `expires_at` menjadi EXPIRED | F-015 | RECOMMENDED |
| FR-07-09 | Worker melakukan inquiry berkala untuk tagihan PENDING/PROCESSING tanpa webhook | F-015 | RECOMMENDED |
| FR-07-10 | Staf berwenang dapat memverifikasi pembayaran manual dengan referensi dan bukti wajib; aksi diaudit | F-017 | RECOMMENDED |
| FR-07-11 | Peserta dapat melihat status, riwayat, dan mengunduh invoice pembayaran PAID | F-016 | RECOMMENDED |
| FR-07-12 | Sistem menyediakan laporan rekonsiliasi per periode | F-016 | RECOMMENDED |
| FR-07-13 | Sistem tidak menyediakan fitur refund | F-015 | PROVISIONAL (WV-14) |
| FR-07-14 | Pembayaran sukses untuk tagihan EXPIRED/CANCELLED ditandai sebagai anomali untuk staf | F-017 | RECOMMENDED |

**Acceptance Criteria**
- AC-07-1: Mengirim webhook palsu tanpa signature valid tidak mengaktifkan pendaftaran.
- AC-07-2: Webhook yang sama dikirim 5 kali menghasilkan satu perubahan status dan satu notifikasi.
- AC-07-3: Tagihan tanpa pembayaran berubah EXPIRED setelah batas waktu.
- AC-07-4: Seluruh verifikasi manual memiliki pelaku, waktu, referensi, dan bukti di audit log.

---

### C.8 M-08 — Question Bank & Exam Package

| Butir | Spesifikasi |
|---|---|
| Module ID | M-08 |
| Module Name | Question Bank & Exam Package |
| Purpose | Mengelola soal per mapel-jenjang dan menyusun paket 30 nomor per event-mapel dengan komposisi tingkat kesulitan tetap (WV-18), lalu mengunci paket sebelum ujian |
| Actors | EXAMINER, SUPER_ADMIN; PANITIA (kunci paket) |
| Preconditions | Mapel tersedia (M-04); event-mapel dibuat (M-05); scoring rule event tersedia (M-10) |

**Main Flow**
1. Examiner membuat soal (API-QST-02) atau mengimpor massal (API-QST-04, asinkron): mapel, tingkat kesulitan (EASY, MEDIUM, HARD, VERY_HARD), stem (teks + gambar + notasi matematika), opsi jawaban, satu opsi benar, pembahasan opsional.
2. Soal tersimpan berstatus DRAFT → Examiner menandai READY setelah ditinjau.
3. Examiner menyusun paket untuk event-mapel (API-QST-05): memetakan nomor 1–30 ke soal READY sesuai rentang tingkat kesulitan (No. 1–8 EASY, 9–16 MEDIUM, 17–24 HARD, 25–30 VERY_HARD).
4. Examiner menjalankan validasi (API-QST-06): jumlah soal = `question_count`; setiap nomor terisi; tingkat kesulitan sesuai rentang scoring rule; tidak ada soal ganda; setiap soal memiliki tepat satu opsi benar dan jumlah opsi sesuai ketentuan (TBD DEC-14).
5. Panitia/Super Admin mengunci paket (API-QST-07) sebelum `window_start_at`. Soal dalam paket terkunci menjadi immutable (perubahan membuat versi baru yang tidak memengaruhi paket terkunci).
6. Saat dikunci, sistem menyiapkan cache paket tanpa kunci jawaban untuk M-09.

**Alternative Flow**
- A1. Impor parsial: baris yang valid tersimpan sebagai DRAFT; laporan galat per baris tersedia untuk diunduh.
- A2. Membuka kunci paket (unlock) hanya oleh Super Admin dan hanya sebelum ada sesi ujian dimulai; wajib alasan.

**Exception Flow**
- E1. Validasi paket gagal: daftar nomor bermasalah ditampilkan; kunci ditolak.
- E2. Mengubah soal yang terpakai di paket terkunci: sistem membuat versi baru; paket tetap memakai versi lama.
- E3. Jendela ujian akan dimulai (mis. H-1) dan paket belum terkunci: alert ke panitia.

**Business Rules:** FRL-CMP-02, FRL-CMP-04, FRL-SCR-01, FRL-OPS-01. Format soal default kerja: pilihan ganda dengan satu jawaban benar (TBD DEC-14). Kunci jawaban hanya dapat dibaca EXAMINER/SUPER_ADMIN; seluruh akses ke detail soal terkunci tercatat di audit log.

**Input Data**

| Field | Tipe | Wajib | Validasi | Status |
|---|---|---|---|---|
| subject_id | UUID | Ya | Mapel-jenjang aktif | — |
| difficulty | Enum | Ya | EASY, MEDIUM, HARD, VERY_HARD | PROVISIONAL |
| stem | Rich text | Ya | Disanitasi; mendukung gambar dan notasi matematika | TBD (DEC-14) |
| options[] | Array | Ya | Jumlah opsi TBD (default kerja 4–5); tepat satu `is_correct` | TBD (DEC-14) |
| explanation | Rich text | Tidak | — | TBD (DEC-26) |
| package.items[] | Array {question_number, question_id} | Ya | 1–30, unik, sesuai rentang difficulty | PROVISIONAL |
| import file | XLSX/CSV | Ya (impor) | Template resmi; ≤ 5 MB | TBD (DEC-14) |

**Output Data:** Daftar soal dan status; laporan validasi paket; paket terkunci; laporan impor.

**Validation Rules:** Lihat langkah 4. Gambar soal diunggah ke object storage privat dan diberikan ke peserta via URL bertanda tangan berumur pendek.

**API Dependency:** API-QST-01 s.d. API-QST-07, API-PART-05.
**Database Dependency:** questions, question_options, competition_subject_questions, competition_subjects, scoring_rules, subjects, audit_logs.

**Functional Requirements**

| FR ID | Perilaku yang Dapat Diuji | F-ID | Status |
|---|---|---|---|
| FR-08-01 | Examiner dapat membuat, mengubah, dan menandai READY soal per mapel-jenjang | F-027 | PROVISIONAL |
| FR-08-02 | Sistem menolak soal tanpa tepat satu opsi benar | F-027 | RECOMMENDED |
| FR-08-03 | Sistem mendukung impor massal dengan laporan galat per baris | F-027 | PROVISIONAL (DEC-14) |
| FR-08-04 | Sistem menolak penyusunan paket jika tingkat kesulitan soal tidak sesuai rentang nomor | F-028 | PROVISIONAL |
| FR-08-05 | Sistem menolak penguncian paket yang tidak berisi tepat `question_count` soal | F-028 | PROVISIONAL |
| FR-08-06 | Soal dalam paket terkunci tidak dapat diubah; perubahan menghasilkan versi baru | F-028 | RECOMMENDED |
| FR-08-07 | Unlock paket hanya oleh Super Admin sebelum ada sesi dimulai, dengan alasan | F-028 | RECOMMENDED |
| FR-08-08 | PANITIA tidak dapat melihat kunci jawaban; EXAMINER tidak dapat melihat data pembayaran | F-044 | RECOMMENDED |
| FR-08-09 | Sistem mengirim alert jika paket belum terkunci H-1 sebelum jendela ujian | F-028 | RECOMMENDED |

**Acceptance Criteria**
- AC-08-1: Menempatkan soal HARD pada nomor 5 ditolak oleh validasi.
- AC-08-2: Paket dengan 29 soal tidak dapat dikunci.
- AC-08-3: Respons API apa pun untuk peserta tidak pernah memuat `is_correct` atau pembahasan sebelum publikasi hasil.

---

### C.9 M-09 — Examination Engine

| Butir | Spesifikasi |
|---|---|
| Module ID | M-09 |
| Module Name | Examination Engine |
| Purpose | Menyelenggarakan ujian online yang andal: My Competition, persiapan ujian, exam room, timer server, autosave idempoten, recovery, submit manual/otomatis, log aktivitas, monitoring dan perpanjangan waktu |
| Actors | PESERTA, SYSTEM (worker auto-submit), PANITIA (monitoring), SUPER_ADMIN (perpanjangan) |
| Preconditions | Pendaftaran ACTIVE berisi mapel tersebut; paket soal terkunci; waktu server saat ini berada dalam jendela mulai (`window_start_at` ≤ now ≤ `start_close_at`) |

**Prioritas modul:** reliability dan data integrity (Baseline §10). Tidak ada bantuan teknis live (WV-30), sehingga seluruh pemulihan harus otomatis dan dijelaskan di layar.

**Status sesi ujian**

| Status | Arti |
|---|---|
| IN_PROGRESS | Sesi dimulai; jawaban dapat disimpan sampai `deadline_at` + grace |
| SUBMITTED | Dikumpulkan (MANUAL oleh peserta, AUTO oleh worker, ADMIN oleh Super Admin) |
| SCORED | Hasil dihitung M-10 |

Peserta yang tidak memulai sesi hingga `start_close_at` tidak memiliki sesi (status turunan "TIDAK HADIR" di laporan).

**Main Flow — My Competition & persiapan**
1. Peserta membuka My Competition (API-EXAM-01): daftar event ACTIVE dan setiap mapel dengan status: BELUM DIBUKA (hitung mundur), DAPAT DIMULAI, SEDANG BERLANGSUNG (lanjutkan), SELESAI, TIDAK HADIR, HASIL TERSEDIA.
2. Peserta membuka detail mapel (API-EXAM-02): jadwal, durasi, jumlah soal, aturan ujian, status kesiapan.
3. Halaman Persiapan Ujian menjalankan pemeriksaan perangkat: browser didukung, cookie/penyimpanan lokal aktif, selisih jam perangkat terhadap server (informasi saja), kecepatan koneksi indikatif. Peserta mencentang persetujuan aturan (termasuk pemberitahuan log aktivitas dan bahwa tidak ada bantuan teknis live).

**Main Flow — Mulai ujian (idempotent)**
1. Peserta menekan "Mulai" → API-EXAM-03 dengan `registration_subject_id`.
2. Server memeriksa kelayakan: kepemilikan, pendaftaran ACTIVE, paket terkunci, jendela mulai terbuka, belum ada sesi SUBMITTED.
3. Jika sesi IN_PROGRESS sudah ada untuk pasangan tersebut → server **mengembalikan sesi yang sama** (tidak membuat sesi baru, tidak mereset waktu). Keunikan dijamin constraint database pada `registration_subject_id`.
4. Jika belum ada → server membuat `exam_sessions`: `started_at` = waktu server, `deadline_at` = min(`started_at` + `duration_minutes`, `window_end_at`) (FRL-CMP-07), status IN_PROGRESS.
5. Single active session (TBD DEC-24, default kerja aktif): server menyimpan `active_client_id` sesi. Jika permintaan datang dari perangkat/tab berbeda, sesi lama ditandai tidak aktif — klien lama menerima galat `SESSION_TAKEN_OVER` pada request berikutnya, dan event `DEVICE_SWITCH` dicatat. Jawaban tetap terikat pada sesi yang sama, bukan pada perangkat.
6. Klien memuat paket soal (API-EXAM-05) **satu kali**: 30 soal dan opsi tanpa `is_correct`, disajikan dari cache Redis per event-mapel; gambar via URL bertanda tangan CDN. Urutan nomor mengikuti paket (nomor tetap per tingkat kesulitan, WV-18). Pengacakan urutan opsi per peserta: RECOMMENDED, menunggu persetujuan (pengacakan urutan nomor tidak diterapkan karena nomor terkait bobot).
7. Klien menerima `server_now`, `deadline_at`, dan jawaban tersimpan (API-EXAM-04) lalu menampilkan hitung mundur berdasarkan selisih waktu server, bukan jam perangkat.

**Main Flow — Menjawab & autosave**
1. Setiap kali peserta memilih/mengubah/mengosongkan jawaban, klien menaikkan `client_seq` (bilangan bulat monoton per sesi) dan menyimpan perubahan ke antrean lokal (IndexedDB, fallback localStorage).
2. Klien mengirim API-ANS-01 (`question_number`, `option_id` atau null, `client_seq`).
3. Server memeriksa: sesi milik peserta, status IN_PROGRESS, waktu server ≤ `deadline_at` + grace (FRL-CMP-08, DEC-33 default kerja 30 detik), opsi milik soal nomor tersebut, dan `client_seq` > seq tersimpan untuk nomor itu.
4. Server melakukan upsert `exam_answers` (unik per sesi–nomor) dengan `answered_at` waktu server; seq yang lebih kecil/sama diabaikan dengan respons sukses idempotent (`status: STALE_IGNORED`).
5. Klien menghapus item dari antrean lokal setelah respons sukses dan menampilkan indikator "Tersimpan".
6. Heartbeat (API-EXAM-08) setiap 30 detik: sinkron waktu server, status sesi, dan perpanjangan waktu (jika ada).

**Main Flow — Submit**
1. Peserta menekan "Kumpulkan"; klien menampilkan ringkasan (terjawab/kosong) dan konfirmasi.
2. Klien mengirim seluruh antrean lokal tertunda (API-ANS-02) lalu API-EXAM-06.
3. Server mengubah status SUBMITTED (`submitted_at` waktu server, `submit_type` MANUAL) secara idempotent; submit ulang mengembalikan hasil yang sama.
4. Server meng-enqueue job scoring (M-10) dan menampilkan halaman konfirmasi "Jawaban telah dikumpulkan".

**Main Flow — Auto-submit (worker)**
1. Worker memindai sesi IN_PROGRESS dengan `deadline_at` + grace < now (interval ≤ 30 detik).
2. Worker mengubah status SUBMITTED (`submit_type` AUTO, `submitted_at` = `deadline_at`) dan meng-enqueue scoring.
3. Jawaban yang tiba setelah itu ditolak dengan `SESSION_CLOSED`.

**Alternative Flow — Recovery**
- A1. **Refresh/tutup tab:** peserta membuka kembali exam room atau My Competition → API-EXAM-03 mengembalikan sesi yang sama → API-EXAM-04 memberi jawaban tersimpan dan sisa waktu → klien menggabungkan antrean lokal (seq lebih tinggi menang) dan mengirim ulang item yang belum terkonfirmasi.
- A2. **Koneksi terputus:** klien beralih ke mode offline, tetap menerima input, menyimpannya di antrean lokal, menampilkan banner "Koneksi terputus — jawaban disimpan di perangkat dan akan dikirim otomatis". Saat koneksi pulih, klien mengirim API-ANS-02 (batch, urut seq). Timer tetap berjalan berdasarkan `deadline_at` server terakhir.
- A3. **Ganti perangkat:** peserta login di perangkat lain → sesi yang sama dilanjutkan (A1). Jawaban yang hanya tersimpan di antrean lokal perangkat lama dan belum terkirim tidak dapat dipulihkan; hal ini dijelaskan di halaman aturan.
- A4. **Waktu habis saat offline:** jawaban di antrean yang tiba setelah deadline + grace ditolak; klien menampilkan jumlah jawaban yang tidak terkirim. Ini merupakan risiko yang dikomunikasikan dalam aturan ujian.
- A5. **Perpanjangan waktu (F-045):** Super Admin menambah menit untuk sesi tertentu atau seluruh sesi event-mapel saat gangguan sistemik (API-ADM-08, alasan wajib, audit). `deadline_at` diperbarui; klien menerima nilai baru via heartbeat. Kebijakan TBD (DEC-34).

**Alternative Flow — Log aktivitas (F-024)**
- A6. Klien mencatat event: `VISIBILITY_HIDDEN`, `VISIBILITY_VISIBLE`, `WINDOW_BLUR`, `WINDOW_FOCUS`, `FULLSCREEN_EXIT`, `OFFLINE`, `ONLINE`, `PAGE_RELOAD`, `COPY_ATTEMPT` (opsional), `DEVICE_SWITCH` (server). Event dikirim batch (API-EXAM-07) tiap 15 detik atau saat 20 event terkumpul, dengan waktu klien dan waktu terima server.
- A7. Default perlakuan (FRL-CMP-09): sistem menampilkan peringatan non-blokir kepada peserta ("Aktivitas meninggalkan halaman ujian dicatat") dan menghitung ringkasan pelanggaran per sesi untuk panitia. **Tidak ada sanksi otomatis** sampai DEC-07 diputuskan; ambang batas dan sanksi (peringatan, auto-submit, diskualifikasi, review manual) akan dikonfigurasi per event bila diputuskan.
- A8. Keterbatasan: deteksi tab tidak mencegah penggunaan perangkat kedua, tangkapan layar, atau bantuan orang lain; data hanya menjadi indikator untuk review.

**Exception Flow**
- E1. Memulai sebelum `window_start_at` atau setelah `start_close_at`: 409 `EXAM_NOT_OPEN` / `EXAM_START_CLOSED`.
- E2. Paket belum terkunci saat jendela dibuka: 503 `EXAM_PACKAGE_NOT_READY` + alert ke panitia.
- E3. Jawaban untuk nomor di luar 1–`question_count` atau opsi bukan milik soal: 422.
- E4. Jawaban setelah deadline + grace: 409 `SESSION_CLOSED`.
- E5. Sesi milik peserta lain: 404 (tidak membocorkan keberadaan).
- E6. Server/DB lambat: klien menahan jawaban di antrean dan melakukan retry dengan exponential backoff + jitter (1, 2, 4, 8, maks. 30 detik).
- E7. Gangguan sistemik pada hari ujian: SOP insiden (TBD) — opsi perpanjangan waktu massal oleh Super Admin.

**Business Rules:** FRL-CMP-03, FRL-CMP-05 s.d. FRL-CMP-10, FRL-OPS-02.

**Input Data**

| Field | Tipe | Wajib | Validasi |
|---|---|---|---|
| registration_subject_id | UUID | Ya (start) | Milik peserta; pendaftaran ACTIVE |
| client_id | String (UUID per tab/perangkat) | Ya | Dipakai untuk single active session |
| question_number | Integer | Ya (jawaban) | 1–`question_count` |
| option_id | UUID / null | Ya | Milik soal pada nomor tsb; null = kosongkan |
| client_seq | Integer | Ya | > 0, monoton naik per sesi |
| answers[] (batch) | Array | Ya (batch) | Maks. 100 item; urut seq |
| events[] | Array {type, client_time, meta} | Ya (log) | Tipe dari daftar A6; maks. 100 item/request |

**Output Data:** Objek sesi (id, status, started_at, deadline_at, server_now, extended_minutes), paket soal tanpa kunci, jawaban tersimpan (nomor → opsi), konfirmasi simpan per item (SAVED / STALE_IGNORED), konfirmasi submit.

**Validation Rules:** Seluruh aturan waktu dievaluasi dengan waktu server. Klien tidak pernah menentukan `started_at`, `submitted_at`, atau skor. Rate limit autosave per sesi (mis. 5 request/detik, burst 20) untuk mencegah penyalahgunaan tanpa mengganggu pengerjaan normal.

**API Dependency:** API-EXAM-01 s.d. API-EXAM-08, API-ANS-01, API-ANS-02, API-ADM-08, API-ADM-09.
**Database Dependency:** exam_sessions, exam_answers, exam_events, competition_subject_questions, questions, question_options, registration_subjects, registrations, competition_subjects, audit_logs. Cache: Redis (paket soal per event-mapel, state sesi panas).

**Functional Requirements**

| FR ID | Perilaku yang Dapat Diuji | F-ID | Status |
|---|---|---|---|
| FR-09-01 | My Competition menampilkan setiap mapel terdaftar beserta status dan jadwalnya | F-019 | CONFIRMED |
| FR-09-02 | Halaman persiapan menampilkan aturan, hasil cek perangkat, dan mewajibkan persetujuan aturan sebelum mulai | F-020 | RECOMMENDED |
| FR-09-03 | Sistem hanya mengizinkan mulai ujian dalam jendela `window_start_at`–`start_close_at` berdasarkan waktu server | F-021 | PROVISIONAL (DEC-11) |
| FR-09-04 | Permintaan mulai berulang mengembalikan sesi yang sama tanpa mengubah `started_at` | F-021, F-022 | RECOMMENDED |
| FR-09-05 | `deadline_at` dihitung sebagai min(`started_at` + durasi, `window_end_at`) | F-021 | RECOMMENDED |
| FR-09-06 | Paket soal dikirim tanpa kunci jawaban dan pembahasan | F-021 | CONFIRMED |
| FR-09-07 | Hitung mundur klien disinkronkan dengan waktu server melalui heartbeat | F-021 | CONFIRMED |
| FR-09-08 | Setiap perubahan jawaban disimpan ke server dengan `client_seq`; seq lama diabaikan | F-022 | RECOMMENDED |
| FR-09-09 | Jawaban yang gagal terkirim disimpan di antrean lokal dan dikirim ulang otomatis saat koneksi pulih | F-022 | RECOMMENDED |
| FR-09-10 | Setelah refresh atau ganti perangkat, peserta melanjutkan sesi dengan jawaban tersimpan dan sisa waktu yang benar | F-022 | CONFIRMED |
| FR-09-11 | Jawaban setelah `deadline_at` + grace period ditolak | F-022 | TBD (DEC-33) |
| FR-09-12 | Submit manual idempotent dan tercatat dengan `submitted_at` waktu server | F-023 | CONFIRMED |
| FR-09-13 | Worker melakukan auto-submit untuk sesi yang melewati deadline + grace dalam ≤ 60 detik | F-023 | CONFIRMED |
| FR-09-14 | Satu sesi per (pendaftaran, mapel); sesi SUBMITTED tidak dapat dimulai ulang | F-021 | RECOMMENDED |
| FR-09-15 | Hanya satu klien aktif per sesi; klien lama menerima `SESSION_TAKEN_OVER` | F-021 | TBD (DEC-24) |
| FR-09-16 | Klien mencatat event visibility/blur/fullscreen/offline dan mengirimkannya batch ke server | F-024 | PROVISIONAL |
| FR-09-17 | Peserta melihat peringatan non-blokir saat meninggalkan halaman ujian; tidak ada sanksi otomatis sebelum DEC-07 | F-024 | TBD (DEC-07) |
| FR-09-18 | Panitia dapat memantau jumlah peserta aktif, submitted, belum mulai, dan ringkasan event aktivitas per event-mapel | F-045 | RECOMMENDED |
| FR-09-19 | Super Admin dapat memperpanjang deadline sesi dengan alasan wajib; perubahan diaudit dan diterima klien via heartbeat | F-045 | TBD (DEC-34) |
| FR-09-20 | Sistem menampilkan status koneksi dan status penyimpanan ("Tersimpan", "Menyimpan…", "Offline — tersimpan di perangkat") | F-022 | RECOMMENDED |

**Acceptance Criteria**
- AC-09-1: Mematikan jaringan selama 5 menit, menjawab 10 soal, lalu menyalakan kembali → 10 jawaban tersimpan di server tanpa duplikasi.
- AC-09-2: Mengubah jam perangkat tidak mengubah sisa waktu yang ditampilkan setelah heartbeat berikutnya.
- AC-09-3: Refresh halaman di menit ke-60 menampilkan sisa ±60 menit (durasi 120) dan jawaban sebelumnya.
- AC-09-4: Sesi yang ditinggalkan otomatis SUBMITTED dalam ≤ 60 detik setelah deadline + grace.
- AC-09-5: Tidak ada respons API peserta yang mengandung `is_correct`.
- AC-09-6: Dua request mulai bersamaan dari dua tab menghasilkan satu sesi.

---

### C.10 M-10 — Scoring

| Butir | Spesifikasi |
|---|---|
| Module ID | M-10 |
| Module Name | Scoring |
| Purpose | Menghitung nilai otomatis, deterministik, dan dapat diulang untuk setiap sesi SUBMITTED, serta mendukung anulir soal dan rescore berversi |
| Actors | SYSTEM (worker), PANITIA (lihat hasil), SUPER_ADMIN (anulir & rescore), PESERTA (lihat hasil setelah publikasi) |
| Preconditions | Scoring rule event tersedia; sesi berstatus SUBMITTED |

**Scoring rule kerja (WV-18, PROVISIONAL)**

| Tingkat | Nomor | Jumlah | Poin/soal | Subtotal |
|---|---|---:|---:|---:|
| EASY | 1–8 | 8 | 2 | 16 |
| MEDIUM | 9–16 | 8 | 3 | 24 |
| HARD | 17–24 | 8 | 4 | 32 |
| VERY_HARD | 25–30 | 6 | 5 | 30 |
| Total | | 30 | | **102** (CONFLICT dengan angka 98 pada brief — DEC-04) |

**Main Flow**
1. Saat sesi SUBMITTED, job `score_session` masuk antrean dengan kunci idempotensi `session_id + scoring_version`.
2. Worker membaca jawaban final per nomor, kunci jawaban paket terkunci, dan scoring rule event.
3. Untuk setiap nomor: benar → poin sesuai rentang; salah/kosong → 0 (FRL-SCR-02); soal teranulir → perlakuan sesuai keputusan DEC-23 (default kerja: dianggap benar untuk semua peserta).
4. Worker menghitung total poin, jumlah benar per tingkat, durasi `submitted_at − started_at` dalam milidetik.
5. Worker menyimpan/memperbarui `exam_results` (satu baris aktif per sesi dengan `scoring_version`), lalu sesi → SCORED.

**Alternative Flow**
- A1. **Anulir soal (F-051, RECOMMENDED DEC-23):** Super Admin menandai nomor soal teranulir dengan alasan; sistem menaikkan `scoring_version` event-mapel dan menjalankan rescore (API-SCR-02) untuk seluruh sesi; ranking run sebelumnya ditandai perlu dihitung ulang (M-11). Aksi diaudit. Tidak bertentangan dengan FRL-SCR-04 karena berlaku untuk semua peserta, bukan koreksi individual — tetap menunggu persetujuan client.
- A2. Rescore setelah perubahan scoring rule (sebelum publikasi): seluruh sesi dihitung ulang dengan versi baru.

**Exception Flow**
- E1. Job gagal (mis. DB timeout): retry otomatis hingga 5 kali dengan backoff; setelah itu masuk dead-letter queue dan alert ke tim teknis.
- E2. Sesi tanpa jawaban: total 0, tetap tercatat.
- E3. Rescore setelah ranking dipublikasikan: hanya Super Admin; membuat ranking run baru (versi), ranking lama SUPERSEDED (FRL-RNK-06 — publikasi ulang memerlukan keputusan client).

**Business Rules:** FRL-SCR-01 s.d. FRL-SCR-05, FRL-RNK-06.

**Input Data**

| Field | Tipe | Wajib | Validasi |
|---|---|---|---|
| scoring_rule (per event) | Array {difficulty, number_from, number_to, count, points} | Ya | Rentang tidak tumpang tindih, menutup 1–question_count |
| annul.question_number | Integer | Ya (anulir) | Dalam paket |
| annul.reason | Text | Ya (anulir) | ≥ 20 karakter |

**Output Data:** `exam_results`: total_points, correct_easy/medium/hard/very_hard, answered_count, duration_ms, scoring_version, scored_at. Hasil peserta (setelah publikasi): total poin, rincian per tingkat; tampilan kunci/pembahasan TBD (DEC-26).

**Validation Rules:** Total `count` scoring rule = `question_count`; total poin maksimum ditampilkan di admin dan harus dikonfirmasi saat penyusunan rule. Scoring hanya membaca data dari server (jawaban tersimpan, kunci).

**API Dependency:** API-SCR-01, API-SCR-02, API-SCR-03.
**Database Dependency:** exam_sessions, exam_answers, competition_subject_questions, question_options, scoring_rules, exam_results, audit_logs.

**Functional Requirements**

| FR ID | Perilaku yang Dapat Diuji | F-ID | Status |
|---|---|---|---|
| FR-10-01 | Setiap sesi SUBMITTED dinilai otomatis dalam ≤ 5 menit setelah submit (kondisi normal) | F-029 | RECOMMENDED |
| FR-10-02 | Poin per nomor mengikuti scoring rule event | F-029 | PROVISIONAL |
| FR-10-03 | Jawaban salah atau kosong bernilai 0 | F-029 | PROVISIONAL |
| FR-10-04 | Menilai ulang sesi yang sama dengan versi yang sama menghasilkan nilai identik (deterministik) | F-029 | RECOMMENDED |
| FR-10-05 | Sistem menyimpan durasi pengerjaan dalam milidetik dari waktu server | F-029 | PROVISIONAL |
| FR-10-06 | Tidak tersedia fungsi mengubah nilai individual secara manual | F-029 | PROVISIONAL (WV-26) |
| FR-10-07 | Super Admin dapat menganulir soal dan menjalankan rescore berversi; aksi diaudit | F-051 | RECOMMENDED (DEC-23) |
| FR-10-08 | Peserta melihat hasil hanya setelah ranking event-mapel dipublikasikan | F-033 | PROVISIONAL |
| FR-10-09 | Sistem menolak scoring rule yang total jumlah soalnya tidak sama dengan `question_count` | F-028 | RECOMMENDED |

**Acceptance Criteria**
- AC-10-1: Peserta menjawab benar semua soal mendapat nilai maksimum sesuai scoring rule (kerja: 102).
- AC-10-2: Peserta menjawab benar No. 1–8 saja mendapat 16 poin.
- AC-10-3: Rescore dua kali dengan versi sama tidak mengubah hasil.

---

### C.11 M-11 — Ranking & Result Publication

| Butir | Spesifikasi |
|---|---|
| Module ID | M-11 |
| Module Name | Ranking & Result Publication |
| Purpose | Menghitung ranking sebagai snapshot berversi, menerapkan tie-breaker, mempublikasikan hasil H+1, dan menyediakan ekspor/spreadsheet |
| Actors | PANITIA, SUPER_ADMIN, PESERTA, SYSTEM |
| Preconditions | Jendela ujian event-mapel berakhir; seluruh sesi berstatus SCORED (atau tidak ada sesi tersisa IN_PROGRESS/SUBMITTED) |

**Main Flow**
1. Setelah `window_end_at` + grace dan semua sesi SCORED, panitia menjalankan perhitungan (API-RNK-01) per event-mapel (lingkup kerja FRL-RNK-07; per jenjang mengikuti event-mapel karena mapel terikat jenjang).
2. Sistem membuat `ranking_runs` (status DRAFT, versi n, parameter: scoring_version, aturan tie-breaker, waktu hitung, jumlah peserta).
3. Sistem mengurutkan `exam_results`: total poin menurun (FRL-RNK-01) → `duration_ms` menaik (FRL-RNK-02) → jika masih sama, peringkat sama/"dense ranking dengan lompatan" (mis. 1, 2, 2, 4) sampai DEC-13 menetapkan tie-breaker kedua (FRL-RNK-03).
4. Sistem menyimpan `ranking_results` per peserta: peringkat, poin, durasi, kategori juara (berdasarkan konfigurasi jumlah juara — TBD DEC-12).
5. Panitia meninjau hasil (API-RNK-02), mengunduh ekspor untuk pemeriksaan (API-RNK-04).
6. Pada H+1 (FRL-RNK-04), panitia mempublikasikan (API-RNK-03). Sistem mengubah run → PUBLISHED, run sebelumnya → SUPERSEDED, mengirim notifikasi, membuka hasil di dashboard (API-SCR-03, API-RNK-05), dan memicu penerbitan sertifikat juara (M-12).

**Alternative Flow**
- A1. **Fallback spreadsheet (WV-25):** jika publikasi di web belum siap, panitia membagikan ekspor XLSX dari run yang sama (FRL-RNK-05). Ekspor mencantumkan ID run, versi, dan waktu hitung agar dapat dicocokkan.
- A2. Perhitungan ulang sebelum publikasi: membuat run baru; run DRAFT lama ditandai SUPERSEDED.
- A3. Penjadwalan publikasi otomatis pada tanggal/jam H+1 (RECOMMENDED, opsional).

**Exception Flow**
- E1. Masih ada sesi belum SCORED: perhitungan ditolak (409) dengan jumlah sesi tertunda.
- E2. Publikasi ulang setelah PUBLISHED (karena rescore): hanya Super Admin, wajib alasan; keputusan bisnis TBD karena hasil dinyatakan final (WV-27).

**Business Rules:** FRL-RNK-01 s.d. FRL-RNK-07, FRL-OPS-01.

**Input Data**

| Field | Tipe | Wajib | Validasi |
|---|---|---|---|
| competition_subject_id | UUID | Ya | Jendela berakhir |
| winner_config | Objek {jumlah juara, label kategori} | Ya | TBD (DEC-12) |
| publish_note | Text | Tidak | — |
| export.format | Enum | Ya | XLSX, CSV |

**Output Data:** Ranking run dan baris ranking; leaderboard terpublikasi (peringkat, nama, sekolah, poin, durasi — kolom yang ditampilkan ke publik TBD untuk privasi); berkas ekspor.

**Validation Rules:** Leaderboard peserta/publik hanya membaca run PUBLISHED. Ekspor berisi data pribadi hanya untuk staf berwenang dan tercatat di audit log.

**API Dependency:** API-RNK-01 s.d. API-RNK-05, API-SCR-03, API-ADM-07.
**Database Dependency:** ranking_runs, ranking_results, exam_results, exam_sessions, registrations, participant_profiles, notifications, audit_logs.

**Functional Requirements**

| FR ID | Perilaku yang Dapat Diuji | F-ID | Status |
|---|---|---|---|
| FR-11-01 | Sistem mengurutkan peserta berdasarkan total poin tertinggi | F-030 | PROVISIONAL |
| FR-11-02 | Untuk poin sama, peserta dengan durasi server lebih singkat mendapat peringkat lebih tinggi | F-030 | PROVISIONAL (DEC-13) |
| FR-11-03 | Peserta dengan poin dan durasi identik mendapat peringkat sama sampai DEC-13 diputuskan | F-030 | TBD |
| FR-11-04 | Setiap perhitungan menghasilkan snapshot berversi yang tidak berubah setelah disimpan | F-030 | RECOMMENDED |
| FR-11-05 | Perhitungan ditolak bila masih ada sesi belum dinilai | F-030 | RECOMMENDED |
| FR-11-06 | Publikasi ranking membuka hasil di dashboard peserta dan mengirim notifikasi | F-031 | PROVISIONAL |
| FR-11-07 | Ekspor XLSX/CSV dihasilkan dari snapshot run yang sama dengan yang ditampilkan | F-032 | CONFIRMED |
| FR-11-08 | Leaderboard hanya menampilkan run berstatus PUBLISHED | F-031 | RECOMMENDED |
| FR-11-09 | Publikasi dan ekspor tercatat di audit log | F-047 | CONFIRMED |

**Acceptance Criteria**
- AC-11-1: Dua peserta 90 poin dengan durasi 50 menit dan 55 menit → peserta 50 menit berperingkat lebih tinggi.
- AC-11-2: Angka pada ekspor XLSX identik dengan leaderboard di web untuk run yang sama.
- AC-11-3: Sebelum publikasi, peserta tidak dapat mengakses hasil maupun leaderboard event-mapel tersebut.

---

### C.12 M-12 — Certificate

| Butir | Spesifikasi |
|---|---|
| Module ID | M-12 |
| Module Name | Certificate |
| Purpose | Mengelola template, menerbitkan sertifikat partisipasi dan piagam juara dalam PDF, menyediakan unduhan dan verifikasi keaslian |
| Actors | PANITIA, SUPER_ADMIN, PESERTA, GUEST (verifikasi), SYSTEM |
| Preconditions | Template tersedia; untuk piagam juara, ranking run PUBLISHED (FRL-CRT-04) |

**Main Flow**
1. Panitia membuat template (API-CERT-04) per event dan tipe (PARTICIPATION, WINNER): berkas latar (aset branding client), posisi field (nama, sekolah, jenjang, mapel, event, peringkat/kategori, nomor sertifikat, tanggal, QR).
2. Panitia mempratinjau template dengan data contoh.
3. Setelah publikasi ranking, panitia menjalankan generate massal (API-CERT-05). Worker membuat `certificates` untuk peserta yang memenuhi syarat:
   - PARTICIPATION: peserta dengan pendaftaran ACTIVE pada event-mapel; syarat "wajib submit" dan granularitas per mapel/per event TBD (DEC-25; default kerja per mapel, wajib memiliki sesi SUBMITTED).
   - WINNER: peserta dengan kategori juara pada run PUBLISHED.
4. Setiap sertifikat memperoleh nomor unik terformat (mis. `AC/<tahun>/<kode event>/<urut>`) dan kode verifikasi acak ≥ 16 karakter (FRL-CRT-03); PDF disimpan di object storage privat.
5. Peserta membuka halaman Sertifikat (API-CERT-01) dan mengunduh (API-CERT-02) melalui signed URL berumur pendek.
6. Setelah unduhan pertama, sistem menampilkan Tawaran Upgrade Merchandise (FC-09 → M-14).
7. Pihak ketiga memindai QR → halaman verifikasi publik (API-CERT-03) menampilkan nama, event, tipe, status VALID/REVOKED, tanpa data kontak.

**Alternative Flow**
- A1. Generate per peserta (ulang) jika data salah ketik: hanya staf, versi baru, nomor sama, versi lama REVOKED.
- A2. Pencabutan sertifikat (REVOKED) oleh Super Admin dengan alasan.

**Exception Flow**
- E1. Template belum ada: generate ditolak.
- E2. Kegagalan render PDF: job retry; status FAILED ditampilkan di Certificate Management.
- E3. Kode verifikasi tidak ditemukan: halaman verifikasi menampilkan "Sertifikat tidak ditemukan" tanpa petunjuk lain; rate limit per IP.

**Business Rules:** FRL-CRT-01 s.d. FRL-CRT-04. Branding sertifikat mengikuti aset client (PDF A2).

**Input Data**

| Field | Tipe | Wajib | Validasi |
|---|---|---|---|
| template.type | Enum | Ya | PARTICIPATION, WINNER |
| template.background_file_key | String | Ya | PNG/JPG/PDF ≤ 10 MB |
| template.field_layout | JSON | Ya | Field yang dikenal sistem |
| generate.scope | Objek | Ya | Event, event-mapel, tipe |
| verify.code | String | Ya | Alfanumerik |

**Output Data:** Berkas PDF sertifikat; daftar sertifikat peserta; halaman verifikasi.

**Validation Rules:** Peserta hanya mengunduh sertifikat miliknya. Generate idempotent per (peserta, event-mapel, tipe).

**API Dependency:** API-CERT-01 s.d. API-CERT-06, API-PART-05.
**Database Dependency:** certificate_templates, certificates, ranking_runs, ranking_results, registrations, exam_sessions, participant_profiles, audit_logs.

**Functional Requirements**

| FR ID | Perilaku yang Dapat Diuji | F-ID | Status |
|---|---|---|---|
| FR-12-01 | Panitia dapat membuat dan mempratinjau template sertifikat partisipasi dan piagam juara | F-034 | CONFIRMED |
| FR-12-02 | Sistem menerbitkan sertifikat partisipasi untuk semua peserta yang memenuhi syarat | F-035 | PROVISIONAL (DEC-25) |
| FR-12-03 | Sistem menerbitkan piagam juara hanya dari run ranking PUBLISHED | F-035 | PROVISIONAL (DEC-12) |
| FR-12-04 | Setiap sertifikat memiliki nomor unik dan kode verifikasi acak | F-036 | RECOMMENDED |
| FR-12-05 | Peserta dapat mengunduh PDF sertifikatnya melalui website | F-035 | CONFIRMED (FC-08) |
| FR-12-06 | Halaman verifikasi publik menampilkan status keaslian tanpa data kontak | F-036 | RECOMMENDED |
| FR-12-07 | Generate massal berjalan asinkron, idempotent, dan menampilkan progres | F-035 | RECOMMENDED |
| FR-12-08 | Setelah unduh sertifikat, sistem menampilkan Tawaran Upgrade Merchandise | F-038 | CONFIRMED (FC-09) |

**Acceptance Criteria**
- AC-12-1: Generate dijalankan dua kali tidak menghasilkan sertifikat ganda.
- AC-12-2: Mengakses URL unduhan milik peserta lain menghasilkan 404.
- AC-12-3: Memindai QR sertifikat menampilkan status VALID dan nama yang sesuai.

---

### C.13 M-13 — Announcement & Notification

| Butir | Spesifikasi |
|---|---|
| Module ID | M-13 |
| Module Name | Announcement & Notification |
| Purpose | Menyampaikan pengumuman publik/peserta dan notifikasi transaksional (email + in-app) |
| Actors | PANITIA, SUPER_ADMIN, PESERTA, GUEST, SYSTEM, EXT-MAIL |
| Preconditions | Email service terkonfigurasi |

**Main Flow — Pengumuman**
1. Panitia membuat pengumuman (API-NTF-04): judul, isi, audiens (PUBLIC, ALL_PARTICIPANTS, EVENT_PARTICIPANTS), event terkait, jadwal tayang, status DRAFT/PUBLISHED.
2. Pengumuman terbit tampil di website/dashboard (API-NTF-03).
3. Opsional: panitia mengirim notifikasi broadcast (API-NTF-05) kepada audiens.

**Main Flow — Notifikasi transaksional (otomatis)**

| Pemicu | Kanal | Status |
|---|---|---|
| Registrasi (verifikasi email) | Email | RECOMMENDED |
| Reset password, perubahan password | Email | RECOMMENDED |
| Pendaftaran ACTIVE / ditolak | Email + in-app | RECOMMENDED |
| Tagihan dibuat, PAID, EXPIRED | Email + in-app | RECOMMENDED |
| Pengingat ujian H-1 dan 1 jam sebelum | Email + in-app | RECOMMENDED |
| Hasil dipublikasikan | Email + in-app | RECOMMENDED |
| Sertifikat tersedia | Email + in-app | RECOMMENDED |
| WhatsApp otomatis | WA API | Won't (for now), TBD (DEC-17) |

1. Modul pemicu meng-enqueue job notifikasi.
2. Worker membuat `notifications` (in-app) dan mengirim email melalui provider; status kirim dan retry dicatat.
3. Peserta melihat notifikasi (API-NTF-01) dan menandai dibaca (API-NTF-02).

**Alternative Flow**
- A1. Pengumuman terjadwal: worker menerbitkan pada waktunya.
- A2. Pengumuman Instagram/WhatsApp (FC-06): dilakukan manual oleh panitia di luar sistem; sistem menyediakan ekspor data (M-15).

**Exception Flow**
- E1. Email gagal (bounce/limit): retry maksimal 3 kali; status FAILED terlihat di Notification Management.
- E2. Broadcast massal: dikirim bertahap sesuai limit provider.

**Business Rules:** Isi pengumuman disanitasi. Broadcast massal hanya PANITIA/SUPER_ADMIN dan diaudit.

**Input Data**

| Field | Tipe | Wajib | Validasi |
|---|---|---|---|
| title | String (3–150) | Ya | — |
| body | Rich text | Ya | Disanitasi |
| audience | Enum | Ya | PUBLIC, ALL_PARTICIPANTS, EVENT_PARTICIPANTS |
| competition_id | UUID | Kondisional | Wajib bila EVENT_PARTICIPANTS |
| publish_at | Timestamp | Tidak | ≥ sekarang |
| broadcast.channels | Array | Ya | EMAIL, IN_APP |

**Output Data:** Pengumuman terbit, notifikasi in-app, log pengiriman email.

**Validation Rules:** Peserta hanya menerima notifikasi miliknya. Pengumuman EVENT_PARTICIPANTS hanya tampil untuk peserta event tersebut.

**API Dependency:** API-NTF-01 s.d. API-NTF-05.
**Database Dependency:** announcements, notifications, users, registrations, audit_logs.

**Functional Requirements**

| FR ID | Perilaku yang Dapat Diuji | F-ID | Status |
|---|---|---|---|
| FR-13-01 | Panitia dapat membuat, menjadwalkan, menerbitkan, dan menarik pengumuman per audiens | F-040 | RECOMMENDED |
| FR-13-02 | Sistem mengirim notifikasi email dan in-app untuk pemicu transaksional di tabel | F-041 | RECOMMENDED |
| FR-13-03 | Kegagalan email di-retry dan statusnya tercatat | F-041 | RECOMMENDED |
| FR-13-04 | Peserta dapat melihat dan menandai notifikasi dibaca | F-041 | RECOMMENDED |
| FR-13-05 | Sistem tidak mengirim WhatsApp otomatis pada rilis awal | F-042 | TBD (DEC-17) |

**Acceptance Criteria**
- AC-13-1: Pengumuman EVENT_PARTICIPANTS tidak terlihat oleh peserta event lain.
- AC-13-2: Pembayaran PAID memicu tepat satu email dan satu notifikasi in-app.

---

### C.14 M-14 — Merchandise

| Butir | Spesifikasi |
|---|---|
| Module ID | M-14 |
| Module Name | Merchandise |
| Purpose | Menampilkan katalog merchandise dan mengalihkan peserta ke Orderonline.id untuk checkout dan pembayaran (FC-05), termasuk Tawaran Upgrade Merchandise setelah sertifikat (FC-09) |
| Actors | PESERTA, PANITIA, SUPER_ADMIN, EXT-ORDER |
| Preconditions | Produk berstatus PUBLISHED dengan URL checkout valid |

**Main Flow (FC-05)**
1. Peserta memilih Menu Merchandise dari dashboard; sistem menampilkan katalog (API-MERCH-01).
2. Peserta membuka detail produk (API-MERCH-02): foto, nama, deskripsi, harga tampilan, varian (informasi).
3. Peserta menekan "Beli di Orderonline"; sistem mencatat klik (API-MERCH-03) dan mengembalikan URL checkout; browser membuka Orderonline.id (tab baru).
4. Checkout dan pembayaran terjadi di Orderonline.id (FRL-MER-01, FRL-PAY-06); "Pesanan diproses" oleh penjual melalui Orderonline.id.
5. Peserta kembali ke dashboard.

**Main Flow — Tawaran Upgrade Merchandise (FC-09)**
1. Setelah unduh sertifikat (M-12), sistem menampilkan penawaran (produk yang ditandai "featured for upgrade" oleh panitia).
2. "Tertarik?" Ya → Menu Merchandise/detail produk → alur FC-05. Tidak → kembali ke Dashboard.
3. Penawaran dapat ditutup dan tidak ditampilkan ulang untuk sertifikat yang sama (RECOMMENDED). Makna "upgrade" (mis. sertifikat cetak/bundel) TBD (DEC-20).

**Alternative Flow**
- A1. Katalog kosong: menu tetap ada dengan pesan "Belum ada produk".
- A2. Riwayat/status pesanan di dalam platform: tidak tersedia sampai API Orderonline.id dipastikan (DEC-20); peserta diarahkan memeriksa status di Orderonline.id/WhatsApp penjual.

**Exception Flow**
- E1. URL checkout tidak valid/tidak dapat diakses: tombol nonaktif dan pesan "Produk sementara tidak tersedia"; panitia mendapat alert dari pemeriksaan tautan berkala (RECOMMENDED).

**Business Rules:** FRL-MER-01 s.d. FRL-MER-03, FRL-PAY-06. Harga di katalog bersifat informasi; harga yang berlaku adalah harga di Orderonline.id.

**Input Data (admin)**

| Field | Tipe | Wajib | Validasi |
|---|---|---|---|
| name | String (3–150) | Ya | — |
| description | Rich text | Ya | Disanitasi |
| display_price | Integer (Rupiah) | Ya | ≥ 0 |
| images[] | File key | Ya (≥1) | JPG/PNG/WebP ≤ 2 MB per gambar |
| checkout_url | URL | Ya | HTTPS; domain sesuai allowlist Orderonline.id |
| is_upgrade_offer | Boolean | Tidak | — |
| status | Enum | Ya | DRAFT, PUBLISHED, ARCHIVED |

**Output Data:** Katalog, detail produk, URL checkout, statistik klik untuk panitia.

**Validation Rules:** Allowlist domain checkout mencegah tautan ke situs lain (open redirect).

**API Dependency:** API-MERCH-01 s.d. API-MERCH-04, API-PART-05.
**Database Dependency:** merchandise_products, audit_logs. (Pencatatan klik: kolom penghitung/agregat pada `merchandise_products` atau log analitik — lihat usulan baseline.)

**Functional Requirements**

| FR ID | Perilaku yang Dapat Diuji | F-ID | Status |
|---|---|---|---|
| FR-14-01 | Dashboard menyediakan Menu Merchandise menuju katalog produk | F-037 | CONFIRMED (FC-03) |
| FR-14-02 | Detail produk menampilkan foto, nama, deskripsi, harga, dan tombol beli | F-037 | CONFIRMED |
| FR-14-03 | Tombol beli mengalihkan ke URL Orderonline.id produk tersebut | F-037 | CONFIRMED (FC-05) |
| FR-14-04 | Sistem menolak URL checkout di luar allowlist domain | F-037 | RECOMMENDED |
| FR-14-05 | Setelah unduh sertifikat, sistem menampilkan Tawaran Upgrade Merchandise dengan pilihan Ya/Tidak | F-038 | CONFIRMED (FC-09) |
| FR-14-06 | Pilihan "Tidak" mengembalikan peserta ke Dashboard | F-038 | CONFIRMED (FC-09) |
| FR-14-07 | Panitia dapat mengelola produk (tambah, ubah, terbit, arsip) | F-037 | CONFIRMED |
| FR-14-08 | Status/riwayat pesanan tidak ditampilkan sampai integrasi Orderonline.id dipastikan | F-037 | TBD (DEC-20) |

**Acceptance Criteria**
- AC-14-1: Tidak ada proses pembayaran merchandise di dalam platform.
- AC-14-2: Produk dengan URL non-Orderonline.id tidak dapat diterbitkan.
- AC-14-3: Alur "Tertarik? Tidak" kembali ke Dashboard tanpa membuka katalog.

---

### C.15 M-15 — Loyalty Point

| Butir | Spesifikasi |
|---|---|
| Module ID | M-15 |
| Module Name | Loyalty Point |
| Purpose | Mencatat poin loyalti dalam ledger, menampilkan leaderboard poin loyalti dengan live count seluruh peserta, dan mendukung pengumuman IG/kontak WA oleh panitia (FC-06). Terpisah dari ranking nilai (FRL-LOY-01) |
| Actors | PESERTA, PANITIA, SUPER_ADMIN, SYSTEM |
| Preconditions | Mekanisme perolehan poin diputuskan (DEC-15). Sampai saat itu modul hanya mendukung penyesuaian manual ber-audit |

**Status modul:** alur CONFIRMED (FC-06); mekanisme TBD (DEC-15, DEC-21). Spesifikasi di bawah bersifat kerangka yang aman terhadap keputusan apa pun.

**Main Flow**
1. Poin bertambah/berkurang melalui transaksi ledger (`loyalty_transactions`): sumber otomatis (TBD, contoh kandidat yang memerlukan keputusan: pendaftaran ACTIVE, ujian SUBMITTED) atau penyesuaian manual panitia (API-LOY-03) dengan alasan.
2. Saldo peserta = jumlah delta ledger (FRL-LOY-02); leaderboard disajikan dari agregat yang di-cache di Redis dan diperbarui saat transaksi baru (near real-time).
3. Peserta membuka Leaderboard Poin Loyalti (API-LOY-01): peringkat, nama (tersamarkan sebagian, RECOMMENDED), poin, posisi dirinya, dan **live count** (interpretasi kerja: jumlah total peserta yang terdaftar/berpoin, diperbarui berkala — TBD DEC-15).
4. Peserta melihat riwayat poinnya (API-LOY-02).
5. Panitia mengekspor leaderboard (API-LOY-04) untuk diumumkan di Instagram dan menghubungi pemenang via WhatsApp (manual, FC-06).
6. "Pesanan Diproses" (FC-06): interpretasi kerja = proses pemberian hadiah oleh panitia di luar sistem; TBD (DEC-21).

**Alternative Flow**
- A1. Koreksi poin: dilakukan dengan transaksi pembalik (delta negatif) beralasan, bukan mengubah/menghapus transaksi lama.

**Exception Flow**
- E1. Penyesuaian tanpa alasan: ditolak (422).
- E2. Transaksi otomatis ganda dari sumber yang sama: dicegah oleh kunci unik (sumber + referensi).

**Business Rules:** FRL-LOY-01 s.d. FRL-LOY-04.

**Input Data**

| Field | Tipe | Wajib | Validasi |
|---|---|---|---|
| user_id | UUID | Ya | Peserta ACTIVE |
| delta | Integer | Ya | ≠ 0; batas absolut per transaksi configurable |
| source | Enum | Ya | MANUAL_ADJUSTMENT + sumber otomatis (TBD) |
| reference_id | String | Kondisional | Wajib untuk sumber otomatis; unik per sumber |
| reason | Text | Ya (manual) | ≥ 10 karakter |

**Output Data:** Leaderboard, live count, riwayat poin, berkas ekspor.

**Validation Rules:** Tidak ada endpoint peserta untuk menambah poin. Seluruh transaksi immutable (tidak ada UPDATE/DELETE).

**API Dependency:** API-LOY-01 s.d. API-LOY-04.
**Database Dependency:** loyalty_transactions, users, participant_profiles, audit_logs. Cache: Redis (sorted set leaderboard).

**Functional Requirements**

| FR ID | Perilaku yang Dapat Diuji | F-ID | Status |
|---|---|---|---|
| FR-15-01 | Dashboard menyediakan akses Leaderboard Poin Loyalti yang terpisah dari leaderboard nilai | F-039 | CONFIRMED (FC-03) |
| FR-15-02 | Leaderboard menampilkan live count seluruh peserta | F-039 | PROVISIONAL (makna DEC-15) |
| FR-15-03 | Setiap perubahan poin dicatat sebagai transaksi ledger immutable | F-039 | RECOMMENDED |
| FR-15-04 | Saldo peserta sama dengan jumlah delta transaksinya | F-039 | RECOMMENDED |
| FR-15-05 | Penyesuaian manual wajib alasan dan tercatat di audit log | F-039 | RECOMMENDED |
| FR-15-06 | Panitia dapat mengekspor leaderboard untuk pengumuman Instagram/WhatsApp | F-039 | CONFIRMED (FC-06) |
| FR-15-07 | Aturan perolehan poin otomatis diimplementasikan setelah DEC-15 diputuskan | F-039 | TBD |

**Acceptance Criteria**
- AC-15-1: Tidak ada cara bagi peserta mengubah poinnya melalui API.
- AC-15-2: Saldo hasil penjumlahan ledger sama dengan angka di leaderboard.

---

### C.16 M-16 — Administration (User, RBAC, Report, Audit, Settings)

| Butir | Spesifikasi |
|---|---|
| Module ID | M-16 |
| Module Name | Administration |
| Purpose | Dashboard admin, manajemen peserta dan staf, kontrol akses berbasis peran, laporan & ekspor, audit log, pengaturan sistem |
| Actors | SUPER_ADMIN, PANITIA, EXAMINER |
| Preconditions | Staf login (MFA bila aktif) |

**Matriks izin ringkas (detail di Security Specification)**

| Kemampuan | SUPER_ADMIN | PANITIA | EXAMINER |
|---|:-:|:-:|:-:|
| Kelola user staf & peran | ✓ | — | — |
| Pengaturan sistem, audit log | ✓ | — | — |
| Master data, event, pendaftaran, pembayaran | ✓ | ✓ | — |
| Bank soal & paket (termasuk kunci jawaban) | ✓ | — | ✓ |
| Kunci paket soal | ✓ | ✓ | — |
| Monitoring ujian | ✓ | ✓ | — |
| Perpanjangan waktu, anulir soal, rescore | ✓ | — | — |
| Ranking, sertifikat, pengumuman, merchandise, loyalty | ✓ | ✓ | — |
| Laporan & ekspor | ✓ | ✓ | Terbatas statistik soal |

**Main Flow**
1. Staf membuka Admin Dashboard (API-ADM-01): ringkasan peserta, pendaftaran per status, pembayaran (PAID, PENDING, anomali), ujian terdekat, kesiapan paket soal, sesi aktif (hari ujian), job gagal.
2. Panitia mengelola peserta (API-ADM-02/03): cari, filter, lihat detail, menonaktifkan akun dengan alasan.
3. Super Admin mengelola staf (API-ADM-04): buat akun staf (undangan email), tetapkan peran, nonaktifkan; staf tidak dapat mengubah perannya sendiri.
4. Staf meminta laporan (API-ADM-07): peserta, pendaftaran, pembayaran, kehadiran ujian, hasil, ranking, sertifikat; job asinkron menghasilkan XLSX/CSV yang dapat diunduh dalam batas waktu (signed URL).
5. Super Admin meninjau audit log (API-ADM-05) dengan filter aktor, aksi, entitas, rentang waktu.
6. Super Admin mengubah pengaturan sistem (API-ADM-06): batas default, grace period (DEC-33), masa berlaku tagihan, kebijakan MFA, mode single session (DEC-24), parameter rate limit.

**Alternative Flow**
- A1. Staf tanpa izin membuka halaman admin terlarang: menu tidak ditampilkan dan API mengembalikan 403.

**Exception Flow**
- E1. Super Admin terakhir tidak dapat dinonaktifkan/diturunkan perannya.
- E2. Ekspor besar melebihi batas: dipecah atau diberi filter; job gagal dapat diulang.

**Business Rules:** FRL-OPS-01, FRL-OPS-02. Prinsip least privilege. Ekspor yang berisi data pribadi diaudit.

**Input Data**

| Field | Tipe | Wajib | Validasi |
|---|---|---|---|
| staff.email | String | Ya | Unik |
| staff.role | Enum | Ya | PANITIA, EXAMINER, SUPER_ADMIN |
| participant.status | Enum | Ya | ACTIVE, SUSPENDED |
| participant.reason | Text | Ya (suspend) | ≥ 10 karakter |
| export.type | Enum | Ya | PARTICIPANTS, REGISTRATIONS, PAYMENTS, ATTENDANCE, RESULTS, RANKING, CERTIFICATES, LOYALTY |
| export.filters | Objek | Tidak | Event, jenjang, mapel, status, rentang tanggal |
| settings.key / value | String / JSON | Ya | Key terdaftar; nilai sesuai skema |

**Output Data:** Statistik, daftar peserta/staf, berkas ekspor, entri audit log, nilai pengaturan.

**Validation Rules:** Setiap endpoint admin memeriksa peran di server; pemeriksaan di UI hanya untuk tampilan. Audit log append-only.

**API Dependency:** API-ADM-01 s.d. API-ADM-09, API-AUTH-09, API-AUTH-10.
**Database Dependency:** users, participant_profiles, audit_logs, settings, serta seluruh tabel sumber laporan.

**Functional Requirements**

| FR ID | Perilaku yang Dapat Diuji | F-ID | Status |
|---|---|---|---|
| FR-16-01 | Admin Dashboard menampilkan ringkasan operasional sesuai peran | F-043 | CONFIRMED |
| FR-16-02 | Panitia dapat mencari, memfilter, melihat, dan menonaktifkan peserta dengan alasan | F-043 | CONFIRMED |
| FR-16-03 | Hanya Super Admin yang dapat membuat staf dan mengubah peran | F-044 | CONFIRMED |
| FR-16-04 | Setiap endpoint admin menegakkan matriks izin di server (403 untuk peran tidak berwenang) | F-044 | CONFIRMED |
| FR-16-05 | Sistem menghasilkan laporan XLSX/CSV secara asinkron | F-046 | CONFIRMED |
| FR-16-06 | Aksi kritis tercatat di audit log dengan aktor, aksi, entitas, nilai sebelum/sesudah, IP, waktu | F-047 | CONFIRMED |
| FR-16-07 | Audit log tidak dapat diubah atau dihapus melalui aplikasi | F-047 | RECOMMENDED |
| FR-16-08 | Super Admin dapat mengubah pengaturan sistem yang terdaftar; perubahan diaudit | F-048 | CONFIRMED |
| FR-16-09 | Super Admin terakhir tidak dapat dinonaktifkan | F-044 | RECOMMENDED |

**Acceptance Criteria**
- AC-16-1: EXAMINER yang memanggil API-PAY-04 menerima 403.
- AC-16-2: Mengubah peran staf menghasilkan entri audit dengan nilai lama dan baru.
- AC-16-3: Ekspor pembayaran sesuai filter event dan tanggal.

---

### C.17 Ringkasan Jumlah Functional Requirement

| Modul | Jumlah FR |
|---|---:|
| M-01 Public Website | 7 |
| M-02 Authentication & Account | 13 |
| M-03 Participant Profile & Dashboard | 6 |
| M-04 Master Data | 5 |
| M-05 Competition Management | 8 |
| M-06 Registration | 12 |
| M-07 Payment | 14 |
| M-08 Question Bank & Exam Package | 9 |
| M-09 Examination Engine | 20 |
| M-10 Scoring | 9 |
| M-11 Ranking & Result Publication | 9 |
| M-12 Certificate | 8 |
| M-13 Announcement & Notification | 5 |
| M-14 Merchandise | 8 |
| M-15 Loyalty Point | 7 |
| M-16 Administration | 9 |
| **Total** | **149** |

---

# D. User Interface Specification

### D.0 Konvensi

- Spesifikasi ini mengatur **fungsi dan isi** halaman, bukan gaya visual. Warna, tipografi, dan logo mengikuti branding client yang sudah tersedia (PDF A2, WV-01); tidak ada identitas visual baru.
- Seluruh halaman responsif mulai lebar 360 px (BR-029). Breakpoint kerja: mobile < 768 px, tablet 768–1023 px, desktop ≥ 1024 px.
- **Pola state standar** (dirujuk per halaman):

| Kode | Pola |
|---|---|
| ST-LOAD | Skeleton placeholder sesuai tata letak; tombol aksi dinonaktifkan selama request berjalan |
| ST-EMPTY | Ilustrasi/teks singkat penjelasan + satu aksi utama yang relevan |
| ST-ERR | Pesan galat Bahasa Indonesia dari `message` API + tombol "Coba lagi" + `request_id` kecil untuk pelaporan |
| ST-403 / ST-404 | Halaman "Tidak memiliki akses" / "Tidak ditemukan" dengan tautan kembali |
| ST-OFFLINE | Banner koneksi terputus (khusus Exam Room: perilaku khusus, lihat UI-PAR-09) |

- Area admin dioptimalkan untuk desktop; tetap dapat dibuka di tablet/mobile dengan tabel bergulir horizontal atau tampilan kartu.

### D.1 Daftar Halaman

| UI ID | Halaman | Area | Role |
|---|---|---|---|
| UI-PUB-01 | Landing Page | Publik | GUEST, semua |
| UI-PUB-02 | About Competition | Publik | GUEST, semua |
| UI-PUB-03 | Competition Information | Publik | GUEST, semua |
| UI-PUB-04 | Education Level | Publik | GUEST, semua |
| UI-PUB-05 | Subject Information | Publik | GUEST, semua |
| UI-PUB-06 | Schedule | Publik | GUEST, semua |
| UI-PUB-07 | Rules & Guidelines | Publik | GUEST, semua |
| UI-PUB-08 | FAQ | Publik | GUEST, semua |
| UI-PUB-09 | Contact | Publik | GUEST, semua |
| UI-PUB-10 | Login | Publik | GUEST |
| UI-PUB-11 | Register | Publik | GUEST |
| UI-PUB-12 | Lupa & Reset Password *(tambahan)* | Publik | GUEST |
| UI-PUB-13 | Verifikasi Email *(tambahan)* | Publik | GUEST |
| UI-PAR-01 | Dashboard | Peserta | PESERTA |
| UI-PAR-02 | Profile | Peserta | PESERTA |
| UI-PAR-03 | Registration | Peserta | PESERTA |
| UI-PAR-04 | Subject Selection | Peserta | PESERTA |
| UI-PAR-05 | Payment | Peserta | PESERTA |
| UI-PAR-06 | My Competition | Peserta | PESERTA |
| UI-PAR-07 | Competition Detail | Peserta | PESERTA |
| UI-PAR-08 | Exam Preparation | Peserta | PESERTA |
| UI-PAR-09 | Exam Room | Peserta | PESERTA |
| UI-PAR-10 | Exam Result | Peserta | PESERTA |
| UI-PAR-11 | Leaderboard | Peserta | PESERTA |
| UI-PAR-12 | Announcement | Peserta | PESERTA |
| UI-PAR-13 | Certificate | Peserta | PESERTA |
| UI-PAR-14 | Certificate Verification | Publik | GUEST, semua |
| UI-PAR-15 | Merchandise | Peserta | PESERTA |
| UI-PAR-16 | Loyalty Point | Peserta | PESERTA |
| UI-PAR-17 | Notification | Peserta | PESERTA |
| UI-PAR-18 | Account Settings | Peserta | PESERTA |
| UI-PAR-19 | Tawaran Upgrade Merchandise *(tambahan, FC-09)* | Peserta | PESERTA |
| UI-ADM-01 | Admin Dashboard | Admin | Staf |
| UI-ADM-02 | Participant Management | Admin | PANITIA, SUPER_ADMIN |
| UI-ADM-03 | User Management | Admin | SUPER_ADMIN |
| UI-ADM-04 | Education Level Management | Admin | PANITIA, SUPER_ADMIN |
| UI-ADM-05 | Subject Management | Admin | PANITIA, SUPER_ADMIN |
| UI-ADM-06 | Competition Management | Admin | PANITIA, SUPER_ADMIN |
| UI-ADM-07 | Registration Management | Admin | PANITIA, SUPER_ADMIN |
| UI-ADM-08 | Payment Management | Admin | PANITIA, SUPER_ADMIN |
| UI-ADM-09 | Question Bank | Admin | EXAMINER, SUPER_ADMIN |
| UI-ADM-10 | Question Management | Admin | EXAMINER, SUPER_ADMIN (kunci paket: PANITIA) |
| UI-ADM-11 | Exam Management | Admin | PANITIA, SUPER_ADMIN |
| UI-ADM-12 | Scoring Management | Admin | PANITIA, SUPER_ADMIN |
| UI-ADM-13 | Ranking Management | Admin | PANITIA, SUPER_ADMIN |
| UI-ADM-14 | Certificate Management | Admin | PANITIA, SUPER_ADMIN |
| UI-ADM-15 | Merchandise Management | Admin | PANITIA, SUPER_ADMIN |
| UI-ADM-16 | Loyalty Point Management | Admin | PANITIA, SUPER_ADMIN |
| UI-ADM-17 | Announcement Management | Admin | PANITIA, SUPER_ADMIN |
| UI-ADM-18 | Notification Management | Admin | PANITIA, SUPER_ADMIN |
| UI-ADM-19 | Reports & Export | Admin | PANITIA, SUPER_ADMIN |
| UI-ADM-20 | Audit Logs | Admin | SUPER_ADMIN |
| UI-ADM-21 | System Settings | Admin | SUPER_ADMIN |

Total: 13 halaman publik (11 sesuai brief + 2 tambahan), 19 halaman peserta (18 sesuai brief + 1 tambahan FC-09), 21 halaman admin — **53 halaman**.

### D.2 Public Website

#### UI-PUB-01 — Landing Page
| Aspek | Spesifikasi |
|---|---|
| Tujuan | Pintu masuk "Masuk Website" (FC-01); memperkenalkan Aksara Champion dan mengarahkan ke Register/Login |
| Komponen UI | Header (logo client, navigasi: Tentang, Kompetisi, Jenjang, Jadwal, Aturan, FAQ, Kontak, Masuk, Daftar); hero dengan CTA "Daftar" & "Masuk"; kartu event terbit; ringkasan jenjang; pengumuman publik terbaru; footer (kontak, kebijakan privasi, syarat & ketentuan) |
| Data | Event terbit (nama, jenjang, periode daftar, jadwal, harga VIP), jenjang, pengumuman |
| Action | Daftar → UI-PUB-11; Masuk → UI-PUB-10; buka detail event → UI-PUB-03 |
| Role | GUEST (pengguna login melihat tombol "Dashboard") |
| Loading | ST-LOAD untuk kartu event dan pengumuman; hero tampil segera (statis) |
| Empty | Tanpa event: "Event berikutnya segera diumumkan" + CTA Daftar akun |
| Error | Bagian dinamis menampilkan konten cache atau ST-ERR lokal; halaman tetap tampil |
| Responsive | Navigasi menjadi menu hamburger di mobile; kartu event 1 kolom (mobile), 2 (tablet), 3 (desktop) |
| F / API | F-001 · API-COMP-01, API-NTF-03, API-SUBJ-01 |

#### UI-PUB-02 — About Competition
| Aspek | Spesifikasi |
|---|---|
| Tujuan | Menjelaskan profil Aksara Champion, tujuan, dan penyelenggara |
| Komponen UI | Konten teks/gambar yang dikelola admin (halaman konten), CTA Daftar |
| Data | Konten statis/CMS (sumber konten: panitia) |
| Action | Daftar, Masuk |
| Role | GUEST |
| Loading | ST-LOAD minimal (konten di-cache CDN) |
| Empty | Tidak berlaku (konten wajib ada sebelum go-live) |
| Error | ST-ERR |
| Responsive | Satu kolom di mobile; gambar menyesuaikan lebar |
| F / API | F-001 · konten statis (lihat usulan baseline: pengelolaan halaman konten) |

#### UI-PUB-03 — Competition Information
| Aspek | Spesifikasi |
|---|---|
| Tujuan | Menampilkan daftar dan detail event (informasi sebelum "Pilih Event") |
| Komponen UI | Daftar event dengan filter jenjang/status; halaman detail: deskripsi, jenjang & mapel, jadwal per mapel (WIB), periode pendaftaran, jenis pendaftaran (Gratis bersyarat, VIP harga), tombol unduh Buku Panduan, CTA "Daftar Event" |
| Data | competitions, competition_subjects |
| Action | Filter; unduh buku panduan; Daftar Event (login dulu jika GUEST) |
| Role | GUEST, PESERTA |
| Loading | ST-LOAD |
| Empty | "Belum ada event untuk filter ini" + reset filter |
| Error | ST-ERR; slug tidak ada → ST-404 |
| Responsive | Tabel jadwal menjadi daftar kartu per mapel di mobile |
| F / API | F-001, F-011 · API-COMP-01, API-COMP-02, API-COMP-03 |

#### UI-PUB-04 — Education Level
| Aspek | Spesifikasi |
|---|---|
| Tujuan | Menjelaskan jenjang peserta (SD/MI, SMP/MTs, SMA/SMK, Perguruan Tinggi) |
| Komponen UI | Kartu per jenjang dengan jumlah mapel dan tautan ke mapel |
| Data | education_levels (aktif) |
| Action | Lihat mapel jenjang → UI-PUB-05 |
| Role | GUEST |
| Loading | ST-LOAD |
| Empty | "Informasi jenjang segera tersedia" |
| Error | ST-ERR |
| Responsive | Grid 1/2/4 kolom |
| F / API | F-002 · API-SUBJ-01 |

#### UI-PUB-05 — Subject Information
| Aspek | Spesifikasi |
|---|---|
| Tujuan | Menampilkan mapel per jenjang dari master data (tidak hardcode) |
| Komponen UI | Pemilih jenjang (tab/dropdown); daftar mapel; informasi umum format ujian (30 soal, durasi 120/90 menit — PROVISIONAL, diambil dari konfigurasi event aktif bila ada) |
| Data | subjects per jenjang; parameter event aktif |
| Action | Ganti jenjang; Daftar |
| Role | GUEST |
| Loading | ST-LOAD saat ganti jenjang |
| Empty | "Belum ada mapel untuk jenjang ini" |
| Error | ST-ERR |
| Responsive | Tab berubah menjadi dropdown di mobile |
| F / API | F-002 · API-SUBJ-01, API-SUBJ-02 |

#### UI-PUB-06 — Schedule
| Aspek | Spesifikasi |
|---|---|
| Tujuan | Menampilkan jadwal pendaftaran, ujian per mapel, dan pengumuman hasil (H+1) |
| Komponen UI | Timeline per event; tabel jadwal mapel (tanggal, jam mulai–akhir jendela, durasi, zona waktu); catatan konversi WITA/WIT |
| Data | competitions, competition_subjects |
| Action | Filter event/jenjang; tambah ke kalender (opsional, RECOMMENDED) |
| Role | GUEST |
| Loading | ST-LOAD |
| Empty | "Jadwal akan diumumkan" (WV-24: akhir bulan, tanggal TBD) |
| Error | ST-ERR |
| Responsive | Timeline vertikal di mobile |
| F / API | F-003 · API-COMP-01, API-COMP-02 |

#### UI-PUB-07 — Rules & Guidelines
| Aspek | Spesifikasi |
|---|---|
| Tujuan | Aturan kompetisi dan panduan ujian mandiri (karena tidak ada bantuan teknis live, WV-30) |
| Komponen UI | Bagian: ketentuan pendaftaran, tanpa refund, format & penilaian, tie-breaker, perilaku yang dicatat (log aktivitas), persyaratan perangkat/browser, langkah pemulihan saat koneksi putus/refresh, finalitas keputusan (tanpa banding); tautan buku panduan per event |
| Data | Konten panitia + parameter event |
| Action | Unduh buku panduan |
| Role | GUEST |
| Loading | ST-LOAD minimal |
| Empty | Tidak berlaku |
| Error | ST-ERR |
| Responsive | Daftar isi melipat (accordion) di mobile |
| F / API | F-003 · API-COMP-03 |

#### UI-PUB-08 — FAQ
| Aspek | Spesifikasi |
|---|---|
| Tujuan | Menjawab pertanyaan umum (akun, pendaftaran, pembayaran QRIS, ujian, sertifikat, merchandise) |
| Komponen UI | Accordion per kategori; kotak pencarian |
| Data | Konten panitia |
| Action | Cari; buka/tutup jawaban |
| Role | GUEST |
| Loading | ST-LOAD minimal |
| Empty | Pencarian tanpa hasil: "Tidak ditemukan, hubungi kami" → UI-PUB-09 |
| Error | ST-ERR |
| Responsive | Satu kolom |
| F / API | F-003 · konten statis |

#### UI-PUB-09 — Contact
| Aspek | Spesifikasi |
|---|---|
| Tujuan | Kanal kontak panitia (email, WhatsApp, Instagram) di luar waktu ujian |
| Komponen UI | Informasi kontak; tautan WhatsApp/Instagram resmi; catatan jam layanan dan bahwa bantuan teknis live tidak tersedia saat ujian |
| Data | settings (kontak) |
| Action | Buka WhatsApp/Instagram/email |
| Role | GUEST |
| Loading | — |
| Empty | — |
| Error | — |
| Responsive | Tombol kontak penuh lebar di mobile |
| F / API | F-003 · API-ADM-06 (baca publik subset kontak — lihat usulan baseline) |

#### UI-PUB-10 — Login
| Aspek | Spesifikasi |
|---|---|
| Tujuan | Masuk ke akun (FC-01 "Log in") |
| Komponen UI | Field email, password (toggle lihat); tombol Masuk; tautan Lupa password, Daftar; langkah MFA (staf) |
| Data | — |
| Action | Login; kirim ulang verifikasi bila `EMAIL_NOT_VERIFIED` |
| Role | GUEST |
| Loading | Tombol menampilkan indikator proses; input dikunci |
| Empty | — |
| Error | Kredensial salah (pesan generik), akun terkunci sementara (dengan sisa waktu), akun belum terverifikasi, akun dinonaktifkan |
| Responsive | Formulir satu kolom terpusat |
| F / API | F-006, F-008 · API-AUTH-04, API-AUTH-10, API-AUTH-03 |

#### UI-PUB-11 — Register
| Aspek | Spesifikasi |
|---|---|
| Tujuan | Registrasi akun (FC-01/FC-02) |
| Komponen UI | Field: email, nama lengkap, alamat lengkap, nomor WhatsApp, asal sekolah/kampus, password, konfirmasi password; jenjang & kelas (RECOMMENDED, DEC-16); centang kebijakan privasi & persetujuan wali (SD/SMP, DEC-27); indikator kekuatan password |
| Data | education_levels |
| Action | Daftar → layar "Cek email Anda" |
| Role | GUEST |
| Loading | Tombol proses; cegah submit ganda |
| Empty | — |
| Error | Galat per field; email sudah terdaftar dengan tautan Login/Lupa password |
| Responsive | Satu kolom; keyboard numerik untuk nomor WhatsApp di mobile |
| F / API | F-004, F-049 · API-AUTH-01, API-SUBJ-01 |

#### UI-PUB-12 — Lupa & Reset Password (tambahan)
| Aspek | Spesifikasi |
|---|---|
| Tujuan | Meminta tautan reset dan menetapkan password baru |
| Komponen UI | Langkah 1: field email + kirim. Langkah 2 (dari tautan): password baru + konfirmasi |
| Data | — |
| Action | Kirim tautan; simpan password baru |
| Role | GUEST |
| Loading | Indikator tombol |
| Empty | — |
| Error | Token tidak valid/kedaluwarsa dengan tombol minta ulang; batas permintaan tercapai |
| Responsive | Satu kolom |
| F / API | F-007 · API-AUTH-06, API-AUTH-07 |

#### UI-PUB-13 — Verifikasi Email (tambahan)
| Aspek | Spesifikasi |
|---|---|
| Tujuan | Memproses tautan verifikasi dan menginformasikan hasilnya |
| Komponen UI | Status verifikasi; tombol ke Login; tombol kirim ulang |
| Data | — |
| Action | Kirim ulang; Login |
| Role | GUEST |
| Loading | "Memverifikasi…" |
| Empty | — |
| Error | Token tidak valid/kedaluwarsa |
| Responsive | Satu kolom |
| F / API | F-005 · API-AUTH-02, API-AUTH-03 |

### D.3 Participant Area

#### UI-PAR-01 — Dashboard
| Aspek | Spesifikasi |
|---|---|
| Tujuan | Pusat navigasi peserta sesuai FC-03 |
| Komponen UI | **Tiga kartu cabang utama FC-03: (1) Pilih Event, (2) Menu Merchandise, (3) Leaderboard Poin Loyalti**; kartu My Competition (ujian terdekat + hitung mundur); kartu status pendaftaran/pembayaran tertunda; pengumuman terbaru; sertifikat tersedia; ringkasan poin loyalty; banner lengkapi profil (bila perlu) |
| Data | API-PART-04 (agregat) |
| Action | Pilih Event → UI-PAR-03; Merchandise → UI-PAR-15; Leaderboard Loyalti → UI-PAR-16; Lanjutkan pembayaran → UI-PAR-05; Buka My Competition → UI-PAR-06 |
| Role | PESERTA |
| Loading | ST-LOAD per kartu (independen) |
| Empty | Belum ada pendaftaran: kartu Pilih Event ditonjolkan dengan teks langkah awal |
| Error | ST-ERR per kartu (FR-03-06) |
| Responsive | Mobile: tiga cabang FC-03 sebagai tombol besar di bagian atas, kartu lain bertumpuk; desktop: grid |
| F / API | F-010 · API-PART-04, API-NTF-01, API-LOY-01 |

#### UI-PAR-02 — Profile
| Aspek | Spesifikasi |
|---|---|
| Tujuan | Melihat dan memperbarui data profil |
| Komponen UI | Formulir: nama, alamat, WhatsApp, sekolah/kampus, jenjang, kelas; email (read-only); indikator kelengkapan profil |
| Data | participant_profiles |
| Action | Simpan |
| Role | PESERTA |
| Loading | ST-LOAD; indikator simpan |
| Empty | — |
| Error | Galat per field |
| Responsive | Satu kolom |
| F / API | F-009 · API-PART-01, API-PART-02 |

#### UI-PAR-03 — Registration
| Aspek | Spesifikasi |
|---|---|
| Tujuan | Alur pendaftaran event berurutan FC-04: Pilih Event → Baca Buku Panduan → Pilih Mapel → Pilih Jenis → Syarat Gratis / Pembayaran VIP → My Competition |
| Komponen UI | Stepper 5 langkah; Langkah 1 daftar event eligible; Langkah 2 penampil buku panduan (PDF) + centang "Saya telah membaca"; Langkah 3 → UI-PAR-04; Langkah 4 perbandingan Gratis vs VIP (syarat, harga, benefit — TBD DEC-10, pernyataan tanpa refund); Langkah 5a formulir syarat Gratis (checkbox/unggah/tautan/teks) + status review; Langkah 5b → UI-PAR-05; daftar "Pendaftaran Saya" beserta status |
| Data | competitions, free_requirements, registrations |
| Action | Pilih event, akui buku panduan, pilih jenis, unggah bukti, ajukan, perbaiki setelah ditolak, batalkan DRAFT |
| Role | PESERTA |
| Loading | ST-LOAD per langkah; progres unggah berkas |
| Empty | Tidak ada event terbuka untuk jenjang peserta: pesan + tautan Jadwal |
| Error | Galat validasi (batas mapel, tidak eligible, periode tutup, sudah terdaftar → tautan ke pendaftaran yang ada) |
| Responsive | Stepper horizontal (desktop) menjadi indikator "Langkah x dari 5" (mobile); penampil PDF dapat dibuka di tab baru di mobile |
| F / API | F-011, F-013, F-014 · API-COMP-01..03, API-REG-01..06, API-PART-05 |

#### UI-PAR-04 — Subject Selection
| Aspek | Spesifikasi |
|---|---|
| Tujuan | Memilih mapel sesuai jenjang dengan batas maksimum |
| Komponen UI | Daftar mapel (checkbox) dengan jadwal dan durasi masing-masing; penghitung "x dari maks. 5"; peringatan bentrok jadwal bila ada (RECOMMENDED, terkait DEC-11) |
| Data | competition_subjects per jenjang, batas mapel |
| Action | Pilih/batal pilih; lanjut |
| Role | PESERTA |
| Loading | ST-LOAD |
| Empty | Event tidak memiliki mapel untuk jenjang peserta |
| Error | Melebihi batas (checkbox lain dinonaktifkan + pesan); pilihan terkunci setelah ACTIVE (DEC-30) |
| Responsive | Daftar kartu satu kolom; penghitung menempel di bawah layar (sticky) di mobile |
| F / API | F-012 · API-COMP-02, API-REG-01, API-REG-04 |

#### UI-PAR-05 — Payment
| Aspek | Spesifikasi |
|---|---|
| Tujuan | Menyelesaikan pembayaran VIP via QRIS (WV-12) dan melihat riwayat pembayaran |
| Komponen UI | Ringkasan tagihan (event, mapel, nominal, nomor invoice); kode QRIS (atau instruksi QRIS statis, DEC-06); hitung mundur kedaluwarsa; status langsung (polling); tombol "Saya sudah membayar — cek status" (hanya memicu cek status); tombol batalkan; riwayat pembayaran; unduh invoice |
| Data | payments |
| Action | Buat tagihan; cek status; batalkan; buat tagihan baru setelah EXPIRED/FAILED; unduh invoice |
| Role | PESERTA |
| Loading | Pembuatan QR menampilkan indikator; status PROCESSING dengan pesan "Pembayaran sedang dikonfirmasi" |
| Empty | Riwayat kosong |
| Error | Provider tidak tersedia (coba lagi), tagihan kedaluwarsa (buat baru), anomali nominal (hubungi panitia) |
| Responsive | QR tampil besar di mobile dengan opsi simpan gambar QR untuk dibayar dari aplikasi pada perangkat yang sama |
| F / API | F-015, F-016 · API-PAY-01, API-PAY-02, API-PAY-07 |

#### UI-PAR-06 — My Competition
| Aspek | Spesifikasi |
|---|---|
| Tujuan | Daftar event dan mapel aktif peserta (FC-04 "Masuk My Competition") |
| Komponen UI | Kelompok per event; baris per mapel: status (BELUM DIBUKA + hitung mundur, DAPAT DIMULAI, LANJUTKAN, SELESAI, TIDAK HADIR, HASIL TERSEDIA), jadwal, durasi; tombol sesuai status |
| Data | registrations ACTIVE, competition_subjects, exam_sessions |
| Action | Detail → UI-PAR-07; Mulai/Lanjutkan → UI-PAR-08/09; Lihat hasil → UI-PAR-10 |
| Role | PESERTA |
| Loading | ST-LOAD |
| Empty | "Belum ada kompetisi aktif" + CTA Pilih Event |
| Error | ST-ERR |
| Responsive | Kartu per mapel di mobile |
| F / API | F-019 · API-EXAM-01 |

#### UI-PAR-07 — Competition Detail
| Aspek | Spesifikasi |
|---|---|
| Tujuan | Detail event-mapel yang diikuti peserta |
| Komponen UI | Info event, mapel, jadwal jendela, durasi, jumlah soal, aturan penilaian, tautan buku panduan, status pendaftaran, tombol ke persiapan ujian (aktif hanya dalam jendela) |
| Data | competition_subjects, registrations, exam_sessions |
| Action | Ke Exam Preparation; unduh buku panduan |
| Role | PESERTA (pemilik pendaftaran) |
| Loading | ST-LOAD |
| Empty | — |
| Error | ST-404 jika bukan pendaftaran peserta |
| Responsive | Satu kolom |
| F / API | F-019 · API-EXAM-02, API-COMP-03 |

#### UI-PAR-08 — Exam Preparation
| Aspek | Spesifikasi |
|---|---|
| Tujuan | Memastikan peserta siap sebelum memulai (self-service, WV-30) |
| Komponen UI | Ringkasan aturan (durasi, jumlah soal, bobot, auto-submit, log aktivitas, tidak ada bantuan teknis live, perilaku offline); hasil cek perangkat (browser, penyimpanan lokal, koneksi, selisih jam); centang persetujuan; tombol "Mulai Ujian" dengan konfirmasi bahwa waktu langsung berjalan |
| Data | API-EXAM-02 |
| Action | Jalankan ulang cek; Mulai (API-EXAM-03) |
| Role | PESERTA |
| Loading | Indikator per butir cek |
| Empty | — |
| Error | Ujian belum dibuka/sudah ditutup (dengan jadwal); paket belum siap; peringatan perangkat tidak didukung (tetap dapat lanjut dengan risiko, kecuali tanpa penyimpanan lokal) |
| Responsive | Satu kolom; anjuran memakai mode lanskap/desktop untuk soal bergambar |
| F / API | F-020 · API-EXAM-02, API-EXAM-03 |

#### UI-PAR-09 — Exam Room
| Aspek | Spesifikasi |
|---|---|
| Tujuan | Mengerjakan soal (FC-07) dengan reliabilitas tinggi |
| Komponen UI | Header: nama mapel, **timer server** (hitung mundur), indikator koneksi & simpan ("Tersimpan" / "Menyimpan…" / "Offline — tersimpan di perangkat"); area soal: nomor, label tingkat kesulitan (opsional, TBD), stem (teks/gambar/rumus), opsi (radio), tombol kosongkan jawaban; navigasi: sebelumnya/berikutnya, panel nomor 1–30 (terjawab/kosong/ditandai ragu); tombol Kumpulkan dengan ringkasan; peringatan non-blokir saat kembali dari tab lain; dialog "Sesi dibuka di perangkat lain" (DEC-24); dialog waktu habis |
| Data | Paket soal tanpa kunci (sekali muat), jawaban tersimpan, deadline_at, server_now |
| Action | Pilih/ubah/kosongkan jawaban (autosave), tandai ragu (lokal), navigasi, Kumpulkan |
| Role | PESERTA (pemilik sesi) |
| Loading | Muat awal: layar "Menyiapkan soal…" sampai paket dan jawaban tersimpan dimuat; gambar soal lazy-load dengan placeholder |
| Empty | — |
| Error | ST-OFFLINE khusus: input tetap aktif, antrean lokal, retry otomatis; `SESSION_CLOSED` → layar "Waktu habis, jawaban yang tersimpan telah dikumpulkan" beserta jumlah jawaban tidak terkirim; `SESSION_TAKEN_OVER` → layar informasi + tombol lanjutkan di perangkat ini (memicu pengambilalihan sesuai DEC-24) |
| Responsive | Mobile: panel nomor sebagai laci bawah (bottom sheet), timer menempel di atas, opsi jawaban berukuran sentuh ≥ 44 px, gambar dapat diperbesar; desktop: panel nomor di samping |
| F / API | F-021, F-022, F-023, F-024 · API-EXAM-04..08, API-ANS-01, API-ANS-02 |

#### UI-PAR-10 — Exam Result
| Aspek | Spesifikasi |
|---|---|
| Tujuan | Menampilkan hasil peserta setelah publikasi (FC-08 "Pengumuman Hasil") |
| Komponen UI | Per mapel: total poin / nilai maksimum, rincian benar per tingkat kesulitan, durasi, peringkat, kategori juara (bila ada); kunci/pembahasan (TBD DEC-26); tautan ke Leaderboard dan Sertifikat |
| Data | exam_results, ranking_results (PUBLISHED) |
| Action | Ke Leaderboard; ke Sertifikat |
| Role | PESERTA |
| Loading | ST-LOAD |
| Empty | Belum dipublikasikan: "Hasil diumumkan H+1 setelah pelaksanaan" + tanggal perkiraan |
| Error | ST-ERR |
| Responsive | Kartu per mapel |
| F / API | F-033 · API-SCR-03 |

#### UI-PAR-11 — Leaderboard
| Aspek | Spesifikasi |
|---|---|
| Tujuan | Leaderboard nilai olimpiade per event-mapel (terpisah dari loyalty) |
| Komponen UI | Pemilih event-mapel; tabel peringkat (peringkat, nama, sekolah, poin, durasi — kolom publik TBD untuk privasi); sorot baris peserta sendiri; paginasi |
| Data | ranking_results (PUBLISHED) |
| Action | Ganti event-mapel; cari posisi saya |
| Role | PESERTA (akses publik TBD) |
| Loading | ST-LOAD |
| Empty | "Leaderboard belum dipublikasikan" |
| Error | ST-ERR |
| Responsive | Kolom sekunder (sekolah, durasi) disembunyikan di mobile dan dapat dibuka per baris |
| F / API | F-031 · API-RNK-05 |

#### UI-PAR-12 — Announcement
| Aspek | Spesifikasi |
|---|---|
| Tujuan | Daftar pengumuman untuk peserta |
| Komponen UI | Daftar pengumuman (judul, tanggal, event), halaman detail |
| Data | announcements |
| Action | Buka detail; filter event |
| Role | PESERTA |
| Loading | ST-LOAD |
| Empty | "Belum ada pengumuman" |
| Error | ST-ERR |
| Responsive | Satu kolom |
| F / API | F-040 · API-NTF-03 |

#### UI-PAR-13 — Certificate
| Aspek | Spesifikasi |
|---|---|
| Tujuan | Mengunduh sertifikat/piagam (FC-08) |
| Komponen UI | Daftar sertifikat (tipe, event, mapel, nomor, tanggal terbit); tombol Unduh PDF; tautan verifikasi/QR; setelah unduh → UI-PAR-19 |
| Data | certificates |
| Action | Unduh; salin tautan verifikasi |
| Role | PESERTA |
| Loading | ST-LOAD; indikator unduh |
| Empty | "Sertifikat akan tersedia setelah hasil diumumkan" |
| Error | ST-ERR; sertifikat sedang diproses |
| Responsive | Kartu per sertifikat; unduhan membuka penampil PDF bawaan perangkat |
| F / API | F-035, F-036 · API-CERT-01, API-CERT-02 |

#### UI-PAR-14 — Certificate Verification
| Aspek | Spesifikasi |
|---|---|
| Tujuan | Verifikasi keaslian sertifikat oleh siapa pun (dari QR atau input kode) |
| Komponen UI | Field kode verifikasi; hasil: status VALID/REVOKED/tidak ditemukan, nama, event, mapel, tipe, tanggal terbit |
| Data | certificates (subset publik) |
| Action | Verifikasi |
| Role | GUEST, semua |
| Loading | Indikator tombol |
| Empty | — |
| Error | Tidak ditemukan; batas permintaan tercapai |
| Responsive | Satu kolom |
| F / API | F-036 · API-CERT-03 |

#### UI-PAR-15 — Merchandise
| Aspek | Spesifikasi |
|---|---|
| Tujuan | Katalog dan detail produk (FC-05 Menu → Product Merchandise) |
| Komponen UI | Grid produk (foto, nama, harga); detail: galeri foto, deskripsi, harga, tombol "Beli di Orderonline.id" (pemberitahuan bahwa checkout & pembayaran dilakukan di Orderonline.id); catatan status pesanan dicek di Orderonline.id |
| Data | merchandise_products |
| Action | Lihat detail; Beli (redirect tab baru) |
| Role | PESERTA |
| Loading | ST-LOAD; gambar lazy-load |
| Empty | "Belum ada produk" |
| Error | Produk tidak tersedia/URL tidak valid |
| Responsive | Grid 2 kolom (mobile), 3–4 (desktop) |
| F / API | F-037 · API-MERCH-01..03 |

#### UI-PAR-16 — Loyalty Point
| Aspek | Spesifikasi |
|---|---|
| Tujuan | Leaderboard Poin Loyalti dengan live count (FC-06) dan riwayat poin |
| Komponen UI | Live count seluruh peserta; tabel leaderboard loyalty (peringkat, nama tersamarkan, poin); posisi saya; riwayat transaksi poin saya; informasi pengumuman via Instagram dan kontak via WhatsApp |
| Data | loyalty_transactions (agregat) |
| Action | Lihat riwayat; buka Instagram resmi |
| Role | PESERTA |
| Loading | ST-LOAD; live count diperbarui berkala |
| Empty | "Belum ada poin" (mekanisme TBD DEC-15) |
| Error | ST-ERR |
| Responsive | Tab "Leaderboard" / "Riwayat Saya" di mobile |
| F / API | F-039 · API-LOY-01, API-LOY-02 |

#### UI-PAR-17 — Notification
| Aspek | Spesifikasi |
|---|---|
| Tujuan | Daftar notifikasi in-app |
| Komponen UI | Daftar (judul, isi singkat, waktu, status dibaca), tandai dibaca, tautan ke objek terkait |
| Data | notifications |
| Action | Buka; tandai dibaca |
| Role | PESERTA |
| Loading | ST-LOAD |
| Empty | "Tidak ada notifikasi" |
| Error | ST-ERR |
| Responsive | Satu kolom; ikon lonceng dengan jumlah belum dibaca di header |
| F / API | F-041 · API-NTF-01, API-NTF-02 |

#### UI-PAR-18 — Account Settings
| Aspek | Spesifikasi |
|---|---|
| Tujuan | Keamanan akun |
| Komponen UI | Ganti password (password lama, baru, konfirmasi); keluar dari semua perangkat; informasi persetujuan data |
| Data | users |
| Action | Simpan password; logout semua sesi |
| Role | PESERTA (staf memakai halaman setara di admin) |
| Loading | Indikator tombol |
| Empty | — |
| Error | Password lama salah; kebijakan password tidak terpenuhi |
| Responsive | Satu kolom |
| F / API | F-006, F-007 · API-PART-03, API-AUTH-05 |

#### UI-PAR-19 — Tawaran Upgrade Merchandise (tambahan, FC-09)
| Aspek | Spesifikasi |
|---|---|
| Tujuan | Menawarkan merchandise setelah peserta mengunduh sertifikat (FC-09 "Offering Merchandise") |
| Komponen UI | Modal/halaman: produk unggulan "upgrade" (foto, nama, harga); pertanyaan "Tertarik?"; tombol **Ya** (→ UI-PAR-15 detail produk → Orderonline.id) dan **Tidak** (→ UI-PAR-01 Dashboard) |
| Data | merchandise_products dengan `is_upgrade_offer` |
| Action | Ya / Tidak |
| Role | PESERTA |
| Loading | ST-LOAD singkat; jika gagal dimuat, tawaran dilewati tanpa menghalangi unduhan |
| Empty | Tidak ada produk upgrade: tawaran tidak ditampilkan |
| Error | Dilewati diam-diam (tidak mengganggu alur sertifikat) |
| Responsive | Modal layar penuh di mobile |
| F / API | F-038 · API-MERCH-01, API-MERCH-02 |

### D.4 Admin Area

#### UI-ADM-01 — Admin Dashboard
| Aspek | Spesifikasi |
|---|---|
| Tujuan | Ringkasan operasional sesuai peran |
| Komponen UI | Kartu statistik: peserta terdaftar, pendaftaran per status, PENDING_REVIEW, pembayaran PAID/PENDING/anomali, ujian terdekat, kesiapan paket soal (terkunci/belum), sesi aktif (hari ujian), job gagal, sertifikat tertunda; pintasan tugas |
| Data | API-ADM-01 |
| Action | Navigasi ke halaman terkait |
| Role | SUPER_ADMIN, PANITIA (penuh); EXAMINER (kartu soal saja) |
| Loading | ST-LOAD per kartu |
| Empty | Angka nol dengan teks penjelas |
| Error | ST-ERR per kartu |
| Responsive | Grid kartu menyesuaikan; menu samping menjadi drawer di layar kecil |
| F / API | F-043 · API-ADM-01 |

#### UI-ADM-02 — Participant Management
| Aspek | Spesifikasi |
|---|---|
| Tujuan | Mengelola data peserta |
| Komponen UI | Tabel (nama, email, WhatsApp, sekolah, jenjang, status, tanggal daftar); pencarian; filter; detail peserta (profil, pendaftaran, pembayaran, sesi ujian, sertifikat, poin); aksi nonaktifkan/aktifkan dengan alasan |
| Data | users, participant_profiles, registrations, payments |
| Action | Cari, filter, lihat detail, ubah status, ekspor |
| Role | PANITIA, SUPER_ADMIN |
| Loading | ST-LOAD tabel |
| Empty | "Tidak ada peserta sesuai filter" |
| Error | ST-ERR |
| Responsive | Desktop utama; tabel bergulir horizontal di tablet |
| F / API | F-043 · API-ADM-02, API-ADM-03 |

#### UI-ADM-03 — User Management
| Aspek | Spesifikasi |
|---|---|
| Tujuan | Mengelola akun staf dan peran |
| Komponen UI | Tabel staf (nama, email, peran, status, MFA, login terakhir); formulir undang staf; ubah peran; nonaktifkan |
| Data | users (role staf) |
| Action | Undang, ubah peran, nonaktifkan, reset MFA |
| Role | SUPER_ADMIN |
| Loading | ST-LOAD |
| Empty | Hanya Super Admin awal |
| Error | Email sudah terdaftar; Super Admin terakhir tidak dapat dinonaktifkan |
| Responsive | Desktop utama |
| F / API | F-044, F-008 · API-ADM-04 |

#### UI-ADM-04 — Education Level Management
| Aspek | Spesifikasi |
|---|---|
| Tujuan | Kelola jenjang |
| Komponen UI | Tabel jenjang (nama, kode, urutan, status, jumlah mapel); formulir tambah/ubah |
| Data | education_levels |
| Action | Tambah, ubah, nonaktifkan, ubah urutan |
| Role | PANITIA, SUPER_ADMIN |
| Loading | ST-LOAD |
| Empty | "Belum ada jenjang" + tambah |
| Error | Duplikat; tidak dapat dihapus karena direferensikan |
| Responsive | Desktop utama |
| F / API | F-025 · API-SUBJ-01, API-SUBJ-03 |

#### UI-ADM-05 — Subject Management
| Aspek | Spesifikasi |
|---|---|
| Tujuan | Kelola mapel per jenjang |
| Komponen UI | Pemilih jenjang; tabel mapel (nama, kode, status, dipakai di event); formulir |
| Data | subjects |
| Action | Tambah, ubah, nonaktifkan |
| Role | PANITIA, SUPER_ADMIN |
| Loading | ST-LOAD |
| Empty | "Belum ada mapel untuk jenjang ini" |
| Error | Duplikat; tidak dapat dihapus |
| Responsive | Desktop utama |
| F / API | F-025 · API-SUBJ-02, API-SUBJ-04, API-SUBJ-05 |

#### UI-ADM-06 — Competition Management
| Aspek | Spesifikasi |
|---|---|
| Tujuan | Kelola event dan event-mapel |
| Komponen UI | Daftar event (status, periode, jumlah pendaftar); formulir event (identitas, periode daftar, harga VIP, batas mapel Gratis/VIP, mode Gratis, unggah buku panduan); tab event-mapel (jenjang, mapel, jendela, durasi, jumlah soal, status paket soal); tab syarat Gratis; tab scoring rule; panel pemeriksaan kelayakan publikasi |
| Data | competitions, competition_subjects, free_requirements, scoring_rules |
| Action | Buat, ubah, tambah mapel, atur jadwal, publikasikan, tutup pendaftaran, arsipkan |
| Role | PANITIA, SUPER_ADMIN |
| Loading | ST-LOAD per tab |
| Empty | "Belum ada event" + buat event |
| Error | Pemeriksaan publikasi gagal (daftar butir); perubahan jadwal ditolak karena ujian sudah dimulai |
| Responsive | Desktop utama |
| F / API | F-026, F-011 · API-COMP-04..08, API-REG-09, API-PART-05 |

#### UI-ADM-07 — Registration Management
| Aspek | Spesifikasi |
|---|---|
| Tujuan | Memantau pendaftaran dan mereview syarat Gratis |
| Komponen UI | Tabel pendaftaran (peserta, event, jenis, mapel, status, tanggal); filter; antrean PENDING_REVIEW; panel review: daftar syarat dengan bukti (pratinjau berkas/tautan), tombol Setujui/Tolak + alasan |
| Data | registrations, registration_subjects, registration_requirement_submissions |
| Action | Filter, review, setujui, tolak, ekspor |
| Role | PANITIA, SUPER_ADMIN |
| Loading | ST-LOAD; pratinjau berkas lazy |
| Empty | "Tidak ada pendaftaran menunggu review" |
| Error | Berkas tidak dapat dimuat; konflik (sudah direview staf lain) |
| Responsive | Desktop utama |
| F / API | F-014, F-043 · API-REG-07, API-REG-08 |

#### UI-ADM-08 — Payment Management
| Aspek | Spesifikasi |
|---|---|
| Tujuan | Memantau transaksi VIP, verifikasi manual, rekonsiliasi |
| Komponen UI | Tabel pembayaran (referensi, invoice, peserta, event, nominal, status, metode verifikasi, waktu); filter status/tanggal; detail (riwayat status, log webhook terkait); formulir verifikasi manual (referensi, bukti, catatan); daftar anomali (nominal tidak cocok, bayar setelah EXPIRED); laporan rekonsiliasi |
| Data | payments, payment_webhooks |
| Action | Filter, lihat detail, verifikasi manual, batalkan tagihan PENDING, ekspor rekonsiliasi |
| Role | PANITIA, SUPER_ADMIN |
| Loading | ST-LOAD |
| Empty | "Belum ada transaksi" |
| Error | Referensi sudah dipakai; status sudah final |
| Responsive | Desktop utama |
| F / API | F-016, F-017 · API-PAY-04, API-PAY-05, API-PAY-06 |

#### UI-ADM-09 — Question Bank
| Aspek | Spesifikasi |
|---|---|
| Tujuan | Menjelajah dan mengimpor soal per mapel-jenjang |
| Komponen UI | Filter jenjang, mapel, tingkat kesulitan, status, versi; tabel soal (cuplikan stem, kesulitan, status, dipakai di paket); unggah impor + unduh template + laporan galat impor; statistik jumlah soal READY per kesulitan |
| Data | questions |
| Action | Filter, buka editor (UI-ADM-10), impor, tandai READY, arsipkan |
| Role | EXAMINER, SUPER_ADMIN |
| Loading | ST-LOAD; progres impor |
| Empty | "Belum ada soal untuk mapel ini" + buat/impor |
| Error | Laporan galat impor per baris |
| Responsive | Desktop utama |
| F / API | F-027 · API-QST-01, API-QST-04 |

#### UI-ADM-10 — Question Management
| Aspek | Spesifikasi |
|---|---|
| Tujuan | Menyunting soal dan menyusun paket 30 nomor per event-mapel |
| Komponen UI | **Editor soal:** stem (teks, gambar, notasi matematika), opsi, penanda jawaban benar, pembahasan, kesulitan, pratinjau tampilan peserta, riwayat versi. **Penyusun paket:** grid nomor 1–30 dikelompokkan per rentang kesulitan (1–8, 9–16, 17–24, 25–30), pemilih soal READY, tombol Validasi (hasil per nomor), tombol Kunci (PANITIA/SUPER_ADMIN), status kunci |
| Data | questions, question_options, competition_subject_questions, scoring_rules |
| Action | Simpan soal, buat versi, susun paket, validasi, kunci, unlock (Super Admin) |
| Role | EXAMINER, SUPER_ADMIN; kunci paket: PANITIA, SUPER_ADMIN |
| Loading | ST-LOAD; autosave draft editor |
| Empty | Paket kosong: grid dengan slot kosong |
| Error | Validasi gagal (nomor bermasalah disorot); soal terkunci tidak dapat diubah (tawarkan versi baru) |
| Responsive | Desktop wajib untuk penyusunan paket; tablet terbatas |
| F / API | F-027, F-028 · API-QST-02, API-QST-03, API-QST-05, API-QST-06, API-QST-07 |

#### UI-ADM-11 — Exam Management
| Aspek | Spesifikasi |
|---|---|
| Tujuan | Monitoring ujian live dan penanganan gangguan |
| Komponen UI | Pemilih event-mapel; penghitung real-time: belum mulai, sedang mengerjakan, submitted (manual/auto), tidak hadir; grafik autosave/menit dan galat; daftar sesi dengan ringkasan event aktivitas (jumlah pindah tab, offline, ganti perangkat); detail sesi (timeline event, jawaban terakhir tersimpan — tanpa kunci untuk PANITIA); aksi perpanjangan waktu (Super Admin) per sesi/massal dengan alasan |
| Data | exam_sessions, exam_events, exam_answers (metadata) |
| Action | Filter, lihat detail sesi, perpanjang waktu, ekspor log aktivitas |
| Role | PANITIA, SUPER_ADMIN (perpanjangan: SUPER_ADMIN) |
| Loading | ST-LOAD; data diperbarui berkala (mis. 15 detik) |
| Empty | "Tidak ada ujian berlangsung" |
| Error | ST-ERR dengan waktu pembaruan terakhir |
| Responsive | Desktop utama |
| F / API | F-045, F-024 · API-ADM-09, API-ADM-08 |

#### UI-ADM-12 — Scoring Management
| Aspek | Spesifikasi |
|---|---|
| Tujuan | Memantau penilaian, anulir soal, rescore |
| Komponen UI | Status scoring per event-mapel (dinilai / tertunda / gagal); tabel hasil (peserta, poin, benar per tingkat, durasi, versi scoring); panel scoring rule & nilai maksimum; aksi anulir soal + rescore (Super Admin) dengan alasan; riwayat versi |
| Data | exam_results, scoring_rules, exam_sessions |
| Action | Lihat hasil, ulangi job gagal, anulir soal, rescore, ekspor |
| Role | PANITIA (lihat), SUPER_ADMIN (anulir/rescore) |
| Loading | ST-LOAD; progres rescore |
| Empty | "Belum ada sesi dinilai" |
| Error | Job gagal dengan tombol ulangi |
| Responsive | Desktop utama |
| F / API | F-029, F-051 · API-SCR-01, API-SCR-02 |

#### UI-ADM-13 — Ranking Management
| Aspek | Spesifikasi |
|---|---|
| Tujuan | Menghitung, meninjau, mempublikasikan, dan mengekspor ranking |
| Komponen UI | Daftar event-mapel dengan status (siap dihitung, DRAFT, PUBLISHED); tombol Hitung; daftar run (versi, waktu, status); tabel hasil run (peringkat, peserta, poin, durasi, kategori juara, tanda seri); konfigurasi jumlah juara (DEC-12); tombol Publikasikan (konfirmasi H+1) dan Ekspor XLSX/CSV |
| Data | ranking_runs, ranking_results |
| Action | Hitung, tinjau, publikasikan, ekspor |
| Role | PANITIA, SUPER_ADMIN |
| Loading | Progres perhitungan |
| Empty | "Belum ada run" |
| Error | Masih ada sesi belum dinilai (jumlah); publikasi ulang hanya Super Admin |
| Responsive | Desktop utama |
| F / API | F-030, F-031, F-032 · API-RNK-01..04 |

#### UI-ADM-14 — Certificate Management
| Aspek | Spesifikasi |
|---|---|
| Tujuan | Kelola template dan penerbitan sertifikat |
| Komponen UI | Daftar template per event/tipe; editor tata letak field di atas latar (posisi, ukuran teks); pratinjau dengan data contoh; tombol generate massal per event/event-mapel/tipe; progres; daftar sertifikat (nomor, peserta, tipe, status, unduh); cabut sertifikat |
| Data | certificate_templates, certificates |
| Action | Buat/ubah template, pratinjau, generate, unduh, cabut |
| Role | PANITIA, SUPER_ADMIN (cabut: SUPER_ADMIN) |
| Loading | Progres generate |
| Empty | "Belum ada template" |
| Error | Ranking belum dipublikasikan (untuk piagam juara); gagal render |
| Responsive | Editor template khusus desktop |
| F / API | F-034, F-035 · API-CERT-04, API-CERT-05, API-CERT-06 |

#### UI-ADM-15 — Merchandise Management
| Aspek | Spesifikasi |
|---|---|
| Tujuan | Kelola katalog merchandise |
| Komponen UI | Tabel produk (nama, harga, status, upgrade offer, jumlah klik); formulir produk (nama, deskripsi, harga tampilan, foto, URL checkout Orderonline.id, tandai sebagai penawaran upgrade) |
| Data | merchandise_products |
| Action | Tambah, ubah, terbit, arsip |
| Role | PANITIA, SUPER_ADMIN |
| Loading | ST-LOAD; progres unggah foto |
| Empty | "Belum ada produk" |
| Error | URL di luar allowlist; foto tidak valid |
| Responsive | Desktop utama |
| F / API | F-037, F-038 · API-MERCH-04, API-PART-05 |

#### UI-ADM-16 — Loyalty Point Management
| Aspek | Spesifikasi |
|---|---|
| Tujuan | Kelola poin loyalti dan ekspor untuk pengumuman |
| Komponen UI | Leaderboard loyalty (admin, nama lengkap); pencarian peserta; riwayat ledger peserta; formulir penyesuaian (delta, alasan); tombol ekspor untuk Instagram/WhatsApp; panel aturan perolehan poin (non-aktif sampai DEC-15) |
| Data | loyalty_transactions |
| Action | Penyesuaian, ekspor |
| Role | PANITIA, SUPER_ADMIN |
| Loading | ST-LOAD |
| Empty | "Belum ada transaksi poin" |
| Error | Alasan wajib |
| Responsive | Desktop utama |
| F / API | F-039 · API-LOY-01, API-LOY-03, API-LOY-04 |

#### UI-ADM-17 — Announcement Management
| Aspek | Spesifikasi |
|---|---|
| Tujuan | Kelola pengumuman |
| Komponen UI | Tabel pengumuman (judul, audiens, event, status, jadwal tayang); editor (judul, isi, audiens, event, jadwal) dengan pratinjau |
| Data | announcements |
| Action | Buat, ubah, jadwalkan, terbitkan, tarik |
| Role | PANITIA, SUPER_ADMIN |
| Loading | ST-LOAD |
| Empty | "Belum ada pengumuman" |
| Error | Event wajib untuk audiens EVENT_PARTICIPANTS |
| Responsive | Desktop utama |
| F / API | F-040 · API-NTF-04 |

#### UI-ADM-18 — Notification Management
| Aspek | Spesifikasi |
|---|---|
| Tujuan | Kirim broadcast dan pantau pengiriman notifikasi |
| Komponen UI | Formulir broadcast (audiens, kanal email/in-app, judul, isi, pratinjau, perkiraan jumlah penerima); log pengiriman (terkirim, gagal, retry) dengan filter |
| Data | notifications |
| Action | Kirim broadcast (konfirmasi), kirim ulang yang gagal |
| Role | PANITIA, SUPER_ADMIN |
| Loading | Progres pengiriman |
| Empty | "Belum ada pengiriman" |
| Error | Limit provider; template tidak valid |
| Responsive | Desktop utama |
| F / API | F-041 · API-NTF-05 |

#### UI-ADM-19 — Reports & Export
| Aspek | Spesifikasi |
|---|---|
| Tujuan | Menghasilkan laporan dan spreadsheet (termasuk fallback hasil, WV-25) |
| Komponen UI | Pilihan jenis laporan (peserta, pendaftaran, pembayaran, kehadiran, hasil, ranking, sertifikat, loyalty); filter; format XLSX/CSV; daftar job ekspor (status, unduh, kedaluwarsa tautan) |
| Data | Job ekspor |
| Action | Buat laporan, unduh |
| Role | PANITIA, SUPER_ADMIN |
| Loading | Status job (antre, diproses, selesai) |
| Empty | "Belum ada laporan" |
| Error | Job gagal dengan tombol ulangi |
| Responsive | Desktop utama |
| F / API | F-046, F-032 · API-ADM-07, API-RNK-04 |

#### UI-ADM-20 — Audit Logs
| Aspek | Spesifikasi |
|---|---|
| Tujuan | Menelusuri perubahan penting |
| Komponen UI | Tabel (waktu, aktor, peran, aksi, entitas, IP); filter aktor/aksi/entitas/rentang waktu; detail perbedaan nilai sebelum/sesudah; ekspor |
| Data | audit_logs |
| Action | Filter, lihat detail, ekspor |
| Role | SUPER_ADMIN |
| Loading | ST-LOAD; paginasi berbasis kursor |
| Empty | "Tidak ada entri sesuai filter" |
| Error | ST-ERR |
| Responsive | Desktop utama |
| F / API | F-047 · API-ADM-05 |

#### UI-ADM-21 — System Settings
| Aspek | Spesifikasi |
|---|---|
| Tujuan | Konfigurasi global |
| Komponen UI | Kelompok pengaturan: umum (nama, kontak, tautan sosial), ujian (grace period DEC-33, single active session DEC-24, interval heartbeat), pembayaran (masa berlaku tagihan, provider aktif — DEC-06), keamanan (kebijakan MFA staf, batas percobaan login), notifikasi (pengirim email); riwayat perubahan |
| Data | settings |
| Action | Ubah dan simpan (konfirmasi untuk pengaturan kritis) |
| Role | SUPER_ADMIN |
| Loading | ST-LOAD |
| Empty | — |
| Error | Nilai di luar rentang yang diizinkan |
| Responsive | Desktop utama |
| F / API | F-048 · API-ADM-06 |

---

### Usulan Penambahan ke Baseline

Butir berikut dibutuhkan oleh spesifikasi C/D tetapi belum ada di Baseline §8/§9. Tidak dibuat sebagai ID baru di dokumen ini; diusulkan untuk diputuskan pada revisi baseline.

| No | Usulan | Alasan | Terkait |
|---|---|---|---|
| U-01 | Kolom pada `competition_subjects`: `window_start_at`, `start_close_at`, `window_end_at`, `package_locked_at`, `scoring_version` | Diperlukan FR-05, FR-08, FR-09, FR-10 | M-05, M-08, M-09, M-10 |
| U-02 | Kolom `active_client_id` dan `extended_minutes` pada `exam_sessions`; constraint unik `registration_subject_id` | Single active session (DEC-24), perpanjangan waktu, idempotensi mulai | M-09 |
| U-03 | Kolom `client_seq` per baris `exam_answers` (sudah tersirat di §8) dan `is_annulled` pada `competition_subject_questions` | Autosave idempoten, anulir soal (DEC-23) | M-09, M-10 |
| U-04 | Kolom `guidebook_acknowledged_at` pada `registrations` | Bukti peserta membaca buku panduan (FC-04) | M-05, M-06 |
| U-05 | Kolom `is_upgrade_offer` dan `click_count` pada `merchandise_products` (atau event analitik terpisah) | FC-09 dan statistik klik tanpa tabel pesanan | M-14 |
| U-06 | Kolom `needs_review`/`anomaly_reason` pada `payments` | Nominal tidak cocok, bayar setelah EXPIRED | M-07 |
| U-07 | Endpoint publik baca subset pengaturan (kontak, tautan sosial) — mis. `GET /settings/public` | UI-PUB-09 membutuhkan data kontak tanpa hak admin | M-01, M-16 |
| U-08 | Pengelolaan halaman konten statis (About, Rules, FAQ) — dapat memakai `settings` (JSON) atau `announcements` bertipe PAGE | UI-PUB-02, UI-PUB-07, UI-PUB-08 tanpa tabel baru | M-01 |
| U-09 | Endpoint batal tagihan oleh peserta/staf (mis. `POST /payments/{id}/cancel`) | Transisi PENDING → CANCELLED pada FR-07 | M-07 |
| U-10 | Endpoint kirim ulang notifikasi gagal dan logout semua sesi (`POST /auth/logout-all`) | UI-ADM-18, UI-PAR-18 | M-02, M-13 |
| U-11 | Endpoint pencabutan/generate ulang sertifikat individual | FR-12 A1/A2 | M-12 |
| U-12 | Endpoint anulir soal (mis. `POST /admin/competition-subjects/{id}/questions/{number}/annul`) atau dijadikan parameter API-SCR-02 | F-051 | M-10 |
| U-13 | Halaman UI-PUB-12 dan UI-PUB-13 serta UI-PAR-19 sebagai tambahan daftar halaman brief | Alur reset password, verifikasi email, dan FC-09 membutuhkan layar sendiri | M-02, M-14 |


---

# E. Database Specification (Ringkasan)

Database memakai PostgreSQL dengan **32 tabel** yang telah dievaluasi pada Requirement Baseline §8. Tabel kandidat yang tidak diperlukan (roles, permissions, schools, competition_categories, invoices, question_banks, qualifications, loyalty_points) tidak dibuat; merchandise_orders dan vouchers ditunda sampai DEC-20 dan DEC-19 diputuskan. Desain memprioritaskan integritas data examination engine: kunci unik `(exam_session_id, question_number)` pada `exam_answers`, kunci unik `(user_id, competition_id)` pada `registrations`, dan snapshot berversi untuk ranking.

Spesifikasi lengkap (ERD, katalog tabel, kolom, PK/FK, unique constraint, index, kardinalitas, validasi, soft delete, audit trail, retensi, backup) terdapat pada dokumen teknis.

| Topik | Rujukan |
|---|---|
| ERD & katalog tabel | [04-TECHNICAL/Database-Specification.md](../04-TECHNICAL/Database-Specification.md) |
| Evaluasi tabel kandidat | Requirement Baseline §8.2; Database-Specification |
| Index strategy untuk beban ujian | Database-Specification |
| Retensi `exam_events` & backup | Database-Specification; Infrastructure-Specification |

---

# F. API Specification (Ringkasan)

API memakai REST dengan prefix `/api/v1` dan dikelompokkan menjadi 16 grup (AUTH, PART, SUBJ, COMP, REG, PAY, QST, EXAM, ANS, SCR, RNK, CERT, MERCH, LOY, ADM, NTF) sesuai katalog Baseline §9. Endpoint kritis bersifat idempoten: pembuatan tagihan (API-PAY-01), webhook (API-PAY-03), mulai sesi (API-EXAM-03), simpan jawaban (API-ANS-01/02, `client_seq`), dan submit (API-EXAM-06). Integrasi eksternal yang belum dipastikan (API Orderonline.id, WhatsApp API) tidak dispesifikasikan.

| Topik | Rujukan |
|---|---|
| Katalog endpoint, request/response, validasi, error, rate limit, idempotensi | [04-TECHNICAL/API-Specification.md](../04-TECHNICAL/API-Specification.md) |
| Daftar API-ID | Requirement Baseline §9 |
| Pemetaan alur ke API | Bagian B (kolom Rujukan setiap FLW) |

---

# G. Security Specification (Ringkasan)

Keamanan mencakup autentikasi (sesi server-side, cookie HttpOnly/Secure/SameSite, hashing Argon2id/bcrypt, MFA staf), otorisasi RBAC dengan ownership check, perlindungan OWASP (CSRF, XSS, SQL injection), rate limiting, verifikasi signature webhook pembayaran, enkripsi data, audit logging, serta keamanan ujian (timer server, validasi jawaban server-side, kunci jawaban tidak dikirim ke klien, autosave, session locking opsional, deteksi visibilitas tab, recovery, auto-submit).

Keterbatasan: mekanisme berbasis browser **tidak dapat mencegah** kecurangan seperti penggunaan perangkat kedua, bantuan orang lain, atau berbagi soal. Deteksi pindah tab hanya menghasilkan bukti aktivitas; konsekuensinya menunggu DEC-07.

| Topik | Rujukan |
|---|---|
| Security requirements, examination security, Role Permission Matrix | [04-TECHNICAL/Security-Specification.md](../04-TECHNICAL/Security-Specification.md) |
| NFR keamanan | Bagian H (NFR-SEC) |

---

# H. Non-Functional Requirements

**Ketentuan umum:**
- Seluruh target angka berstatus **PROVISIONAL — perlu disepakati** dengan client dan tim teknis, kecuali dinyatakan lain.
- Target kapasitas **belum terbukti**. Pemenuhan hanya dapat dinyatakan setelah load test dan stress test (bagian J) lulus pada lingkungan yang setara produksi.
- "Window ujian" = rentang waktu dari pembukaan mapel paling awal hingga penutupan mapel paling akhir pada hari pelaksanaan, ditambah 60 menit.
- "Ter-ack" = jawaban yang telah menerima respons sukses dari server (API-ANS-01/02).

## H.1 Performance

| NFR ID | Requirement | Target Terukur | Metode Pengukuran | Status |
|---|---|---|---|---|
| NFR-PERF-01 | Latensi API ujian berulang (autosave API-ANS-01, heartbeat API-EXAM-08, log aktivitas API-EXAM-07) | P95 ≤ 500 ms, P99 ≤ 1.000 ms pada 3.000 VU; error rate < 0,5% | k6 skenario autosave & heartbeat; APM | PROVISIONAL — perlu disepakati |
| NFR-PERF-02 | Mulai ujian & ambil paket soal (API-EXAM-03, API-EXAM-05) saat lonjakan serentak | P95 ≤ 2 s, P99 ≤ 4 s saat 3.000 VU memulai dalam ramp 2 menit; error rate < 0,5% | k6 skenario exam start (spike) | PROVISIONAL — perlu disepakati |
| NFR-PERF-03 | Login & muat dashboard peserta | P95 ≤ 1,5 s (API), Largest Contentful Paint ≤ 3 s pada jaringan 4G simulasi | k6 skenario login; Lighthouse/WebPageTest profil 4G | PROVISIONAL — perlu disepakati |
| NFR-PERF-04 | Submit ujian (API-EXAM-06) saat lonjakan akhir window | P95 ≤ 1 s pada 3.000 submit dalam 5 menit | k6 skenario submission | PROVISIONAL — perlu disepakati |
| NFR-PERF-05 | Waktu scoring seluruh sesi satu mapel | 3.000 sesi selesai di-score ≤ 15 menit setelah window ditutup | Pengukuran durasi job & backlog antrean | PROVISIONAL — perlu disepakati |
| NFR-PERF-06 | Perhitungan ranking satu event-mapel | ≤ 2 menit untuk 3.000 hasil | Durasi job ranking | PROVISIONAL — perlu disepakati |
| NFR-PERF-07 | Halaman publik (landing, informasi event) | P95 TTFB ≤ 800 ms melalui CDN; LCP ≤ 2,5 s desktop | Lighthouse, log CDN | PROVISIONAL — perlu disepakati |
| NFR-PERF-08 | Akses hasil & leaderboard nilai saat publikasi H+1 | P95 ≤ 1 s pada 3.000 VU | k6 skenario ranking publication | PROVISIONAL — perlu disepakati |
| NFR-PERF-09 | Ukuran paket soal per sesi (tanpa gambar) | ≤ 300 KB terkompresi; gambar dimuat terpisah via CDN | Inspeksi payload | RECOMMENDED |

## H.2 Scalability

| NFR ID | Requirement | Target Terukur | Metode Pengukuran | Status |
|---|---|---|---|---|
| NFR-SCAL-01 | Sistem melayani 3.000 peserta ujian bersamaan dan diuji hingga 4.500 VU sebagai headroom | Lulus target NFR-PERF-01/02/04 pada 3.000 VU; pada 4.500 VU error rate < 2% dan tanpa kehilangan jawaban ter-ack | k6 bertahap 100 → 500 → 1.000 → 2.000 → 3.000 → 4.500 VU | TBD makna angka (DEC-08); target desain PROVISIONAL — **belum terbukti** |
| NFR-SCAL-02 | Aplikasi stateless dan dapat diskalakan horizontal | Penambahan instance aplikasi tanpa perubahan kode; sesi & cache di Redis/DB | Uji scale-out pada lingkungan staging | RECOMMENDED |
| NFR-SCAL-03 | Koneksi database terkendali | Penggunaan koneksi ≤ 80% batas pooler pada 3.000 VU | Metrik pooler/DB saat load test | PROVISIONAL — perlu disepakati |
| NFR-SCAL-04 | Worker dapat diskalakan terpisah dari aplikasi web | Backlog antrean scoring/email kembali ke 0 ≤ 15 menit setelah puncak | Metrik antrean | PROVISIONAL — perlu disepakati |
| NFR-SCAL-05 | Prosedur scale-up sebelum hari ujian | Kapasitas hari ujian disiapkan ≥ 24 jam sebelum window dan diverifikasi smoke test | Checklist operasional | RECOMMENDED |

## H.3 Availability

| NFR ID | Requirement | Target Terukur | Metode Pengukuran | Status |
|---|---|---|---|---|
| NFR-AVL-01 | Ketersediaan layanan ujian selama window ujian | ≥ 99,9% per window (maks. ±1 menit gangguan per 16 jam), tanpa downtime terencana | Uptime monitoring sintetis per menit + log error | PROVISIONAL — perlu disepakati |
| NFR-AVL-02 | Ketersediaan bulanan di luar hari ujian | ≥ 99,5% | Uptime monitoring | PROVISIONAL — perlu disepakati |
| NFR-AVL-03 | Pembekuan perubahan (change freeze) | Tidak ada deployment dalam 48 jam sebelum hingga akhir window ujian, kecuali hotfix kritis yang disetujui | Log deployment | RECOMMENDED |
| NFR-AVL-04 | Halaman status/maintenance | Halaman statis via CDN tetap dapat diakses ketika aplikasi tidak tersedia | Uji failover | RECOMMENDED |

## H.4 Reliability

| NFR ID | Requirement | Target Terukur | Metode Pengukuran | Status |
|---|---|---|---|---|
| NFR-REL-01 | Nol kehilangan jawaban yang sudah di-ack server | 0 jawaban ter-ack hilang pada seluruh pengujian (fungsional, load, recovery, failover) | Rekonsiliasi log ack klien vs `exam_answers` | PROVISIONAL (target 0 wajib; metode perlu disepakati) |
| NFR-REL-02 | Recovery sesi setelah refresh, tutup browser, ganti perangkat, atau putus koneksi | Peserta dapat melanjutkan dengan jawaban terakhir ter-ack dan sisa waktu server ≤ 10 s setelah halaman dimuat ulang; antrean offline tersinkron otomatis | Uji recovery (TC-REC) termasuk simulasi offline 5 menit | PROVISIONAL — perlu disepakati |
| NFR-REL-03 | Akurasi timer berbasis server | Selisih sisa waktu tampilan klien vs server ≤ 2 s setelah sinkron heartbeat; deadline ditegakkan server (jawaban setelah deadline + grace period ditolak) | Uji manipulasi jam perangkat, throttle tab | PROVISIONAL; grace period TBD (DEC-33) |
| NFR-REL-04 | Auto-submit tepat waktu | 100% sesi melewati deadline ter-submit ≤ 2 menit setelah deadline + grace period | Monitoring job & query sesi IN_PROGRESS kedaluwarsa | PROVISIONAL — perlu disepakati |
| NFR-REL-05 | Idempotensi operasi kritis | Pengulangan request mulai sesi, simpan jawaban, submit, buat tagihan, webhook tidak menghasilkan duplikasi | Uji retry otomatis | RECOMMENDED |
| NFR-REL-06 | Job latar belakang tahan gagal | Retry dengan backoff; job gagal permanen masuk dead-letter dan memicu alert | Uji fault injection | RECOMMENDED |
| NFR-REL-07 | Status pembayaran tidak hilang | Setiap transaksi PENDING/PROCESSING direkonsiliasi via inquiry terjadwal sebelum kedaluwarsa | Laporan rekonsiliasi | RECOMMENDED (bergantung DEC-06) |

## H.5 Security

| NFR ID | Requirement | Target Terukur | Metode Pengukuran | Status |
|---|---|---|---|---|
| NFR-SEC-01 | Kunci jawaban tidak pernah dikirim ke klien peserta | 0 kemunculan `is_correct`/kunci pada payload API peserta | Uji API & inspeksi payload otomatis | CONFIRMED (Brief) |
| NFR-SEC-02 | Password disimpan dengan algoritma hashing adaptif | Argon2id atau bcrypt (cost ≥ 12) | Code review | RECOMMENDED |
| NFR-SEC-03 | Seluruh trafik terenkripsi | HTTPS/TLS 1.2+ untuk semua endpoint, HSTS aktif | Scan TLS | RECOMMENDED |
| NFR-SEC-04 | MFA untuk seluruh akun staf | 100% akun PANITIA, EXAMINER, SUPER_ADMIN | Laporan user staf | RECOMMENDED |
| NFR-SEC-05 | Tidak ada kerentanan High/Critical terbuka saat go-live | 0 temuan High/Critical OWASP Top 10 | Security testing & pentest | RECOMMENDED |
| NFR-SEC-06 | Status pembayaran hanya berubah dari sumber terverifikasi | 100% transisi PAID berasal dari webhook terverifikasi + inquiry atau verifikasi manual ber-audit | Audit log & uji webhook palsu | CONFIRMED (Brief) |
| NFR-SEC-07 | Rate limiting endpoint sensitif | Login, registrasi, reset password, verifikasi sertifikat dibatasi per IP/akun | Uji rate limit | RECOMMENDED |

Rincian kontrol keamanan: Security-Specification (SEC-*).

## H.6 Usability

| NFR ID | Requirement | Target Terukur | Metode Pengukuran | Status |
|---|---|---|---|---|
| NFR-USA-01 | Alur pendaftaran mudah diselesaikan tanpa bantuan | ≥ 90% peserta uji UAT menyelesaikan registrasi → pendaftaran event tanpa bantuan | UAT terobservasi | PROVISIONAL — perlu disepakati |
| NFR-USA-02 | Ujian self-service tanpa bantuan teknis live (WV-30) | Panduan ujian, cek perangkat, FAQ recovery tersedia sebelum ujian; indikator status simpan selalu terlihat | Review UI & UAT | PROVISIONAL |
| NFR-USA-03 | Pesan error dapat dipahami | Seluruh pesan error dalam Bahasa Indonesia dan menyebutkan tindakan perbaikan | Review konten | RECOMMENDED |
| NFR-USA-04 | Informasi waktu jelas | Seluruh jadwal menampilkan zona waktu (WIB) dan hitung mundur | Review UI | RECOMMENDED (WV-33) |

## H.7 Maintainability

| NFR ID | Requirement | Target Terukur | Metode Pengukuran | Status |
|---|---|---|---|---|
| NFR-MNT-01 | Struktur modular per domain | Setiap modul M-01–M-16 memiliki batas folder & service sendiri; tidak ada akses tabel lintas modul langsung | Code review / lint aturan import | RECOMMENDED |
| NFR-MNT-02 | Cakupan unit test logika kritis | ≥ 80% line coverage untuk scoring, ranking, tie-breaker, state machine pembayaran & sesi ujian | Laporan coverage CI | PROVISIONAL — perlu disepakati |
| NFR-MNT-03 | Nilai bisnis dapat dikonfigurasi tanpa deploy | Harga, batas mapel, durasi, jumlah soal, bobot, jadwal dapat diubah via admin | Uji fungsional admin | CONFIRMED (Brief) |
| NFR-MNT-04 | Migrasi database terkontrol versi | 100% perubahan skema melalui migration ter-review | Repositori | RECOMMENDED |
| NFR-MNT-05 | Dokumentasi API sinkron dengan implementasi | Spesifikasi OpenAPI dihasilkan/diverifikasi di CI | CI check | RECOMMENDED |

## H.8 Compatibility

| NFR ID | Requirement | Target Terukur | Metode Pengukuran | Status |
|---|---|---|---|---|
| NFR-CMP-01 | Browser desktop yang didukung | Chrome, Edge, Firefox, Safari — 2 versi mayor terakhir | Uji lintas browser | PROVISIONAL — perlu disepakati |
| NFR-CMP-02 | Perangkat mobile yang didukung | Android 9+ (Chrome), iOS 15+ (Safari) | Uji perangkat nyata & emulator | PROVISIONAL — perlu disepakati |
| NFR-CMP-03 | Resolusi layar | Lebar 360 px hingga 1920 px tanpa scroll horizontal | Responsive testing | PROVISIONAL — perlu disepakati |
| NFR-CMP-04 | Kondisi jaringan terbatas | Ujian tetap berjalan pada profil 3G lambat (latensi 400 ms) dengan autosave berbasis antrean | Throttling test | PROVISIONAL — perlu disepakati |

## H.9 Accessibility

| NFR ID | Requirement | Target Terukur | Metode Pengukuran | Status |
|---|---|---|---|---|
| NFR-ACC-01 | Kepatuhan aksesibilitas | WCAG 2.1 level AA untuk halaman publik, peserta, dan exam room | Audit otomatis (axe/Lighthouse) + review manual | PROVISIONAL — perlu disepakati |
| NFR-ACC-02 | Navigasi keyboard di exam room | Seluruh aksi ujian (pilih opsi, navigasi nomor, kumpulkan) dapat dilakukan dengan keyboard | Uji manual | RECOMMENDED |
| NFR-ACC-03 | Kontras & ukuran teks | Rasio kontras ≥ 4,5:1; teks dapat diperbesar 200% tanpa kehilangan fungsi | Audit | RECOMMENDED |

## H.10 Data Integrity

| NFR ID | Requirement | Target Terukur | Metode Pengukuran | Status |
|---|---|---|---|---|
| NFR-DI-01 | Scoring deterministik dan dapat diulang | Rescore dengan paket, kunci, dan aturan yang sama menghasilkan nilai identik 100% | Uji regresi scoring & perbandingan hasil | CONFIRMED (Brief, auditability) |
| NFR-DI-02 | Satu jawaban per nomor per sesi | Constraint unik `(exam_session_id, question_number)`; 0 duplikasi | Constraint DB + uji konkurensi | RECOMMENDED |
| NFR-DI-03 | Paket soal tidak berubah setelah dikunci | 0 perubahan pada paket berstatus locked tanpa versi baru & audit | Audit log | RECOMMENDED |
| NFR-DI-04 | Ranking dapat ditelusuri | Setiap ranking terpublikasi merujuk ke `ranking_runs` dengan parameter & versi scoring; ekspor identik dengan tampilan | Perbandingan ekspor vs UI | CONFIRMED (Brief) |
| NFR-DI-05 | Seluruh timestamp bisnis berasal dari server (UTC) | 0 penggunaan waktu klien untuk started_at, submitted_at, answered_at, paid_at | Code review & uji manipulasi jam | CONFIRMED (Brief) |
| NFR-DI-06 | Ledger loyalty immutable | Tidak ada UPDATE/DELETE pada `loyalty_transactions`; koreksi melalui transaksi penyesuaian | Hak akses DB & audit | RECOMMENDED |

## H.11 Disaster Recovery

| NFR ID | Requirement | Target Terukur | Metode Pengukuran | Status |
|---|---|---|---|---|
| NFR-DR-01 | RPO/RTO | Hari ujian: RPO ≤ 1 menit (replikasi/PITR), RTO ≤ 15 menit. Hari biasa: RPO ≤ 24 jam, RTO ≤ 4 jam | Uji restore & failover terjadwal | PROVISIONAL — perlu disepakati (bergantung pilihan infrastruktur) |
| NFR-DR-02 | Backup database | Backup harian otomatis + point-in-time recovery; retensi ≥ 30 hari; salinan terpisah lokasi | Laporan backup | PROVISIONAL — perlu disepakati |
| NFR-DR-03 | Uji restore berkala | Minimal 1 uji restore sebelum setiap event | Catatan uji restore | RECOMMENDED |
| NFR-DR-04 | Runbook insiden hari ujian | Runbook tersedia dan disimulasikan saat UAT/competition simulation | Checklist | RECOMMENDED (SOP bisnis TBD, DEC-34) |

## H.12 Observability

| NFR ID | Requirement | Target Terukur | Metode Pengukuran | Status |
|---|---|---|---|---|
| NFR-OBS-01 | Monitoring & alert hari ujian | Dashboard real-time: RPS, P95/P99 latency, error rate, CPU/memori, koneksi DB, latensi query, backlog antrean, sesi aktif, autosave/menit; alert ke tim on-call ≤ 1 menit saat ambang terlampaui | Uji alert sebelum event | PROVISIONAL — ambang perlu disepakati |
| NFR-OBS-02 | Error tracking aplikasi | Seluruh exception server & klien tercatat dengan konteks (tanpa data sensitif) | Tool error tracking | RECOMMENDED |
| NFR-OBS-03 | Log terstruktur dengan correlation ID | 100% request memiliki request ID yang tercatat di log aplikasi & worker | Review log | RECOMMENDED |
| NFR-OBS-04 | Monitoring bisnis | Metrik: pendaftaran per jenis, transaksi per status, sesi per status, sertifikat terbit | Dashboard admin/monitoring | RECOMMENDED |
| NFR-OBS-05 | Retensi log | Log aplikasi ≥ 30 hari; audit log sesuai kebijakan retensi Database-Specification | Konfigurasi logging | PROVISIONAL — perlu disepakati |

---

# I. Infrastructure Specification (Ringkasan)

Infrastruktur dirancang untuk modular monolith dengan beberapa instance aplikasi stateless di belakang load balancer, worker terpisah, PostgreSQL dengan connection pooler, Redis, object storage, serta CDN/WAF/DDoS protection. Dua alternatif dibandingkan: arsitektur cost-efficient dan arsitektur production-oriented scalable, termasuk kelebihan, kekurangan, biaya, dan risiko. Vendor tidak dikunci; pemilihan mempertimbangkan lokasi data center di Indonesia untuk latensi.

| Topik | Rujukan |
|---|---|
| Alternatif arsitektur, komponen, kapasitas hari ujian | [04-TECHNICAL/Infrastructure-Specification.md](../04-TECHNICAL/Infrastructure-Specification.md) |
| Arsitektur sistem rinci | [04-TECHNICAL/System-Architecture.md](../04-TECHNICAL/System-Architecture.md) |
| Estimasi biaya | [06-BUDGET/Infrastructure-RAB.md](../06-BUDGET/Infrastructure-RAB.md) |
| Target NFR terkait | NFR-SCAL, NFR-AVL, NFR-DR, NFR-OBS |

---

# J. Performance & Load Testing (Ringkasan)

Kapasitas 3.000 peserta bersamaan harus **dibuktikan** dengan pengujian bertahap memakai k6 (atau setara) pada 100, 500, 1.000, 2.000, dan 3.000 virtual users, ditambah uji headroom 4.500 VU. Angka 4.500 adalah target pengujian, bukan kapasitas yang telah terbukti. Skenario mencakup login serentak, muat dashboard, mulai ujian, ambil paket soal, autosave, submit, scoring, dan publikasi ranking. Metrik: response time, P95, P99, RPS, error rate, CPU, memori, koneksi database, latensi query, dan backlog antrean.

| Skenario | NFR yang divalidasi |
|---|---|
| Login & dashboard serentak | NFR-PERF-03 |
| Exam start & ambil paket soal (spike) | NFR-PERF-02, NFR-SCAL-01 |
| Autosave & heartbeat berkelanjutan | NFR-PERF-01, NFR-REL-01 |
| Submit massal akhir window | NFR-PERF-04, NFR-REL-04 |
| Scoring & ranking | NFR-PERF-05, NFR-PERF-06, NFR-SCAL-04 |
| Publikasi ranking | NFR-PERF-08 |
| Headroom 4.500 VU | NFR-SCAL-01 |

Rincian: [05-QA/Test-Plan.md](../05-QA/Test-Plan.md).

---

# K. Testing Specification (Ringkasan)

Test plan mencakup unit, integration, functional, API, UI, responsive, payment, security, load, stress, recovery, dan user acceptance testing, termasuk simulasi kompetisi (competition simulation) sebelum go-live. Test case memakai format ID `TC-<KODE MODUL>-nnn` (Baseline §4.2) dan dipetakan ke fitur (F), API, serta NFR pada Traceability Matrix.

| Topik | Rujukan |
|---|---|
| Strategi, lingkungan, kriteria masuk/keluar | [05-QA/Test-Plan.md](../05-QA/Test-Plan.md) |
| Daftar test case | [05-QA/Test-Cases.md](../05-QA/Test-Cases.md) |
| Traceability BR → F → FR → tabel → API → TC | [07-PROJECT-PLANNING/Traceability-Matrix.md](../07-PROJECT-PLANNING/Traceability-Matrix.md) |

---

# Lampiran — Usulan Penambahan ke Baseline

Usulan berikut muncul saat penyusunan FSD bagian A, B, dan H. Tidak ada API-ID atau tabel baru yang dipakai dalam dokumen ini; usulan di bawah perlu disahkan sebelum ditambahkan ke Requirement Baseline.

| No | Usulan | Alasan | Status |
|---|---|---|---|
| U-01 | (Sudah ditindaklanjuti di Baseline §12) Tetapkan nilai enum status `registrations` (DRAFT, SUBMITTED, PENDING_REVIEW, APPROVED, REJECTED, AWAITING_PAYMENT, CONFIRMED, CANCELLED) dan `exam_sessions` (NOT_STARTED, IN_PROGRESS, SUBMITTED, SCORED) di Baseline §8 | Baseline belum menetapkan enum status untuk kedua tabel; dibutuhkan konsistensi FSD, DB, API, QA | RECOMMENDED |
| U-02 | (Sudah ditindaklanjuti di Baseline §12 sebagai `free_registration_mode` AUTO_APPROVE/REVIEW) Tambahkan kolom `free_review_mode` (AUTO/MANUAL) pada `competitions` secara eksplisit | Baseline menyebut "mode pendaftaran Gratis (auto/review)"; nama kolom perlu dibakukan | RECOMMENDED |
| U-03 | Tambahkan status `REVOKED` pada `certificates` dan kebijakan penerbitan ulang saat ranking direvisi | Diperlukan FLW-21/FLW-22 | RECOMMENDED |
| U-04 | Tambahkan keputusan SOP pembayaran ganda/terlambat (tanpa refund) sebagai DEC baru atau perluasan DEC-06 | FLW-11 memerlukan perlakuan pembayaran terlambat untuk transaksi EXPIRED | TBD |
| U-05 | Tambahkan DEC untuk durasi kedaluwarsa tagihan QRIS (`expires_at`) | Dibutuhkan FLW-10/FLW-11; belum ada nilai kerja | TBD |
| U-06 | Tambahkan aturan `submitted_at = deadline_at` untuk auto-submit sebagai prinsip baseline §10 | Menjamin keadilan tie-breaker (FLW-17, FLW-20) | RECOMMENDED |
| U-07 | Tetapkan definisi "window ujian" untuk NFR-AVL-01 | Dibutuhkan pengukuran ketersediaan hari ujian | RECOMMENDED |
