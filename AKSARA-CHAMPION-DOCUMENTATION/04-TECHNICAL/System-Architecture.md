# AKSARA CHAMPION — SYSTEM ARCHITECTURE

| Atribut | Keterangan |
|---|---|
| Proyek | Aksara Champion — Online Olympiad & Competition Management Platform |
| Dokumen | System Architecture |
| Versi | 1.0-draft |
| Tanggal | 9 Desember 2026 |
| Penyusun | Tim Analis Proyek |
| Status | Draft |
| Acuan | [Requirement-Baseline.md](../00-AUDIT/Requirement-Baseline.md) v1.0-draft |

> Seluruh keputusan arsitektur dalam dokumen ini berstatus **RECOMMENDED** (usulan analis), kecuali disebut lain. Keputusan ini bukan keputusan bisnis client dan dapat diubah melalui Decision Register.

---

## 1. Tujuan Dokumen

Dokumen ini menetapkan rancangan arsitektur teknis Aksara Champion: pola arsitektur, pemilihan teknologi, struktur modul, komponen runtime, alur interaksi kritis, dan analisis kapasitas awal untuk target 3.000 peserta ujian bersamaan (WV-32, BR-028).

Dokumen terkait:
- [Database-Specification.md](Database-Specification.md)
- API-Specification.md, Security-Specification.md, Infrastructure-Specification.md (folder yang sama)

---

## 2. Prinsip Arsitektur

| No | Prinsip | Penjelasan | Dasar |
|---|---|---|---|
| AP-01 | Reliability examination engine di atas segalanya | Jawaban peserta tidak boleh hilang; timer tidak boleh dimanipulasi. Fitur lain boleh terdegradasi saat hari ujian, exam engine tidak | Brief Part 8 butir 18, BR-013 |
| AP-02 | Server sebagai sumber kebenaran waktu | `started_at`, `deadline_at`, `submitted_at`, `answered_at` ditetapkan server | Baseline §10.1, BR-016 |
| AP-03 | Modular monolith | Satu codebase dan satu deployable aplikasi, dipisah per modul domain dengan batas dependensi tegas | Brief Part 5 |
| AP-04 | Configuration over hardcode | Harga, durasi, jumlah soal, batas mapel, bobot, jadwal disimpan sebagai data konfigurasi | Baseline §2 (WV configurable) |
| AP-05 | Idempotensi pada operasi kritis | Start ujian, simpan jawaban, submit, buat tagihan, webhook dapat diulang tanpa efek ganda | Baseline §10.3, §10.7 |
| AP-06 | Pekerjaan berat di luar request path | Scoring, ranking, PDF sertifikat, email, impor soal, ekspor dijalankan worker | Baseline §10.5 |
| AP-07 | Cache-first untuk data baca massal | Paket soal, master data, katalog, leaderboard loyalty disajikan dari Redis/CDN | Baseline §10.2 |
| AP-08 | Pemisahan domain | Ranking nilai ≠ leaderboard loyalty; pembayaran VIP ≠ merchandise (Orderonline.id) | Baseline §10.9 |
| AP-09 | Keterukuran dibuktikan, bukan diklaim | Kapasitas 3.000 concurrent hanya dinyatakan tercapai setelah load test lulus | Brief Part 1.3 |
| AP-10 | Hindari overengineering | Tidak ada microservices, Kubernetes, atau message broker terpisah pada rilis awal kecuali hasil load test menuntutnya | Brief Part 8 butir 17 |
| AP-11 | Vendor-neutral pada titik integrasi | Pembayaran, email, storage diakses melalui adapter agar vendor dapat diganti | DEC-06 |

---

## 3. Evaluasi Technology Stack

### 3.1 Tabel Evaluasi

| Layer | Kandidat (Brief) | Keputusan | Status | Alasan | Alternatif | Risiko |
|---|---|---|---|---|---|---|
| Frontend | Next.js | Next.js (App Router) | RECOMMENDED | SSR/SSG untuk halaman publik (SEO, cepat di mobile), satu framework untuk UI peserta dan admin | Remix, SvelteKit, SPA (Vite + React) | Kompleksitas App Router/caching; tim harus disiplin memisahkan server/client component |
| Language | TypeScript | TypeScript (strict) | RECOMMENDED | Satu bahasa untuk UI, API, worker; type safety untuk kontrak API dan skema | JavaScript | Kurva belajar bagi tim yang belum terbiasa |
| Styling | Tailwind CSS | Tailwind CSS | RECOMMENDED | Cepat, konsisten dengan design token branding client | CSS Modules | Kelas panjang; perlu komponen UI bersama |
| Backend | Next.js API / Node.js | Next.js Route Handlers untuk REST `/api/v1` + **worker Node.js terpisah** | RECOMMENDED | Satu deployable untuk web+API; worker dipisah agar job berat tidak mengganggu exam API | Backend terpisah (NestJS/Fastify) | Route handler tidak cocok untuk job panjang → wajib worker |
| Database | PostgreSQL | PostgreSQL 16+ (managed) | RECOMMENDED | Transaksi ACID, constraint kuat, window function untuk ranking, JSONB untuk payload log | MySQL | Koneksi terbatas → wajib pooler |
| ORM | Prisma | Prisma untuk CRUD + SQL mentah terparameter untuk ranking/laporan berat | RECOMMENDED | Produktivitas, migrasi terkelola, type safety | Drizzle ORM, Kysely | Lihat §3.3 |
| Cache | Redis | Redis (managed) | RECOMMENDED | Cache paket soal, rate limit, antrean job, leaderboard loyalty, kunci sesi ujian | Valkey (kompatibel) | Single point of failure jika tanpa replika; data cache harus dapat dibangun ulang |
| Queue | (tidak disebut) | Antrean berbasis Redis (mis. BullMQ) | RECOMMENDED (opsi) | Tidak perlu broker terpisah; memakai Redis yang sama | pg-boss (berbasis PostgreSQL), RabbitMQ | Redis eviction harus `noeviction` untuk keyspace antrean |
| Authentication | Auth.js / custom | Session server-side (cookie HttpOnly + tabel `user_sessions`); Auth.js boleh dipakai sebagai kerangka bila mendukung credential + DB session + MFA | RECOMMENDED | Sesi dapat dicabut, mendukung single active session (DEC-24), tidak bergantung pada JWT berumur panjang | Auth.js credentials, Lucia-style custom | Implementasi custom harus diaudit keamanannya |
| Storage | Cloudflare R2 / S3 | Object storage S3-compatible (R2 atau S3) | RECOMMENDED | Gambar soal, buku panduan, bukti syarat Gratis, sertifikat PDF, foto merchandise | Penyimpanan lokal server (tidak disarankan) | Kebijakan akses bucket harus privat untuk bukti & sertifikat |
| CDN & Security | Cloudflare | CDN + WAF + DDoS protection (Cloudflare atau setara) | RECOMMENDED | Melindungi lonjakan trafik, cache aset statis | CloudFront + AWS WAF | Aturan WAF yang salah dapat memblokir peserta sah |
| Payment | Midtrans / Dana / provider yang disetujui | **TBD (DEC-06)**; arsitektur memakai Payment Adapter | TBD | Client menyebut "QRIS by Dana" (PROVISIONAL); mekanisme statis/dinamis belum diketahui | QRIS dinamis via aggregator; QRIS statis + verifikasi manual | Tanpa webhook, verifikasi manual menjadi bottleneck (RSK pembayaran) |
| Email | Resend | Email transactional provider via adapter (Resend sebagai kandidat) | RECOMMENDED | Verifikasi akun, reset password, notifikasi | Amazon SES, Mailgun, Postmark | Deliverability ke domain sekolah/webmail; perlu SPF/DKIM/DMARC |
| Monitoring | Sentry / Grafana | Sentry (error) + metrics/log terpusat (Grafana stack atau monitoring bawaan cloud) | RECOMMENDED | Deteksi error dan saturasi saat hari ujian | Datadog, New Relic | Biaya ingest log saat lonjakan |
| Load Testing | k6 | k6 | RECOMMENDED | Skrip JS, dukungan skenario bertahap, metrik P95/P99 | Locust, Artillery | Generator beban harus di luar infrastruktur produksi |
| Version Control | GitHub | GitHub + CI (GitHub Actions) | RECOMMENDED | Standar industri | GitLab | — |

### 3.2 Layanan yang TIDAK Wajib Dipakai pada Awal

| Layanan / Komponen | Keputusan Awal | Kondisi untuk Diaktifkan |
|---|---|---|
| Microservices / service terpisah per modul | Tidak dipakai | Hanya jika satu modul terbukti membutuhkan scaling independen yang tidak dapat dicapai dengan menambah instance |
| Kubernetes | Tidak dipakai | Jika jumlah service dan tim bertambah signifikan |
| Message broker terpisah (Kafka/RabbitMQ) | Tidak dipakai | Jika antrean Redis tidak memenuhi throughput/ketahanan |
| Read replica PostgreSQL | Opsional | Jika load test menunjukkan beban baca laporan/dashboard admin mengganggu jalur ujian |
| WebSocket / real-time server | Tidak dipakai pada awal | Live count loyalty dan monitoring cukup dengan polling berinterval; dievaluasi setelah DEC-15 |
| Grafana stack self-hosted | Opsional | Monitoring bawaan cloud dapat dipakai lebih dulu |
| WhatsApp Business API | Tidak dipakai (F-042 Won't for now) | DEC-17 |
| Integrasi API Orderonline.id | Tidak dipakai | DEC-20 dan konfirmasi ketersediaan API |
| Search engine (Elasticsearch, dsb.) | Tidak dipakai | Pencarian admin cukup dengan index PostgreSQL |

### 3.3 Catatan Prisma (RECOMMENDED dengan syarat)

| Aspek | Kelebihan | Kekurangan / Risiko | Mitigasi |
|---|---|---|---|
| Produktivitas | Skema deklaratif, client bertipe, migrasi terkelola | — | — |
| Connection pooling | Bekerja dengan PgBouncer | Pada PgBouncer **mode transaction**, prepared statement dan sebagian fitur sesi tidak didukung | Gunakan parameter koneksi khusus PgBouncer pada Prisma; koneksi migrasi memakai URL langsung (bukan pooler) |
| Query kompleks | Cukup untuk CRUD | Window function ranking (`RANK()`, `ROW_NUMBER()`), agregasi laporan besar, dan `INSERT ... ON CONFLICT` bersyarat kurang ekspresif | Gunakan SQL mentah terparameter (`$queryRaw`) yang ditinjau dan diuji; dilarang menggabung string input |
| Upsert jawaban idempoten | Ada `upsert` | Upsert dengan syarat `client_seq` lebih besar butuh kondisi di klausa update | Gunakan SQL mentah `ON CONFLICT ... DO UPDATE ... WHERE excluded.client_seq > exam_answers.client_seq` |
| Bulk insert log | `createMany` | Overhead per request | Log aktivitas ujian dikirim batch dari klien (API-EXAM-07) |
| Enum & CHECK | Enum didukung | CHECK constraint tidak dimodelkan di skema Prisma | CHECK ditambahkan melalui migrasi SQL kustom |
| Performa cold start | — | Ukuran client dan waktu inisialisasi di lingkungan serverless | Jalankan aplikasi sebagai proses Node.js persisten (bukan serverless) untuk hari ujian |

Keputusan: **Prisma dipakai** dengan dua pengecualian tertulis: (1) ranking dan laporan agregat memakai SQL terparameter, (2) upsert jawaban memakai SQL terparameter. Alternatif Drizzle/Kysely dapat dipertimbangkan bila tim lebih nyaman dengan pendekatan SQL-first.

---

## 4. Gambaran Arsitektur

### 4.1 System Context

```mermaid
flowchart LR
    G[Pengunjung] -->|HTTPS| SYS
    P[Peserta] -->|HTTPS| SYS
    S[Staf: Super Admin / Panitia / Examiner] -->|HTTPS + MFA| SYS
    V[Pihak verifikasi sertifikat] -->|HTTPS| SYS
    SYS[Platform Aksara Champion]
    SYS -->|Buat tagihan, inquiry| PAY[Provider QRIS / Dana - TBD DEC-06]
    PAY -->|Webhook bertanda tangan| SYS
    SYS -->|Redirect keluar| ORD[Orderonline.id]
    SYS -->|Kirim email| MAIL[Email Service]
    S -.->|Manual, di luar sistem| SOC[Instagram & WhatsApp]
```

### 4.2 Component Diagram

```mermaid
flowchart TB
    subgraph Edge
        CDN[CDN + WAF + DDoS Protection]
    end
    subgraph App[Application Tier]
        WEB1[Next.js App Instance 1<br/>UI + REST /api/v1]
        WEB2[Next.js App Instance N]
        WRK[Worker Node.js<br/>scoring, ranking, PDF, email, import/export,<br/>auto-submit, payment expiry]
        SCH[Scheduler<br/>job berulang]
    end
    subgraph Data[Data Tier]
        PGB[Connection Pooler]
        PG[(PostgreSQL Primary)]
        RD[(Redis<br/>cache, rate limit, queue, locks)]
        OS[(Object Storage)]
    end
    CDN --> LB[Load Balancer]
    LB --> WEB1 & WEB2
    WEB1 & WEB2 --> PGB --> PG
    WEB1 & WEB2 --> RD
    WEB1 & WEB2 -->|signed URL| OS
    WRK --> PGB
    WRK --> RD
    WRK --> OS
    SCH --> RD
    CDN -->|aset statis, gambar soal, foto produk| OS
```

### 4.3 Struktur Modul Domain (Modular Monolith)

Satu repository, satu aplikasi web (Next.js) dan satu entry point worker yang berbagi paket domain yang sama.

| Lapisan | Isi | Aturan |
|---|---|---|
| `app/` (presentasi) | Halaman publik, area peserta, area admin, route handler `/api/v1` | Hanya memanggil service modul; tanpa query database langsung |
| `modules/<domain>/` | Service, repository, validator, policy (izin), event domain per modul M-01..M-16 | Modul lain hanya boleh memanggil **API publik modul** (service yang diekspor), bukan repository/tabel milik modul lain |
| `shared/` | Auth context, audit logger, error, utilitas waktu (UTC/WIB), adapter (payment, email, storage) | Tidak bergantung pada modul domain |
| `worker/` | Prosesor job per antrean | Memanggil service modul yang sama dengan web |

Kepemilikan tabel per modul:

| Modul | Tabel milik |
|---|---|
| M-02 Authentication | users, user_sessions, auth_tokens |
| M-03 Participant | participant_profiles |
| M-04 Master Data | education_levels, subjects |
| M-05 Competition | competitions, competition_subjects |
| M-06 Registration | free_requirements, registrations, registration_subjects, registration_requirement_submissions |
| M-07 Payment | payments, payment_webhooks |
| M-08 Question Bank | questions, question_options, competition_subject_questions |
| M-09 Examination | exam_sessions, exam_answers, exam_events |
| M-10 Scoring | scoring_rules, exam_results |
| M-11 Ranking | ranking_runs, ranking_results |
| M-12 Certificate | certificate_templates, certificates |
| M-13 Notification | announcements, notifications |
| M-14 Merchandise | merchandise_products |
| M-15 Loyalty | loyalty_transactions |
| M-16 Administration | audit_logs, settings |
| M-01 Public Website | (tidak memiliki tabel; membaca via M-04, M-05, M-13, M-12) |

### 4.4 Module Dependency Matrix

Baca: baris **bergantung pada** kolom. `X` = dependensi langsung (memanggil service publik). `E` = hanya melalui event domain/antrean (asinkron).

| Modul ↓ / bergantung pada → | M-01 | M-02 | M-03 | M-04 | M-05 | M-06 | M-07 | M-08 | M-09 | M-10 | M-11 | M-12 | M-13 | M-14 | M-15 | M-16 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| M-01 Public Website | — | | | X | X | | | | | | | X | X | | | |
| M-02 Authentication | | — | | | | | | | | | | | E | | | X |
| M-03 Participant | | X | — | X | | X | | | X | | | X | X | | X | |
| M-04 Master Data | | X | | — | | | | | | | | | | | | X |
| M-05 Competition | | X | | X | — | | | | | | | | | | | X |
| M-06 Registration | | X | X | X | X | — | X | | | | | | E | | | X |
| M-07 Payment | | X | | | X | E | — | | | | | | E | | | X |
| M-08 Question Bank | | X | | X | X | | | — | | | | | | | | X |
| M-09 Examination | | X | | | X | X | | X | — | E | | | | | | X |
| M-10 Scoring | | X | | | X | | | X | X | — | | | | | | X |
| M-11 Ranking | | X | | | X | | | | | X | — | E | E | | | X |
| M-12 Certificate | | X | X | | X | X | | | | | X | — | E | | | X |
| M-13 Notification | | X | | | X | | | | | | | | — | | | X |
| M-14 Merchandise | | X | | | | | | | | | | | | — | | X |
| M-15 Loyalty | | X | | | | | | | | | | | | | — | X |
| M-16 Administration | | X | | | | | | | | | | | | | | — |

Catatan:
- M-06 → M-07: pendaftaran VIP membuat tagihan; M-07 mengirim event `payment.paid` (E) yang mengubah status pendaftaran di M-06.
- M-09 → M-10: submit sesi mengirim event `exam.submitted` ke antrean scoring.
- M-11 → M-12: publikasi ranking memicu event `ranking.published` yang memungkinkan generate piagam juara.
- M-15 bergantung pada mekanisme yang belum ditentukan (DEC-15). Jika sumber poin berasal dari modul lain (mis. M-06 atau M-09), dependensi ditambahkan sebagai event (E).
- Seluruh modul menulis audit log melalui M-16 (shared audit logger).

---

## 5. Komponen Runtime

### 5.1 Web/API (Next.js)

| Aspek | Rancangan |
|---|---|
| Mode deploy | Proses Node.js persisten (container/VM), minimal 2 instance di belakang load balancer pada hari ujian |
| Statelessness | Tidak ada state di memori instance; sesi di PostgreSQL (`user_sessions`) dengan cache Redis |
| Rendering | Halaman publik: SSG/ISR + cache CDN. Area peserta & admin: dinamis, tidak di-cache CDN |
| Exam room | Halaman klien ringan; seluruh soal dimuat sekali (API-EXAM-05), navigasi antar-soal tanpa request ke server |
| Timeouts | Request API dibatasi (mis. 10 detik); operasi > 2 detik dipindah ke worker |

### 5.2 Worker & Queue

| Antrean | Pemicu | Prosesor | Prioritas |
|---|---|---|---|
| `exam-autosubmit` | Scheduler memindai sesi melewati `deadline_at` + grace (DEC-33) | Tandai submit AUTO, kirim ke scoring | Tinggi |
| `scoring` | Event `exam.submitted` | Hitung `exam_results` | Tinggi |
| `ranking` | Aksi panitia API-RNK-01 | Buat `ranking_runs` + `ranking_results` | Sedang |
| `payment-expiry` | Scheduler | Ubah PENDING kedaluwarsa → EXPIRED | Sedang |
| `payment-reconcile` | Webhook diterima / scheduler | Inquiry status ke provider (jika didukung) | Tinggi |
| `certificate` | API-CERT-05 | Render PDF, unggah ke storage | Rendah (tidak dijalankan saat ujian berlangsung) |
| `email` | Event domain | Kirim email via adapter | Sedang |
| `import-export` | API-QST-04, API-ADM-07, API-RNK-04 | Impor soal, ekspor laporan | Rendah |
| `cache-warmup` | Kunci paket soal (API-QST-07) / H-1 ujian | Muat paket soal ke Redis | Tinggi |

Opsi teknologi antrean: BullMQ (Redis). Alternatif: pg-boss (PostgreSQL). Status: RECOMMENDED (opsi).

### 5.3 PostgreSQL & Connection Pooling

| Aspek | Rancangan |
|---|---|
| Topologi | Primary managed + standby (HA) untuk lingkungan produksi; read replica opsional |
| Pooler | PgBouncer (mode transaction) atau pooler bawaan layanan managed |
| Anggaran koneksi | Ditetapkan per instance (mis. pool aplikasi kecil per instance, total di bawah batas `max_connections` dikurangi cadangan admin). Angka final ditentukan saat load test |
| Isolasi | Default READ COMMITTED; operasi submit dan publikasi ranking memakai transaksi eksplisit dengan row lock |
| Zona waktu | Semua kolom waktu `timestamptz`, disimpan UTC (WV-33) |

### 5.4 Redis

| Keyspace | Isi | TTL | Catatan |
|---|---|---|---|
| Cache paket soal | Paket 30 soal per `competition_subject` tanpa kunci jawaban | Sampai window ujian berakhir | Dibangun ulang dari PostgreSQL bila hilang |
| Cache master data | Jenjang, mapel, event terbit | Menit | Invalidasi saat admin mengubah |
| Rate limit | Penghitung per IP/akun/endpoint | Detik–menit | Login, register, forgot password, autosave |
| Sesi | Cache lookup `user_sessions` | Mengikuti sesi | Sumber kebenaran tetap PostgreSQL |
| Kunci sesi ujian | Lock aktif per `exam_session` (single active session, DEC-24) | Pendek, diperbarui heartbeat | Opsional sesuai keputusan |
| Leaderboard loyalty | Sorted set saldo poin | Dibangun ulang dari ledger | Sumber kebenaran tetap `loyalty_transactions` |
| Antrean job | Data BullMQ | — | Wajib `noeviction` atau instance terpisah |

### 5.5 Object Storage & CDN

| Objek | Akses | Distribusi |
|---|---|---|
| Aset branding, foto merchandise, buku panduan | Publik | Via CDN, cache panjang |
| Gambar soal | Terbatas | Signed URL berumur pendek atau path tak tertebak yang hanya diberikan setelah sesi dimulai |
| Bukti syarat Gratis | Privat | Signed URL untuk pemilik dan staf |
| Sertifikat PDF | Privat | Signed URL untuk pemilik; halaman verifikasi publik menampilkan metadata, bukan file mentah |
| File ekspor | Privat | Signed URL untuk staf, kedaluwarsa singkat |

---

## 6. Sequence Diagram Alur Kritis

### 6.1 Start Ujian (API-EXAM-03, API-EXAM-05)

```mermaid
sequenceDiagram
    autonumber
    participant B as Browser Peserta
    participant A as API (Next.js)
    participant R as Redis
    participant D as PostgreSQL
    B->>A: POST /exam-sessions {registration_subject_id}
    A->>D: Validasi kepemilikan, status pendaftaran ACTIVE, window ujian
    alt Sesi sudah ada
        D-->>A: exam_session existing
        A-->>B: 200 {session, deadline_at, server_now} (idempotent)
    else Sesi belum ada & dalam window
        A->>D: INSERT exam_sessions (started_at = now(), deadline_at = min(started_at + durasi, window_end))
        Note over A,D: Unique(registration_subject_id) mencegah sesi ganda saat klik berulang
        A-->>B: 201 {session, deadline_at, server_now}
    else Di luar window / tidak berhak
        A-->>B: 403/409 dengan kode error
    end
    B->>A: GET /exam-sessions/{id}/questions
    A->>R: Ambil paket soal (tanpa kunci)
    alt Cache miss
        A->>D: Muat paket dari competition_subject_questions + questions + question_options
        A->>R: Simpan paket
    end
    A-->>B: 30 soal + opsi (tanpa is_correct) + jawaban tersimpan
```

### 6.2 Autosave & Sinkronisasi Offline (API-ANS-01, API-ANS-02)

```mermaid
sequenceDiagram
    autonumber
    participant B as Browser Peserta
    participant Q as Antrean Lokal (IndexedDB)
    participant A as API
    participant D as PostgreSQL
    B->>Q: Simpan jawaban {no, option, client_seq++}
    B->>A: PUT /exam-sessions/{id}/answers/{no} {option, client_seq}
    alt Online & sebelum deadline + grace
        A->>D: UPSERT exam_answers WHERE client_seq baru > client_seq lama
        D-->>A: OK (atau diabaikan bila seq lama)
        A-->>B: 200 {saved_seq, server_now}
        B->>Q: Hapus entri ≤ saved_seq
    else Jaringan putus / timeout
        B->>B: Tampilkan indikator "Belum tersimpan"
        loop Retry dengan backoff
            B->>A: POST /exam-sessions/{id}/answers/batch {entri antrean}
        end
        A->>D: UPSERT per entri (seq tertinggi menang)
        A-->>B: 200 {per_question_saved_seq}
    else Setelah deadline + grace
        A-->>B: 409 SESSION_CLOSED
        B->>B: Tampilkan "Waktu habis, jawaban yang diterima server sebelum batas waktu yang dinilai"
    end
```

### 6.3 Auto-Submit

```mermaid
sequenceDiagram
    autonumber
    participant S as Scheduler
    participant W as Worker
    participant D as PostgreSQL
    participant Q as Queue
    S->>W: Tiap N detik: pindai sesi IN_PROGRESS dengan deadline_at + grace < now()
    W->>D: UPDATE exam_sessions SET status=SUBMITTED, submit_type=AUTO, submitted_at=deadline_at WHERE status=IN_PROGRESS (row lock)
    Note over W,D: submitted_at untuk auto-submit = deadline_at agar durasi tie-breaker tidak dipengaruhi jeda scheduler
    W->>Q: Enqueue scoring(session_id)
    Q->>W: Proses scoring
    W->>D: INSERT exam_results (idempotent per session + scoring_version)
```

> Catatan: Nilai `submitted_at` untuk auto-submit (deadline atau waktu proses) memengaruhi tie-breaker dan perlu disahkan bersama DEC-13.

### 6.4 Webhook Pembayaran (API-PAY-03)

```mermaid
sequenceDiagram
    autonumber
    participant P as Provider QRIS (TBD DEC-06)
    participant A as API
    participant D as PostgreSQL
    participant Q as Queue
    P->>A: POST /payments/webhooks/{provider}
    A->>D: INSERT payment_webhooks (payload mentah, header, received_at)
    A->>A: Verifikasi signature/IP sesuai spesifikasi provider
    alt Signature tidak valid
        A->>D: Tandai webhook INVALID
        A-->>P: 401
    else Valid
        A->>D: Cek idempotency (provider_event_id sudah diproses?)
        alt Sudah diproses
            A-->>P: 200 (no-op)
        else Baru
            A->>Q: Enqueue payment-reconcile
            A-->>P: 200
            Q->>A: Worker: inquiry status ke provider (jika API tersedia)
            A->>D: Transaksi: payments PENDING→PAID (cek nominal & referensi), registrations → PAID/ACTIVE
            A->>Q: Event payment.paid → notifikasi email/in-app
        end
    end
```

Jika provider tidak menyediakan webhook (QRIS statis), alur digantikan verifikasi manual API-PAY-05 oleh staf dengan bukti mutasi, dicatat di audit log.

### 6.5 Publikasi Ranking (API-RNK-01, API-RNK-03)

```mermaid
sequenceDiagram
    autonumber
    participant St as Panitia
    participant A as API
    participant W as Worker
    participant D as PostgreSQL
    St->>A: POST /admin/competition-subjects/{id}/ranking-runs
    A->>D: Validasi: window ujian selesai, tidak ada sesi IN_PROGRESS, scoring lengkap
    A->>W: Enqueue ranking
    W->>D: INSERT ranking_runs (DRAFT, versi n, parameter tie-breaker)
    W->>D: INSERT ranking_results via query window function (ORDER BY total_points DESC, duration_ms ASC, tie-breaker 2 TBD)
    St->>A: GET /admin/ranking-runs/{id} (review, ekspor)
    St->>A: POST /admin/ranking-runs/{id}/publish (H+1, WV-25)
    A->>D: Transaksi: run lama → SUPERSEDED, run ini → PUBLISHED, audit log
    A->>W: Event ranking.published → notifikasi, kesiapan piagam juara
```

---

## 7. Analisis Kapasitas Awal (3.000 Concurrent)

> **Seluruh angka di bagian ini adalah estimasi perencanaan**, bukan hasil pengukuran. Kapasitas baru dapat dinyatakan memadai setelah skenario k6 (100 → 3.000 VU, uji headroom 4.500 VU) lulus kriteria di Test Plan. Mode jadwal ujian (serentak vs jendela fleksibel, DEC-11) sangat memengaruhi puncak beban.

### 7.1 Asumsi

| Kode | Asumsi | Nilai |
|---|---|---|
| CA-01 | Peserta aktif bersamaan dalam satu window ujian | 3.000 |
| CA-02 | Durasi mapel | 120 menit (WV-17) |
| CA-03 | Jumlah soal | 30 (WV-16) |
| CA-04 | Rata-rata perubahan jawaban per soal | 1,5 kali → 45 penyimpanan per sesi |
| CA-05 | Interval heartbeat | 30 detik (configurable) |
| CA-06 | Mode terburuk | Ujian serentak: seluruh peserta mulai dalam 2 menit pertama dan selesai pada deadline yang sama |
| CA-07 | Login | Sebagian besar dalam 15 menit sebelum mulai; sesi berlaku panjang |
| CA-08 | Log aktivitas | Dikirim batch, maks. 1 request per peserta per menit |

### 7.2 Estimasi Beban per Operasi

| Operasi | API | Perhitungan | Rata-rata RPS | Puncak RPS (estimasi) | Catatan beban |
|---|---|---|---:|---:|---|
| Login | API-AUTH-04 | 3.000 dalam ±15 menit; puncak 3× rata-rata | ~3 | 30–50 | Beban CPU hashing password (Argon2id/bcrypt) — puluhan ms CPU per login; jumlah core harus dihitung |
| Dashboard / My Competition | API-PART-04, API-EXAM-01 | 3.000 × beberapa kali refresh | ~10 | 50–100 | Baca, dapat di-cache singkat |
| Start ujian | API-EXAM-03 | 3.000 dalam 2 menit, terkonsentrasi 30 detik pertama | ~25 | 100 | Satu INSERT per peserta |
| Ambil paket soal | API-EXAM-05 | 1 per peserta saat mulai + recovery | ~25 | 100 | Dari Redis; payload terbesar (perlu kompresi) |
| Autosave jawaban | API-ANS-01 | 3.000 × 45 / 7.200 detik | ~19 | 100–150; lonjakan menjelang deadline 300–500 | UPSERT kecil; terbanyak dari sisi tulis |
| Heartbeat | API-EXAM-08 | 3.000 / 30 detik | ~100 | 100–150 | Sangat ringan; dapat dilayani tanpa query DB berat |
| Log aktivitas | API-EXAM-07 | ≤ 3.000 / 60 detik | ≤ 50 | 50 | Insert batch |
| Submit manual | API-EXAM-06 | Tersebar pada 30 menit terakhir | ~2 | 20–50 | Transaksi + enqueue |
| Auto-submit | Worker | Hingga 3.000 sesi pada satu titik deadline | — | Antrean | Tidak membebani API; diproses bertahap |
| Scoring | Worker | 3.000 × 30 jawaban | — | Antrean | Selesai dalam hitungan menit (estimasi, perlu diuji) |

**Estimasi total puncak API:** ±500–800 RPS dalam jangka pendek (menjelang deadline pada mode serentak), dengan tulis PostgreSQL ±300–500 per detik. Rentang ini realistis untuk modular monolith dengan beberapa instance aplikasi dan satu primary PostgreSQL yang di-tuning. Dugaan ini **wajib dibuktikan** melalui load test.

### 7.3 Implikasi Desain

| No | Implikasi | Tindakan |
|---|---|---|
| CI-01 | Login spike berbiaya CPU | Anjurkan peserta login lebih awal; sesi panjang; rate limit; cukup core CPU pada hari ujian |
| CI-02 | Paket soal adalah payload terbesar | Cache Redis + kompresi gzip/brotli; gambar via CDN |
| CI-03 | Lonjakan autosave menjelang deadline | Debounce di klien (mis. 1–2 detik per soal), grace period (DEC-33), idempotensi |
| CI-04 | Auto-submit massal | Diproses worker secara batch, bukan request peserta |
| CI-05 | Koneksi database | Pooler wajib; batasi pool per instance |
| CI-06 | Mode fleksibel (DEC-11) | Puncak lebih rendah dan tersebar; mode serentak harus menjadi skenario uji utama |
| CI-07 | 5 mapel per peserta | Bila beberapa mapel dijadwalkan bersamaan untuk jenjang berbeda, beban total = jumlah peserta seluruh mapel aktif; jadwal harus disimulasikan |

---

## 8. Keterlacakan

| Elemen Arsitektur | BR / F terkait |
|---|---|
| Exam engine (timer server, autosave, recovery, auto-submit) | BR-013, BR-031, F-019–F-023 |
| Log aktivitas | BR-014, F-024 |
| Scoring & ranking asinkron berversi | BR-015, BR-016, BR-017, F-029–F-032, F-051 |
| Payment adapter + webhook | BR-009, F-015–F-017 |
| Worker sertifikat + storage | BR-018–BR-020, F-034–F-036 |
| CDN/WAF, multi-instance, pooler | BR-028, BR-029 |
| Audit logger bersama | BR-027, F-047 |

---

## 9. Keputusan Terbuka yang Memengaruhi Arsitektur

| DEC | Topik | Dampak Arsitektur |
|---|---|---|
| DEC-06 | Mekanisme QRIS by Dana | Ada/tidaknya webhook & inquiry; beban verifikasi manual |
| DEC-08 | Makna angka 3.000 | Ukuran infrastruktur hari ujian |
| DEC-11 | Mode jadwal ujian | Profil puncak beban |
| DEC-13 | Titik mulai tie-breaker | Kolom waktu yang dipakai ranking; `submitted_at` auto-submit |
| DEC-15 | Mekanisme loyalty | Sumber event poin; kebutuhan real-time |
| DEC-24 | Single active session | Penggunaan lock Redis per sesi ujian |
| DEC-33 | Grace period | Batas penerimaan jawaban setelah deadline |
