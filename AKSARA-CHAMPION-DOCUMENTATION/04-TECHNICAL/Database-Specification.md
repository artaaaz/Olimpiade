# AKSARA CHAMPION — DATABASE SPECIFICATION

| Atribut | Keterangan |
|---|---|
| Proyek | Aksara Champion — Online Olympiad & Competition Management Platform |
| Dokumen | Database Specification (PostgreSQL) |
| Versi | 1.0-draft |
| Tanggal | 9 Desember 2026 |
| Penyusun | Tim Analis Proyek |
| Status | Draft |
| Acuan | [Requirement-Baseline.md](../00-AUDIT/Requirement-Baseline.md) §8 (32 tabel terpilih, 10 kandidat ditolak/ditunda) |

> Dokumen ini adalah spesifikasi, bukan DDL. Tipe data, constraint, dan index ditulis dalam tabel agar dapat direview oleh non-developer. Seluruh rancangan berstatus **RECOMMENDED** kecuali disebut lain. Nilai bisnis yang masih PROVISIONAL/TBD disimpan sebagai **data konfigurasi**, bukan konstanta skema.

---

## 1. Database Overview

| Aspek | Rancangan |
|---|---|
| DBMS | PostgreSQL 16 atau lebih baru (managed service) |
| Encoding / collation | UTF-8; collation default; pencarian email case-insensitive via `citext` atau index `lower(email)` |
| Zona waktu | Seluruh kolom waktu bertipe `timestamptz`, disimpan UTC; tampilan WIB dengan label zona (WV-33) |
| Skema | Satu skema `public` (atau satu skema aplikasi). Pemisahan per modul dilakukan di level kode (kepemilikan tabel, lihat System-Architecture §4.3) |
| Jumlah tabel | 32 |
| Akses | Aplikasi memakai role database dengan hak minimum (DML pada tabel aplikasi; tanpa DDL). Migrasi memakai role terpisah |
| Pooling | Melalui connection pooler (PgBouncer mode transaction atau pooler managed) |
| Ekstensi | `citext` (opsional), `pgcrypto` (opsional untuk UUID bila versi < 18) |

### 1.1 Konvensi

| Konvensi | Aturan |
|---|---|
| Nama tabel & kolom | `snake_case`, bentuk jamak untuk tabel |
| Kolom standar | `created_at timestamptz NOT NULL DEFAULT now()`, `updated_at timestamptz NOT NULL DEFAULT now()` pada tabel yang dapat diubah |
| Kolom aktor | `created_by`, `updated_by` (FK `users.id`, nullable) pada tabel yang diubah staf |
| Enum | Disimpan sebagai `text` + CHECK constraint (lebih mudah dimigrasi daripada tipe ENUM PostgreSQL) |
| Uang | `bigint` dalam satuan Rupiah penuh (tanpa desimal). Contoh Rp30.000 = `30000` |
| Durasi | `integer` dalam menit untuk konfigurasi; `bigint` milidetik untuk durasi pengerjaan |
| JSON | `jsonb` hanya untuk payload log, parameter snapshot, dan konten fleksibel; bukan untuk data relasional |

### 1.2 Keputusan Primary Key

| Opsi | Kelebihan | Kekurangan |
|---|---|---|
| UUID v7 | Tidak dapat ditebak/dihitung (aman di URL), dapat dibuat di aplikasi sebelum insert, berurutan waktu sehingga index B-tree tetap lokal | 16 byte, sedikit lebih besar |
| BIGINT identity | Kecil dan cepat, ideal untuk tabel bervolume tinggi | Berurutan dan mudah ditebak bila diekspos di URL (risiko enumerasi) |

**Keputusan (RECOMMENDED): hybrid.**

| Jenis Tabel | PK | Tabel |
|---|---|---|
| Entitas yang diekspos via API/URL | `id uuid` (UUID v7; dibuat aplikasi atau fungsi `uuidv7()` PostgreSQL 18) | users, participant_profiles (PK = user_id), user_sessions, auth_tokens, education_levels, subjects, competitions, competition_subjects, free_requirements, registrations, registration_subjects, registration_requirement_submissions, payments, questions, question_options, competition_subject_questions, scoring_rules, exam_sessions, exam_results, ranking_runs, certificate_templates, certificates, announcements, notifications, merchandise_products |
| Tabel log/bervolume tinggi, tidak diekspos per id | `id bigint GENERATED ALWAYS AS IDENTITY` | exam_answers, exam_events, payment_webhooks, ranking_results, loyalty_transactions, audit_logs |
| Key-value | `key text` | settings |

Alasan: endpoint memakai id entitas (mis. `/exam-sessions/{id}`), sehingga id tidak boleh dapat ditebak. Tabel log diakses melalui FK induknya sehingga BIGINT lebih efisien.

---

## 2. Evaluasi Tabel Kandidat

Enam pertanyaan evaluasi dari brief:
- **Q1** Apakah tabel memang dibutuhkan?
- **Q2** Apakah dapat direpresentasikan dengan tabel yang sudah ada?
- **Q3** Apakah relasinya benar?
- **Q4** Apakah ada data redundan?
- **Q5** Apakah mendukung multi-jenjang dan multi-mapel?
- **Q6** Apakah mendukung 3.000 peserta bersamaan?

| Kandidat (Brief) | Keputusan | Q1 Dibutuhkan | Q2 Dapat diwakili tabel lain | Q3 Relasi | Q4 Redundansi | Q5 Multi-jenjang/mapel | Q6 3.000 concurrent |
|---|---|---|---|---|---|---|---|
| users | **Dibuat** | Ya, identitas semua aktor | Tidak | 1:1 profil, 1:N sesi/pendaftaran | Tidak | N/A | Lookup via index email & sesi |
| roles | **Ditolak** | Tidak; hanya 4 peran tetap | Ya, kolom `users.role` | — | Tabel peran akan duplikasi enum | N/A | — |
| permissions | **Ditolak** | Tidak; matriks izin statis di kode | Ya, matriks di kode (lihat Security Spec) | — | — | N/A | Lebih cepat tanpa join |
| user_profiles | **Diganti** `participant_profiles` | Ya, untuk peserta saja | Bisa di `users`, tetapi kolom profil kosong untuk staf | 1:1 dengan users | Tidak | Menyimpan jenjang default | Tidak di jalur panas ujian |
| education_levels | **Dibuat** | Ya, master jenjang (WV-03) | Tidak | 1:N subjects | Tidak | Inti multi-jenjang | Di-cache |
| schools | **Ditolak** | Tidak; tanpa verifikasi sekolah (WV-11) | Ya, kolom teks `school_name` | — | Master sekolah berisiko duplikasi nama | N/A | — |
| competitions | **Dibuat** (= Event) | Ya (FC-04 "Pilih Event") | Tidak | 1:N competition_subjects, registrations | Tidak | Satu event lintas jenjang | Di-cache |
| competition_categories | **Ditolak** | Tidak | Kategori = jenjang (`education_levels`) | — | Duplikat jenjang | Terwakili oleh jenjang | — |
| subjects | **Dibuat** (per jenjang) | Ya (WV-04) | Tidak | N:1 education_levels | Nama mapel berulang antar-jenjang (disengaja; tiap jenjang punya soal sendiri) | Satu baris per pasangan jenjang–mapel | Di-cache |
| competition_subjects | **Dibuat** | Ya, jadwal/durasi/jumlah soal per event-mapel | Tidak | N:1 competitions, N:1 subjects | Tidak | Ya | Dibaca saat start, di-cache |
| registrations | **Dibuat** | Ya | Tidak | N:1 users, competitions | Snapshot jenjang & sekolah disengaja (histori) | Ya | Tidak di jalur panas |
| registration_subjects | **Dibuat** | Ya, maks. 5 mapel (WV-10) | Tidak | N:1 registrations, competition_subjects | Tidak | Ya | Kunci akses ujian |
| payments | **Dibuat** | Ya (BR-009) | Tidak | N:1 registrations (retry tagihan) | Tidak | N/A | Tidak di jalur ujian |
| payment_webhooks | **Dibuat** | Ya, bukti & idempotensi | Tidak | N:1 payments (nullable) | Payload mentah disimpan untuk audit | N/A | — |
| invoices | **Digabung** ke `payments` | Tidak sebagai tabel | Ya, kolom `invoice_number` | 1:1 → digabung | Tabel terpisah menduplikasi data | N/A | — |
| question_banks | **Ditolak** | Tidak | Ya, soal dikelompokkan per `subjects` | — | — | Ya via subjects | — |
| questions | **Dibuat** | Ya | Tidak | N:1 subjects | Tidak | Ya | Disajikan dari cache |
| question_options | **Dibuat** | Ya, opsi pilihan ganda (DEC-14) | JSON di questions mungkin, tetapi FK jawaban memerlukan id opsi | N:1 questions | Tidak | Ya | Dari cache |
| (paket soal) competition_subject_questions | **Dibuat** (tambahan baseline) | Ya, nomor 1–30 tetap (WV-18) | Tidak | N:1 competition_subjects, N:1 questions | Tidak | Ya | Dari cache |
| (syarat Gratis) free_requirements, registration_requirement_submissions | **Dibuat** (tambahan baseline) | Ya (FC-04 "Lengkapi syarat") | Tidak | Per event; per pendaftaran | Tidak | N/A | — |
| exam_sessions | **Dibuat** | Ya | Tidak | 1:1 registration_subjects | Tidak | Ya | Jalur panas (start, heartbeat, submit) |
| exam_answers | **Dibuat** | Ya | Tidak | N:1 exam_sessions | Tidak | Ya | Jalur tulis terpanas, lihat §11 |
| exam_events | **Dibuat** | Ya (BR-014) | Tidak | N:1 exam_sessions | Tidak | N/A | Insert batch, lihat §11 |
| scoring_rules | **Dibuat** | Ya, bobot configurable (WV-18) | Bisa JSON di competitions, tetapi tabel memudahkan validasi | N:1 competitions | Tidak | Berlaku untuk semua mapel dalam event; override per mapel TBD | Dibaca worker |
| exam_results | **Dibuat** | Ya | Bisa kolom di exam_sessions, tetapi versi rescore (F-051) butuh baris terpisah | N:1 exam_sessions | Tidak | Ya | Ditulis worker |
| ranking_results | **Dibuat** + `ranking_runs` | Ya, snapshot auditabel | Tidak | ranking_runs 1:N ranking_results | Snapshot disengaja (audit) | Ya per event-mapel | Ditulis worker |
| qualifications | **Ditolak** | Tidak; 1 babak, tanpa kuota (WV-15) | — | — | — | — | — |
| certificates | **Dibuat** | Ya (BR-018, BR-019) | Tidak | N:1 users, templates | Tidak | Per mapel/per event (DEC-25) | Di luar hari ujian |
| certificate_templates | **Dibuat** | Ya | Tidak | N:1 competitions | Tidak | N/A | — |
| announcements | **Dibuat** | Ya (BR-025) | Tidak | N:1 competitions (nullable) | Tidak | Target jenjang opsional | Di-cache |
| notifications | **Dibuat** | Ya, in-app + log email | Tidak | N:1 users | Tidak | N/A | — |
| merchandise_products | **Dibuat** | Ya (BR-021) | Tidak | — | Tidak | N/A | — |
| merchandise_orders | **Ditunda** | Belum; data pesanan ada di Orderonline.id | — | — | Duplikasi data pihak ketiga | — | — |
| loyalty_points | **Ditolak** | Tidak | Saldo = SUM(ledger) + cache Redis | — | Saldo tersimpan berisiko tidak sinkron | — | — |
| loyalty_transactions | **Dibuat** | Ya, ledger anti-manipulasi | Tidak | N:1 users | Tidak | N/A | Bukan jalur ujian |
| audit_logs | **Dibuat** | Ya (BR-027) | Tidak | N:1 users (aktor) | Snapshot sebelum/sesudah disengaja | N/A | Insert-only |
| (sesi & token) user_sessions, auth_tokens | **Dibuat** (tambahan baseline) | Ya, sesi revocable & token reset | Tidak | N:1 users | Tidak | N/A | Lookup sesi di-cache Redis |
| (konfigurasi) settings | **Dibuat** (tambahan baseline) | Ya | Tidak | — | Tidak | N/A | Di-cache |
| vouchers | **Ditunda** | "soon" (DEC-19) | — | — | — | — | — |

---

## 3. Entity Relationship Diagram

```mermaid
erDiagram
    users ||--o| participant_profiles : "memiliki profil"
    users ||--o{ user_sessions : "memiliki sesi"
    users ||--o{ auth_tokens : "memiliki token"
    education_levels ||--o{ participant_profiles : "jenjang default"
    education_levels ||--o{ subjects : "memiliki mapel"
    competitions ||--o{ competition_subjects : "melombakan"
    subjects ||--o{ competition_subjects : "dipakai di"
    competitions ||--o{ free_requirements : "syarat gratis"
    competitions ||--o{ scoring_rules : "aturan skor"
    users ||--o{ registrations : "mendaftar"
    competitions ||--o{ registrations : "menerima"
    education_levels ||--o{ registrations : "jenjang pendaftaran"
    registrations ||--o{ registration_subjects : "memilih mapel"
    competition_subjects ||--o{ registration_subjects : "dipilih"
    registrations ||--o{ registration_requirement_submissions : "bukti syarat"
    free_requirements ||--o{ registration_requirement_submissions : "dipenuhi oleh"
    registrations ||--o{ payments : "dibayar via"
    payments ||--o{ payment_webhooks : "notifikasi"
    subjects ||--o{ questions : "memiliki soal"
    questions ||--|{ question_options : "memiliki opsi"
    competition_subjects ||--o{ competition_subject_questions : "paket soal"
    questions ||--o{ competition_subject_questions : "ditempatkan di"
    registration_subjects ||--o| exam_sessions : "dikerjakan sebagai"
    exam_sessions ||--o{ exam_answers : "berisi jawaban"
    questions ||--o{ exam_answers : "dijawab"
    question_options ||--o{ exam_answers : "dipilih"
    exam_sessions ||--o{ exam_events : "mencatat aktivitas"
    exam_sessions ||--o{ exam_results : "dinilai"
    competition_subjects ||--o{ ranking_runs : "diranking"
    ranking_runs ||--o{ ranking_results : "berisi"
    exam_sessions ||--o{ ranking_results : "diperingkat"
    competitions ||--o{ certificate_templates : "template"
    certificate_templates ||--o{ certificates : "dipakai"
    users ||--o{ certificates : "menerima"
    competition_subjects ||--o{ certificates : "untuk mapel"
    competitions ||--o{ announcements : "pengumuman"
    users ||--o{ notifications : "menerima"
    users ||--o{ loyalty_transactions : "poin"
    users ||--o{ audit_logs : "aktor"
    users ||--o{ merchandise_products : "dikelola oleh"

    users {
        uuid id PK
        citext email UK
        text role
        text status
    }
    participant_profiles {
        uuid user_id PK
        uuid education_level_id FK
    }
    user_sessions {
        uuid id PK
        uuid user_id FK
    }
    auth_tokens {
        uuid id PK
        uuid user_id FK
    }
    education_levels {
        uuid id PK
        text code UK
    }
    subjects {
        uuid id PK
        uuid education_level_id FK
    }
    competitions {
        uuid id PK
        text slug UK
    }
    competition_subjects {
        uuid id PK
        uuid competition_id FK
        uuid subject_id FK
    }
    free_requirements {
        uuid id PK
        uuid competition_id FK
    }
    registrations {
        uuid id PK
        uuid user_id FK
        uuid competition_id FK
        uuid education_level_id FK
    }
    registration_subjects {
        uuid id PK
        uuid registration_id FK
        uuid competition_subject_id FK
    }
    registration_requirement_submissions {
        uuid id PK
        uuid registration_id FK
        uuid free_requirement_id FK
    }
    payments {
        uuid id PK
        uuid registration_id FK
        text reference UK
    }
    payment_webhooks {
        bigint id PK
        uuid payment_id FK
    }
    questions {
        uuid id PK
        uuid subject_id FK
    }
    question_options {
        uuid id PK
        uuid question_id FK
    }
    competition_subject_questions {
        uuid id PK
        uuid competition_subject_id FK
        uuid question_id FK
    }
    scoring_rules {
        uuid id PK
        uuid competition_id FK
    }
    exam_sessions {
        uuid id PK
        uuid registration_subject_id FK
    }
    exam_answers {
        bigint id PK
        uuid exam_session_id FK
        uuid question_id FK
        uuid selected_option_id FK
    }
    exam_events {
        bigint id PK
        uuid exam_session_id FK
    }
    exam_results {
        uuid id PK
        uuid exam_session_id FK
    }
    ranking_runs {
        uuid id PK
        uuid competition_subject_id FK
    }
    ranking_results {
        bigint id PK
        uuid ranking_run_id FK
        uuid exam_session_id FK
    }
    certificate_templates {
        uuid id PK
        uuid competition_id FK
    }
    certificates {
        uuid id PK
        uuid user_id FK
        uuid certificate_template_id FK
        text certificate_number UK
    }
    announcements {
        uuid id PK
        uuid competition_id FK
    }
    notifications {
        uuid id PK
        uuid user_id FK
    }
    merchandise_products {
        uuid id PK
    }
    loyalty_transactions {
        bigint id PK
        uuid user_id FK
    }
    audit_logs {
        bigint id PK
        uuid actor_user_id FK
    }
    settings {
        text key PK
    }
```

---

## 4. Table Catalogue

| No | Tabel | Modul | Jenis | Estimasi volume per event* | Soft delete | Diaudit |
|---|---|---|---|---|---|---|
| 1 | users | M-02 | Master | Ribuan–puluhan ribu (kumulatif) | Status + anonimisasi | Ya |
| 2 | participant_profiles | M-03 | Master | = peserta | Ikut users | Ya (perubahan oleh staf) |
| 3 | user_sessions | M-02 | Operasional | Ribuan aktif | Hapus fisik setelah kedaluwarsa | Tidak |
| 4 | auth_tokens | M-02 | Operasional | Ribuan | Hapus fisik | Tidak |
| 5 | education_levels | M-04 | Master | 4 | `is_active` | Ya |
| 6 | subjects | M-04 | Master | ±33 | `is_active` | Ya |
| 7 | competitions | M-05 | Master | 1 per event | `archived` status | Ya |
| 8 | competition_subjects | M-05 | Konfigurasi | ≤ 33 per event | Tidak setelah ada pendaftaran | Ya |
| 9 | free_requirements | M-06 | Konfigurasi | Sedikit | `is_active` | Ya |
| 10 | registrations | M-06 | Transaksi | = pendaftar | Tidak (status CANCELLED) | Ya |
| 11 | registration_subjects | M-06 | Transaksi | ≤ 5 × pendaftar | Tidak setelah dikunci | Ya |
| 12 | registration_requirement_submissions | M-06 | Transaksi | Pendaftar Gratis × syarat | Tidak | Ya (review) |
| 13 | payments | M-07 | Finansial | Pendaftar VIP × percobaan | **Dilarang** | Ya |
| 14 | payment_webhooks | M-07 | Log | Beberapa per pembayaran | **Dilarang** (retensi) | Tidak (log itu sendiri) |
| 15 | questions | M-08 | Konten | 30 × mapel + cadangan | Status ARCHIVED | Ya |
| 16 | question_options | M-08 | Konten | 4–5 × soal (DEC-14) | Ikut soal | Ya |
| 17 | competition_subject_questions | M-08 | Konfigurasi | 30 × mapel event | Tidak setelah dikunci | Ya |
| 18 | scoring_rules | M-10 | Konfigurasi | 4 per event | Tidak setelah dikunci | Ya |
| 19 | exam_sessions | M-09 | Transaksi | ≤ registration_subjects | **Dilarang** | Ya (aksi admin) |
| 20 | exam_answers | M-09 | Transaksi | 30 × sesi | **Dilarang** | Tidak per baris (volume); perubahan admin diaudit |
| 21 | exam_events | M-09 | Log | Puluhan × sesi | Dihapus sesuai retensi | Tidak |
| 22 | exam_results | M-10 | Hasil | ≥ sesi (versi) | **Dilarang** | Ya |
| 23 | ranking_runs | M-11 | Hasil | Beberapa per mapel | **Dilarang** (SUPERSEDED) | Ya |
| 24 | ranking_results | M-11 | Hasil | Sesi × run | **Dilarang** | Melalui run |
| 25 | certificate_templates | M-12 | Konfigurasi | Sedikit | `is_active` | Ya |
| 26 | certificates | M-12 | Dokumen | Peserta × mapel/event | Status REVOKED | Ya |
| 27 | announcements | M-13 | Konten | Puluhan | `deleted_at` | Ya |
| 28 | notifications | M-13 | Operasional | Beberapa × peserta | Hapus sesuai retensi | Tidak |
| 29 | merchandise_products | M-14 | Konten | Puluhan | `deleted_at` | Ya |
| 30 | loyalty_transactions | M-15 | Ledger | TBD (DEC-15) | **Dilarang** (koreksi = transaksi baru) | Ya |
| 31 | audit_logs | M-16 | Log | Ribuan | **Dilarang** | — |
| 32 | settings | M-16 | Konfigurasi | Puluhan | Tidak | Ya |

\* Estimasi kasar, menunggu DEC-08 dan DEC-18.

---

## 5. Column Specification

Keterangan kolom: **Null** = Y (boleh null) / N (wajib). Kolom `created_at`/`updated_at` standar tidak diulang kecuali relevan. Nilai enum ditulis dalam huruf kapital dan diwujudkan sebagai CHECK constraint.

### 5.1 users (M-02)

| Kolom | Tipe | Null | Default | Keterangan |
|---|---|---|---|---|
| id | uuid | N | UUID v7 | PK |
| email | citext | N | — | Unik case-insensitive; dinormalisasi (trim, lowercase) |
| password_hash | text | N | — | Hash Argon2id/bcrypt; tidak pernah dikirim ke klien |
| role | text | N | 'PESERTA' | CHECK IN (PESERTA, PANITIA, EXAMINER, SUPER_ADMIN) |
| status | text | N | 'PENDING_VERIFICATION' | CHECK IN (PENDING_VERIFICATION, ACTIVE, SUSPENDED, DEACTIVATED) |
| email_verified_at | timestamptz | Y | — | Diisi saat verifikasi (F-005) |
| mfa_enabled | boolean | N | false | Wajib true untuk staf bila F-008 disetujui |
| mfa_secret_encrypted | text | Y | — | Secret TOTP terenkripsi di level aplikasi |
| last_login_at | timestamptz | Y | — | — |
| failed_login_count | integer | N | 0 | Untuk lockout bertahap |
| locked_until | timestamptz | Y | — | Lockout sementara |
| anonymized_at | timestamptz | Y | — | Penghapusan data pribadi atas permintaan (BR-030) |
| created_at, updated_at | timestamptz | N | now() | — |

### 5.2 participant_profiles (M-03)

| Kolom | Tipe | Null | Default | Keterangan |
|---|---|---|---|---|
| user_id | uuid | N | — | PK & FK → users.id |
| full_name | text | N | — | FC-02 butir 2; panjang 3–150 |
| address | text | N | — | FC-02 butir 3 (alamat lengkap); panjang ≤ 500 |
| whatsapp_number | text | N | — | FC-02 butir 4; format E.164 `+62…` setelah normalisasi |
| school_name | text | N | — | FC-02 butir 5; teks bebas, tanpa verifikasi (WV-11) |
| education_level_id | uuid | Y | — | FK → education_levels.id; jenjang default (DEC-16, RECOMMENDED) |
| grade | text | Y | — | Kelas/semester (DEC-16, RECOMMENDED) |
| birth_date | date | Y | — | Tidak diwajibkan (DEC-28: tanpa validasi usia); disiapkan bila persetujuan wali (DEC-27) memerlukan |
| guardian_name | text | Y | — | DEC-27 (RECOMMENDED) |
| guardian_consent_at | timestamptz | Y | — | DEC-27 |
| privacy_consent_at | timestamptz | N | — | Persetujuan kebijakan privasi & S&K saat registrasi (F-049) |
| privacy_policy_version | text | N | — | Versi dokumen yang disetujui |
| created_at, updated_at | timestamptz | N | now() | — |

### 5.3 user_sessions (M-02)

| Kolom | Tipe | Null | Default | Keterangan |
|---|---|---|---|---|
| id | uuid | N | UUID v7 | PK |
| user_id | uuid | N | — | FK → users.id |
| token_hash | text | N | — | Hash token sesi (cookie hanya membawa token mentah) |
| ip_address | inet | Y | — | — |
| user_agent | text | Y | — | — |
| mfa_verified_at | timestamptz | Y | — | Untuk sesi staf |
| last_seen_at | timestamptz | N | now() | Diperbarui terbatas (mis. tiap 5 menit) untuk menghindari tulis berlebih |
| expires_at | timestamptz | N | — | Masa berlaku absolut |
| revoked_at | timestamptz | Y | — | Logout/pencabutan |
| created_at | timestamptz | N | now() | — |

### 5.4 auth_tokens (M-02)

| Kolom | Tipe | Null | Default | Keterangan |
|---|---|---|---|---|
| id | uuid | N | UUID v7 | PK |
| user_id | uuid | N | — | FK → users.id |
| type | text | N | — | CHECK IN (EMAIL_VERIFICATION, PASSWORD_RESET) |
| token_hash | text | N | — | Hash token; token mentah hanya ada di email |
| expires_at | timestamptz | N | — | Mis. 24 jam verifikasi, 60 menit reset (PROVISIONAL) |
| used_at | timestamptz | Y | — | Sekali pakai |
| created_at | timestamptz | N | now() | — |

### 5.5 education_levels (M-04)

| Kolom | Tipe | Null | Default | Keterangan |
|---|---|---|---|---|
| id | uuid | N | UUID v7 | PK |
| code | text | N | — | Unik, mis. SD, SMP, SMA, PT |
| name | text | N | — | Mis. "SD/MI" (WV-03) |
| sort_order | integer | N | 0 | Urutan tampil |
| is_active | boolean | N | true | Nonaktif, bukan hapus |
| created_at, updated_at | timestamptz | N | now() | — |

### 5.6 subjects (M-04)

| Kolom | Tipe | Null | Default | Keterangan |
|---|---|---|---|---|
| id | uuid | N | UUID v7 | PK |
| education_level_id | uuid | N | — | FK → education_levels.id |
| code | text | N | — | Mis. MAT; unik per jenjang |
| name | text | N | — | Mis. "Matematika" (WV-04) |
| description | text | Y | — | Untuk halaman publik |
| sort_order | integer | N | 0 | — |
| is_active | boolean | N | true | — |
| created_at, updated_at | timestamptz | N | now() | — |

### 5.7 competitions (M-05)

| Kolom | Tipe | Null | Default | Keterangan |
|---|---|---|---|---|
| id | uuid | N | UUID v7 | PK |
| slug | text | N | — | Unik, untuk URL publik |
| name | text | N | — | Nama event |
| description | text | Y | — | — |
| status | text | N | 'DRAFT' | CHECK IN (DRAFT, PUBLISHED, REGISTRATION_CLOSED, ONGOING, COMPLETED, ARCHIVED) — pendaftaran terbuka = PUBLISHED dan now() dalam periode pendaftaran |
| registration_open_at | timestamptz | Y | — | — |
| registration_close_at | timestamptz | Y | — | CHECK > registration_open_at |
| event_start_at | timestamptz | Y | — | "Akhir bulan" (WV-24) — tanggal TBD (DEC-18) |
| event_end_at | timestamptz | Y | — | — |
| result_announce_at | timestamptz | Y | — | Default H+1 (WV-25) |
| vip_price | bigint | N | 30000 | Rupiah; WV-08 PROVISIONAL; CHECK ≥ 0 |
| max_subjects_free | integer | N | 5 | WV-10; CHECK 1–20 |
| max_subjects_vip | integer | N | 5 | WV-10; CHECK 1–20 |
| free_registration_mode | text | N | 'REVIEW' | CHECK IN (AUTO_APPROVE, REVIEW); DEC-09 |
| free_registration_enabled | boolean | N | true | — |
| vip_registration_enabled | boolean | N | true | — |
| guidebook_file_key | text | Y | — | Buku Panduan Event (FC-04), object storage |
| terms_text | text | Y | — | S&K termasuk "tanpa refund" (WV-14) |
| payment_expiry_minutes | integer | N | 60 | PROVISIONAL; CHECK > 0 |
| created_by, updated_by | uuid | Y | — | FK → users.id |
| created_at, updated_at | timestamptz | N | now() | — |

### 5.8 competition_subjects (M-05)

| Kolom | Tipe | Null | Default | Keterangan |
|---|---|---|---|---|
| id | uuid | N | UUID v7 | PK |
| competition_id | uuid | N | — | FK → competitions.id |
| subject_id | uuid | N | — | FK → subjects.id (menyiratkan jenjang) |
| window_start_at | timestamptz | N | — | Waktu paling awal sesi boleh dimulai |
| start_close_at | timestamptz | N | — | Batas akhir memulai sesi; = window_start_at + toleransi untuk mode serentak (DEC-11) |
| window_end_at | timestamptz | N | — | Batas keras; deadline sesi tidak melewati nilai ini |
| duration_minutes | integer | N | 120 | WV-17 (Penalaran 90); CHECK 1–600 |
| question_count | integer | N | 30 | WV-16; CHECK 1–200 |
| package_status | text | N | 'DRAFT' | CHECK IN (DRAFT, VALIDATED, LOCKED) |
| status | text | N | 'SCHEDULED' | CHECK IN (SCHEDULED, ONGOING, CLOSED, SCORED, RANKED, PUBLISHED) |
| locked_at | timestamptz | Y | — | Saat paket dikunci (API-QST-07) |
| created_at, updated_at | timestamptz | N | now() | — |

CHECK: `window_start_at ≤ start_close_at < window_end_at`.

### 5.9 free_requirements (M-06)

| Kolom | Tipe | Null | Default | Keterangan |
|---|---|---|---|---|
| id | uuid | N | UUID v7 | PK |
| competition_id | uuid | N | — | FK → competitions.id |
| title | text | N | — | Isi syarat TBD (DEC-09) |
| description | text | Y | — | Instruksi bagi peserta |
| input_type | text | N | — | CHECK IN (CHECKBOX, FILE_UPLOAD, URL, TEXT) |
| is_required | boolean | N | true | — |
| sort_order | integer | N | 0 | — |
| is_active | boolean | N | true | — |
| created_at, updated_at | timestamptz | N | now() | — |

### 5.10 registrations (M-06)

| Kolom | Tipe | Null | Default | Keterangan |
|---|---|---|---|---|
| id | uuid | N | UUID v7 | PK |
| user_id | uuid | N | — | FK → users.id |
| competition_id | uuid | N | — | FK → competitions.id |
| education_level_id | uuid | N | — | FK → education_levels.id; snapshot jenjang saat mendaftar (GAP-16) |
| registration_type | text | N | — | CHECK IN (FREE, VIP) |
| status | text | N | 'DRAFT' | CHECK IN (DRAFT, AWAITING_PAYMENT, PENDING_REVIEW, ACTIVE, REJECTED, CANCELLED) |
| school_name_snapshot | text | N | — | Salinan dari profil untuk sertifikat |
| full_name_snapshot | text | N | — | Salinan nama untuk sertifikat |
| price_amount | bigint | N | 0 | Harga terkunci saat submit (0 untuk FREE) |
| submitted_at | timestamptz | Y | — | — |
| activated_at | timestamptz | Y | — | Saat PAID (VIP) atau disetujui (FREE) |
| subjects_locked_at | timestamptz | Y | — | DEC-30 |
| reviewed_by | uuid | Y | — | FK → users.id (review Gratis) |
| review_note | text | Y | — | Alasan tolak |
| created_at, updated_at | timestamptz | N | now() | — |

### 5.11 registration_subjects (M-06)

| Kolom | Tipe | Null | Default | Keterangan |
|---|---|---|---|---|
| id | uuid | N | UUID v7 | PK |
| registration_id | uuid | N | — | FK → registrations.id |
| competition_subject_id | uuid | N | — | FK → competition_subjects.id |
| created_at | timestamptz | N | now() | — |

Validasi aplikasi: jumlah baris per pendaftaran ≤ batas sesuai tipe (`max_subjects_free`/`max_subjects_vip`); jenjang `subjects` harus sama dengan `registrations.education_level_id`; competition_subject harus milik competition yang sama.

### 5.12 registration_requirement_submissions (M-06)

| Kolom | Tipe | Null | Default | Keterangan |
|---|---|---|---|---|
| id | uuid | N | UUID v7 | PK |
| registration_id | uuid | N | — | FK → registrations.id |
| free_requirement_id | uuid | N | — | FK → free_requirements.id |
| value_text | text | Y | — | Untuk TEXT/URL/CHECKBOX |
| file_key | text | Y | — | Untuk FILE_UPLOAD (bucket privat) |
| status | text | N | 'SUBMITTED' | CHECK IN (SUBMITTED, APPROVED, REJECTED) |
| reviewed_by | uuid | Y | — | FK → users.id |
| reviewed_at | timestamptz | Y | — | — |
| review_note | text | Y | — | — |
| created_at, updated_at | timestamptz | N | now() | — |

### 5.13 payments (M-07)

| Kolom | Tipe | Null | Default | Keterangan |
|---|---|---|---|---|
| id | uuid | N | UUID v7 | PK |
| registration_id | uuid | N | — | FK → registrations.id |
| reference | text | N | — | Unik; referensi merchant yang dikirim ke provider |
| invoice_number | text | N | — | Unik; format TBD (mis. AC/INV/YYYYMM/urutan) |
| provider | text | N | — | Kode adapter, mis. DANA_QRIS (DEC-06) |
| provider_transaction_id | text | Y | — | Unik per provider bila ada |
| amount | bigint | N | — | Rupiah; CHECK > 0; harus = registrations.price_amount |
| fee_amount | bigint | Y | — | Biaya MDR bila diketahui (PAY-008 TBD) |
| status | text | N | 'PENDING' | CHECK IN (PENDING, PROCESSING, PAID, FAILED, EXPIRED, CANCELLED) |
| qr_payload | text | Y | — | String QRIS dinamis bila ada |
| expires_at | timestamptz | N | — | created_at + payment_expiry_minutes |
| paid_at | timestamptz | Y | — | Waktu bayar menurut provider/verifikasi |
| verification_method | text | Y | — | CHECK IN (WEBHOOK, INQUIRY, MANUAL) |
| verified_by | uuid | Y | — | FK → users.id (MANUAL) |
| manual_proof_file_key | text | Y | — | Bukti mutasi untuk verifikasi manual |
| failure_reason | text | Y | — | — |
| idempotency_key | text | N | — | Unik; dari header klien API-PAY-01 |
| created_at, updated_at | timestamptz | N | now() | — |

### 5.14 payment_webhooks (M-07)

| Kolom | Tipe | Null | Default | Keterangan |
|---|---|---|---|---|
| id | bigint identity | N | — | PK |
| provider | text | N | — | — |
| provider_event_id | text | Y | — | Unik per provider bila tersedia (idempotensi) |
| payment_id | uuid | Y | — | FK → payments.id; null bila referensi tidak dikenali |
| headers | jsonb | N | — | Header relevan (tanpa rahasia) |
| payload | jsonb | N | — | Payload mentah |
| signature_valid | boolean | N | — | Hasil verifikasi |
| processing_status | text | N | 'RECEIVED' | CHECK IN (RECEIVED, PROCESSED, IGNORED_DUPLICATE, INVALID, ERROR) |
| error_message | text | Y | — | — |
| received_at | timestamptz | N | now() | — |
| processed_at | timestamptz | Y | — | — |

### 5.15 questions (M-08)

| Kolom | Tipe | Null | Default | Keterangan |
|---|---|---|---|---|
| id | uuid | N | UUID v7 | PK |
| subject_id | uuid | N | — | FK → subjects.id (mapel-jenjang) |
| difficulty | text | N | — | CHECK IN (EASY, MEDIUM, HARD, VERY_HARD) |
| question_type | text | N | 'SINGLE_CHOICE' | CHECK IN (SINGLE_CHOICE); diperluas setelah DEC-14 |
| content | text | N | — | Teks soal (format kaya/markdown + notasi matematika; DEC-14) |
| media_file_keys | jsonb | Y | — | Daftar gambar soal |
| explanation | text | Y | — | Pembahasan (DEC-26) |
| status | text | N | 'DRAFT' | CHECK IN (DRAFT, REVIEW, APPROVED, ARCHIVED) |
| version | integer | N | 1 | Naik bila soal yang sudah dipakai diubah (salinan baru) |
| parent_question_id | uuid | Y | — | FK → questions.id (versi sebelumnya) |
| is_annulled | boolean | N | false | Anulir soal (F-051, DEC-23) |
| annulled_reason | text | Y | — | Wajib bila is_annulled |
| created_by, updated_by | uuid | Y | — | FK → users.id |
| created_at, updated_at | timestamptz | N | now() | — |

### 5.16 question_options (M-08)

| Kolom | Tipe | Null | Default | Keterangan |
|---|---|---|---|---|
| id | uuid | N | UUID v7 | PK |
| question_id | uuid | N | — | FK → questions.id |
| label | text | N | — | A, B, C, D, (E) — jumlah opsi DEC-14 |
| content | text | N | — | Isi opsi |
| media_file_key | text | Y | — | — |
| is_correct | boolean | N | false | **Rahasia**; tidak pernah dikirim ke peserta (SEC-EXAM) |
| sort_order | integer | N | 0 | Urutan dasar; pengacakan opsi per peserta TBD |

Aturan: tepat satu opsi `is_correct = true` per soal SINGLE_CHOICE (unique partial index, §7).

### 5.17 competition_subject_questions (M-08)

| Kolom | Tipe | Null | Default | Keterangan |
|---|---|---|---|---|
| id | uuid | N | UUID v7 | PK |
| competition_subject_id | uuid | N | — | FK → competition_subjects.id |
| question_number | integer | N | — | 1..question_count |
| question_id | uuid | N | — | FK → questions.id; soal harus APPROVED dan subject sama |
| difficulty_snapshot | text | N | — | Salinan tingkat kesulitan saat paket dikunci |
| points_snapshot | integer | N | — | Salinan poin dari scoring_rules saat dikunci |
| created_at | timestamptz | N | now() | — |

### 5.18 scoring_rules (M-10)

| Kolom | Tipe | Null | Default | Keterangan |
|---|---|---|---|---|
| id | uuid | N | UUID v7 | PK |
| competition_id | uuid | N | — | FK → competitions.id |
| difficulty | text | N | — | CHECK IN (EASY, MEDIUM, HARD, VERY_HARD) |
| number_from | integer | N | — | Mis. 1 (WV-18) |
| number_to | integer | N | — | Mis. 8; CHECK ≥ number_from |
| question_count | integer | N | — | = number_to − number_from + 1 (CHECK) |
| points | integer | N | — | 2/3/4/5 (WV-18); CHECK 0–100 |
| wrong_points | integer | N | 0 | WV-20; CHECK = 0 pada rilis awal (tanpa nilai negatif) |
| locked_at | timestamptz | Y | — | Dikunci bersama paket soal |
| created_at, updated_at | timestamptz | N | now() | — |

Validasi aplikasi (F-028): rentang nomor tidak tumpang tindih, menutupi 1..question_count tanpa celah, total soal = question_count, nilai maksimum = Σ(question_count × points) ditampilkan ke admin (nilai kerja 102, DEC-04).

### 5.19 exam_sessions (M-09)

| Kolom | Tipe | Null | Default | Keterangan |
|---|---|---|---|---|
| id | uuid | N | UUID v7 | PK |
| registration_subject_id | uuid | N | — | FK → registration_subjects.id; unik (satu sesi per mapel per peserta) |
| competition_subject_id | uuid | N | — | FK → competition_subjects.id (denormalisasi untuk index jalur panas) |
| user_id | uuid | N | — | FK → users.id (denormalisasi untuk otorisasi cepat) |
| status | text | N | 'IN_PROGRESS' | CHECK IN (IN_PROGRESS, SUBMITTED, SCORED, VOID) |
| started_at | timestamptz | N | now() | Waktu server (WV-22) |
| deadline_at | timestamptz | N | — | min(started_at + durasi, window_end_at) + perpanjangan |
| extended_minutes | integer | N | 0 | API-ADM-08 (DEC-34) |
| submitted_at | timestamptz | Y | — | Waktu server; AUTO = deadline_at (DEC-13) |
| submit_type | text | Y | — | CHECK IN (MANUAL, AUTO, ADMIN) |
| active_client_id | text | Y | — | Identitas perangkat/tab aktif (DEC-24) |
| last_heartbeat_at | timestamptz | Y | — | Diperbarui terbatas (mis. tiap 60 detik) atau di Redis saja |
| violation_count | integer | N | 0 | Ringkasan dari exam_events (BR-014) |
| client_meta | jsonb | Y | — | User agent, ukuran layar saat mulai |
| row_version | integer | N | 1 | Optimistic locking |
| created_at, updated_at | timestamptz | N | now() | — |

CHECK: `deadline_at > started_at`; `submitted_at IS NULL OR submitted_at ≥ started_at`; status SUBMITTED/SCORED ⇒ submitted_at NOT NULL.

### 5.20 exam_answers (M-09)

| Kolom | Tipe | Null | Default | Keterangan |
|---|---|---|---|---|
| id | bigint identity | N | — | PK |
| exam_session_id | uuid | N | — | FK → exam_sessions.id |
| question_number | integer | N | — | 1..question_count |
| question_id | uuid | N | — | FK → questions.id (dari paket; divalidasi server) |
| selected_option_id | uuid | Y | — | FK → question_options.id; null = dikosongkan |
| client_seq | bigint | N | — | Nomor urut dari klien; seq lebih kecil diabaikan |
| answered_at | timestamptz | N | now() | Waktu server saat diterima |
| is_flagged | boolean | N | false | Tanda "ragu-ragu" (opsional UI) |
| updated_count | integer | N | 0 | Jumlah perubahan (bahan analisis) |

Catatan: tabel ini tidak memiliki `is_correct`; kebenaran dihitung saat scoring dengan join ke `question_options`.

### 5.21 exam_events (M-09)

| Kolom | Tipe | Null | Default | Keterangan |
|---|---|---|---|---|
| id | bigint identity | N | — | PK |
| exam_session_id | uuid | N | — | FK → exam_sessions.id |
| event_type | text | N | — | CHECK IN (VISIBILITY_HIDDEN, VISIBILITY_VISIBLE, WINDOW_BLUR, WINDOW_FOCUS, FULLSCREEN_EXIT, RECONNECT, OFFLINE, RESUME, MULTI_TAB_DETECTED, COPY_ATTEMPT, PASTE_ATTEMPT) |
| client_occurred_at | timestamptz | Y | — | Waktu menurut klien (tidak dipercaya, hanya informatif) |
| server_received_at | timestamptz | N | now() | Waktu server |
| payload | jsonb | Y | — | Detail ringan (durasi tersembunyi, dsb.) |

### 5.22 exam_results (M-10)

| Kolom | Tipe | Null | Default | Keterangan |
|---|---|---|---|---|
| id | uuid | N | UUID v7 | PK |
| exam_session_id | uuid | N | — | FK → exam_sessions.id |
| scoring_version | integer | N | 1 | Naik saat rescore (F-051) |
| is_current | boolean | N | true | Hanya satu true per sesi |
| total_points | integer | N | — | CHECK ≥ 0 |
| max_points | integer | N | — | Snapshot nilai maksimum paket |
| correct_count | integer | N | — | — |
| wrong_count | integer | N | — | — |
| blank_count | integer | N | — | — |
| breakdown | jsonb | N | — | Benar & poin per tingkat kesulitan |
| duration_ms | bigint | N | — | submitted_at − started_at (WV-22, DEC-13) |
| scored_at | timestamptz | N | now() | — |
| scored_by_job | text | Y | — | Id job untuk penelusuran |

### 5.23 ranking_runs (M-11)

| Kolom | Tipe | Null | Default | Keterangan |
|---|---|---|---|---|
| id | uuid | N | UUID v7 | PK |
| competition_subject_id | uuid | N | — | FK → competition_subjects.id (lingkup per event-mapel; agregat TBD DEC-12) |
| version | integer | N | — | Naik per run |
| status | text | N | 'DRAFT' | CHECK IN (DRAFT, PUBLISHED, SUPERSEDED) |
| parameters | jsonb | N | — | Aturan urutan & tie-breaker yang dipakai, jumlah juara |
| participant_count | integer | N | — | — |
| computed_at | timestamptz | N | now() | — |
| computed_by | uuid | N | — | FK → users.id |
| published_at | timestamptz | Y | — | — |
| published_by | uuid | Y | — | FK → users.id |
| checksum | text | N | — | Hash isi hasil untuk deteksi perubahan |

### 5.24 ranking_results (M-11)

| Kolom | Tipe | Null | Default | Keterangan |
|---|---|---|---|---|
| id | bigint identity | N | — | PK |
| ranking_run_id | uuid | N | — | FK → ranking_runs.id |
| exam_session_id | uuid | N | — | FK → exam_sessions.id |
| user_id | uuid | N | — | FK → users.id (denormalisasi untuk tampilan) |
| exam_result_id | uuid | N | — | FK → exam_results.id (versi yang dipakai) |
| rank | integer | N | — | Peringkat; CHECK ≥ 1 |
| total_points | integer | N | — | Snapshot |
| duration_ms | bigint | N | — | Snapshot |
| is_tied | boolean | N | false | Masih sama setelah seluruh tie-breaker (DEC-13) |
| award_category | text | Y | — | Mis. JUARA_1, JUARA_2, JUARA_3 — kategori final TBD (DEC-12) |

### 5.25 certificate_templates (M-12)

| Kolom | Tipe | Null | Default | Keterangan |
|---|---|---|---|---|
| id | uuid | N | UUID v7 | PK |
| competition_id | uuid | N | — | FK → competitions.id |
| type | text | N | — | CHECK IN (PARTICIPATION, WINNER) |
| name | text | N | — | — |
| background_file_key | text | N | — | Desain dari branding client (WV-01, A2) |
| layout | jsonb | N | — | Posisi field (nama, sekolah, mapel, peringkat, nomor, QR) |
| is_active | boolean | N | true | — |
| created_at, updated_at | timestamptz | N | now() | — |

### 5.26 certificates (M-12)

| Kolom | Tipe | Null | Default | Keterangan |
|---|---|---|---|---|
| id | uuid | N | UUID v7 | PK |
| certificate_number | text | N | — | Unik; format TBD |
| verification_code | text | N | — | Unik, acak, tidak dapat ditebak (untuk QR, F-036) |
| user_id | uuid | N | — | FK → users.id |
| competition_id | uuid | N | — | FK → competitions.id |
| competition_subject_id | uuid | Y | — | FK; null bila sertifikat per event (DEC-25) |
| certificate_template_id | uuid | N | — | FK → certificate_templates.id |
| type | text | N | — | CHECK IN (PARTICIPATION, WINNER) |
| ranking_result_id | bigint | Y | — | FK → ranking_results.id (WINNER) |
| recipient_name | text | N | — | Snapshot nama |
| school_name | text | N | — | Snapshot |
| file_key | text | Y | — | PDF di storage privat |
| status | text | N | 'PENDING' | CHECK IN (PENDING, ISSUED, FAILED, REVOKED) |
| issued_at | timestamptz | Y | — | — |
| revoked_at | timestamptz | Y | — | — |
| revoked_reason | text | Y | — | — |
| download_count | integer | N | 0 | — |
| created_at, updated_at | timestamptz | N | now() | — |

### 5.27 announcements (M-13)

| Kolom | Tipe | Null | Default | Keterangan |
|---|---|---|---|---|
| id | uuid | N | UUID v7 | PK |
| competition_id | uuid | Y | — | FK; null = pengumuman umum |
| education_level_id | uuid | Y | — | FK; target jenjang opsional |
| title | text | N | — | — |
| body | text | N | — | Disanitasi (XSS) |
| audience | text | N | 'PUBLIC' | CHECK IN (PUBLIC, PARTICIPANTS, REGISTERED_IN_COMPETITION) |
| status | text | N | 'DRAFT' | CHECK IN (DRAFT, PUBLISHED, ARCHIVED) |
| published_at | timestamptz | Y | — | — |
| pinned | boolean | N | false | — |
| created_by | uuid | N | — | FK → users.id |
| deleted_at | timestamptz | Y | — | Soft delete |
| created_at, updated_at | timestamptz | N | now() | — |

### 5.28 notifications (M-13)

| Kolom | Tipe | Null | Default | Keterangan |
|---|---|---|---|---|
| id | uuid | N | UUID v7 | PK |
| user_id | uuid | N | — | FK → users.id |
| channel | text | N | — | CHECK IN (IN_APP, EMAIL) — WHATSAPP ditambah bila DEC-17 disetujui |
| template_code | text | N | — | Mis. PAYMENT_PAID, RESULT_PUBLISHED |
| title | text | N | — | — |
| body | text | N | — | — |
| link_url | text | Y | — | — |
| delivery_status | text | N | 'PENDING' | CHECK IN (PENDING, SENT, FAILED, READ) |
| provider_message_id | text | Y | — | — |
| sent_at | timestamptz | Y | — | — |
| read_at | timestamptz | Y | — | — |
| created_at | timestamptz | N | now() | — |

### 5.29 merchandise_products (M-14)

| Kolom | Tipe | Null | Default | Keterangan |
|---|---|---|---|---|
| id | uuid | N | UUID v7 | PK |
| name | text | N | — | — |
| slug | text | N | — | Unik |
| description | text | Y | — | — |
| display_price | bigint | N | — | Harga tampilan (Rupiah); harga final di Orderonline.id |
| image_file_keys | jsonb | N | '[]' | Foto produk |
| checkout_url | text | N | — | URL Orderonline.id; harus HTTPS & domain dalam allowlist |
| is_featured_upsell | boolean | N | false | Ditampilkan pada "Tawaran Upgrade Merchandise" (FC-09, DEC-20) |
| status | text | N | 'DRAFT' | CHECK IN (DRAFT, ACTIVE, INACTIVE) |
| click_count | bigint | N | 0 | Dari API-MERCH-03 (opsional dipindah ke analitik) |
| sort_order | integer | N | 0 | — |
| created_by, updated_by | uuid | Y | — | FK → users.id |
| deleted_at | timestamptz | Y | — | Soft delete |
| created_at, updated_at | timestamptz | N | now() | — |

### 5.30 loyalty_transactions (M-15)

| Kolom | Tipe | Null | Default | Keterangan |
|---|---|---|---|---|
| id | bigint identity | N | — | PK |
| user_id | uuid | N | — | FK → users.id |
| delta | integer | N | — | Positif/negatif; CHECK ≠ 0 |
| source_type | text | N | — | Sumber poin TBD (DEC-15); mis. ADMIN_ADJUSTMENT, REVERSAL, dan sumber lain setelah keputusan |
| source_ref | text | Y | — | Id entitas sumber |
| reason | text | N | — | Wajib untuk penyesuaian manual |
| reverses_transaction_id | bigint | Y | — | FK → loyalty_transactions.id (koreksi) |
| idempotency_key | text | N | — | Unik; mencegah pemberian poin ganda |
| created_by | uuid | Y | — | FK → users.id (null = sistem) |
| created_at | timestamptz | N | now() | — |

### 5.31 audit_logs (M-16)

| Kolom | Tipe | Null | Default | Keterangan |
|---|---|---|---|---|
| id | bigint identity | N | — | PK |
| actor_user_id | uuid | Y | — | FK → users.id; null = sistem/webhook |
| actor_role | text | Y | — | Snapshot peran |
| action | text | N | — | Mis. PAYMENT.VERIFY_MANUAL, RANKING.PUBLISH, QUESTION.ANNUL |
| entity_type | text | N | — | Nama tabel/entitas |
| entity_id | text | N | — | Id entitas |
| before_data | jsonb | Y | — | Tanpa data rahasia (password hash, secret, kunci jawaban disamarkan) |
| after_data | jsonb | Y | — | Sama |
| reason | text | Y | — | Wajib untuk aksi kritis |
| ip_address | inet | Y | — | — |
| user_agent | text | Y | — | — |
| request_id | text | Y | — | Korelasi log |
| created_at | timestamptz | N | now() | — |

### 5.32 settings (M-16)

| Kolom | Tipe | Null | Default | Keterangan |
|---|---|---|---|---|
| key | text | N | — | PK, mis. `exam.heartbeat_seconds`, `exam.grace_seconds` (DEC-33), `auth.single_active_session` (DEC-24) |
| value | jsonb | N | — | Nilai |
| description | text | Y | — | — |
| updated_by | uuid | Y | — | FK → users.id |
| updated_at | timestamptz | N | now() | — |

---

## 6. Primary Key & Foreign Key

### 6.1 Foreign Key dan Aturan ON DELETE

Prinsip: data transaksi, finansial, ujian, dan hasil **tidak pernah dihapus secara berantai**. Mayoritas FK memakai `RESTRICT`; `CASCADE` hanya untuk data turunan murni.

| Tabel Anak | Kolom | Referensi | ON DELETE | Alasan |
|---|---|---|---|---|
| participant_profiles | user_id | users.id | RESTRICT | Users tidak dihapus fisik (anonimisasi) |
| participant_profiles | education_level_id | education_levels.id | SET NULL | Jenjang default opsional |
| user_sessions | user_id | users.id | CASCADE | Data turunan murni |
| auth_tokens | user_id | users.id | CASCADE | Data turunan murni |
| subjects | education_level_id | education_levels.id | RESTRICT | Nonaktifkan, bukan hapus |
| competition_subjects | competition_id | competitions.id | RESTRICT | — |
| competition_subjects | subject_id | subjects.id | RESTRICT | — |
| free_requirements | competition_id | competitions.id | RESTRICT | — |
| registrations | user_id / competition_id / education_level_id | users / competitions / education_levels | RESTRICT | Histori pendaftaran |
| registration_subjects | registration_id | registrations.id | RESTRICT (penghapusan saat DRAFT dilakukan aplikasi secara eksplisit) | Pilihan mapel setelah submit adalah histori |
| registration_subjects | competition_subject_id | competition_subjects.id | RESTRICT | — |
| registration_requirement_submissions | registration_id / free_requirement_id | registrations / free_requirements | RESTRICT | Bukti review |
| payments | registration_id | registrations.id | RESTRICT | Data finansial |
| payment_webhooks | payment_id | payments.id | RESTRICT (kolom nullable bila referensi tidak dikenali) | Log finansial |
| questions | subject_id | subjects.id | RESTRICT | — |
| questions | parent_question_id | questions.id | RESTRICT | Rantai versi |
| question_options | question_id | questions.id | RESTRICT (hapus hanya saat soal DRAFT, oleh aplikasi) | Opsi dirujuk jawaban |
| competition_subject_questions | competition_subject_id / question_id | competition_subjects / questions | RESTRICT | Paket terkunci |
| scoring_rules | competition_id | competitions.id | RESTRICT | — |
| exam_sessions | registration_subject_id / competition_subject_id / user_id | … | RESTRICT | Data ujian |
| exam_answers | exam_session_id / question_id / selected_option_id | … | RESTRICT | Data ujian |
| exam_events | exam_session_id | exam_sessions.id | RESTRICT (dibersihkan oleh job retensi) | — |
| exam_results | exam_session_id | exam_sessions.id | RESTRICT | — |
| ranking_runs | competition_subject_id / computed_by / published_by | … | RESTRICT | Audit |
| ranking_results | ranking_run_id / exam_session_id / user_id / exam_result_id | … | RESTRICT | Audit |
| certificate_templates | competition_id | competitions.id | RESTRICT | — |
| certificates | user_id / competition_id / competition_subject_id / certificate_template_id / ranking_result_id | … | RESTRICT | Dokumen resmi |
| announcements | competition_id / education_level_id / created_by | … | RESTRICT | — |
| notifications | user_id | users.id | CASCADE | Data turunan, retensi singkat |
| loyalty_transactions | user_id / reverses_transaction_id / created_by | … | RESTRICT | Ledger |
| audit_logs | actor_user_id | users.id | RESTRICT | Audit |
| (kolom created_by/updated_by/reviewed_by/verified_by) | — | users.id | RESTRICT | Jejak aktor |

---

## 7. Unique Constraint

| ID | Tabel | Kolom | Keterangan |
|---|---|---|---|
| UQ-01 | users | lower(email) / citext email | Satu email satu akun (REQ-REG-003) |
| UQ-02 | user_sessions | token_hash | — |
| UQ-03 | auth_tokens | token_hash | — |
| UQ-04 | education_levels | code | — |
| UQ-05 | subjects | (education_level_id, code) | Mapel unik per jenjang |
| UQ-06 | competitions | slug | — |
| UQ-07 | competition_subjects | (competition_id, subject_id) | Satu mapel sekali per event |
| UQ-08 | registrations | (user_id, competition_id) | Satu pendaftaran per peserta per event |
| UQ-09 | registration_subjects | (registration_id, competition_subject_id) | Mapel tidak dipilih dua kali |
| UQ-10 | registration_requirement_submissions | (registration_id, free_requirement_id) | Satu bukti per syarat (versi terbaru menimpa sebelum review) |
| UQ-11 | payments | reference | Referensi merchant |
| UQ-12 | payments | invoice_number | — |
| UQ-13 | payments | idempotency_key | Mencegah tagihan ganda |
| UQ-14 | payments | (provider, provider_transaction_id) WHERE NOT NULL | — |
| UQ-15 | payments | (registration_id) WHERE status = 'PAID' | Partial unique: maksimal satu pembayaran sukses per pendaftaran |
| UQ-16 | payment_webhooks | (provider, provider_event_id) WHERE NOT NULL | Idempotensi webhook |
| UQ-17 | question_options | (question_id, label) | — |
| UQ-18 | question_options | (question_id) WHERE is_correct | Partial unique: tepat satu kunci (SINGLE_CHOICE) |
| UQ-19 | competition_subject_questions | (competition_subject_id, question_number) | Nomor unik dalam paket |
| UQ-20 | competition_subject_questions | (competition_subject_id, question_id) | Soal tidak ganda dalam paket |
| UQ-21 | scoring_rules | (competition_id, difficulty) | — |
| UQ-22 | exam_sessions | registration_subject_id | Satu sesi per mapel per peserta; mencegah sesi ganda saat klik berulang |
| UQ-23 | exam_answers | (exam_session_id, question_number) | Basis UPSERT idempoten |
| UQ-24 | exam_results | (exam_session_id, scoring_version) | — |
| UQ-25 | exam_results | (exam_session_id) WHERE is_current | Satu hasil aktif |
| UQ-26 | ranking_runs | (competition_subject_id, version) | — |
| UQ-27 | ranking_runs | (competition_subject_id) WHERE status = 'PUBLISHED' | Satu ranking terpublikasi per mapel |
| UQ-28 | ranking_results | (ranking_run_id, exam_session_id) | — |
| UQ-29 | certificates | certificate_number | — |
| UQ-30 | certificates | verification_code | — |
| UQ-31 | certificates | (user_id, competition_id, competition_subject_id, type) WHERE status <> 'REVOKED' | Tidak ada sertifikat ganda (NULLS NOT DISTINCT bila per event) |
| UQ-32 | merchandise_products | slug | — |
| UQ-33 | loyalty_transactions | idempotency_key | Anti poin ganda |

---

## 8. Index Strategy

Prinsip: index hanya untuk pola akses nyata. Tabel tulis-panas (`exam_answers`, `exam_events`) memiliki index seminimal mungkin. Kolom yang sering di-UPDATE pada `exam_answers` (selected_option_id, client_seq, answered_at) **tidak diindeks** agar PostgreSQL dapat melakukan HOT update.

### 8.1 Jalur Panas Ujian (Prioritas Tertinggi)

| ID | Tabel | Index | Dipakai oleh |
|---|---|---|---|
| IX-01 | exam_sessions | UQ-22 (registration_subject_id) | API-EXAM-03 start idempoten |
| IX-02 | exam_sessions | (user_id, status) | API-EXAM-01, otorisasi |
| IX-03 | exam_sessions | (status, deadline_at) WHERE status = 'IN_PROGRESS' | Pemindai auto-submit |
| IX-04 | exam_sessions | (competition_subject_id, status) | Monitoring (API-ADM-09), validasi pra-ranking |
| IX-05 | exam_answers | UQ-23 (exam_session_id, question_number) | UPSERT autosave, recovery, scoring |
| IX-06 | exam_events | (exam_session_id, server_received_at) | Review pelanggaran |
| IX-07 | competition_subject_questions | UQ-19 | Bangun cache paket soal |
| IX-08 | registration_subjects | (registration_id) | My Competition |

### 8.2 Scoring & Ranking

| ID | Tabel | Index | Dipakai oleh |
|---|---|---|---|
| IX-10 | exam_results | UQ-25 (exam_session_id) WHERE is_current | Ranking |
| IX-11 | exam_results | (exam_session_id, scoring_version) | Rescore |
| IX-12 | ranking_results | (ranking_run_id, rank) | Leaderboard, ekspor |
| IX-13 | ranking_results | (user_id) | Hasil saya, sertifikat juara |
| IX-14 | ranking_runs | (competition_subject_id, status) | Ambil run terpublikasi |

Query ranking memakai window function atas `exam_results` (is_current) yang di-join ke `exam_sessions` untuk satu `competition_subject_id`. Volume per mapel ≤ ribuan baris, sehingga tidak membutuhkan index khusus ORDER BY; perhitungan berlangsung di worker.

### 8.3 Lainnya

| ID | Tabel | Index | Dipakai oleh |
|---|---|---|---|
| IX-20 | users | UQ-01; (role, status) | Login, daftar staf |
| IX-21 | user_sessions | UQ-02; (user_id) WHERE revoked_at IS NULL | Validasi & pencabutan sesi |
| IX-22 | registrations | UQ-08; (competition_id, status, registration_type) | Admin, laporan |
| IX-23 | payments | (registration_id); (status, expires_at) WHERE status IN ('PENDING','PROCESSING') | Status, job expiry |
| IX-24 | payments | (created_at) | Rekonsiliasi per periode |
| IX-25 | questions | (subject_id, difficulty, status) | Bank soal |
| IX-26 | certificates | (user_id); UQ-30 | Sertifikat saya, verifikasi publik |
| IX-27 | notifications | (user_id, created_at DESC) WHERE read_at IS NULL | Notifikasi belum dibaca |
| IX-28 | loyalty_transactions | (user_id, created_at) | Riwayat poin, saldo |
| IX-29 | audit_logs | (entity_type, entity_id, created_at); (actor_user_id, created_at) | Penelusuran audit |
| IX-30 | participant_profiles | (lower(full_name)) atau trigram (opsional) | Pencarian peserta admin |
| IX-31 | announcements | (status, published_at DESC) | Daftar pengumuman |

---

## 9. Relationship Cardinality

| Relasi | Kardinalitas | Catatan |
|---|---|---|
| users – participant_profiles | 1 : 0..1 | Staf tidak memiliki profil peserta |
| users – user_sessions / auth_tokens | 1 : 0..N | — |
| education_levels – subjects | 1 : 0..N | — |
| competitions – competition_subjects | 1 : 1..N | Event terbit minimal satu mapel |
| subjects – competition_subjects | 1 : 0..N | Mapel dapat dipakai banyak event |
| competitions – free_requirements | 1 : 0..N | — |
| competitions – scoring_rules | 1 : 0..4 | Satu per tingkat kesulitan |
| users – registrations | 1 : 0..N | Maksimal 1 per event (UQ-08) |
| registrations – registration_subjects | 1 : 1..max_subjects | Maks. 5 (WV-10) |
| registrations – payments | 1 : 0..N | Beberapa percobaan; maks. 1 PAID |
| payments – payment_webhooks | 1 : 0..N | — |
| subjects – questions | 1 : 0..N | — |
| questions – question_options | 1 : 2..N | Jumlah opsi DEC-14 |
| competition_subjects – competition_subject_questions | 1 : question_count | Tepat 30 saat dikunci (WV-16) |
| registration_subjects – exam_sessions | 1 : 0..1 | UQ-22 |
| exam_sessions – exam_answers | 1 : 0..question_count | — |
| exam_sessions – exam_events | 1 : 0..N | — |
| exam_sessions – exam_results | 1 : 0..N | Versi scoring; 1 is_current |
| competition_subjects – ranking_runs | 1 : 0..N | Maks. 1 PUBLISHED |
| ranking_runs – ranking_results | 1 : 0..N | — |
| users – certificates | 1 : 0..N | — |
| users – loyalty_transactions | 1 : 0..N | — |

---

## 10. Data Validation

| ID | Lapisan | Aturan | Tabel |
|---|---|---|---|
| DV-01 | DB CHECK | Seluruh kolom enum dibatasi CHECK (lihat §5) | Semua |
| DV-02 | DB CHECK | `difficulty IN (EASY, MEDIUM, HARD, VERY_HARD)` | questions, scoring_rules, competition_subject_questions |
| DV-03 | DB CHECK | `points BETWEEN 0 AND 100`; `wrong_points = 0` (WV-20) | scoring_rules |
| DV-04 | DB CHECK | `question_number ≥ 1` | exam_answers, competition_subject_questions |
| DV-05 | Aplikasi + trigger opsional | `question_number ≤ competition_subjects.question_count` (lintas tabel, tidak dapat CHECK murni) | exam_answers, competition_subject_questions |
| DV-06 | DB CHECK | `amount > 0`, `vip_price ≥ 0`, `delta ≠ 0` | payments, competitions, loyalty_transactions |
| DV-07 | DB CHECK | Urutan waktu: `registration_close_at > registration_open_at`, `window_start_at ≤ start_close_at < window_end_at`, `deadline_at > started_at` | competitions, competition_subjects, exam_sessions |
| DV-08 | Aplikasi | Paket soal valid: 30 nomor terisi, tingkat kesulitan soal sesuai rentang `scoring_rules`, soal APPROVED dan subject sama (F-028) | competition_subject_questions |
| DV-09 | Aplikasi | Jumlah mapel ≤ batas per tipe; jenjang mapel = jenjang pendaftaran | registration_subjects |
| DV-10 | Aplikasi | `selected_option_id` harus milik `question_id` pada nomor tersebut dalam paket sesi | exam_answers |
| DV-11 | Aplikasi | Jawaban ditolak bila `now() > deadline_at + grace` (DEC-33) atau sesi bukan IN_PROGRESS | exam_answers |
| DV-12 | Aplikasi | Transisi status hanya mengikuti state machine yang didefinisikan FSD (pendaftaran, pembayaran, sesi) | registrations, payments, exam_sessions |
| DV-13 | Aplikasi | Email format RFC dasar & dinormalisasi; WhatsApp dinormalisasi ke E.164 Indonesia (+62) | users, participant_profiles |
| DV-14 | Aplikasi | `checkout_url` HTTPS dan domain dalam allowlist Orderonline.id | merchandise_products |
| DV-15 | Aplikasi | Teks kaya (soal, pengumuman) disanitasi sebelum disimpan/ditampilkan | questions, announcements |

---

## 11. Analisis Beban Tulis Jalur Ujian (3.000 Concurrent)

> Estimasi perencanaan; asumsi sama dengan System-Architecture §7.1. Wajib divalidasi load test.

### 11.1 exam_answers

| Parameter | Nilai |
|---|---|
| Baris per sesi | ≤ 30 (satu baris per nomor, di-UPSERT) |
| Baris per window (3.000 sesi) | ≤ 90.000 |
| Operasi tulis per window | ±135.000 (1,5 perubahan per soal) |
| Rata-rata tulis | ±19 per detik selama 120 menit |
| Puncak (menjelang deadline, mode serentak) | ±300–500 per detik dalam beberapa puluh detik |
| Ukuran baris | ±100–150 byte → ±15 MB per window termasuk index |

Desain pendukung:
- UPSERT pada UQ-23 dengan syarat `client_seq` lebih besar → idempoten, tanpa SELECT terpisah.
- `fillfactor` tabel ±80–90 agar UPDATE dapat menjadi HOT update (kolom yang diubah tidak diindeks).
- Autovacuum tabel ini diatur lebih agresif pada hari ujian (parameter per tabel).
- Tidak ada trigger audit per baris.

### 11.2 exam_events

| Parameter | Nilai |
|---|---|
| Event per sesi | Rata-rata puluhan; ekstrem ratusan (peserta sering berpindah tab) |
| Baris per window | ±60.000 (rata-rata 20) hingga ±600.000 (ekstrem 200) |
| Pola kirim | Batch dari klien maks. 1 request/menit per peserta → ≤ 50 request/detik, multi-row insert |
| Index | Hanya IX-06 |

Desain pendukung: insert-only; batas jumlah event per batch dan per sesi (rate limit) untuk mencegah banjir log; pembersihan sesuai retensi. Partisi per bulan **tidak dibutuhkan pada awal**; dievaluasi bila volume kumulatif mencapai puluhan juta baris.

### 11.3 Tabel Lain di Jalur Panas

| Tabel | Operasi | Estimasi |
|---|---|---|
| exam_sessions | INSERT saat start | 3.000 dalam ±2 menit (puncak ±100/detik) |
| exam_sessions | UPDATE heartbeat | Tidak ditulis tiap heartbeat; `last_heartbeat_at` disimpan di Redis atau ditulis maks. tiap 60 detik (≤ 50/detik) |
| exam_sessions | UPDATE submit | Tersebar; auto-submit diproses batch oleh worker |
| exam_results | INSERT oleh worker | 3.000 baris per window, di luar request path |

---

## 12. Soft Delete Policy

| Kategori | Tabel | Kebijakan |
|---|---|---|
| **Dilarang dihapus** (fisik maupun soft) | payments, payment_webhooks (selama retensi), exam_sessions, exam_answers, exam_results, ranking_runs, ranking_results, loyalty_transactions, audit_logs | Koreksi dilakukan dengan status (VOID, SUPERSEDED, REVOKED) atau transaksi pembalik |
| Status/flag, bukan hapus | users (DEACTIVATED + anonimisasi), education_levels, subjects, free_requirements, certificate_templates (`is_active`), questions (ARCHIVED), certificates (REVOKED), registrations (CANCELLED), competitions (ARCHIVED) | Data tetap utuh untuk histori |
| Soft delete `deleted_at` | announcements, merchandise_products | Disembunyikan dari tampilan |
| Hapus fisik diperbolehkan | user_sessions, auth_tokens, notifications, exam_events (setelah retensi), registration_subjects & question_options (hanya saat induk berstatus DRAFT) | Melalui job retensi atau aksi aplikasi yang dibatasi |

Permintaan penghapusan data pribadi (BR-030): data identitas di `users` dan `participant_profiles` dianonimkan; data ujian dan finansial tetap disimpan tanpa identitas langsung selama masa retensi. Kebijakan final memerlukan konfirmasi client/legal (DEC-27).

---

## 13. Audit Trail

| Aspek | Rancangan |
|---|---|
| Mekanisme | Audit logger di lapisan aplikasi (service), bukan trigger DB, agar konteks aktor, IP, request_id, dan alasan tercatat |
| Wajib diaudit | Login staf, perubahan peran/user staf, perubahan settings, CRUD event & mapel, perubahan harga/batas, review syarat Gratis, verifikasi pembayaran manual, perubahan status pembayaran, CRUD & lock paket soal, akses ekspor soal, anulir soal & rescore, perpanjangan waktu sesi, aksi admin pada sesi ujian, ranking compute & publish, generate/revoke sertifikat, penyesuaian loyalty, ekspor data peserta |
| Isi | Aktor, peran, aksi, entitas, nilai sebelum/sesudah (data sensitif disamarkan), alasan, IP, user agent, request_id, waktu server |
| Integritas | Role aplikasi hanya punya hak INSERT dan SELECT pada `audit_logs` (tanpa UPDATE/DELETE) |
| Akses | Hanya SUPER_ADMIN melalui API-ADM-05 |
| Pelengkap | `ranking_runs.checksum` dan `exam_results.scoring_version` memungkinkan pembuktian bahwa hasil tidak berubah setelah publikasi |

---

## 14. Data Retention (PROVISIONAL — perlu persetujuan client/legal)

| Data | Usulan Retensi | Tindakan setelah retensi | Status |
|---|---|---|---|
| auth_tokens | 7 hari setelah kedaluwarsa/dipakai | Hapus fisik | PROVISIONAL |
| user_sessions | 30 hari setelah kedaluwarsa/dicabut | Hapus fisik | PROVISIONAL |
| notifications | 12 bulan | Hapus fisik | PROVISIONAL |
| exam_events | 12 bulan setelah event selesai | Hapus fisik; ringkasan tetap di `exam_sessions.violation_count` | PROVISIONAL |
| exam_answers, exam_sessions, exam_results | Minimal 3 tahun | Arsip | PROVISIONAL |
| ranking_runs/results, certificates | Selama platform beroperasi (sertifikat harus tetap dapat diverifikasi) | — | PROVISIONAL |
| payments | Mengikuti kewajiban penyimpanan dokumen keuangan (umumnya 10 tahun; konfirmasi legal) | Arsip | TBD (legal) |
| payment_webhooks | 2 tahun | Arsip/hapus | PROVISIONAL |
| audit_logs | Minimal 2 tahun | Arsip ke storage dingin | PROVISIONAL |
| Bukti syarat Gratis (file) | 12 bulan setelah event | Hapus objek | PROVISIONAL |
| Data identitas peserta | Selama akun aktif; anonimisasi atas permintaan | Anonimisasi | TBD (DEC-27) |

---

## 15. Backup Strategy

| Aspek | Rancangan | Target |
|---|---|---|
| Backup otomatis | Snapshot harian layanan managed | Retensi ≥ 14 hari (PROVISIONAL) |
| Point-in-Time Recovery (PITR) | WAL archiving / PITR bawaan layanan | RPO ≤ 5 menit (PROVISIONAL, lihat NFR) |
| Snapshot manual hari ujian | (1) Sebelum window ujian pertama dibuka, (2) segera setelah seluruh sesi tersubmit dan scoring selesai, (3) sebelum publikasi ranking | Disimpan ≥ 90 hari |
| Salinan lintas region/akun | Ekspor terenkripsi berkala ke object storage terpisah | Mingguan |
| Enkripsi | Backup terenkripsi at-rest; kunci dikelola layanan/KMS | — |
| Akses | Hanya peran infrastruktur; dicatat | — |
| Uji pemulihan | Restore ke lingkungan terpisah minimal sekali sebelum event pertama dan berkala | RTO tercatat (target di NFR) |
| Object storage | Versioning pada bucket sertifikat dan bukti; lifecycle sesuai retensi | — |
| Redis | Tidak diperlakukan sebagai sumber kebenaran; antrean job harus dapat dipulihkan dari status di PostgreSQL (mis. pemindai auto-submit berbasis query) | — |

---

## 16. Keputusan Terbuka yang Memengaruhi Skema

| DEC | Dampak pada Skema |
|---|---|
| DEC-04 | Nilai default `scoring_rules`; tidak mengubah struktur |
| DEC-06 | Kolom `payments.qr_payload`, `provider_transaction_id`, penggunaan `payment_webhooks` |
| DEC-12 | Ranking agregat per jenjang (bila dipilih) dapat memakai `ranking_runs` dengan lingkup tambahan (kolom `scope`) — lihat usulan §17 |
| DEC-13 | Kolom yang dipakai untuk `duration_ms` |
| DEC-14 | `question_type`, jumlah opsi |
| DEC-15 | Nilai `loyalty_transactions.source_type` |
| DEC-16, DEC-27, DEC-28 | Kolom jenjang/kelas, wali, tanggal lahir di `participant_profiles` |
| DEC-19 | Tabel `vouchers` (ditunda) |
| DEC-20 | Tabel `merchandise_orders` (ditunda) |
| DEC-24 | `exam_sessions.active_client_id` |
| DEC-25 | `certificates.competition_subject_id` nullable |

---

## 17. Usulan Penambahan ke Baseline

Tidak ada tabel baru yang diusulkan. Usulan kolom/aturan berikut perlu dicatat di Requirement-Baseline agar dokumen lain konsisten:

| No | Usulan | Alasan | Status |
|---|---|---|---|
| UP-01 | Konvensi PK hybrid: UUID v7 untuk entitas terekspos, BIGINT identity untuk exam_answers, exam_events, payment_webhooks, ranking_results, loyalty_transactions, audit_logs | Keamanan URL & efisiensi tabel log | RECOMMENDED |
| UP-02 | Kolom denormalisasi `exam_sessions.competition_subject_id` dan `exam_sessions.user_id`; `exam_answers.question_id` | Otorisasi & index jalur panas tanpa join | RECOMMENDED |
| UP-03 | Nilai status: registrations (DRAFT, AWAITING_PAYMENT, PENDING_REVIEW, ACTIVE, REJECTED, CANCELLED); exam_sessions (IN_PROGRESS, SUBMITTED, SCORED, VOID); competitions & competition_subjects sesuai §5.7–5.8 | Konsistensi state machine FSD/API | RECOMMENDED |
| UP-04 | `submitted_at` auto-submit = `deadline_at` | Keadilan tie-breaker; perlu disahkan bersama DEC-13 | RECOMMENDED |
| UP-05 | Kolom `ranking_runs.scope` (PER_SUBJECT / PER_LEVEL) bila DEC-12 memilih ranking agregat | Menghindari tabel baru | Kondisional |
| UP-06 | `competitions.free_registration_mode` (AUTO_APPROVE/REVIEW) | Mekanisme generik sampai DEC-09 diputuskan | RECOMMENDED |
