# AKSARA CHAMPION — API SPECIFICATION

| Atribut | Keterangan |
|---|---|
| Proyek | Aksara Champion — Online Olympiad & Competition Management Platform |
| Dokumen | API Specification (REST) |
| Versi | 1.0-draft |
| Tanggal | 9 Desember 2026 |
| Penyusun | Tim Analis Proyek |
| Status | Draft |
| Acuan | 00-AUDIT/Requirement-Baseline.md §8 (tabel), §9 (API catalogue), §10 (prinsip desain), §11 (DEC) |

### Revision History

| Versi | Tanggal | Perubahan | Oleh |
|---|---|---|---|
| 1.0-draft | 09-12-2026 | Spesifikasi awal seluruh endpoint baseline (97 API-ID) | Tim Analis Proyek |

> Dokumen ini adalah spesifikasi kontrak, bukan kode program. Contoh JSON bersifat ilustratif untuk struktur data. Seluruh angka rate limit berstatus **PROVISIONAL** dan divalidasi melalui load test (lihat 05-QA).

---

## 1. Konvensi Umum

### 1.1 Base URL & Versioning

| Aspek | Ketentuan | Status |
|---|---|---|
| Base path | `https://<domain>/api/v1` — domain kerja `aksarachampions.com` | PROVISIONAL (DEC-22) |
| Versioning | Versi mayor pada path (`/v1`). Perubahan breaking → `/v2`; `/v1` dipertahankan minimal satu event setelah `/v2` rilis | RECOMMENDED |
| Format | JSON UTF-8 (`Content-Type: application/json`), kecuali unduhan file (PDF/XLSX/CSV) dan unggahan via presigned URL | RECOMMENDED |
| Penamaan field | `snake_case` | RECOMMENDED |
| Protokol | HTTPS wajib (TLS 1.2+); HTTP di-redirect di edge | RECOMMENDED |

### 1.2 Autentikasi

| Aspek | Ketentuan |
|---|---|
| Mekanisme | Sesi server-side (tabel `user_sessions`). ID sesi acak ≥128 bit dikirim sebagai cookie `__Host-ac_session` dengan atribut `HttpOnly; Secure; SameSite=Lax; Path=/` |
| CSRF | Seluruh request non-GET dari browser wajib membawa header `X-CSRF-Token` yang cocok dengan token sesi (synchronizer token). Endpoint webhook (API-PAY-03) dikecualikan dan memakai verifikasi signature |
| Staf | Akun PANITIA, EXAMINER, SUPER_ADMIN wajib MFA (TOTP) sebelum sesi berstatus `mfa_verified` (RECOMMENDED, F-008). Endpoint `/admin/*` menolak sesi tanpa `mfa_verified` |
| Masa sesi | Peserta: idle 2 jam, absolut 7 hari; Staf: idle 30 menit, absolut 12 jam (PROVISIONAL). Sesi ujian aktif memperpanjang idle melalui API-EXAM-08 |
| Single active session ujian | Opsional, DEC-24 (TBD). Bila aktif, API-EXAM-03 dari perangkat/sesi lain mengambil alih sesi ujian dan sesi lama menerima `409 EXAM_SESSION_TAKEN_OVER` |

### 1.3 Otorisasi

- Role-based (`users.role`: PESERTA, PANITIA, EXAMINER, SUPER_ADMIN) + **ownership check** untuk resource milik peserta (registrasi, pembayaran, sesi ujian, sertifikat, notifikasi). Resource milik pengguna lain mengembalikan `404 NOT_FOUND` (bukan 403) agar ID tidak dapat dienumerasi.
- Matriks izin lengkap: Security-Specification.md §4.

### 1.4 Format Respons Standar

**Sukses (objek tunggal):**
```json
{ "data": { "id": "01JF...", "status": "PAID" }, "meta": { "request_id": "req_8f2c...", "server_time": "2026-12-28T02:00:00.123Z" } }
```

**Sukses (daftar, ber-pagination):**
```json
{ "data": [ { "id": "..." } ], "meta": { "request_id": "...", "server_time": "...", "page": { "next_cursor": "eyJpZCI6...", "limit": 20, "has_more": true } } }
```

**Error:**
```json
{ "error": { "code": "VALIDATION_ERROR", "message": "Data tidak valid.", "details": [ { "field": "email", "code": "INVALID_FORMAT", "message": "Format email tidak valid." } ] }, "meta": { "request_id": "...", "server_time": "..." } }
```

| Aturan | Ketentuan |
|---|---|
| ID resource | ULID/UUIDv7 (string), tidak berurutan sehingga tidak dapat ditebak |
| Waktu | ISO-8601 UTC dengan milidetik (`...Z`). Tampilan WIB/WITA/WIT diurus klien (WV-33) |
| `server_time` | Selalu ada di `meta` — dipakai klien ujian untuk koreksi offset jam |
| Uang | Integer Rupiah (`amount: 30000`), mata uang `IDR` |
| Pesan | `message` berbahasa Indonesia, aman ditampilkan ke pengguna; tidak membocorkan detail internal |

### 1.5 Pagination, Filter, Sorting

| Parameter | Ketentuan |
|---|---|
| `limit` | Default 20, maksimal 100 (ekspor besar memakai API-ADM-07) |
| `cursor` | Cursor-based untuk daftar besar (peserta, pembayaran, audit log); `page` offset diperbolehkan untuk daftar master kecil |
| `sort` | `field` atau `-field` (desc), hanya field yang di-whitelist per endpoint |
| Filter | Query param eksplisit per endpoint (mis. `status`, `competition_id`, `q`) |

### 1.6 Idempotency

| Aturan | Ketentuan |
|---|---|
| Header | `Idempotency-Key: <UUID>` — wajib pada endpoint bertanda **Wajib** di kolom idempotency |
| Penyimpanan | Kunci + hash body + respons disimpan di Redis 24 jam (scope: user + endpoint) |
| Pengulangan | Kunci sama + body sama → respons tersimpan dikembalikan apa adanya. Kunci sama + body berbeda → `422 IDEMPOTENCY_KEY_REUSED` |
| Idempotensi alami | Beberapa endpoint idempoten secara natural (mis. API-EXAM-03 mengembalikan sesi yang sudah ada; API-ANS-01 dengan `client_seq`) — tetap dicatat per endpoint |

### 1.7 Rate Limiting

| Aspek | Ketentuan |
|---|---|
| Lapisan | (1) Edge/WAF per IP; (2) aplikasi per user/sesi menggunakan Redis sliding window |
| Header respons | `RateLimit-Limit`, `RateLimit-Remaining`, `RateLimit-Reset`; saat terlampaui `429 RATE_LIMITED` + `Retry-After` |
| NAT sekolah | Banyak peserta dapat berbagi satu IP sekolah. Limit per IP di endpoint ujian dibuat longgar; pembatas utama per user/sesi |
| Status angka | Seluruh angka di dokumen ini PROVISIONAL, dikalibrasi lewat load test |

### 1.8 Header Standar

| Header | Arah | Keterangan |
|---|---|---|
| `X-Request-Id` | Respons (dan opsional request) | Korelasi log/tracing |
| `X-CSRF-Token` | Request | Non-GET dari browser |
| `Idempotency-Key` | Request | Lihat §1.6 |
| `Cache-Control: no-store` | Respons | Seluruh endpoint terautentikasi dan endpoint ujian |

---

## 2. Katalog Kode Error

| HTTP | Kode | Arti |
|---|---|---|
| 400 | BAD_REQUEST | Request tidak dapat diproses (JSON rusak, parameter salah tipe) |
| 401 | UNAUTHENTICATED | Tidak ada sesi atau sesi kedaluwarsa |
| 401 | INVALID_CREDENTIALS | Email/password salah (pesan generik) |
| 401 | MFA_REQUIRED | Staf belum memverifikasi MFA |
| 401 | MFA_INVALID | Kode TOTP salah/kedaluwarsa |
| 403 | FORBIDDEN | Peran tidak memiliki izin |
| 403 | EMAIL_NOT_VERIFIED | Akun belum terverifikasi |
| 403 | ACCOUNT_SUSPENDED | Akun dinonaktifkan |
| 403 | CSRF_INVALID | Token CSRF tidak valid |
| 404 | NOT_FOUND | Resource tidak ada atau bukan milik pengguna |
| 409 | CONFLICT | Konflik state umum |
| 409 | EMAIL_ALREADY_REGISTERED | Email sudah terdaftar (hanya pada registrasi; lihat catatan enumerasi di Security-Specification) |
| 409 | REGISTRATION_EXISTS | Peserta sudah terdaftar pada event ini |
| 409 | REGISTRATION_LOCKED | Pendaftaran/mapel sudah terkunci (DEC-30) |
| 409 | PAYMENT_ALREADY_PAID | Pendaftaran sudah lunas |
| 409 | INVALID_STATE_TRANSITION | Transisi status tidak diizinkan |
| 409 | STALE_CLIENT_SEQ | `client_seq` lebih kecil/sama dengan yang tersimpan |
| 409 | EXAM_ALREADY_SUBMITTED | Sesi ujian sudah dikumpulkan |
| 409 | EXAM_SESSION_TAKEN_OVER | Sesi ujian diambil alih perangkat lain (DEC-24) |
| 409 | PACKAGE_LOCKED | Paket soal sudah dikunci |
| 409 | RANKING_RUN_NOT_LATEST | Run ranking bukan DRAFT terbaru |
| 410 | TOKEN_EXPIRED | Token verifikasi/reset kedaluwarsa atau sudah dipakai |
| 422 | VALIDATION_ERROR | Validasi field gagal (`details[]`) |
| 422 | SUBJECT_LIMIT_EXCEEDED | Jumlah mapel melebihi batas (WV-10) |
| 422 | SUBJECT_NOT_IN_LEVEL | Mapel tidak sesuai jenjang/event |
| 422 | REQUIREMENTS_INCOMPLETE | Syarat Gratis belum lengkap |
| 422 | PACKAGE_INVALID | Komposisi paket soal tidak sesuai `scoring_rules` |
| 422 | IDEMPOTENCY_KEY_REUSED | Kunci idempotensi dipakai dengan body berbeda |
| 422 | EXAM_NOT_OPEN | Jendela ujian belum dibuka/sudah ditutup |
| 422 | EXAM_NOT_ELIGIBLE | Pendaftaran belum disetujui/belum PAID |
| 422 | EXAM_DEADLINE_PASSED | Jawaban/aksi diterima setelah deadline + grace (DEC-33) |
| 422 | WEBHOOK_SIGNATURE_INVALID | Signature webhook tidak valid |
| 429 | RATE_LIMITED | Batas request terlampaui |
| 500 | INTERNAL_ERROR | Kesalahan server (tanpa detail internal) |
| 502 | PROVIDER_ERROR | Provider pembayaran/eksternal gagal |
| 503 | SERVICE_UNAVAILABLE | Pemeliharaan/overload; disertai `Retry-After` |

---

## 3. Notasi Spesifikasi Endpoint

Setiap endpoint menggunakan tabel atribut berikut: **Method · Endpoint · Description · Auth · Authorization · Validation · Errors · Rate limit · Idempotency · Status**, diikuti tabel request field dan contoh respons. "Auth: Ya" berarti sesi valid wajib; "Staf" berarti sesi staf dengan MFA terverifikasi. Status endpoint mengikuti status fitur di baseline §6.

---

## 4. Authentication API (M-02)

### API-AUTH-01 — Registrasi akun peserta

| Atribut | Nilai |
|---|---|
| Method / Endpoint | POST `/auth/register` |
| Description | Membuat akun PESERTA dengan 6 data FC-02 (+ field jenjang/kelas dan persetujuan sesuai DEC-16, DEC-27). Akun berstatus `PENDING_VERIFICATION` dan email verifikasi dikirim |
| Auth | Tidak |
| Authorization | GUEST (sesi aktif ditolak `409 CONFLICT`) |
| Rate limit | 5/jam per IP, 3/jam per email; Turnstile/CAPTCHA wajib (PROVISIONAL) |
| Idempotency | Tidak wajib (email unik menjamin tidak ada duplikasi) |
| Status | CONFIRMED (field FC-02) / RECOMMENDED (jenjang, persetujuan) |

| Field | Tipe | Wajib | Validasi |
|---|---|---|---|
| email | string | Ya | Format RFC 5322, maks 254, di-normalisasi lowercase + trim; unik (case-insensitive) |
| full_name | string | Ya | 2–120 karakter, huruf/spasi/tanda baca nama |
| address | string | Ya | 10–500 karakter |
| whatsapp_number | string | Ya | Normalisasi ke E.164 `+62…`; menerima `08…`, `62…`, `+62…`; 10–15 digit |
| school_name | string | Ya | 2–200 karakter, teks bebas (tanpa verifikasi, WV-11) |
| password | string | Ya | Min 8, maks 128; tidak ada di daftar password umum/bocor; tidak sama dengan email |
| education_level_id | string | Ya* | *Jika DEC-16 disetujui; harus jenjang aktif |
| grade | string | Tidak* | Kelas/semester (DEC-16) |
| consent_privacy | boolean | Ya | Harus `true` (DEC-27, RECOMMENDED) |
| guardian_consent | boolean | Kondisional | Wajib `true` untuk jenjang SD/SMP (DEC-27, RECOMMENDED) |
| captcha_token | string | Ya | Diverifikasi ke penyedia CAPTCHA |

Respons `201`:
```json
{ "data": { "user_id": "01JF...", "email": "peserta@contoh.id", "status": "PENDING_VERIFICATION" } }
```

| Error | Kondisi |
|---|---|
| 422 VALIDATION_ERROR | Field tidak valid |
| 409 EMAIL_ALREADY_REGISTERED | Email sudah ada (lihat SEC-AUTH-09 untuk mitigasi enumerasi) |
| 429 RATE_LIMITED | Batas terlampaui |

### API-AUTH-02 — Verifikasi email

| Atribut | Nilai |
|---|---|
| Method / Endpoint | POST `/auth/verify-email` |
| Description | Memverifikasi token dari tautan email; status akun → `ACTIVE`; token dihapus (sekali pakai) |
| Auth | Tidak |
| Authorization | GUEST |
| Rate limit | 10/menit per IP |
| Idempotency | Alami (token sekali pakai; pemanggilan ulang → 410) |
| Status | RECOMMENDED |

| Field | Tipe | Wajib | Validasi |
|---|---|---|---|
| token | string | Ya | 32–128 karakter; dicocokkan dengan hash di `auth_tokens` (type `EMAIL_VERIFY`), belum kedaluwarsa (24 jam, PROVISIONAL) |

Respons `200`: `{ "data": { "status": "ACTIVE" } }` · Errors: `410 TOKEN_EXPIRED`, `422 VALIDATION_ERROR`.

### API-AUTH-03 — Kirim ulang verifikasi

| Atribut | Nilai |
|---|---|
| Method / Endpoint | POST `/auth/resend-verification` |
| Description | Mengirim ulang email verifikasi; token lama dicabut |
| Auth | Tidak |
| Authorization | GUEST |
| Rate limit | 3/jam per email, 10/jam per IP |
| Idempotency | Tidak wajib |
| Status | RECOMMENDED |

Field: `email` (string, wajib). Respons selalu `202 { "data": { "accepted": true } }` walaupun email tidak terdaftar (anti-enumerasi). Errors: `422`, `429`.

### API-AUTH-04 — Login

| Atribut | Nilai |
|---|---|
| Method / Endpoint | POST `/auth/login` |
| Description | Memvalidasi kredensial, membuat sesi baru (rotasi ID sesi), mengembalikan profil ringkas. Untuk staf, sesi berstatus `mfa_pending` sampai API-AUTH-10 |
| Auth | Tidak |
| Authorization | GUEST |
| Rate limit | 10/menit per IP; 5 gagal/15 menit per akun → penundaan progresif (lockout lunak 15 menit) + CAPTCHA |
| Idempotency | Tidak wajib |
| Status | CONFIRMED |

| Field | Tipe | Wajib | Validasi |
|---|---|---|---|
| email | string | Ya | Format email |
| password | string | Ya | 1–128 karakter |
| captcha_token | string | Kondisional | Wajib setelah 3 kegagalan |

Respons `200`:
```json
{ "data": { "user": { "id": "01JF...", "role": "PESERTA", "full_name": "Budi", "email_verified": true }, "mfa_required": false, "csrf_token": "c1f..." } }
```
Errors: `401 INVALID_CREDENTIALS` (pesan generik), `403 EMAIL_NOT_VERIFIED`, `403 ACCOUNT_SUSPENDED`, `429 RATE_LIMITED`.

### API-AUTH-05 — Logout

| Atribut | Nilai |
|---|---|
| Method / Endpoint | POST `/auth/logout` |
| Description | Mencabut sesi aktif (`user_sessions.revoked_at`), menghapus cookie. Opsi `all_devices=true` mencabut seluruh sesi pengguna |
| Auth | Ya |
| Authorization | Semua peran |
| Rate limit | 30/menit per user |
| Idempotency | Alami (logout sesi yang sudah dicabut → 204) |
| Status | CONFIRMED |

Field: `all_devices` (boolean, opsional). Respons `204`. Errors: `401`, `403 CSRF_INVALID`.

### API-AUTH-06 — Lupa password

| Atribut | Nilai |
|---|---|
| Method / Endpoint | POST `/auth/forgot-password` |
| Description | Mengirim tautan reset (token `PASSWORD_RESET`, berlaku 60 menit, PROVISIONAL) |
| Auth | Tidak |
| Authorization | GUEST |
| Rate limit | 3/jam per email, 10/jam per IP + CAPTCHA |
| Idempotency | Tidak wajib |
| Status | RECOMMENDED |

Field: `email`, `captcha_token`. Respons selalu `202 { "data": { "accepted": true } }` (anti-enumerasi). Errors: `422`, `429`.

### API-AUTH-07 — Reset password

| Atribut | Nilai |
|---|---|
| Method / Endpoint | POST `/auth/reset-password` |
| Description | Mengganti password dengan token reset; seluruh sesi pengguna dicabut; email notifikasi dikirim |
| Auth | Tidak |
| Authorization | GUEST |
| Rate limit | 10/jam per IP |
| Idempotency | Alami (token sekali pakai) |
| Status | RECOMMENDED |

| Field | Tipe | Wajib | Validasi |
|---|---|---|---|
| token | string | Ya | Hash cocok, belum dipakai, belum kedaluwarsa |
| new_password | string | Ya | Kebijakan password (SEC-AUTH-02) |

Respons `200 { "data": { "reset": true } }`. Errors: `410 TOKEN_EXPIRED`, `422 VALIDATION_ERROR`.

### API-AUTH-08 — Data sesi aktif

| Atribut | Nilai |
|---|---|
| Method / Endpoint | GET `/auth/me` |
| Description | Mengembalikan user, peran, status MFA, token CSRF terkini |
| Auth | Ya |
| Authorization | Semua peran |
| Rate limit | 60/menit per user |
| Idempotency | GET (aman) |
| Status | CONFIRMED |

Respons `200`:
```json
{ "data": { "id": "01JF...", "role": "PANITIA", "full_name": "Sari", "mfa_enabled": true, "mfa_verified": true, "csrf_token": "c1f..." } }
```
Errors: `401 UNAUTHENTICATED`.

### API-AUTH-09 — Setup MFA

| Atribut | Nilai |
|---|---|
| Method / Endpoint | POST `/auth/mfa/setup` |
| Description | Tahap 1 (`step=init`): membuat secret TOTP (terenkripsi), mengembalikan URI otpauth untuk QR. Tahap 2 (`step=confirm`): memverifikasi kode pertama, mengaktifkan MFA, mengembalikan 10 recovery code (ditampilkan sekali, disimpan ter-hash) |
| Auth | Ya |
| Authorization | PANITIA, EXAMINER, SUPER_ADMIN |
| Rate limit | 10/jam per user |
| Idempotency | `init` ulang mengganti secret yang belum dikonfirmasi |
| Status | RECOMMENDED (F-008) |

| Field | Tipe | Wajib | Validasi |
|---|---|---|---|
| step | enum `init`/`confirm` | Ya | — |
| code | string | Pada `confirm` | 6 digit |

Respons `init`: `{ "data": { "otpauth_uri": "otpauth://totp/AksaraChampion:..." } }`; `confirm`: `{ "data": { "mfa_enabled": true, "recovery_codes": ["xxxx-xxxx", "..."] } }`. Errors: `401 MFA_INVALID`, `403 FORBIDDEN`.

### API-AUTH-10 — Verifikasi MFA saat login

| Atribut | Nilai |
|---|---|
| Method / Endpoint | POST `/auth/mfa/verify` |
| Description | Memverifikasi TOTP atau recovery code untuk sesi `mfa_pending`; sesi menjadi `mfa_verified` dan ID sesi dirotasi |
| Auth | Ya (sesi `mfa_pending`) |
| Authorization | Staf |
| Rate limit | 5 percobaan/15 menit per sesi; 5 gagal → sesi dicabut |
| Idempotency | Tidak wajib |
| Status | RECOMMENDED |

Field: `code` (6 digit) atau `recovery_code`. Respons `200 { "data": { "mfa_verified": true, "csrf_token": "..." } }`. Errors: `401 MFA_INVALID`, `429`.

---

## 5. Participant API (M-03)

### API-PART-01 — Lihat profil

| Atribut | Nilai |
|---|---|
| Method / Endpoint | GET `/me/profile` |
| Description | Profil peserta dari `users` + `participant_profiles` |
| Auth | Ya |
| Authorization | PESERTA (diri sendiri) |
| Rate limit | 60/menit per user |
| Idempotency | GET |
| Status | CONFIRMED |

Respons `200`:
```json
{ "data": { "email": "peserta@contoh.id", "full_name": "Budi", "address": "Jl. ...", "whatsapp_number": "+6281234567890", "school_name": "SMPN 1 ...", "education_level": { "id": "...", "name": "SMP/MTs" }, "grade": "8", "profile_complete": true } }
```

### API-PART-02 — Ubah profil

| Atribut | Nilai |
|---|---|
| Method / Endpoint | PATCH `/me/profile` |
| Description | Mengubah data profil. Email tidak dapat diubah lewat endpoint ini (TBD alur ganti email). Perubahan jenjang tidak memengaruhi pendaftaran yang sudah ada (snapshot di `registrations`) |
| Auth | Ya |
| Authorization | PESERTA |
| Rate limit | 20/jam per user |
| Idempotency | PATCH idempoten secara alami |
| Status | CONFIRMED |

Field opsional: `full_name`, `address`, `whatsapp_number`, `school_name`, `education_level_id`, `grade` — validasi sama dengan API-AUTH-01. Respons `200` profil terbaru. Errors: `422 VALIDATION_ERROR`. Perubahan dicatat ke `audit_logs` (field lama/baru, tanpa password).

### API-PART-03 — Ganti password

| Atribut | Nilai |
|---|---|
| Method / Endpoint | PATCH `/me/password` |
| Description | Mengganti password; seluruh sesi lain dicabut |
| Auth | Ya |
| Authorization | Semua peran |
| Rate limit | 5/jam per user |
| Idempotency | Tidak wajib |
| Status | RECOMMENDED |

Field: `current_password` (wajib), `new_password` (kebijakan SEC-AUTH-02). Respons `204`. Errors: `401 INVALID_CREDENTIALS`, `422`.

### API-PART-04 — Dashboard peserta

| Atribut | Nilai |
|---|---|
| Method / Endpoint | GET `/me/dashboard` |
| Description | Ringkasan untuk tiga cabang dashboard FC-03: event terbuka & pendaftaran saya, jadwal ujian terdekat, status pembayaran, pengumuman terbaru, notifikasi belum dibaca, ringkasan poin loyalty (jika modul aktif), tautan merchandise |
| Auth | Ya |
| Authorization | PESERTA |
| Rate limit | 60/menit per user; respons di-cache per user 15 detik |
| Idempotency | GET |
| Status | CONFIRMED |

Respons `200`:
```json
{ "data": { "open_competitions": [ { "id": "...", "name": "Aksara Champion Desember 2026", "registration_close_at": "..." } ], "my_registrations": [ { "id": "...", "type": "VIP", "status": "ACTIVE", "payment_status": "PAID" } ], "upcoming_exams": [ { "competition_subject_id": "...", "subject": "Matematika", "window_start_at": "..." } ], "unread_notifications": 2, "loyalty": { "enabled": false } } }
```

### API-PART-05 — Presigned upload

| Atribut | Nilai |
|---|---|
| Method / Endpoint | POST `/uploads/presign` |
| Description | Mengembalikan URL unggah bertanda tangan (PUT) ke object storage, berlaku 5 menit. Objek disimpan di prefix privat per pemilik; aplikasi memverifikasi keberadaan, ukuran, dan tipe saat file direferensikan |
| Auth | Ya |
| Authorization | PESERTA (purpose `FREE_REQUIREMENT_PROOF`); Staf (purpose `QUESTION_IMAGE`, `GUIDEBOOK`, `CERT_TEMPLATE`, `MERCH_IMAGE`, `PAYMENT_PROOF`) sesuai peran |
| Rate limit | Peserta 20/jam; staf 300/jam |
| Idempotency | Tidak wajib |
| Status | RECOMMENDED |

| Field | Tipe | Wajib | Validasi |
|---|---|---|---|
| purpose | enum | Ya | Sesuai peran |
| content_type | string | Ya | Whitelist: `image/jpeg`, `image/png`, `image/webp`, `application/pdf` (template/panduan) |
| size_bytes | integer | Ya | Peserta ≤ 2 MB; gambar soal ≤ 1 MB; PDF panduan ≤ 20 MB (PROVISIONAL) |

Respons `201 { "data": { "upload_url": "https://...", "file_key": "uploads/peserta/01JF.../abc.jpg", "expires_at": "..." } }`. Errors: `403 FORBIDDEN`, `422 VALIDATION_ERROR`.

---

## 6. Subject / Master Data API (M-04)

### API-SUBJ-01 — Daftar jenjang

| Atribut | Nilai |
|---|---|
| Method / Endpoint | GET `/education-levels` |
| Description | Jenjang aktif berurutan (`sort_order`) |
| Auth | Tidak |
| Authorization | Publik |
| Rate limit | Edge cache 5 menit; 120/menit per IP |
| Idempotency | GET |
| Status | PROVISIONAL (isi WV-03) |

Respons `200 { "data": [ { "id": "...", "code": "SD", "name": "SD/MI" }, { "code": "SMP", "name": "SMP/MTs" }, { "code": "SMA", "name": "SMA/SMK" }, { "code": "PT", "name": "Perguruan Tinggi" } ] }`.

### API-SUBJ-02 — Mapel per jenjang

| Atribut | Nilai |
|---|---|
| Method / Endpoint | GET `/education-levels/{id}/subjects` |
| Description | Mapel aktif untuk jenjang (satu baris `subjects` per pasangan jenjang–mapel) |
| Auth | Tidak |
| Authorization | Publik |
| Rate limit | Edge cache 5 menit; 120/menit per IP |
| Idempotency | GET |
| Status | PROVISIONAL (WV-04) |

Respons `200 { "data": [ { "id": "...", "code": "SMA-MAT", "name": "Matematika", "default_duration_minutes": 120 } ] }`. Errors: `404 NOT_FOUND`.

### API-SUBJ-03 — Kelola jenjang

| Atribut | Nilai |
|---|---|
| Method / Endpoint | POST `/admin/education-levels` · PATCH `/admin/education-levels/{id}` |
| Description | Membuat/mengubah/menonaktifkan jenjang. Jenjang yang sudah dipakai pendaftaran tidak dapat dihapus, hanya dinonaktifkan |
| Auth | Staf |
| Authorization | SUPER_ADMIN, PANITIA |
| Rate limit | 60/menit per user |
| Idempotency | POST: `Idempotency-Key` disarankan; `code` unik |
| Status | CONFIRMED (dinamis) |

| Field | Tipe | Wajib | Validasi |
|---|---|---|---|
| code | string | Ya (POST) | 2–10 huruf kapital, unik |
| name | string | Ya (POST) | 2–60 karakter |
| sort_order | integer | Tidak | ≥ 0 |
| is_active | boolean | Tidak | — |

Respons `201/200` objek jenjang. Errors: `409 CONFLICT` (code duplikat), `422`. Dicatat di `audit_logs`.

### API-SUBJ-04 — Tambah mapel

| Atribut | Nilai |
|---|---|
| Method / Endpoint | POST `/admin/subjects` |
| Description | Menambah mapel untuk satu jenjang |
| Auth | Staf |
| Authorization | SUPER_ADMIN, PANITIA |
| Rate limit | 60/menit per user |
| Idempotency | Unik (`education_level_id`, `code`) |
| Status | CONFIRMED |

| Field | Tipe | Wajib | Validasi |
|---|---|---|---|
| education_level_id | string | Ya | Jenjang ada |
| code | string | Ya | Unik per jenjang |
| name | string | Ya | 2–80 karakter |
| default_duration_minutes | integer | Ya | 10–300; default 120, Penalaran 90 (WV-17) |
| is_active | boolean | Tidak | Default true |

Respons `201`. Errors: `409 CONFLICT`, `422`.

### API-SUBJ-05 — Ubah/nonaktifkan mapel

| Atribut | Nilai |
|---|---|
| Method / Endpoint | PATCH `/admin/subjects/{id}` |
| Description | Mengubah nama/durasi default/status. Mapel yang sudah dipakai event berjalan tidak dapat dinonaktifkan (`409 INVALID_STATE_TRANSITION`) |
| Auth | Staf |
| Authorization | SUPER_ADMIN, PANITIA |
| Rate limit | 60/menit per user |
| Idempotency | Alami |
| Status | CONFIRMED |

Field opsional: `name`, `default_duration_minutes`, `is_active`. Respons `200`. Errors: `404`, `409`, `422`.

---

## 7. Competition API (M-05)

### API-COMP-01 — Daftar event terbit

| Atribut | Nilai |
|---|---|
| Method / Endpoint | GET `/competitions` |
| Description | Event berstatus `PUBLISHED`/`REGISTRATION_CLOSED`/`ONGOING`/`COMPLETED` untuk website publik dan langkah "Pilih Event" (FC-04) |
| Auth | Tidak |
| Authorization | Publik |
| Rate limit | Edge cache 60 detik; 120/menit per IP |
| Idempotency | GET |
| Status | CONFIRMED |

Query: `status`, `education_level_id`, `limit`, `cursor`. Respons:
```json
{ "data": [ { "id": "...", "slug": "aksara-champion-des-2026", "name": "Aksara Champion Desember 2026", "status": "PUBLISHED", "registration_open_at": "...", "registration_close_at": "...", "exam_period": { "start_at": "...", "end_at": "..." }, "vip_price": 30000, "levels": ["SD", "SMP", "SMA", "PT"] } ] }
```

### API-COMP-02 — Detail event

| Atribut | Nilai |
|---|---|
| Method / Endpoint | GET `/competitions/{slug}` |
| Description | Detail event: deskripsi, jadwal per mapel per jenjang, harga VIP, batas mapel Gratis/VIP, daftar syarat Gratis (judul saja), ketersediaan buku panduan, aturan |
| Auth | Tidak |
| Authorization | Publik (event DRAFT hanya untuk staf) |
| Rate limit | Edge cache 60 detik |
| Idempotency | GET |
| Status | CONFIRMED |

Respons memuat `subjects[]` (`competition_subject_id`, `subject`, `level`, `window_start_at`, `window_end_at`, `duration_minutes`, `question_count`), `max_subjects_free`, `max_subjects_vip`, `free_requirements[]`, `guidebook_available`. Errors: `404`.

### API-COMP-03 — Unduh buku panduan

| Atribut | Nilai |
|---|---|
| Method / Endpoint | GET `/competitions/{id}/guidebook` |
| Description | Mengembalikan `302` ke URL CDN/signed URL PDF Buku Panduan Event (FC-04 "Baca Buku Panduan Event") |
| Auth | Tidak |
| Authorization | Publik |
| Rate limit | 60/menit per IP |
| Idempotency | GET |
| Status | CONFIRMED (langkah alur) / format panduan PROVISIONAL |

Errors: `404` (belum diunggah).

### API-COMP-04 — Buat event

| Atribut | Nilai |
|---|---|
| Method / Endpoint | POST `/admin/competitions` |
| Description | Membuat event berstatus `DRAFT` (1 babak, WV-15) |
| Auth | Staf |
| Authorization | PANITIA, SUPER_ADMIN |
| Rate limit | 30/menit per user |
| Idempotency | `Idempotency-Key` wajib |
| Status | PROVISIONAL |

| Field | Tipe | Wajib | Validasi |
|---|---|---|---|
| name | string | Ya | 3–150 |
| slug | string | Ya | kebab-case, unik |
| description | string | Tidak | Maks 20.000 (sanitasi HTML/Markdown) |
| registration_open_at / registration_close_at | datetime | Ya | open < close |
| exam_period_start_at / exam_period_end_at | datetime | Ya | close ≤ start < end (WV-24, DEC-11) |
| result_publish_at | datetime | Tidak | Default H+1 setelah `exam_period_end_at` (WV-25) |
| vip_price | integer | Ya | ≥ 0; default 30000 (WV-08) |
| max_subjects_free / max_subjects_vip | integer | Ya | 1–20; default 5 (WV-10) |
| free_registration_mode | enum `AUTO_APPROVE`/`REVIEW` | Ya | Default REVIEW (DEC-09) |
| guidebook_file_key | string | Tidak | File hasil API-PART-05 |

Respons `201` objek event. Errors: `409` (slug), `422`. Audit log.

### API-COMP-05 — Ubah event

| Atribut | Nilai |
|---|---|
| Method / Endpoint | PATCH `/admin/competitions/{id}` |
| Description | Mengubah atribut event. Setelah ada pendaftaran ACTIVE atau pembayaran PAID, `vip_price` dan `max_subjects_*` hanya dapat diubah oleh SUPER_ADMIN dan tidak berlaku surut |
| Auth | Staf |
| Authorization | PANITIA, SUPER_ADMIN |
| Rate limit | 30/menit per user |
| Idempotency | Alami |
| Status | PROVISIONAL |

Field: subset API-COMP-04. Errors: `403`, `404`, `409 INVALID_STATE_TRANSITION`, `422`. Audit log memuat before/after.

### API-COMP-06 — Terbitkan/tutup event

| Atribut | Nilai |
|---|---|
| Method / Endpoint | POST `/admin/competitions/{id}/publish` |
| Description | Transisi status: `DRAFT → PUBLISHED`, `PUBLISHED → REGISTRATION_CLOSED`, `→ ONGOING`, `→ COMPLETED`, `→ ARCHIVED`. Publikasi mensyaratkan minimal satu `competition_subjects` dan jadwal lengkap |
| Auth | Staf |
| Authorization | PANITIA, SUPER_ADMIN |
| Rate limit | 10/menit per user |
| Idempotency | Alami (status target sama → 200 tanpa perubahan) |
| Status | PROVISIONAL |

Field: `target_status` (enum), `reason` (wajib untuk mundur status). Errors: `409 INVALID_STATE_TRANSITION`, `422`.

### API-COMP-07 — Tambah mapel ke event

| Atribut | Nilai |
|---|---|
| Method / Endpoint | POST `/admin/competitions/{id}/subjects` |
| Description | Membuat `competition_subjects` untuk pasangan jenjang–mapel |
| Auth | Staf |
| Authorization | PANITIA, SUPER_ADMIN |
| Rate limit | 60/menit per user |
| Idempotency | Unik (`competition_id`, `subject_id`) |
| Status | PROVISIONAL |

| Field | Tipe | Wajib | Validasi |
|---|---|---|---|
| subject_id | string | Ya | Mapel aktif |
| window_start_at / window_end_at | datetime | Ya | Dalam `exam_period`; `window_end_at − window_start_at ≥ duration` |
| latest_start_at | datetime | Tidak | Batas terakhir memulai (mode jendela fleksibel, DEC-11) |
| duration_minutes | integer | Ya | Default dari mapel (120/90) |
| question_count | integer | Ya | Default 30 (WV-16); harus sama dengan total `scoring_rules` |

Respons `201`. Errors: `409`, `422`.

### API-COMP-08 — Atur event-mapel

| Atribut | Nilai |
|---|---|
| Method / Endpoint | PATCH `/admin/competition-subjects/{id}` |
| Description | Mengubah jadwal/durasi/jumlah soal. Diblokir bila sudah ada `exam_sessions` (kecuali `window_end_at` diperpanjang oleh SUPER_ADMIN dengan alasan) |
| Auth | Staf |
| Authorization | PANITIA, SUPER_ADMIN |
| Rate limit | 60/menit per user |
| Idempotency | Alami |
| Status | PROVISIONAL |

Errors: `409 INVALID_STATE_TRANSITION`, `422`. Audit log.

---

## 8. Registration API (M-06)

**State machine `registrations.status`:** `DRAFT → (FREE) PENDING_REVIEW → ACTIVE | REJECTED` · `DRAFT → (VIP) AWAITING_PAYMENT → ACTIVE (setelah PAID)` · `CANCELLED`. Hanya `ACTIVE` = eligible ujian (Gratis disetujui maupun VIP lunas). Mode `free_registration_mode=AUTO_APPROVE` langsung `ACTIVE` setelah syarat lengkap (DEC-09).

### API-REG-01 — Buat pendaftaran

| Atribut | Nilai |
|---|---|
| Method / Endpoint | POST `/registrations` |
| Description | Membuat pendaftaran `DRAFT` mengikuti urutan FC-04: event → mapel → jenis pendaftaran. Menyimpan snapshot jenjang dan nama sekolah |
| Auth | Ya (email terverifikasi) |
| Authorization | PESERTA |
| Rate limit | 10/jam per user |
| Idempotency | `Idempotency-Key` wajib; unik (`user_id`, `competition_id`) |
| Status | CONFIRMED (alur) / PROVISIONAL (aturan) |

| Field | Tipe | Wajib | Validasi |
|---|---|---|---|
| competition_id | string | Ya | Event `PUBLISHED`, dalam periode pendaftaran |
| education_level_id | string | Ya | Jenjang yang dilombakan di event |
| subject_ids | string[] | Ya | 1..`max_subjects_<type>`; seluruhnya `competition_subjects` dari jenjang yang sama; tanpa duplikat; tidak bentrok jadwal (jika mode serentak, DEC-11) |
| type | enum `FREE`/`VIP` | Ya | — |

Respons `201`:
```json
{ "data": { "id": "01JG...", "status": "DRAFT", "type": "VIP", "subjects": [ { "competition_subject_id": "...", "name": "Fisika" } ], "amount_due": 30000, "next_action": "PAY" } }
```
Errors: `409 REGISTRATION_EXISTS`, `422 SUBJECT_LIMIT_EXCEEDED`, `422 SUBJECT_NOT_IN_LEVEL`, `422 VALIDATION_ERROR` (periode tutup), `403 EMAIL_NOT_VERIFIED`.

### API-REG-02 — Daftar pendaftaran saya

| Atribut | Nilai |
|---|---|
| Method / Endpoint | GET `/me/registrations` |
| Description | Seluruh pendaftaran peserta beserta status pembayaran/review |
| Auth | Ya |
| Authorization | PESERTA |
| Rate limit | 60/menit per user |
| Idempotency | GET |
| Status | CONFIRMED |

Respons: array objek ringkas (`id`, `competition`, `type`, `status`, `payment_status`, `subject_count`).

### API-REG-03 — Detail pendaftaran

| Atribut | Nilai |
|---|---|
| Method / Endpoint | GET `/registrations/{id}` |
| Description | Detail lengkap termasuk mapel, syarat Gratis + status review, pembayaran terakhir |
| Auth | Ya |
| Authorization | PESERTA pemilik (selain pemilik → 404) |
| Rate limit | 60/menit per user |
| Idempotency | GET |
| Status | CONFIRMED |

### API-REG-04 — Ubah pilihan mapel

| Atribut | Nilai |
|---|---|
| Method / Endpoint | PUT `/registrations/{id}/subjects` |
| Description | Mengganti seluruh pilihan mapel selama belum terkunci. Default kunci: saat `ACTIVE` (DEC-30, TBD). Untuk VIP, jumlah mapel tidak memengaruhi harga (WV-09 basis per pendaftaran, TBD) |
| Auth | Ya |
| Authorization | PESERTA pemilik |
| Rate limit | 20/jam per user |
| Idempotency | Alami (PUT) |
| Status | PROVISIONAL |

Field: `subject_ids` (validasi = API-REG-01). Errors: `409 REGISTRATION_LOCKED`, `422 SUBJECT_LIMIT_EXCEEDED`, `422 SUBJECT_NOT_IN_LEVEL`.

### API-REG-05 — Kirim bukti syarat Gratis

| Atribut | Nilai |
|---|---|
| Method / Endpoint | POST `/registrations/{id}/free-requirements` |
| Description | Mengirim/memperbarui bukti per syarat (`registration_requirement_submissions`). Isi syarat TBD (DEC-09); mekanisme generik per tipe |
| Auth | Ya |
| Authorization | PESERTA pemilik; hanya `type=FREE`, status `DRAFT`/`REJECTED` |
| Rate limit | 30/jam per user |
| Idempotency | Upsert per (`registration_id`, `requirement_id`) |
| Status | PROVISIONAL (isi TBD) |

| Field | Tipe | Wajib | Validasi |
|---|---|---|---|
| items[].requirement_id | string | Ya | Milik event terkait |
| items[].value_text | string | Kondisional | Tipe `TEXT` (maks 500) |
| items[].value_url | string | Kondisional | Tipe `LINK`, URL https |
| items[].file_key | string | Kondisional | Tipe `UPLOAD`, file milik user dari API-PART-05 |
| items[].checked | boolean | Kondisional | Tipe `CHECKBOX` |

Errors: `409 INVALID_STATE_TRANSITION`, `422 VALIDATION_ERROR`.

### API-REG-06 — Ajukan pendaftaran

| Atribut | Nilai |
|---|---|
| Method / Endpoint | POST `/registrations/{id}/submit` |
| Description | FREE: memeriksa kelengkapan syarat → `PENDING_REVIEW` (atau `ACTIVE` bila mode AUTO_APPROVE). VIP: → `AWAITING_PAYMENT`, lalu peserta membuat tagihan via API-PAY-01 |
| Auth | Ya |
| Authorization | PESERTA pemilik |
| Rate limit | 10/jam per user |
| Idempotency | Alami (status sudah di depan → 200 status terkini) |
| Status | PROVISIONAL |

Errors: `422 REQUIREMENTS_INCOMPLETE`, `409 INVALID_STATE_TRANSITION`, `422` (periode pendaftaran tutup).

### API-REG-07 — Daftar pendaftaran (admin)

| Atribut | Nilai |
|---|---|
| Method / Endpoint | GET `/admin/registrations` |
| Description | Daftar ber-filter: `competition_id`, `type`, `status`, `education_level_id`, `q` (nama/email/WA), `created_from/to` |
| Auth | Staf |
| Authorization | PANITIA, SUPER_ADMIN |
| Rate limit | 120/menit per user |
| Idempotency | GET |
| Status | CONFIRMED |

Respons: cursor pagination; data WhatsApp/alamat di-mask sebagian di daftar, lengkap di detail (SEC-DATA-05).

### API-REG-08 — Review syarat Gratis

| Atribut | Nilai |
|---|---|
| Method / Endpoint | POST `/admin/registrations/{id}/review` |
| Description | Menyetujui/menolak pendaftaran Gratis `PENDING_REVIEW`. Penolakan wajib alasan; peserta dapat memperbaiki dan mengajukan ulang. Notifikasi dikirim |
| Auth | Staf |
| Authorization | PANITIA, SUPER_ADMIN |
| Rate limit | 300/menit per user (review massal) |
| Idempotency | Alami (keputusan sama → 200) |
| Status | PROVISIONAL |

Field: `decision` (`APPROVE`/`REJECT`), `reason` (wajib saat REJECT, maks 500), `item_decisions[]` opsional. Errors: `409 INVALID_STATE_TRANSITION`. Audit log.

### API-REG-09 — Kelola syarat Gratis

| Atribut | Nilai |
|---|---|
| Method / Endpoint | PUT `/admin/competitions/{id}/free-requirements` |
| Description | Mengganti daftar syarat Gratis event (`free_requirements`). Setelah ada submission, syarat tidak dihapus melainkan dinonaktifkan |
| Auth | Staf |
| Authorization | PANITIA, SUPER_ADMIN |
| Rate limit | 30/menit per user |
| Idempotency | Alami (PUT) |
| Status | PROVISIONAL (isi DEC-09) |

| Field | Tipe | Wajib | Validasi |
|---|---|---|---|
| items[].id | string | Tidak | Ada → update |
| items[].title | string | Ya | 3–150 |
| items[].description | string | Tidak | Maks 1.000 |
| items[].type | enum `CHECKBOX`/`UPLOAD`/`LINK`/`TEXT` | Ya | — |
| items[].is_required | boolean | Ya | — |
| items[].sort_order | integer | Tidak | — |
| items[].is_active | boolean | Tidak | — |

---

## 9. Payment API (M-07)

**Prinsip (Baseline §10.7):** status `PAID` hanya dari (a) webhook ber-signature yang terverifikasi **dan** dikonfirmasi inquiry ke provider, atau (b) verifikasi manual staf ber-audit. Redirect/screenshot tidak pernah mengubah status. Provider diakses melalui **adapter generik**; spesifikasi API QRIS by Dana/aggregator **TBD (DEC-06)** — dokumen ini tidak mengasumsikan format payload, nama header signature, maupun algoritma provider.

**Kontrak adapter (generik):** `createCharge(reference, amount, expires_at) → {provider_ref, qr_string|qr_image_url, expires_at}` · `verifyWebhook(raw_body, headers) → valid|invalid` · `parseWebhook(raw_body) → {provider_ref, provider_event_id, status, amount, paid_at}` · `inquiry(provider_ref) → {status, amount, paid_at}`. Mode `STATIC_QRIS_MANUAL` (QRIS statis) tidak memiliki webhook; seluruh konfirmasi via API-PAY-05.

**State machine `payments.status`:** `PENDING → PROCESSING → PAID` · `PENDING/PROCESSING → FAILED | EXPIRED | CANCELLED`. `PAID` final (tanpa refund, WV-14). Transisi tidak sah ditolak dan dicatat.

### API-PAY-01 — Buat tagihan QRIS

| Atribut | Nilai |
|---|---|
| Method / Endpoint | POST `/registrations/{id}/payments` |
| Description | Membuat tagihan untuk pendaftaran VIP `AWAITING_PAYMENT`. Nominal diambil dari server (`competitions.vip_price` saat submit), **bukan** dari klien. Jika sudah ada tagihan `PENDING` yang belum kedaluwarsa → tagihan itu dikembalikan. Tagihan lama yang kedaluwarsa ditandai `EXPIRED` sebelum membuat baru |
| Auth | Ya |
| Authorization | PESERTA pemilik pendaftaran |
| Rate limit | 5/10 menit per user |
| Idempotency | **Wajib** `Idempotency-Key`; plus aturan satu tagihan aktif per pendaftaran (partial unique index) |
| Status | PROVISIONAL (mekanisme DEC-06) |

Request body: kosong atau `{ "voucher_code": null }` (voucher TBD, DEC-19 — field ditolak `422` sampai fitur aktif).

Respons `201`:
```json
{ "data": { "id": "01JH...", "reference": "AC-20261228-7K3M9Q", "invoice_number": "INV/AC/2026/12/000123", "amount": 30000, "currency": "IDR", "status": "PENDING", "method": "QRIS", "qr": { "qr_string": "000201...", "qr_image_url": null }, "expires_at": "2026-12-28T03:00:00.000Z", "instructions": "Pindai QRIS menggunakan aplikasi pembayaran yang mendukung QRIS." } }
```
Errors: `409 PAYMENT_ALREADY_PAID`, `409 INVALID_STATE_TRANSITION` (bukan VIP/belum submit), `422 IDEMPOTENCY_KEY_REUSED`, `502 PROVIDER_ERROR`.

### API-PAY-02 — Status pembayaran

| Atribut | Nilai |
|---|---|
| Method / Endpoint | GET `/payments/{id}` |
| Description | Status terkini dari database. Bila `PENDING` > 2 menit dan mode dinamis, server boleh melakukan inquiry ke provider (dibatasi 1×/30 detik per pembayaran) — hasil inquiry tetap divalidasi nominal & referensi sebelum mengubah status |
| Auth | Ya |
| Authorization | PESERTA pemilik |
| Rate limit | 20/menit per user (klien polling tiap 5 detik maks 10 menit) |
| Idempotency | GET |
| Status | PROVISIONAL |

Respons `200 { "data": { "id": "...", "status": "PAID", "paid_at": "...", "verification_method": "WEBHOOK" } }`. Errors: `404`.

### API-PAY-03 — Webhook provider

| Atribut | Nilai |
|---|---|
| Method / Endpoint | POST `/payments/webhooks/{provider}` |
| Description | Menerima notifikasi status dari provider. Langkah: (1) simpan raw body + header ke `payment_webhooks` **sebelum** pemrosesan; (2) verifikasi signature dengan secret provider (constant-time compare) — gagal → `401`, dicatat `signature_valid=false`, tidak diproses; (3) replay protection: tolak `provider_event_id` yang sudah diproses (unique index) dan timestamp di luar toleransi (mis. ±5 menit, jika provider menyediakan timestamp); (4) cocokkan `provider_ref` ↔ `payments.reference`, nominal = `payments.amount`, mata uang IDR; (5) **inquiry konfirmasi** ke provider untuk status final; (6) transisi status dalam transaksi DB dengan row lock (`SELECT … FOR UPDATE`); (7) jika `PAID`: registrasi → `ACTIVE`, kirim notifikasi (via queue) |
| Auth | Tidak (tanpa sesi/CSRF); autentikasi = signature (+ allowlist IP provider jika tersedia) |
| Authorization | EXT-PAY |
| Rate limit | 300/menit per provider; tidak dibatasi per IP agar retry provider tidak hilang |
| Idempotency | **Wajib secara alami**: event yang sama (`provider_event_id`, atau hash body bila tidak ada) diproses tepat sekali; pengiriman ulang → `200` tanpa efek |
| Status | PROVISIONAL; format payload & skema signature **TBD (DEC-06)** |

Respons: `200 { "received": true }` untuk event valid (termasuk duplikat dan event yang tidak mengubah status) agar provider berhenti retry. `401 WEBHOOK_SIGNATURE_INVALID` untuk signature salah. `422` untuk referensi tidak dikenal/nominal tidak cocok (dicatat, alert ke panitia, status tidak diubah). `500` hanya jika penyimpanan gagal (provider akan retry).

### API-PAY-04 — Daftar transaksi (admin)

| Atribut | Nilai |
|---|---|
| Method / Endpoint | GET `/admin/payments` |
| Description | Filter: `status`, `competition_id`, `verification_method`, `created_from/to`, `q` (referensi/email) |
| Auth | Staf |
| Authorization | PANITIA, SUPER_ADMIN (FINANCE bila DEC-32 disetujui) |
| Rate limit | 120/menit per user |
| Idempotency | GET |
| Status | CONFIRMED |

### API-PAY-05 — Verifikasi manual

| Atribut | Nilai |
|---|---|
| Method / Endpoint | POST `/admin/payments/{id}/verify-manual` |
| Description | Fallback (dan jalur utama untuk mode QRIS statis): staf mengonfirmasi dana diterima berdasarkan **mutasi/laporan merchant**, bukan screenshot peserta. Wajib referensi mutasi, nominal, dan unggahan bukti internal. Nominal harus sama dengan tagihan. Pembayaran → `PAID` (`verification_method=MANUAL`), registrasi → `ACTIVE`. Atau `decision=REJECT` → `FAILED` dengan alasan |
| Auth | Staf (MFA) |
| Authorization | PANITIA, SUPER_ADMIN |
| Rate limit | 120/menit per user |
| Idempotency | **Wajib** `Idempotency-Key`; pembayaran `PAID` tidak dapat diverifikasi ulang (`409 PAYMENT_ALREADY_PAID`) |
| Status | RECOMMENDED (F-017) |

| Field | Tipe | Wajib | Validasi |
|---|---|---|---|
| decision | enum `APPROVE`/`REJECT` | Ya | — |
| settlement_reference | string | Ya (APPROVE) | 3–100; unik lintas pembayaran (mencegah satu mutasi dipakai dua kali) |
| amount_received | integer | Ya (APPROVE) | = `payments.amount` |
| received_at | datetime | Ya (APPROVE) | ≤ sekarang |
| proof_file_key | string | Ya (APPROVE) | Purpose `PAYMENT_PROOF` |
| note / reason | string | Ya (REJECT) | Maks 500 |

Errors: `409 PAYMENT_ALREADY_PAID`, `409 INVALID_STATE_TRANSITION`, `422 VALIDATION_ERROR` (nominal tidak cocok, referensi duplikat). Audit log wajib (aktor, before/after, IP).

### API-PAY-06 — Rekonsiliasi

| Atribut | Nilai |
|---|---|
| Method / Endpoint | GET `/admin/payments/reconciliation` |
| Description | Ringkasan per periode/event: jumlah & total `PAID` per metode verifikasi, selisih terhadap data settlement provider (jika impor laporan provider tersedia — TBD), daftar anomali (webhook gagal signature, nominal tidak cocok, PAID tanpa registrasi ACTIVE). `format=xlsx|csv` menghasilkan job ekspor (API-ADM-07) |
| Auth | Staf |
| Authorization | PANITIA, SUPER_ADMIN |
| Rate limit | 10/menit per user |
| Idempotency | GET |
| Status | RECOMMENDED |

### API-PAY-07 — Unduh invoice

| Atribut | Nilai |
|---|---|
| Method / Endpoint | GET `/payments/{id}/invoice` |
| Description | PDF invoice/kuitansi untuk pembayaran `PAID` (nomor invoice, referensi, nominal, tanggal, pernyataan tanpa refund) |
| Auth | Ya |
| Authorization | PESERTA pemilik; Staf |
| Rate limit | 20/jam per user |
| Idempotency | GET |
| Status | RECOMMENDED |

Errors: `404`, `409 INVALID_STATE_TRANSITION` (belum PAID).

---

## 10. Question API (M-08)

Akses soal dan kunci jawaban **hanya** untuk EXAMINER dan SUPER_ADMIN. PANITIA tidak dapat membaca isi soal/kunci (hanya status paket). Setiap baca/ubah soal dicatat di `audit_logs`.

### API-QST-01 — Daftar soal

| Atribut | Nilai |
|---|---|
| Method / Endpoint | GET `/admin/questions` |
| Description | Filter: `subject_id`, `difficulty` (EASY/MEDIUM/HARD/VERY_HARD), `status` (DRAFT/READY/ARCHIVED), `q`, `unused_only` |
| Auth | Staf |
| Authorization | EXAMINER, SUPER_ADMIN |
| Rate limit | 120/menit per user |
| Idempotency | GET |
| Status | PROVISIONAL |

Respons: daftar ringkas (`id`, `subject`, `difficulty`, `status`, `version`, cuplikan stem 120 karakter, `used_in_locked_package`).

### API-QST-02 — Buat soal

| Atribut | Nilai |
|---|---|
| Method / Endpoint | POST `/admin/questions` |
| Description | Membuat soal pilihan ganda satu jawaban benar (DEC-14, TBD) |
| Auth | Staf |
| Authorization | EXAMINER, SUPER_ADMIN |
| Rate limit | 120/menit per user |
| Idempotency | `Idempotency-Key` disarankan |
| Status | PROVISIONAL (tipe/format DEC-14) |

| Field | Tipe | Wajib | Validasi |
|---|---|---|---|
| subject_id | string | Ya | Mapel-jenjang aktif |
| difficulty | enum | Ya | EASY/MEDIUM/HARD/VERY_HARD |
| stem | string (rich text/Markdown + notasi matematika) | Ya | 1–10.000; sanitasi HTML (whitelist tag) |
| image_file_keys | string[] | Tidak | Purpose `QUESTION_IMAGE` |
| options[].label | string | Ya | A–E; jumlah opsi 4–5 (TBD DEC-14) |
| options[].content | string | Ya | 1–2.000; sanitasi |
| options[].is_correct | boolean | Ya | Tepat satu `true` |
| explanation | string | Tidak | Pembahasan; visibilitas DEC-26 |

Respons `201` objek soal (versi 1). Errors: `422 VALIDATION_ERROR`.

### API-QST-03 — Ubah soal

| Atribut | Nilai |
|---|---|
| Method / Endpoint | PATCH `/admin/questions/{id}` |
| Description | Soal yang belum dipakai paket terkunci diubah langsung (versi naik). Soal dalam paket **terkunci** tidak dapat diubah; perbaikan hanya melalui anulir + rescore (API-SCR-02, DEC-23) |
| Auth | Staf |
| Authorization | EXAMINER, SUPER_ADMIN |
| Rate limit | 120/menit per user |
| Idempotency | Header `If-Match: <version>` wajib (optimistic locking); versi berbeda → `409 CONFLICT` |
| Status | PROVISIONAL |

Errors: `409 PACKAGE_LOCKED`, `409 CONFLICT`, `422`.

### API-QST-04 — Impor soal massal

| Atribut | Nilai |
|---|---|
| Method / Endpoint | POST `/admin/questions/import` |
| Description | Mengunggah file template (XLSX/CSV; format final DEC-14) lalu diproses worker. Mode `dry_run=true` hanya memvalidasi. Hasil: jumlah sukses/gagal + laporan error per baris |
| Auth | Staf |
| Authorization | EXAMINER, SUPER_ADMIN |
| Rate limit | 10/jam per user; maks 2.000 baris/file (PROVISIONAL) |
| Idempotency | **Wajib** `Idempotency-Key` (mencegah impor ganda) |
| Status | PROVISIONAL |

Field: `file_key`, `subject_id`, `dry_run`. Respons `202 { "data": { "job_id": "...", "status": "QUEUED" } }`; status job via API-ADM-07 (`GET /admin/exports/{id}` dipakai bersama untuk job). Errors: `422`.

### API-QST-05 — Susun paket soal

| Atribut | Nilai |
|---|---|
| Method / Endpoint | PUT `/admin/competition-subjects/{id}/questions` |
| Description | Mengganti seluruh pemetaan nomor → soal (`competition_subject_questions`) untuk event-mapel. Nomor 1–8 EASY, 9–16 MEDIUM, 17–24 HARD, 25–30 VERY_HARD (WV-18, berasal dari `scoring_rules` event) |
| Auth | Staf |
| Authorization | EXAMINER, SUPER_ADMIN |
| Rate limit | 30/menit per user |
| Idempotency | Alami (PUT) |
| Status | PROVISIONAL |

| Field | Tipe | Wajib | Validasi |
|---|---|---|---|
| items[].question_number | integer | Ya | 1..`question_count`, unik |
| items[].question_id | string | Ya | Soal `READY`, mapel sama, tidak duplikat dalam paket |

Errors: `409 PACKAGE_LOCKED`, `422 PACKAGE_INVALID` (rincian per nomor).

### API-QST-06 — Validasi paket

| Atribut | Nilai |
|---|---|
| Method / Endpoint | POST `/admin/competition-subjects/{id}/questions/validate` |
| Description | Memeriksa: jumlah = `question_count`; setiap nomor terisi; tingkat kesulitan sesuai rentang `scoring_rules`; tiap soal tepat satu kunci; total poin maksimum dihitung (102 pada nilai kerja; DEC-04 CONFLICT dengan 98) |
| Auth | Staf |
| Authorization | EXAMINER, SUPER_ADMIN |
| Rate limit | 30/menit per user |
| Idempotency | Tanpa efek samping |
| Status | PROVISIONAL |

Respons `200 { "data": { "valid": false, "max_score": 102, "errors": [ { "question_number": 12, "code": "DIFFICULTY_MISMATCH", "expected": "MEDIUM", "actual": "HARD" } ] } }`.

### API-QST-07 — Kunci paket

| Atribut | Nilai |
|---|---|
| Method / Endpoint | POST `/admin/competition-subjects/{id}/questions/lock` |
| Description | Menjalankan validasi; jika valid, paket dikunci (immutable), snapshot paket tanpa kunci dibangun ke cache Redis untuk API-EXAM-05. Wajib sebelum `window_start_at` |
| Auth | Staf (MFA) |
| Authorization | SUPER_ADMIN, PANITIA |
| Rate limit | 10/menit per user |
| Idempotency | Alami (sudah terkunci → 200) |
| Status | PROVISIONAL |

Errors: `422 PACKAGE_INVALID`. Audit log.

---

## 11. Examination API (M-09)

**Prinsip:** timer dan timestamp ditetapkan server (Baseline §10.1). `deadline_at = min(started_at + duration_minutes, window_end_at)` (ditambah perpanjangan via API-ADM-08). Grace period jaringan **DEC-33 (nilai kerja 30 detik, TBD)** hanya berlaku untuk menerima jawaban yang dikirim sebelum deadline tetapi tiba terlambat; tidak memperpanjang tampilan timer. Seluruh respons endpoint ujian ber-`Cache-Control: no-store`.

**State machine `exam_sessions.status`:** `IN_PROGRESS → SUBMITTED (MANUAL)` · `IN_PROGRESS → SUBMITTED (AUTO)` oleh worker saat deadline + grace · `IN_PROGRESS → SUBMITTED (ADMIN)` · Status `SUBMITTED` final; memicu scoring (queue).

### API-EXAM-01 — My Competition

| Atribut | Nilai |
|---|---|
| Method / Endpoint | GET `/me/competitions` |
| Description | Pendaftaran eligible (`ACTIVE`) beserta mapel, jadwal, status sesi (`NOT_STARTED`/`IN_PROGRESS`/`SUBMITTED`), status hasil (`PENDING`/`PUBLISHED`) |
| Auth | Ya |
| Authorization | PESERTA |
| Rate limit | 60/menit per user; cache per user 10 detik |
| Idempotency | GET |
| Status | CONFIRMED |

### API-EXAM-02 — Detail & kesiapan mapel

| Atribut | Nilai |
|---|---|
| Method / Endpoint | GET `/me/competition-subjects/{id}` |
| Description | Detail untuk halaman Exam Preparation: aturan, durasi, jumlah soal, jendela waktu, `can_start` + alasan jika tidak (`NOT_ELIGIBLE`, `NOT_OPEN`, `CLOSED`, `ALREADY_SUBMITTED`), `server_time` |
| Auth | Ya |
| Authorization | PESERTA yang terdaftar pada mapel tersebut (lainnya → 404) |
| Rate limit | 60/menit per user |
| Idempotency | GET |
| Status | CONFIRMED |

### API-EXAM-03 — Mulai/lanjutkan sesi

| Atribut | Nilai |
|---|---|
| Method / Endpoint | POST `/exam-sessions` |
| Description | Jika belum ada sesi: validasi eligibility (registrasi ACTIVE, mapel terdaftar, `now ∈ [window_start_at, latest_start_at atau window_end_at)`, paket terkunci), lalu membuat sesi dengan `started_at = now()` server dan `deadline_at`. Jika sesi `IN_PROGRESS` sudah ada → mengembalikan sesi yang sama (**resume**, tanpa mengubah `started_at`). Jika DEC-24 aktif, sesi perangkat sebelumnya ditandai `taken_over` dan dicatat di `exam_events` |
| Auth | Ya |
| Authorization | PESERTA pemilik `registration_subject` |
| Rate limit | 10/menit per user; per IP longgar (NAT sekolah) 600/menit |
| Idempotency | **Alami & wajib**: unique (`registration_subject_id`) → satu sesi per peserta per mapel; race diatasi `INSERT … ON CONFLICT DO NOTHING` lalu baca |
| Status | CONFIRMED |

| Field | Tipe | Wajib | Validasi |
|---|---|---|---|
| competition_subject_id | string | Ya | Terdaftar & eligible |
| client_info | object | Tidak | `user_agent`, `screen`, `timezone` (untuk log, tidak dipercaya) |

Respons `201` (baru) / `200` (resume):
```json
{ "data": { "id": "01JK...", "status": "IN_PROGRESS", "started_at": "2026-12-28T01:00:02.481Z", "deadline_at": "2026-12-28T03:00:02.481Z", "server_time": "2026-12-28T01:00:02.500Z", "question_count": 30, "answers": [ { "question_number": 3, "option_id": "opt_...", "client_seq": 7 } ], "last_client_seq": 7, "resumed": false } }
```
Errors: `422 EXAM_NOT_ELIGIBLE`, `422 EXAM_NOT_OPEN`, `409 EXAM_ALREADY_SUBMITTED`, `503 SERVICE_UNAVAILABLE` (paket belum siap di cache — klien retry dengan backoff + jitter).

### API-EXAM-04 — State sesi (recovery)

| Atribut | Nilai |
|---|---|
| Method / Endpoint | GET `/exam-sessions/{id}` |
| Description | Untuk recovery setelah refresh/putus koneksi: status, `started_at`, `deadline_at`, `server_time`, `remaining_ms`, seluruh jawaban tersimpan + `client_seq` per nomor, `last_client_seq`. Klien merekonsiliasi antrean lokal: entri lokal dengan seq > seq server dikirim ulang via API-ANS-02 |
| Auth | Ya |
| Authorization | PESERTA pemilik |
| Rate limit | 30/menit per user |
| Idempotency | GET |
| Status | CONFIRMED |

Errors: `404`.

### API-EXAM-05 — Paket soal

| Atribut | Nilai |
|---|---|
| Method / Endpoint | GET `/exam-sessions/{id}/questions` |
| Description | Mengembalikan seluruh soal sesi sekali jalan dari snapshot cache Redis (tanpa `is_correct`, tanpa `explanation`, tanpa ID soal internal — memakai `question_number` dan `option_id` acak per sesi). Urutan nomor **tetap** 1–30 (nomor terikat tingkat kesulitan, WV-18). Pengacakan urutan opsi per sesi: RECOMMENDED, menunggu persetujuan (pengacakan urutan soal tidak diterapkan karena nomor memiliki makna bobot). URL gambar adalah signed URL CDN berumur ≤ durasi sesi |
| Auth | Ya |
| Authorization | PESERTA pemilik; hanya saat status `IN_PROGRESS` dan `now < deadline_at + grace` |
| Rate limit | 6/menit per user (ambil ulang hanya saat recovery) |
| Idempotency | GET; hasil deterministik per sesi (seed acak opsi disimpan di sesi) |
| Status | CONFIRMED |

Respons `200`:
```json
{ "data": { "session_id": "01JK...", "questions": [ { "question_number": 1, "difficulty": "EASY", "points": 2, "stem": "...", "images": ["https://cdn.../q1.webp?sig=..."], "options": [ { "option_id": "o_9fK2", "label": "A", "content": "..." } ] } ] } }
```
Errors: `404`, `409 EXAM_ALREADY_SUBMITTED`, `422 EXAM_DEADLINE_PASSED`.

> Catatan: menampilkan `difficulty`/`points` ke peserta: RECOMMENDED (transparansi bobot), konfirmasi bersama DEC-26.

### API-EXAM-06 — Kumpulkan

| Atribut | Nilai |
|---|---|
| Method / Endpoint | POST `/exam-sessions/{id}/submit` |
| Description | Mengakhiri sesi: `submitted_at = now()` server (dipakai tie-breaker, WV-22), `submit_type=MANUAL`. Body boleh membawa sisa antrean jawaban (`final_answers`) yang diproses dengan aturan API-ANS-02 dalam transaksi yang sama **sebelum** sesi ditutup. Jika `now > deadline_at + grace`, sesi tetap ditutup dengan `submitted_at = deadline_at` dan jawaban yang terlambat ditolak. Scoring diantrikan |
| Auth | Ya |
| Authorization | PESERTA pemilik |
| Rate limit | 10/menit per user |
| Idempotency | **Alami & wajib**: sesi `SUBMITTED` → `200` dengan data submit yang sama (tidak mengubah `submitted_at`); row lock pada sesi |
| Status | CONFIRMED |

| Field | Tipe | Wajib | Validasi |
|---|---|---|---|
| final_answers[] | array | Tidak | Struktur = API-ANS-02 `items[]` |
| confirm | boolean | Ya | Harus `true` (konfirmasi UI) |

Respons `200 { "data": { "status": "SUBMITTED", "submit_type": "MANUAL", "submitted_at": "...", "answered_count": 28, "rejected_items": [] } }`. Errors: `404`, `422 VALIDATION_ERROR`.

> Auto-submit: worker memindai sesi `IN_PROGRESS` dengan `deadline_at + grace < now` (indeks parsial) dan menutupnya dengan `submit_type=AUTO`, `submitted_at = deadline_at`.

### API-EXAM-07 — Log aktivitas

| Atribut | Nilai |
|---|---|
| Method / Endpoint | POST `/exam-sessions/{id}/events` |
| Description | Batch event klien: `VISIBILITY_HIDDEN`, `VISIBILITY_VISIBLE`, `WINDOW_BLUR`, `WINDOW_FOCUS`, `FULLSCREEN_EXIT`, `OFFLINE`, `ONLINE`, `PAGE_RELOAD`, `COPY_ATTEMPT`, `PASTE_ATTEMPT`. Server menambahkan `received_at` server; `client_ts` disimpan apa adanya (tidak dipercaya). Ringkasan counter per sesi diperbarui untuk monitoring (API-ADM-09). Konsekuensi pelanggaran **TBD (DEC-07)**; respons dapat memuat `warning` untuk ditampilkan |
| Auth | Ya |
| Authorization | PESERTA pemilik; sesi `IN_PROGRESS` |
| Rate limit | 12/menit per sesi; maks 50 event/batch |
| Idempotency | `events[].client_event_id` unik per sesi (duplikat diabaikan) |
| Status | PROVISIONAL |

Respons `202 { "data": { "accepted": 3, "warning": null } }`. Errors: `409 EXAM_ALREADY_SUBMITTED` (event setelah submit diabaikan).

### API-EXAM-08 — Heartbeat

| Atribut | Nilai |
|---|---|
| Method / Endpoint | POST `/exam-sessions/{id}/heartbeat` |
| Description | Dikirim tiap 30 detik (PROVISIONAL): sinkronisasi `server_time`, `remaining_ms`, status sesi (deteksi submit oleh admin/auto, `taken_over`), `last_client_seq` server, dan perpanjangan waktu. Memperpanjang idle sesi login. Tidak menulis ke PostgreSQL (state di Redis) agar ringan |
| Auth | Ya |
| Authorization | PESERTA pemilik |
| Rate limit | 6/menit per sesi |
| Idempotency | Tanpa efek bisnis |
| Status | CONFIRMED |

Field: `last_client_seq` (integer), `pending_count` (integer). Respons `200 { "data": { "status": "IN_PROGRESS", "server_time": "...", "deadline_at": "...", "remaining_ms": 5432100, "server_last_client_seq": 41, "action": null } }` — `action` ∈ `null`/`RESYNC`/`SUBMITTED`/`TAKEN_OVER`. Errors: `404`, `409 EXAM_SESSION_TAKEN_OVER`.

---

## 12. Answer API (M-09)

**Aturan `client_seq`:** bilangan bulat naik monoton **per sesi** (bukan per soal), dihasilkan klien untuk setiap perubahan jawaban. Server menyimpan per (`exam_session_id`, `question_number`) nilai `client_seq` terakhir dan `exam_sessions.last_client_seq`. Penulisan diterima jika `client_seq` > seq tersimpan untuk nomor tersebut; selain itu ditolak `409 STALE_CLIENT_SEQ` (tanpa mengubah data). Dengan demikian pengiriman ulang dan urutan kedatangan acak tidak menimpa jawaban yang lebih baru. Upsert memakai satu pernyataan kondisional (`ON CONFLICT … DO UPDATE … WHERE excluded.client_seq > exam_answers.client_seq`).

**Aturan deadline:** jawaban diterima jika `server_received_at ≤ deadline_at + grace (DEC-33)`. Di luar itu → `422 EXAM_DEADLINE_PASSED`. `answered_at` = waktu server.

### API-ANS-01 — Simpan satu jawaban

| Atribut | Nilai |
|---|---|
| Method / Endpoint | PUT `/exam-sessions/{id}/answers/{questionNumber}` |
| Description | Menyimpan/mengganti/mengosongkan jawaban satu nomor (autosave setiap perubahan pilihan). `option_id: null` = mengosongkan jawaban |
| Auth | Ya |
| Authorization | PESERTA pemilik; sesi `IN_PROGRESS` |
| Rate limit | 60/menit per sesi (burst 20) |
| Idempotency | **Alami** melalui `client_seq` (seq sama dikirim ulang → `409 STALE_CLIENT_SEQ` yang oleh klien diperlakukan sebagai sukses jika jawaban server = jawaban lokal; respons 409 memuat state server) |
| Status | CONFIRMED |

| Field | Tipe | Wajib | Validasi |
|---|---|---|---|
| option_id | string \| null | Ya | Salah satu `option_id` nomor tersebut pada sesi ini |
| client_seq | integer | Ya | ≥ 1 |
| client_ts | datetime | Tidak | Hanya untuk diagnosis |

Respons `200 { "data": { "question_number": 12, "option_id": "o_x7Q", "client_seq": 42, "saved_at": "2026-12-28T01:31:10.004Z" } }`.
`409 STALE_CLIENT_SEQ` → `{ "error": { "code": "STALE_CLIENT_SEQ", ... , "details": [ { "server_client_seq": 45, "server_option_id": "o_k2P" } ] } }`.
Errors lain: `404`, `409 EXAM_ALREADY_SUBMITTED`, `422 EXAM_DEADLINE_PASSED`, `422 VALIDATION_ERROR` (opsi bukan milik nomor/sesi).

### API-ANS-02 — Sinkron batch (antrean offline)

| Atribut | Nilai |
|---|---|
| Method / Endpoint | POST `/exam-sessions/{id}/answers/batch` |
| Description | Mengirim antrean lokal setelah koneksi pulih. Setiap item diproses independen dengan aturan seq & deadline; hasil per item. Satu transaksi per batch |
| Auth | Ya |
| Authorization | PESERTA pemilik; sesi `IN_PROGRESS` |
| Rate limit | 10/menit per sesi; maks 60 item/batch |
| Idempotency | Alami per item (`client_seq`) |
| Status | CONFIRMED |

| Field | Tipe | Wajib | Validasi |
|---|---|---|---|
| items[].question_number | integer | Ya | 1..`question_count` |
| items[].option_id | string \| null | Ya | Sesuai sesi |
| items[].client_seq | integer | Ya | ≥ 1 |
| items[].client_ts | datetime | Tidak | Diagnosis |

Respons `200`:
```json
{ "data": { "results": [ { "question_number": 4, "status": "SAVED", "client_seq": 51 }, { "question_number": 9, "status": "STALE", "server_client_seq": 53 }, { "question_number": 10, "status": "REJECTED_DEADLINE" } ], "server_last_client_seq": 53 } }
```
Errors (level request): `404`, `409 EXAM_ALREADY_SUBMITTED`, `422 VALIDATION_ERROR`.

---

## 13. Scoring API (M-10)

Scoring berjalan di worker setelah submit: untuk tiap nomor, benar → poin `scoring_rules` sesuai tingkat; salah/kosong → 0 (WV-20). Hasil di `exam_results` dengan `scoring_version`. Tidak ada koreksi nilai manual per peserta (WV-26).

### API-SCR-01 — Hasil per peserta (admin)

| Atribut | Nilai |
|---|---|
| Method / Endpoint | GET `/admin/competition-subjects/{id}/results` |
| Description | Daftar hasil: peserta, total poin, benar per tingkat, `duration_ms` (submitted_at − started_at), `submit_type`, ringkasan event aktivitas, status scoring |
| Auth | Staf |
| Authorization | PANITIA, SUPER_ADMIN |
| Rate limit | 60/menit per user |
| Idempotency | GET |
| Status | PROVISIONAL |

### API-SCR-02 — Rescore

| Atribut | Nilai |
|---|---|
| Method / Endpoint | POST `/admin/competition-subjects/{id}/rescore` |
| Description | Menghitung ulang seluruh hasil (versi baru) setelah **anulir soal** (DEC-23, RECOMMENDED). Perlakuan soal anulir: TBD (opsi: semua peserta mendapat poin penuh / soal dikeluarkan dari nilai maksimum). Ranking run yang ada ditandai `SUPERSEDED` bila belum dipublikasi; bila sudah dipublikasi, perlu keputusan SUPER_ADMIN (WV-27 keputusan final) |
| Auth | Staf (MFA) |
| Authorization | SUPER_ADMIN |
| Rate limit | 5/jam per user |
| Idempotency | **Wajib** `Idempotency-Key` |
| Status | RECOMMENDED (DEC-23) |

Field: `annulled_question_numbers[]`, `annulment_policy` (enum, TBD), `reason` (wajib, maks 1.000). Respons `202 { "data": { "job_id": "...", "scoring_version": 2 } }`. Audit log wajib.

### API-SCR-03 — Hasil saya

| Atribut | Nilai |
|---|---|
| Method / Endpoint | GET `/me/results` |
| Description | Hasil per mapel hanya setelah ranking run dipublikasi (H+1, WV-25). Isi: total poin, peringkat, kategori juara. Rincian jawaban/kunci/pembahasan **TBD (DEC-26)** |
| Auth | Ya |
| Authorization | PESERTA |
| Rate limit | 30/menit per user; cache 60 detik |
| Idempotency | GET |
| Status | PROVISIONAL |

---

## 14. Ranking API (M-11)

Ranking per event-mapel (lingkup lain TBD, DEC-12). Urutan: `total_points DESC`, `duration_ms ASC` (WV-21/22), tie-breaker lanjutan TBD (DEC-13); jika masih sama → peringkat bersama (*dense rank*, RECOMMENDED sampai DEC-13 diputuskan).

### API-RNK-01 — Hitung ranking

| Atribut | Nilai |
|---|---|
| Method / Endpoint | POST `/admin/competition-subjects/{id}/ranking-runs` |
| Description | Membuat snapshot `ranking_runs` (status `DRAFT`) setelah jendela ujian ditutup dan seluruh sesi ter-scoring. Run `DRAFT` sebelumnya ditandai `SUPERSEDED`. Parameter (aturan urut, jumlah juara per kategori — DEC-12) disimpan di run |
| Auth | Staf |
| Authorization | PANITIA, SUPER_ADMIN |
| Rate limit | 10/jam per event-mapel |
| Idempotency | **Wajib** `Idempotency-Key` |
| Status | PROVISIONAL |

Field: `winner_slots` (object, mis. `{ "JUARA_1": 1, "JUARA_2": 1, "JUARA_3": 1 }` — TBD DEC-12), `note`. Errors: `409 INVALID_STATE_TRANSITION` (jendela belum ditutup / masih ada sesi IN_PROGRESS / scoring belum selesai).

### API-RNK-02 — Lihat run

| Atribut | Nilai |
|---|---|
| Method / Endpoint | GET `/admin/ranking-runs/{id}` |
| Description | Metadata run + baris `ranking_results` (peringkat, peserta, poin, durasi, kategori juara, flag aktivitas mencurigakan untuk review DEC-07) |
| Auth | Staf |
| Authorization | PANITIA, SUPER_ADMIN |
| Rate limit | 60/menit per user |
| Idempotency | GET |
| Status | PROVISIONAL |

### API-RNK-03 — Publikasi ranking

| Atribut | Nilai |
|---|---|
| Method / Endpoint | POST `/admin/ranking-runs/{id}/publish` |
| Description | Mempublikasikan run. **Hanya run berstatus `DRAFT` yang merupakan run terbaru untuk event-mapel tersebut** yang dapat dipublikasi; run lain → `409 RANKING_RUN_NOT_LATEST`. Run yang dipublikasi menjadi immutable; hasil peserta (API-SCR-03) dan leaderboard (API-RNK-05) membaca dari run ini; notifikasi hasil diantrikan; generate sertifikat dapat dipicu (API-CERT-05) |
| Auth | Staf (MFA) |
| Authorization | SUPER_ADMIN, PANITIA |
| Rate limit | 5/jam per user |
| Idempotency | **Alami**: run sudah `PUBLISHED` → `200` tanpa efek ulang; row lock pada run |
| Status | PROVISIONAL |

Field: `confirm` (true), `publish_at` (opsional, terjadwal H+1). Errors: `409 RANKING_RUN_NOT_LATEST`, `409 INVALID_STATE_TRANSITION`. Audit log wajib.

### API-RNK-04 — Ekspor ranking

| Atribut | Nilai |
|---|---|
| Method / Endpoint | GET `/admin/ranking-runs/{id}/export` |
| Description | XLSX/CSV dari snapshot run yang sama (fallback spreadsheet WV-25). Menyertakan ID run, versi scoring, waktu generate, checksum SHA-256 file |
| Auth | Staf |
| Authorization | PANITIA, SUPER_ADMIN |
| Rate limit | 10/menit per user |
| Idempotency | GET |
| Status | CONFIRMED |

Query: `format=xlsx|csv`. Respons file (atau `202` job bila > 10.000 baris).

### API-RNK-05 — Leaderboard nilai

| Atribut | Nilai |
|---|---|
| Method / Endpoint | GET `/competitions/{id}/leaderboard` |
| Description | Leaderboard dari run `PUBLISHED`, per event-mapel (`competition_subject_id` wajib). Data ditampilkan: peringkat, nama (dapat disamarkan), asal sekolah, poin. Lingkup visibilitas (publik vs peserta saja, top-N vs penuh) **TBD**. Terpisah total dari leaderboard loyalty (API-LOY-01) |
| Auth | Ya (default; publik TBD) |
| Authorization | PESERTA |
| Rate limit | 60/menit per user; cache CDN/Redis 60 detik |
| Idempotency | GET |
| Status | CONFIRMED (dashboard) / TBD (lingkup) |

---

## 15. Certificate API (M-12)

### API-CERT-01 — Sertifikat saya

| Atribut | Nilai |
|---|---|
| Method / Endpoint | GET `/me/certificates` |
| Description | Daftar sertifikat partisipasi dan piagam juara milik peserta (`certificate_number`, tipe, event, mapel, status `ISSUED`/`REVOKED`, `issued_at`) |
| Auth | Ya |
| Authorization | PESERTA |
| Rate limit | 30/menit per user |
| Idempotency | GET |
| Status | CONFIRMED |

### API-CERT-02 — Unduh sertifikat

| Atribut | Nilai |
|---|---|
| Method / Endpoint | GET `/me/certificates/{id}/download` |
| Description | `302` ke signed URL object storage (berlaku 5 menit). File privat; tidak ada URL publik permanen |
| Auth | Ya |
| Authorization | PESERTA pemilik |
| Rate limit | 20/jam per user |
| Idempotency | GET |
| Status | CONFIRMED |

Errors: `404`, `409 INVALID_STATE_TRANSITION` (belum diterbitkan/dicabut).

### API-CERT-03 — Verifikasi publik

| Atribut | Nilai |
|---|---|
| Method / Endpoint | GET `/certificates/verify/{code}` |
| Description | Target QR pada sertifikat. Mengembalikan status keaslian dan data minimal: nama peserta, event, mapel, tipe sertifikat, kategori juara, tanggal terbit. **Tidak** menampilkan email, WhatsApp, alamat, sekolah lengkap (minimisasi data, SEC-DATA-07) |
| Auth | Tidak |
| Authorization | Publik |
| Rate limit | 30/menit per IP; kode verifikasi acak ≥ 80 bit (tidak dapat dienumerasi) |
| Idempotency | GET |
| Status | RECOMMENDED (F-036) |

Respons `200 { "data": { "valid": true, "status": "ISSUED", "certificate_number": "AC/2026/12/MAT-SMA/000123", "participant_name": "Budi S.", "competition": "Aksara Champion Desember 2026", "subject": "Matematika (SMA/SMK)", "type": "WINNER", "award": "JUARA_1", "issued_at": "..." } }`. Kode tidak ditemukan → `404` dengan pesan "Sertifikat tidak ditemukan".

### API-CERT-04 — Kelola template

| Atribut | Nilai |
|---|---|
| Method / Endpoint | POST `/admin/certificate-templates` · PATCH `/admin/certificate-templates/{id}` |
| Description | Template per event dan tipe (`PARTICIPATION`/`WINNER`): file latar (PDF/PNG dari branding client), posisi placeholder (`{nama}`, `{mapel}`, `{jenjang}`, `{peringkat}`, `{nomor}`, `{qr}`, `{tanggal}`), font. Endpoint preview mengembalikan contoh PDF (`?preview=true`) |
| Auth | Staf |
| Authorization | PANITIA, SUPER_ADMIN |
| Rate limit | 30/menit per user |
| Idempotency | POST: `Idempotency-Key` disarankan |
| Status | CONFIRMED |

Errors: `422` (placeholder wajib hilang), `409` (template terkunci karena sudah dipakai generate — buat versi baru).

### API-CERT-05 — Generate massal

| Atribut | Nilai |
|---|---|
| Method / Endpoint | POST `/admin/competitions/{id}/certificates/generate` |
| Description | Job worker: menerbitkan sertifikat partisipasi untuk peserta yang memenuhi syarat (DEC-25: nilai kerja per mapel, wajib submit) dan piagam juara dari run `PUBLISHED`. Melewati yang sudah terbit (unik per peserta+mapel+tipe). Nomor sertifikat unik berurutan per event-mapel; kode verifikasi acak |
| Auth | Staf (MFA) |
| Authorization | PANITIA, SUPER_ADMIN |
| Rate limit | 5/jam per event |
| Idempotency | **Wajib** `Idempotency-Key` + idempoten alami (unique constraint) |
| Status | CONFIRMED (terbit) / TBD (syarat DEC-25) |

Field: `types[]` (`PARTICIPATION`, `WINNER`), `competition_subject_ids[]` (opsional). Respons `202 { "data": { "job_id": "..." } }`. Errors: `409` (ranking belum dipublikasi untuk WINNER), `422` (template belum ada).

### API-CERT-06 — Daftar sertifikat (admin)

| Atribut | Nilai |
|---|---|
| Method / Endpoint | GET `/admin/certificates` |
| Description | Filter `competition_id`, `type`, `status`, `q`. Pencabutan (`REVOKED`) dilakukan via PATCH pada endpoint yang sama `/{id}` oleh SUPER_ADMIN dengan alasan (bagian dari API-CERT-06) |
| Auth | Staf |
| Authorization | PANITIA (baca), SUPER_ADMIN (baca + cabut) |
| Rate limit | 60/menit per user |
| Idempotency | GET; cabut idempoten alami |
| Status | CONFIRMED |

---

## 16. Merchandise API (M-14)

Pembayaran merchandise **tidak** diproses oleh sistem Aksara Champion; checkout dan pembayaran terjadi di Orderonline.id (FC-05, FC-09, WV-31). Integrasi API/webhook Orderonline.id **TBD (DEC-20)** dan tidak diasumsikan.

### API-MERCH-01 — Katalog

| Atribut | Nilai |
|---|---|
| Method / Endpoint | GET `/merchandise/products` |
| Description | Produk `ACTIVE`: nama, foto (CDN), harga tampilan, ringkasan. Query `context=post_certificate` untuk alur "Tawaran Upgrade Merchandise" (FC-09) mengembalikan produk yang ditandai untuk penawaran tersebut (makna "upgrade" TBD, DEC-20) |
| Auth | Ya |
| Authorization | PESERTA |
| Rate limit | 60/menit per user; cache 5 menit |
| Idempotency | GET |
| Status | CONFIRMED |

### API-MERCH-02 — Detail produk

| Atribut | Nilai |
|---|---|
| Method / Endpoint | GET `/merchandise/products/{id}` |
| Description | Detail produk, galeri foto, deskripsi, harga tampilan (harga final mengikuti Orderonline.id) |
| Auth | Ya |
| Authorization | PESERTA |
| Rate limit | 60/menit per user |
| Idempotency | GET |
| Status | CONFIRMED |

### API-MERCH-03 — Pengalihan checkout

| Atribut | Nilai |
|---|---|
| Method / Endpoint | POST `/merchandise/products/{id}/checkout-redirect` |
| Description | **Hanya** mencatat klik (untuk analitik/konversi; dicatat sebagai event analitik, bukan pesanan) dan mengembalikan URL checkout Orderonline.id produk tersebut. Tidak membuat tagihan, tidak menerima data pembayaran, tidak menyimpan status pesanan. URL tujuan berasal dari database (allowlist domain `orderonline.id` dan subdomainnya) — tidak menerima URL dari klien (mencegah open redirect) |
| Auth | Ya |
| Authorization | PESERTA |
| Rate limit | 30/menit per user |
| Idempotency | Tidak wajib (tanpa efek bisnis) |
| Status | CONFIRMED |

Field: `source` (enum `DASHBOARD`/`POST_CERTIFICATE`). Respons `200 { "data": { "redirect_url": "https://<toko>.orderonline.id/...", "open_in": "NEW_TAB" } }`. Errors: `404` (produk nonaktif), `422` (URL produk tidak lolos allowlist — konfigurasi salah).

### API-MERCH-04 — Kelola produk

| Atribut | Nilai |
|---|---|
| Method / Endpoint | POST `/admin/merchandise/products` · PATCH `/admin/merchandise/products/{id}` |
| Description | CRUD produk (`merchandise_products`) |
| Auth | Staf |
| Authorization | PANITIA, SUPER_ADMIN |
| Rate limit | 60/menit per user |
| Idempotency | POST: `Idempotency-Key` disarankan |
| Status | CONFIRMED |

| Field | Tipe | Wajib | Validasi |
|---|---|---|---|
| name | string | Ya | 2–150 |
| description | string | Tidak | Maks 5.000, disanitasi |
| display_price | integer | Ya | ≥ 0 |
| image_file_keys | string[] | Ya | 1–8 file purpose `MERCH_IMAGE` |
| checkout_url | string | Ya | https; host `orderonline.id` atau `*.orderonline.id` |
| show_in_post_certificate_offer | boolean | Tidak | FC-09 |
| status | enum `ACTIVE`/`INACTIVE` | Tidak | — |
| sort_order | integer | Tidak | — |

---

## 17. Loyalty API (M-15)

Mekanisme perolehan poin **TBD (DEC-15)**; makna "Pesanan Diproses" pada alur loyalty **TBD (DEC-21)**. Saldo = SUM ledger `loyalty_transactions` (immutable; koreksi = transaksi pembalik). Terpisah dari ranking olimpiade.

### API-LOY-01 — Leaderboard & live count

| Atribut | Nilai |
|---|---|
| Method / Endpoint | GET `/loyalty/leaderboard` |
| Description | Top-N peserta berdasarkan saldo poin (sorted set Redis, dibangun ulang dari ledger), posisi peserta sendiri, dan "live count dari seluruh peserta" (interpretasi kerja: total peserta/poin terkini — TBD DEC-15). Nama dapat disamarkan |
| Auth | Ya |
| Authorization | PESERTA |
| Rate limit | 30/menit per user; cache 15 detik (≈ "live") |
| Idempotency | GET |
| Status | CONFIRMED (alur) / TBD (mekanisme) |

Respons `200 { "data": { "live_count": { "participants": 2841, "total_points": null }, "top": [ { "rank": 1, "display_name": "Ani P.", "points": 120 } ], "me": { "rank": 57, "points": 40 }, "updated_at": "..." } }`.

### API-LOY-02 — Riwayat poin saya

| Atribut | Nilai |
|---|---|
| Method / Endpoint | GET `/me/loyalty/transactions` |
| Description | Ledger peserta: tanggal, delta, sumber, keterangan, saldo berjalan |
| Auth | Ya |
| Authorization | PESERTA |
| Rate limit | 30/menit per user |
| Idempotency | GET |
| Status | TBD (DEC-15) |

### API-LOY-03 — Penyesuaian poin

| Atribut | Nilai |
|---|---|
| Method / Endpoint | POST `/admin/loyalty/adjustments` |
| Description | Menambah/mengurangi poin secara manual dengan alasan wajib; tercatat sebagai transaksi ledger `source=MANUAL_ADJUSTMENT` + audit log. Saldo tidak boleh negatif (RECOMMENDED) |
| Auth | Staf (MFA) |
| Authorization | PANITIA, SUPER_ADMIN |
| Rate limit | 60/menit per user |
| Idempotency | **Wajib** `Idempotency-Key` (mencegah poin ganda) |
| Status | RECOMMENDED |

Field: `user_id`, `delta` (integer ≠ 0, |delta| ≤ batas configurable), `reason` (10–500), `reference` (opsional). Errors: `422` (saldo negatif / melebihi batas), `404`.

### API-LOY-04 — Ekspor leaderboard loyalty

| Atribut | Nilai |
|---|---|
| Method / Endpoint | GET `/admin/loyalty/leaderboard/export` |
| Description | XLSX/CSV untuk pengumuman manual di Instagram dan kontak via WhatsApp (FC-06): peringkat, nama, poin, nomor WhatsApp (khusus staf) |
| Auth | Staf |
| Authorization | PANITIA, SUPER_ADMIN |
| Rate limit | 10/menit per user |
| Idempotency | GET |
| Status | CONFIRMED (alur) |

---

## 18. Admin API (M-16)

### API-ADM-01 — Statistik dashboard admin

| Atribut | Nilai |
|---|---|
| Method / Endpoint | GET `/admin/dashboard/stats` |
| Description | Ringkasan sesuai peran: jumlah akun, pendaftaran per status/tipe/jenjang, pembayaran PAID/pending, review Gratis tertunda, sesi ujian aktif (live), status paket soal (EXAMINER: hanya statistik soal) |
| Auth | Staf |
| Authorization | PANITIA, EXAMINER (terbatas), SUPER_ADMIN |
| Rate limit | 30/menit per user; cache 30 detik |
| Idempotency | GET |
| Status | CONFIRMED |

### API-ADM-02 — Daftar peserta

| Atribut | Nilai |
|---|---|
| Method / Endpoint | GET `/admin/participants` |
| Description | Filter `q`, `education_level_id`, `status`, `created_from/to`; data kontak di-mask di daftar |
| Auth | Staf |
| Authorization | PANITIA, SUPER_ADMIN |
| Rate limit | 120/menit per user |
| Idempotency | GET |
| Status | CONFIRMED |

### API-ADM-03 — Detail/ubah peserta

| Atribut | Nilai |
|---|---|
| Method / Endpoint | GET · PATCH `/admin/participants/{id}` |
| Description | GET: profil lengkap, pendaftaran, pembayaran, sesi ujian (akses data lengkap dicatat di audit log). PATCH: ubah status akun (`ACTIVE`/`SUSPENDED`) dengan alasan, kirim ulang verifikasi, koreksi data profil atas permintaan peserta |
| Auth | Staf |
| Authorization | PANITIA, SUPER_ADMIN |
| Rate limit | 60/menit per user |
| Idempotency | PATCH alami |
| Status | CONFIRMED |

Errors: `404`, `422`. Suspend mencabut seluruh sesi aktif.

### API-ADM-04 — Kelola user staf

| Atribut | Nilai |
|---|---|
| Method / Endpoint | GET · POST · PATCH `/admin/users[/{id}]` |
| Description | Membuat akun staf (undangan via email, set password sendiri, MFA wajib saat login pertama), mengubah peran, menonaktifkan, reset MFA. SUPER_ADMIN tidak dapat menonaktifkan/menurunkan dirinya sendiri; minimal satu SUPER_ADMIN aktif harus tersisa |
| Auth | Staf (MFA) |
| Authorization | SUPER_ADMIN |
| Rate limit | 30/menit per user |
| Idempotency | POST: `Idempotency-Key` wajib |
| Status | CONFIRMED |

Field: `email`, `full_name`, `role` (PANITIA/EXAMINER/SUPER_ADMIN), `status`. Errors: `409` (email ada), `422`, `409 INVALID_STATE_TRANSITION`. Audit log wajib.

### API-ADM-05 — Audit log

| Atribut | Nilai |
|---|---|
| Method / Endpoint | GET `/admin/audit-logs` |
| Description | Filter `actor_id`, `action`, `entity_type`, `entity_id`, `from/to`. Read-only; tidak ada endpoint ubah/hapus |
| Auth | Staf (MFA) |
| Authorization | SUPER_ADMIN |
| Rate limit | 60/menit per user |
| Idempotency | GET |
| Status | CONFIRMED |

### API-ADM-06 — Pengaturan sistem

| Atribut | Nilai |
|---|---|
| Method / Endpoint | GET · PUT `/admin/settings` |
| Description | Key-value yang di-whitelist: default batas mapel, default harga VIP, grace period (DEC-33), interval heartbeat, mode pembayaran (`DYNAMIC_QRIS`/`STATIC_QRIS_MANUAL`, DEC-06), single active session (DEC-24), masa berlaku tagihan, mode maintenance, kebijakan sanksi pelanggaran (DEC-07). Secret (kunci provider) **tidak** dikelola via endpoint ini |
| Auth | Staf (MFA) |
| Authorization | SUPER_ADMIN |
| Rate limit | 30/menit per user |
| Idempotency | PUT alami |
| Status | CONFIRMED |

Errors: `422` (key tidak dikenal/nilai di luar rentang). Audit log before/after.

### API-ADM-07 — Job laporan & ekspor

| Atribut | Nilai |
|---|---|
| Method / Endpoint | POST `/admin/exports` · GET `/admin/exports/{id}` |
| Description | POST membuat job ekspor (`type`: PARTICIPANTS, REGISTRATIONS, PAYMENTS, RECONCILIATION, RESULTS, RANKING, CERTIFICATES, LOYALTY, EXAM_EVENTS; `format`: xlsx/csv; filter). GET mengembalikan status job (`QUEUED`/`RUNNING`/`DONE`/`FAILED`) dan signed URL file (berlaku 15 menit) — juga dipakai untuk status job impor soal (API-QST-04) |
| Auth | Staf |
| Authorization | PANITIA, SUPER_ADMIN (EXAMINER hanya job impor miliknya) |
| Rate limit | 10/jam per user untuk POST |
| Idempotency | POST: `Idempotency-Key` wajib |
| Status | CONFIRMED |

Setiap pembuatan dan pengunduhan ekspor data pribadi dicatat di audit log.

### API-ADM-08 — Perpanjangan waktu sesi

| Atribut | Nilai |
|---|---|
| Method / Endpoint | POST `/admin/exam-sessions/{id}/extend` |
| Description | Menambah `deadline_at` sesi `IN_PROGRESS` (atau membuka kembali sesi `SUBMITTED/AUTO` yang terdampak gangguan sistemik — TBD DEC-34). Karena tidak ada bantuan teknis live (WV-30), dipakai untuk gangguan sistemik berdasarkan bukti log server, bukan permintaan individual. Durasi tambahan dicatat; tie-breaker memakai `duration_ms` aktual tanpa kompensasi (TBD DEC-13/DEC-34) |
| Auth | Staf (MFA) |
| Authorization | SUPER_ADMIN |
| Rate limit | 60/menit per user |
| Idempotency | **Wajib** `Idempotency-Key` |
| Status | RECOMMENDED / TBD (DEC-34) |

Field: `extra_minutes` (1–60), `reason` (wajib, 10–1.000), `incident_reference` (opsional). Mendukung operasi massal via `session_ids[]` pada path `/admin/exam-sessions/bulk/extend` — **lihat usulan penambahan baseline**. Audit log wajib.

### API-ADM-09 — Monitoring ujian live

| Atribut | Nilai |
|---|---|
| Method / Endpoint | GET `/admin/competition-subjects/{id}/monitoring` |
| Description | Agregat real-time dari Redis: sesi aktif, sudah submit, belum mulai, heartbeat terakhir > 2 menit (kemungkinan putus), jumlah event pindah tab per sesi (top-N), error rate autosave. Polling tiap 15 detik |
| Auth | Staf |
| Authorization | PANITIA, SUPER_ADMIN |
| Rate limit | 10/menit per user |
| Idempotency | GET |
| Status | RECOMMENDED (F-045) |

---

## 19. Notification API (M-13)

### API-NTF-01 — Notifikasi saya

| Atribut | Nilai |
|---|---|
| Method / Endpoint | GET `/me/notifications` |
| Description | Notifikasi in-app terbaru (cursor), `unread_count` |
| Auth | Ya |
| Authorization | PESERTA |
| Rate limit | 30/menit per user |
| Idempotency | GET |
| Status | RECOMMENDED |

### API-NTF-02 — Tandai dibaca

| Atribut | Nilai |
|---|---|
| Method / Endpoint | PATCH `/me/notifications/{id}/read` |
| Description | Menandai satu notifikasi dibaca (`id=all` menandai semua) |
| Auth | Ya |
| Authorization | PESERTA pemilik |
| Rate limit | 60/menit per user |
| Idempotency | Alami |
| Status | RECOMMENDED |

### API-NTF-03 — Pengumuman terbit

| Atribut | Nilai |
|---|---|
| Method / Endpoint | GET `/announcements` |
| Description | Pengumuman `PUBLISHED` dengan audiens `PUBLIC` (tanpa login) atau `PARTICIPANT` / per event / per jenjang (login). Filter `competition_id` |
| Auth | Opsional |
| Authorization | Publik/PESERTA |
| Rate limit | Edge cache 60 detik; 120/menit per IP |
| Idempotency | GET |
| Status | RECOMMENDED |

### API-NTF-04 — Kelola pengumuman

| Atribut | Nilai |
|---|---|
| Method / Endpoint | POST `/admin/announcements` · PATCH `/admin/announcements/{id}` |
| Description | Judul, isi (Markdown tersanitasi), audiens, event/jenjang target, jadwal terbit/berakhir, pin. Opsi `notify=true` membuat notifikasi in-app/email ke audiens (via API-NTF-05 internal) |
| Auth | Staf |
| Authorization | PANITIA, SUPER_ADMIN |
| Rate limit | 30/menit per user |
| Idempotency | POST: `Idempotency-Key` disarankan |
| Status | RECOMMENDED |

### API-NTF-05 — Broadcast notifikasi

| Atribut | Nilai |
|---|---|
| Method / Endpoint | POST `/admin/notifications/broadcast` |
| Description | Mengirim notifikasi in-app dan/atau email ke segmen (event, jenjang, tipe pendaftaran, status). Diproses worker dengan throttling sesuai kuota email service. WhatsApp otomatis **tidak** didukung (F-042 Won't, DEC-17) |
| Auth | Staf (MFA) |
| Authorization | PANITIA, SUPER_ADMIN |
| Rate limit | 5/jam per user |
| Idempotency | **Wajib** `Idempotency-Key` (mencegah email ganda) |
| Status | RECOMMENDED |

Field: `channels[]` (`IN_APP`, `EMAIL`), `segment` (object filter), `title`, `body`, `dry_run` (mengembalikan jumlah penerima). Respons `202 { "data": { "job_id": "...", "recipient_count": 2841 } }`.

---

## 20. Ringkasan Endpoint

| Grup | Jumlah API-ID | ID |
|---|---:|---|
| Authentication | 10 | API-AUTH-01–10 |
| Participant | 5 | API-PART-01–05 |
| Subject | 5 | API-SUBJ-01–05 |
| Competition | 8 | API-COMP-01–08 |
| Registration | 9 | API-REG-01–09 |
| Payment | 7 | API-PAY-01–07 |
| Question | 7 | API-QST-01–07 |
| Examination | 8 | API-EXAM-01–08 |
| Answer | 2 | API-ANS-01–02 |
| Scoring | 3 | API-SCR-01–03 |
| Ranking | 5 | API-RNK-01–05 |
| Certificate | 6 | API-CERT-01–06 |
| Merchandise | 4 | API-MERCH-01–04 |
| Loyalty | 4 | API-LOY-01–04 |
| Admin | 9 | API-ADM-01–09 |
| Notification | 5 | API-NTF-01–05 |
| **Total** | **97** | |

---

## 21. Usulan Penambahan ke Baseline

Endpoint berikut dibutuhkan oleh perilaku yang dispesifikasikan tetapi tidak memiliki API-ID di Baseline §9. Belum diberi ID; perlu ditambahkan ke Requirement-Baseline.md sebelum dipakai dokumen lain.

| Usulan | Method / Path | Alasan | Status |
|---|---|---|---|
| U-01 | POST `/admin/exam-sessions/bulk/extend` | Perpanjangan massal saat gangguan sistemik (DEC-34); API-ADM-08 hanya per sesi | RECOMMENDED |
| U-02 | PATCH `/admin/certificates/{id}` | Pencabutan sertifikat; saat ini digabung ke API-CERT-06 yang di baseline hanya GET | RECOMMENDED |
| U-03 | GET `/admin/certificate-templates/{id}/preview` | Pratinjau template; saat ini sebagai query `?preview=true` di API-CERT-04 | RECOMMENDED |
| U-04 | POST `/admin/payments/import-settlement` | Impor laporan settlement provider untuk rekonsiliasi (API-PAY-06), bergantung DEC-06 | TBD |
| U-05 | GET `/admin/jobs/{id}` | Status job generik (impor soal, generate sertifikat, rescore, broadcast); saat ini meminjam API-ADM-07 | RECOMMENDED |
| U-06 | POST `/me/email-change` | Alur ganti email dengan verifikasi ulang (API-PART-02 tidak mengizinkan ubah email) | TBD |
