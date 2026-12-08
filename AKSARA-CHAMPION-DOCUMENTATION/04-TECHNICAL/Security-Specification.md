# AKSARA CHAMPION — SECURITY SPECIFICATION

| Atribut | Keterangan |
|---|---|
| Proyek | Aksara Champion — Online Olympiad & Competition Management Platform |
| Dokumen | Security Specification |
| Versi | 1.0-draft |
| Tanggal | 9 Desember 2026 |
| Penyusun | Tim Analis Proyek |
| Status | Draft |
| Acuan | 00-AUDIT/Requirement-Baseline.md; 04-TECHNICAL/API-Specification.md |

### Revision History

| Versi | Tanggal | Perubahan | Oleh |
|---|---|---|---|
| 1.0-draft | 09-12-2026 | Spesifikasi awal kontrol keamanan, matriks izin, threat model | Tim Analis Proyek |

> Seluruh kontrol berstatus **RECOMMENDED** kecuali disebut lain, karena PDF client tidak memuat keputusan keamanan. Kontrol yang menyentuh aturan bisnis (sanksi pelanggaran, single active session, persetujuan wali) mengikuti DEC terkait dan **tidak** diputuskan oleh dokumen ini. Angka (timeout, limit) berstatus PROVISIONAL.

---

## 1. Ruang Lingkup & Prinsip

| Prinsip | Penerapan |
|---|---|
| Defense in depth | Edge (CDN/WAF) → aplikasi (validasi, RBAC, rate limit) → database (hak akses minimum, constraint) → audit |
| Server is the source of truth | Timer, timestamp, skor, status pembayaran, ranking hanya ditentukan server |
| Least privilege | Peran dipisah (EXAMINER tidak melihat pembayaran; PANITIA tidak melihat kunci jawaban) |
| Auditability | Aksi kritis tercatat immutable di `audit_logs` |
| Jujur terhadap keterbatasan | Kontrol browser bersifat deteksi & bukti, bukan pencegahan (§7) |
| Privacy by design | Minimisasi data, perlindungan data anak (§8) |

Aset yang dilindungi (urut prioritas): (1) kunci jawaban & paket soal; (2) jawaban peserta dan integritas skor/ranking; (3) status pembayaran; (4) data pribadi peserta (termasuk anak); (5) akun staf; (6) ketersediaan sistem saat hari ujian; (7) keaslian sertifikat.

---

## 2. Pemetaan Kebutuhan Brief → Kontrol

| No | Kebutuhan (brief bagian G) | Kontrol |
|---|---|---|
| 1 | Authentication | SEC-AUTH-01, 04, 05, 08, 09 |
| 2 | Authorization | SEC-AUTHZ-01, 02, 03, 04 |
| 3 | Password hashing | SEC-AUTH-03 |
| 4 | Secure session | SEC-AUTH-07 |
| 5 | CSRF protection | SEC-APP-04 |
| 6 | XSS protection | SEC-APP-03, SEC-APP-05 |
| 7 | SQL injection prevention | SEC-APP-02 |
| 8 | Input validation | SEC-APP-01, SEC-APP-06 |
| 9 | Rate limiting | SEC-APP-07, SEC-APP-11 |
| 10 | API security | SEC-APP-08, SEC-APP-10 |
| 11 | Payment webhook signature verification | SEC-PAY-01, 02, 03, 04 |
| 12 | Data encryption | SEC-DATA-01, 02, 03 |
| 13 | Admin MFA | SEC-AUTH-06 |
| 14 | Audit logging | SEC-OPS-01 |
| 15 | Access control | SEC-AUTHZ-01–05 |
| 16 | Session management | SEC-AUTH-07, SEC-AUTH-10 |
| 17 | Database access control | SEC-AUTHZ-06 |
| 18 | Backup protection | SEC-DATA-09 |

| No | Examination Security (brief) | Kontrol |
|---|---|---|
| E1 | Server-side timer | SEC-EXAM-01 |
| E2 | Server-side answer validation | SEC-EXAM-02 |
| E3 | Autosave | SEC-EXAM-03 |
| E4 | Exam session locking | SEC-EXAM-04 |
| E5 | Single active session policy (opsi, DEC-24) | SEC-EXAM-05 |
| E6 | Tab visibility detection | SEC-EXAM-06 |
| E7 | Browser activity logging | SEC-EXAM-07 |
| E8 | Refresh recovery | SEC-EXAM-08 |
| E9 | Connection recovery | SEC-EXAM-09 |
| E10 | Automatic submission | SEC-EXAM-10 |
| E11 | Prevention of answer manipulation | SEC-EXAM-11 |
| E12 | Protection of answer keys | SEC-EXAM-12 |

---

## 3. Katalog Kontrol Keamanan

### 3.1 Authentication (SEC-AUTH)

| ID | Kontrol | Spesifikasi | Status | Verifikasi |
|---|---|---|---|---|
| SEC-AUTH-01 | Autentikasi berbasis sesi server | Login email + password (API-AUTH-04). Sesi disimpan di `user_sessions` (hash ID sesi, user, IP, user agent, `created_at`, `last_seen_at`, `revoked_at`, `mfa_verified`). Tidak memakai JWT di localStorage | RECOMMENDED | Uji API: sesi dicabut → request berikutnya 401 |
| SEC-AUTH-02 | Kebijakan password | Min 8, maks 128 karakter; tanpa aturan komposisi paksa; ditolak bila ada di daftar password umum/bocor (daftar lokal ≥ 100.000 entri, atau k-anonymity API breach check bila disetujui); tidak sama dengan email/nama; meter kekuatan di UI | RECOMMENDED | Unit test validator |
| SEC-AUTH-03 | Password hashing | **Argon2id** (parameter awal: memory 19 MiB, iterations 2, parallelism 1 — sesuai rekomendasi OWASP; dikalibrasi agar ≤ 250 ms di server produksi) dengan salt unik per hash. Parameter disimpan di string hash sehingga dapat di-upgrade saat login berikutnya. Fallback bcrypt cost ≥ 12 hanya jika Argon2id tidak tersedia | RECOMMENDED | Review kode; uji beban login (hash adalah beban CPU utama saat lonjakan login) |
| SEC-AUTH-04 | Verifikasi email | Token acak ≥ 256 bit, disimpan sebagai hash SHA-256 di `auth_tokens` (type `EMAIL_VERIFY`), sekali pakai, kedaluwarsa 24 jam. Akun belum terverifikasi tidak dapat mendaftar event | RECOMMENDED (F-005) | TC-AUTH |
| SEC-AUTH-05 | Reset password | Token `PASSWORD_RESET` (hash, sekali pakai, 60 menit). Reset mencabut seluruh sesi dan mengirim email pemberitahuan. Respons permintaan reset selalu generik | RECOMMENDED (F-007) | TC-AUTH |
| SEC-AUTH-06 | MFA staf (TOTP) | Wajib untuk PANITIA, EXAMINER, SUPER_ADMIN (RFC 6238, 6 digit, periode 30 detik, toleransi ±1 langkah). Secret dienkripsi (SEC-DATA-03). 10 recovery code sekali pakai, disimpan ter-hash. Reset MFA hanya oleh SUPER_ADMIN lain + audit log. Peserta: MFA tidak diwajibkan | RECOMMENDED (F-008) | TC-AUTH, uji `/admin/*` tanpa MFA → 401 MFA_REQUIRED |
| SEC-AUTH-07 | Manajemen sesi | Cookie `__Host-ac_session`: `HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/`. ID sesi dirotasi saat login, verifikasi MFA, dan perubahan peran. Timeout peserta: idle 2 jam / absolut 7 hari; staf: idle 30 menit / absolut 12 jam (PROVISIONAL). Logout mencabut sesi server-side. Ganti/reset password mencabut sesi lain. Daftar sesi aktif dapat dilihat dan dicabut pengguna (RECOMMENDED) | RECOMMENDED | Uji header cookie; uji fixation |
| SEC-AUTH-08 | Proteksi brute force | Rate limit login per IP dan per akun (API-AUTH-04); setelah 3 gagal → CAPTCHA; setelah 5 gagal/15 menit → penundaan progresif (lockout lunak 15 menit, bukan lockout permanen agar tidak dapat dipakai untuk DoS akun). Deteksi credential stuffing di WAF (banyak akun dari satu IP) | RECOMMENDED | Uji otomatis login berulang |
| SEC-AUTH-09 | Anti enumerasi akun | Pesan login generik; lupa password dan kirim ulang verifikasi selalu `202`. Pada registrasi, kode `EMAIL_ALREADY_REGISTERED` tidak dapat dihindari tanpa merusak UX; mitigasi: rate limit ketat + CAPTCHA pada API-AUTH-01. Alternatif (opsi): respons registrasi selalu sukses dan email "akun sudah ada" dikirim ke pemilik — keputusan UX | RECOMMENDED (opsi UX TBD) | Uji respons |
| SEC-AUTH-10 | Kebijakan sesi bersamaan | Login umum: banyak sesi diizinkan. Sesi **ujian**: lihat SEC-EXAM-05 (DEC-24) | TBD (DEC-24) | — |

### 3.2 Authorization (SEC-AUTHZ)

| ID | Kontrol | Spesifikasi | Status | Verifikasi |
|---|---|---|---|---|
| SEC-AUTHZ-01 | RBAC | Peran `users.role` ∈ {PESERTA, PANITIA, EXAMINER, SUPER_ADMIN}; matriks izin (§4) diimplementasikan sebagai satu peta izin terpusat di kode dan diperiksa di lapisan service (bukan hanya di UI/route) | RECOMMENDED | Test matriks otomatis: setiap endpoint × setiap peran |
| SEC-AUTHZ-02 | Ownership / anti-IDOR | Setiap query resource peserta difilter `user_id = sesi.user_id` di lapisan data. Resource milik orang lain → `404`. ID memakai ULID/UUIDv7 (tidak berurutan) | RECOMMENDED | Uji IDOR pada API-REG-03, API-PAY-02, API-EXAM-04/05, API-ANS-01, API-CERT-02 |
| SEC-AUTHZ-03 | Pemisahan tugas | EXAMINER: soal & paket, tanpa data peserta/pembayaran. PANITIA: operasional, tanpa isi soal/kunci, tanpa pengaturan sistem/user staf. SUPER_ADMIN: seluruhnya, aksi kritis ber-audit | RECOMMENDED | Test matriks |
| SEC-AUTHZ-04 | Gerbang admin | Seluruh `/admin/*` mensyaratkan peran staf + `mfa_verified`. Panel admin dapat dibatasi tambahan oleh allowlist IP/Cloudflare Access (opsional) | RECOMMENDED | Uji akses |
| SEC-AUTHZ-05 | Aksi kritis | Daftar aksi kritis: kunci paket soal, rescore/anulir, publikasi ranking, verifikasi pembayaran manual, perpanjangan waktu, penyesuaian poin, ubah peran staf, ubah pengaturan, cabut sertifikat. Wajib: MFA, alasan tertulis, audit log before/after. Opsi **four-eyes** (persetujuan staf kedua) untuk rescore dan publikasi ranking: TBD | RECOMMENDED / TBD (four-eyes) | Review audit log |
| SEC-AUTHZ-06 | Kontrol akses database | Role DB terpisah: `app_rw` (DML pada tabel aplikasi, tanpa DDL, tanpa superuser), `app_migrator` (DDL, dipakai hanya di pipeline deploy), `app_readonly` (laporan/ekspor, replika bila ada). `audit_logs`: `app_rw` hanya INSERT/SELECT (REVOKE UPDATE, DELETE). DB tidak terekspos ke internet publik (private network/allowlist); koneksi TLS; akses manusia via bastion/SSO dengan log | RECOMMENDED | Review konfigurasi; uji UPDATE pada audit_logs ditolak |

### 3.3 Data Protection (SEC-DATA)

| ID | Kontrol | Spesifikasi | Status |
|---|---|---|---|
| SEC-DATA-01 | Enkripsi in transit | TLS 1.2+ (preferensi 1.3) di edge dan antara edge–origin (full strict), aplikasi–DB, aplikasi–Redis (bila didukung layanan). HSTS `max-age=31536000; includeSubDomains` | RECOMMENDED |
| SEC-DATA-02 | Enkripsi at rest | Enkripsi disk/volume DB, Redis persistence, object storage, dan backup (fitur bawaan penyedia, AES-256) | RECOMMENDED |
| SEC-DATA-03 | Enkripsi level field | Secret TOTP, kredensial provider (jika disimpan di DB) dienkripsi aplikasi (AES-256-GCM, kunci dari secret manager). Nomor WhatsApp & alamat: enkripsi field opsional (trade-off pencarian) — TBD | RECOMMENDED / TBD |
| SEC-DATA-04 | Minimisasi data | Hanya data FC-02 + jenjang/kelas (DEC-16) + persetujuan (DEC-27). Tidak mengumpulkan NIK, tanggal lahir, foto peserta kecuali ada keputusan bisnis | RECOMMENDED |
| SEC-DATA-05 | Masking di admin | Daftar admin menampilkan WhatsApp/alamat termasking (mis. `+62812****7890`); data lengkap di halaman detail; setiap akses detail & ekspor data pribadi dicatat audit | RECOMMENDED |
| SEC-DATA-06 | Data anak & persetujuan | Lihat §8 | RECOMMENDED (DEC-27) |
| SEC-DATA-07 | Data publik minimal | Verifikasi sertifikat dan leaderboard hanya menampilkan nama (dapat disamarkan), event, mapel, peringkat; tanpa kontak/alamat | RECOMMENDED |
| SEC-DATA-08 | Retensi & penghapusan | Retensi usulan: data akun selama aktif + permintaan hapus; data ujian & hasil minimal 2 tahun (pembuktian hasil final); `exam_events` 1 tahun lalu diagregasi; log webhook 2 tahun; audit log 3 tahun. Angka retensi **TBD** (keputusan client/legal) | TBD |
| SEC-DATA-09 | Perlindungan backup | Backup otomatis harian + PITR (WAL) DB; terenkripsi; disimpan di akun/bucket terpisah dengan akses terbatas; object lock/immutability untuk backup hari ujian; uji restore terjadwal (minimal sebelum tiap event); akses restore hanya SUPER_ADMIN infrastruktur + log | RECOMMENDED |
| SEC-DATA-10 | Object storage privat | Bucket privat default; sertifikat, bukti syarat, bukti pembayaran, gambar soal diakses via signed URL berumur pendek. Aset publik (logo, foto merchandise) di bucket/prefix publik terpisah | RECOMMENDED |

### 3.4 Application Security (SEC-APP)

| ID | Kontrol | Spesifikasi | Status |
|---|---|---|---|
| SEC-APP-01 | Validasi input server-side | Setiap endpoint memvalidasi body/query/params dengan skema eksplisit (tipe, panjang, enum, format) di server; field tak dikenal ditolak; validasi klien hanya untuk UX | RECOMMENDED |
| SEC-APP-02 | Pencegahan SQL injection | Akses DB melalui ORM/query builder berparameter. Raw SQL (mis. upsert kondisional jawaban, kalkulasi ranking) wajib memakai parameter binding; dilarang konkatenasi string. Linter/review untuk raw query | RECOMMENDED |
| SEC-APP-03 | Pencegahan XSS | Output encoding default framework; konten rich text (soal, pengumuman, deskripsi event/produk) disanitasi dengan allowlist tag/atribut saat simpan **dan** render; tidak ada `dangerouslySetInnerHTML` tanpa sanitizer; notasi matematika dirender oleh library yang tidak mengeksekusi skrip | RECOMMENDED |
| SEC-APP-04 | CSRF | Synchronizer token (`X-CSRF-Token`) untuk seluruh request non-GET terautentikasi + `SameSite=Lax` + verifikasi header `Origin`. Webhook dikecualikan (diproteksi signature) | RECOMMENDED |
| SEC-APP-05 | Security headers | `Content-Security-Policy` ketat (script-src self + nonce; frame-ancestors 'none'), `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` minimal, HSTS | RECOMMENDED |
| SEC-APP-06 | Keamanan unggahan file | Presigned URL dengan batas ukuran & content-type; verifikasi magic bytes setelah unggah; nama file diganti acak; gambar di-re-encode (menghapus metadata EXIF/GPS); PDF dari peserta tidak dirender di domain utama; pemindaian malware: TBD | RECOMMENDED |
| SEC-APP-07 | Rate limiting | Dua lapis (edge per IP, aplikasi per user/sesi, Redis). Angka per endpoint di API-Specification. Limit per IP di endpoint ujian dilonggarkan (NAT sekolah) | RECOMMENDED / angka PROVISIONAL |
| SEC-APP-08 | API security | HTTPS only; batas ukuran body (mis. 1 MB umum, 64 KB endpoint ujian); `Cache-Control: no-store` untuk respons terautentikasi; CORS: same-origin saja; pesan error tanpa stack trace; `X-Request-Id` untuk korelasi; versi API di path | RECOMMENDED |
| SEC-APP-09 | Supply chain | Lockfile, audit dependensi otomatis (mis. Dependabot/`npm audit`) di CI, pin versi, review dependensi baru; secret scanning di repository | RECOMMENDED |
| SEC-APP-10 | Open redirect | Redirect hanya ke tujuan dari database/allowlist (merchandise: domain orderonline.id); parameter `next` login hanya path relatif internal | RECOMMENDED |
| SEC-APP-11 | Bot protection registrasi | CAPTCHA (mis. Cloudflare Turnstile — vendor tidak dikunci) pada registrasi, lupa password, login setelah gagal; WAF rule untuk lonjakan registrasi dari IP/ASN yang sama; deteksi pola email sekali pakai (opsional, TBD) | RECOMMENDED |

### 3.5 Payment Security (SEC-PAY)

Spesifikasi teknis provider **TBD (DEC-06)**. Kontrol berikut berlaku untuk adapter apa pun.

| ID | Kontrol | Spesifikasi | Status |
|---|---|---|---|
| SEC-PAY-01 | Verifikasi signature webhook | Signature dihitung ulang dari **raw body** dengan secret provider sesuai skema resmi provider, dibandingkan constant-time. Gagal → `401`, tidak diproses, dicatat (`payment_webhooks.signature_valid=false`), alert bila berulang. Allowlist IP provider sebagai lapisan tambahan bila tersedia | RECOMMENDED |
| SEC-PAY-02 | Anti replay & idempotensi | Unique `provider_event_id` (atau hash body); toleransi timestamp bila provider menyediakan; event yang sama diproses tepat sekali; transisi status dalam transaksi + row lock | RECOMMENDED |
| SEC-PAY-03 | Pencocokan data | `provider_ref` ↔ `payments.reference`, nominal = `payments.amount`, mata uang IDR; ketidakcocokan → tidak ada perubahan status + alert | RECOMMENDED |
| SEC-PAY-04 | Inquiry konfirmasi | Sebelum `PAID`, server menanyakan status ke API provider (server-to-server) — webhook diperlakukan sebagai pemicu, bukan bukti tunggal | RECOMMENDED |
| SEC-PAY-05 | Status bukan dari klien | Redirect sukses, parameter URL, screenshot, atau klaim peserta tidak pernah mengubah status. Nominal tagihan dihitung server | RECOMMENDED (sejalan brief §3.5) |
| SEC-PAY-06 | Kontrol verifikasi manual | Hanya PANITIA/SUPER_ADMIN dengan MFA; berdasarkan mutasi/laporan merchant; `settlement_reference` unik (satu mutasi tidak dapat dipakai dua kali); nominal harus sama; bukti internal wajib; audit log; laporan harian verifikasi manual per staf | RECOMMENDED |
| SEC-PAY-07 | Rekonsiliasi & anomali | Rekonsiliasi harian selama periode pendaftaran; alert untuk: webhook signature gagal, PAID tanpa registrasi ACTIVE, pending > masa berlaku, verifikasi manual di luar jam kerja (opsional) | RECOMMENDED |
| SEC-PAY-08 | Secret provider | Kunci API/secret webhook disimpan di secret manager (SEC-OPS-02), tidak di repository/DB plaintext; rotasi minimal tahunan dan saat staf keluar | RECOMMENDED |

### 3.6 Examination Security (SEC-EXAM)

| ID | Kontrol | Spesifikasi | Status |
|---|---|---|---|
| SEC-EXAM-01 | Server-side timer | `started_at` dan `deadline_at` ditetapkan server saat API-EXAM-03; `deadline_at = min(started_at + durasi, window_end_at)` (+ perpanjangan ber-audit). Klien hanya menampilkan hitung mundur yang dikoreksi offset dari `server_time` (API-EXAM-08). Mengubah jam perangkat tidak berpengaruh | CONFIRMED (brief) |
| SEC-EXAM-02 | Validasi jawaban server-side | Setiap jawaban divalidasi: sesi milik pengguna, status `IN_PROGRESS`, `question_number` dalam rentang, `option_id` milik nomor tersebut pada sesi ini, waktu ≤ `deadline_at + grace` (DEC-33). Skor dihitung hanya di server | CONFIRMED (brief) |
| SEC-EXAM-03 | Autosave | Tiap perubahan jawaban dikirim segera (API-ANS-01) dengan `client_seq`; antrean lokal (IndexedDB) menyimpan perubahan yang belum terkonfirmasi; indikator status simpan terlihat peserta | CONFIRMED (brief) |
| SEC-EXAM-04 | Exam session locking | Satu sesi per (`registration_subject`) via unique constraint; operasi submit/extend memakai row lock; sesi `SUBMITTED` immutable; paket soal terkunci (API-QST-07) sebelum jendela dibuka dan tidak dapat diubah | RECOMMENDED |
| SEC-EXAM-05 | Single active session (opsi) | Jika aktif (DEC-24): hanya satu perangkat/tab yang dapat menulis jawaban; memulai dari perangkat lain mengambil alih sesi, perangkat lama menerima `EXAM_SESSION_TAKEN_OVER`, kejadian dicatat. Token sesi ujian (`exam_token`) diikat ke sesi login. Catatan: mencegah dua perangkat menjawab bersamaan, **tidak** mencegah orang lain membantu | TBD (DEC-24) |
| SEC-EXAM-06 | Deteksi visibilitas tab | Page Visibility API, `blur/focus`, keluar fullscreen (jika mode fullscreen dipakai), `copy/paste` — dicatat sebagai event. Peringatan di layar. Konsekuensi mengikuti DEC-07 (§7.3) | PROVISIONAL |
| SEC-EXAM-07 | Pencatatan aktivitas browser | `exam_events` (batch, API-EXAM-07) dengan `received_at` server; ringkasan per sesi untuk monitoring & review panitia; ditampilkan di API-RNK-02 sebagai flag review | PROVISIONAL |
| SEC-EXAM-08 | Refresh recovery | Refresh/tutup tab tidak menghentikan timer server. Membuka kembali halaman → API-EXAM-03 (resume) + API-EXAM-04 mengembalikan jawaban tersimpan dan sisa waktu; antrean lokal direkonsiliasi | CONFIRMED (brief) |
| SEC-EXAM-09 | Connection recovery | Saat offline: UI menandai "offline", jawaban tetap tersimpan lokal, retry dengan exponential backoff + jitter; saat online: API-ANS-02 batch. Peringatan bahwa waktu tetap berjalan. Karena tidak ada bantuan teknis live (WV-30), instruksi recovery tampil otomatis di layar | CONFIRMED (brief) |
| SEC-EXAM-10 | Automatic submission | Worker menutup sesi lewat `deadline_at + grace` dengan `submit_type=AUTO`, `submitted_at = deadline_at`; klien juga memicu submit saat timer habis. Idempoten dengan submit manual | CONFIRMED (brief) |
| SEC-EXAM-11 | Pencegahan manipulasi jawaban | Tidak ada endpoint yang menerima skor/kebenaran dari klien; `client_seq` mencegah replay menimpa jawaban lebih baru; jawaban setelah deadline ditolak; jawaban tidak dapat diubah setelah submit; perubahan jawaban oleh staf **tidak tersedia** (tidak ada koreksi manual, WV-26); seluruh tulis tercatat dengan waktu server | RECOMMENDED |
| SEC-EXAM-12 | Perlindungan kunci jawaban | `is_correct` dan `explanation` tidak pernah masuk payload peserta (API-EXAM-05 dibangun dari snapshot tanpa kunci); `option_id` acak per sesi sehingga ID tidak bocorkan kunci lintas peserta; akses soal/kunci hanya EXAMINER & SUPER_ADMIN dengan audit; kunci tidak dicatat di log aplikasi; pembahasan/kunci ke peserta hanya setelah publikasi dan bila DEC-26 mengizinkan | CONFIRMED (brief) |
| SEC-EXAM-13 | Mitigasi kebocoran soal | Paket hanya dapat diambil setelah sesi dimulai; signed URL gambar berumur pendek; pengacakan urutan opsi per sesi (RECOMMENDED, menunggu persetujuan; urutan nomor tetap karena terikat bobot WV-18); watermark tipis nama/ID peserta di area soal (opsional, TBD) untuk menelusuri screenshot yang beredar | RECOMMENDED / TBD |
| SEC-EXAM-14 | Integritas skor & ranking | Scoring deterministik dan berversi; ranking sebagai snapshot immutable (`ranking_runs`); ekspor menyertakan checksum; publikasi hanya dari run DRAFT terbaru (API-RNK-03) | RECOMMENDED |

### 3.7 Operational Security (SEC-OPS)

| ID | Kontrol | Spesifikasi | Status |
|---|---|---|---|
| SEC-OPS-01 | Audit logging | `audit_logs` (append-only): aktor, peran, aksi, entitas, ID, before/after (field sensitif disamarkan, password/secret tidak pernah dicatat), IP, user agent, `request_id`, waktu server. Wajib untuk: login staf, perubahan peran/pengaturan, aksi kritis (SEC-AUTHZ-05), akses detail & ekspor data pribadi, akses soal/kunci, perubahan event/jadwal. Retensi SEC-DATA-08 | CONFIRMED (BR-027) |
| SEC-OPS-02 | Manajemen secret | Secret (DB, Redis, provider pembayaran, email, kunci enkripsi field, signing key URL) di secret manager penyedia cloud/platform atau variabel lingkungan terenkripsi; tidak di repository, image, atau log; akses per lingkungan; rotasi terjadwal & saat insiden/staf keluar | RECOMMENDED |
| SEC-OPS-03 | WAF & DDoS | CDN/WAF di depan origin (vendor tidak dikunci; kandidat Cloudflare): managed ruleset OWASP, rate limiting edge, proteksi DDoS L3/L4/L7, bot management dasar. Origin hanya menerima trafik dari edge (allowlist IP edge / tunnel). Mode "under attack" disiapkan untuk hari ujian dengan pengecualian endpoint ujian agar tidak memblok peserta sah | RECOMMENDED |
| SEC-OPS-04 | Monitoring & alert keamanan | Alert untuk: lonjakan 401/403/429, kegagalan signature webhook, login staf dari lokasi/perangkat baru, ekspor data massal, perubahan peran, error rate autosave. Log terpusat dengan retensi dan akses terbatas | RECOMMENDED |
| SEC-OPS-05 | Incident response | Runbook: kebocoran soal, kompromi akun staf, kegagalan pembayaran massal, gangguan hari ujian (terkait DEC-34), kebocoran data pribadi (termasuk kewajiban pemberitahuan UU PDP dalam 3×24 jam kepada subjek data dan lembaga). PIC & kanal eskalasi ditetapkan client | RECOMMENDED / PIC TBD |
| SEC-OPS-06 | Pemisahan lingkungan | Development, staging, production terpisah (DB, secret, bucket); data produksi tidak disalin ke non-produksi tanpa anonimisasi | RECOMMENDED |
| SEC-OPS-07 | Pengujian keamanan | SAST & dependency scan di CI; DAST/pentest terbatas (OWASP ASVS L2 sebagai acuan) sebelum go-live; uji khusus IDOR, manipulasi jawaban, webhook palsu, enumerasi sertifikat | RECOMMENDED |
| SEC-OPS-08 | Higiene akses staf | Akun staf personal (tanpa akun bersama); offboarding mencabut akses dan sesi; review akses tiap event; prinsip least privilege pada konsol cloud, DB, dan repository (MFA wajib di semua konsol) | RECOMMENDED |

---

## 4. Role Permission Matrix

Legenda: **✓** = diizinkan · **○** = hanya milik sendiri · **R** = baca saja · **—** = tidak diizinkan. Kolom MFA = wajib MFA terverifikasi (staf).

| Aksi / Fitur | F-ID | API | GUEST | PESERTA | EXAMINER | PANITIA | SUPER_ADMIN |
|---|---|---|---|---|---|---|---|
| Lihat website publik, event, jenjang, mapel, pengumuman publik | F-001–F-003 | API-COMP-01–03, API-SUBJ-01–02, API-NTF-03 | ✓ | ✓ | ✓ | ✓ | ✓ |
| Registrasi, verifikasi email, lupa/reset password | F-004, F-005, F-007 | API-AUTH-01–03, 06–07 | ✓ | — | — | — | — |
| Login/logout, data sesi, ganti password | F-006 | API-AUTH-04, 05, 08, API-PART-03 | ✓ (login) | ○ | ○ | ○ | ○ |
| Setup & verifikasi MFA | F-008 | API-AUTH-09–10 | — | — | ○ | ○ | ○ |
| Profil & dashboard peserta | F-009, F-010 | API-PART-01, 02, 04 | — | ○ | — | — | — |
| Unggah file (presigned) | — | API-PART-05 | — | ○ (bukti syarat) | ✓ (gambar soal) | ✓ | ✓ |
| Buat/ubah/ajukan pendaftaran, kirim syarat Gratis | F-011–F-014 | API-REG-01–06 | — | ○ | — | — | — |
| Lihat daftar pendaftaran | F-043 | API-REG-07 | — | — | — | R | R |
| Review syarat Gratis | F-014 | API-REG-08 | — | — | — | ✓ | ✓ |
| Kelola syarat Gratis | F-014 | API-REG-09 | — | — | — | ✓ | ✓ |
| Buat tagihan & cek status pembayaran, unduh invoice | F-015, F-016 | API-PAY-01, 02, 07 | — | ○ | — | R (invoice) | R (invoice) |
| Daftar transaksi & rekonsiliasi | F-016 | API-PAY-04, 06 | — | — | — | R | R |
| Verifikasi pembayaran manual (MFA) | F-017 | API-PAY-05 | — | — | — | ✓ | ✓ |
| Kelola jenjang & mapel | F-025 | API-SUBJ-03–05 | — | — | — | ✓ | ✓ |
| Kelola event & event-mapel | F-026 | API-COMP-04–08 | — | — | — | ✓ | ✓ |
| Lihat/buat/ubah/impor soal & kunci | F-027 | API-QST-01–04 | — | — | ✓ | — | ✓ |
| Susun & validasi paket soal | F-028 | API-QST-05–06 | — | — | ✓ | R (status saja) | ✓ |
| Kunci paket soal (MFA) | F-028 | API-QST-07 | — | — | — | ✓ | ✓ |
| My Competition, mulai/lanjutkan ujian, ambil soal, jawab, submit, log aktivitas, heartbeat | F-019–F-024 | API-EXAM-01–08, API-ANS-01–02 | — | ○ | — | — | — |
| Monitoring ujian live | F-045 | API-ADM-09 | — | — | — | R | R |
| Perpanjangan waktu sesi (MFA) | F-045 | API-ADM-08 | — | — | — | — | ✓ |
| Lihat hasil per peserta | F-029 | API-SCR-01 | — | — | — | R | R |
| Anulir soal & rescore (MFA) | F-051 | API-SCR-02 | — | — | — | — | ✓ |
| Lihat hasil saya (setelah publikasi) | F-033 | API-SCR-03 | — | ○ | — | — | — |
| Hitung ranking (snapshot) | F-030 | API-RNK-01, 02 | — | — | — | ✓ | ✓ |
| Publikasi ranking (MFA) | F-031 | API-RNK-03 | — | — | — | ✓ | ✓ |
| Ekspor ranking | F-032 | API-RNK-04 | — | — | — | ✓ | ✓ |
| Leaderboard nilai | F-031 | API-RNK-05 | TBD | ✓ | — | ✓ | ✓ |
| Sertifikat saya & unduh | F-035 | API-CERT-01–02 | — | ○ | — | — | — |
| Verifikasi sertifikat publik | F-036 | API-CERT-03 | ✓ | ✓ | ✓ | ✓ | ✓ |
| Kelola template & generate sertifikat (MFA untuk generate) | F-034, F-035 | API-CERT-04–05 | — | — | — | ✓ | ✓ |
| Daftar sertifikat / cabut sertifikat | F-035 | API-CERT-06 | — | — | — | R | ✓ |
| Katalog merchandise & redirect Orderonline.id | F-037, F-038 | API-MERCH-01–03 | — | ✓ | — | — | — |
| Kelola produk merchandise | F-037 | API-MERCH-04 | — | — | — | ✓ | ✓ |
| Leaderboard loyalty & riwayat poin | F-039 | API-LOY-01–02 | — | ✓ / ○ | — | — | — |
| Penyesuaian poin (MFA) & ekspor leaderboard loyalty | F-039 | API-LOY-03–04 | — | — | — | ✓ | ✓ |
| Notifikasi saya | F-041 | API-NTF-01–02 | — | ○ | — | — | — |
| Kelola pengumuman, broadcast (MFA) | F-040, F-041 | API-NTF-04–05 | — | — | — | ✓ | ✓ |
| Statistik dashboard admin | F-043 | API-ADM-01 | — | — | R (statistik soal) | R | R |
| Kelola peserta (lihat detail, suspend) | F-043 | API-ADM-02–03 | — | — | — | ✓ | ✓ |
| Kelola user staf & peran (MFA) | F-044 | API-ADM-04 | — | — | — | — | ✓ |
| Audit log | F-047 | API-ADM-05 | — | — | — | — | R |
| Pengaturan sistem (MFA) | F-048 | API-ADM-06 | — | — | — | — | ✓ |
| Ekspor laporan | F-046 | API-ADM-07 | — | — | ○ (job impor) | ✓ | ✓ |
| Webhook pembayaran | F-015 | API-PAY-03 | Provider (signature) | — | — | — | — |

Catatan: bila peran FINANCE disetujui (DEC-32), izin API-PAY-04–06 dipindahkan/ditambahkan ke FINANCE dan dapat dicabut dari PANITIA.

---

## 5. Threat Model Ringkas (STRIDE)

### 5.1 Examination Engine

| Kategori | Ancaman | Skenario | Mitigasi | Risiko Sisa |
|---|---|---|---|---|
| **S**poofing | Joki / akun dipinjamkan | Orang lain login dengan akun peserta | SEC-AUTH-01/07; DEC-24 (single active session); log IP/perangkat; pernyataan integritas di aturan | **Tinggi** — tidak dapat dicegah tanpa proctoring (§7) |
| S | Pengambilalihan sesi | Pencurian cookie | Cookie HttpOnly/Secure, CSP, rotasi sesi | Rendah |
| **T**ampering | Manipulasi jawaban/waktu | Mengubah jam perangkat, mengirim jawaban setelah waktu habis, replay request lama | SEC-EXAM-01, 02, 11; `client_seq`; waktu server | Rendah |
| T | Manipulasi skor | Mengirim skor dari klien; mengubah paket soal saat ujian | Skor hanya di server; paket terkunci (SEC-EXAM-04); rescore hanya SUPER_ADMIN ber-audit | Rendah |
| **R**epudiation | Peserta menyangkal jawaban/submit | "Jawaban saya tidak tersimpan" | Jawaban dengan waktu server + `client_seq`; `exam_events`; audit; indikator simpan di UI | Rendah–Sedang (tanpa bantuan teknis live, bukti log menjadi dasar keputusan final) |
| **I**nformation disclosure | Kebocoran kunci jawaban | Kunci dalam payload/JS bundle/log; IDOR ke sesi peserta lain | SEC-EXAM-12; SEC-AUTHZ-02; paket tanpa kunci | Rendah |
| I | Kebocoran soal ke peserta lain | Screenshot/berbagi soal saat jendela ujian fleksibel | SEC-EXAM-13; jendela sempit/serentak (DEC-11) mengurangi dampak | **Sedang–Tinggi** bila jendela fleksibel |
| **D**enial of service | Lonjakan sah/serangan saat ujian | 3.000 peserta mulai bersamaan; serangan L7 | Paket dari cache, heartbeat ringan, WAF, autoscaling, load test (NFR) | Sedang — divalidasi load test |
| **E**levation of privilege | Peserta mengakses API admin | Memanggil `/admin/*` | SEC-AUTHZ-01/04, MFA staf | Rendah |

### 5.2 Payment

| Kategori | Ancaman | Skenario | Mitigasi | Risiko Sisa |
|---|---|---|---|---|
| **S**poofing | Webhook palsu | Penyerang mengirim notifikasi "PAID" | SEC-PAY-01 signature + SEC-PAY-04 inquiry + allowlist IP | Rendah |
| **T**ampering | Ubah nominal | Klien mengirim nominal lebih kecil | Nominal dihitung server; SEC-PAY-03 | Rendah |
| T | Screenshot palsu | Peserta mengirim bukti transfer editan | SEC-PAY-05: screenshot tidak pernah dasar status; verifikasi manual memakai mutasi merchant | Rendah (dinamis) / Sedang (QRIS statis — bergantung disiplin verifikasi) |
| **R**epudiation | Sengketa "sudah bayar" | Peserta mengklaim bayar namun status pending | Log webhook mentah, inquiry, rekonsiliasi, referensi unik | Rendah |
| R | Penyalahgunaan verifikasi manual oleh staf | Staf menandai PAID tanpa dana | SEC-PAY-06 (referensi mutasi unik, bukti, audit, laporan per staf), rekonsiliasi | Sedang |
| **I**nformation disclosure | Kebocoran data transaksi | Daftar pembayaran diakses peran lain | RBAC; tidak menyimpan data kartu/rekening (QRIS) | Rendah |
| **D**enial of service | Banjir pembuatan tagihan | Bot membuat ribuan tagihan | Rate limit API-PAY-01, satu tagihan aktif per pendaftaran, CAPTCHA registrasi | Rendah |
| **E**levation of privilege | Replay webhook untuk pendaftaran lain | Webhook valid diputar ulang | SEC-PAY-02 (event id unik) + pencocokan referensi | Rendah |

---

## 6. Keamanan Hari Ujian (Checklist Operasional)

| No | Item | Kontrol |
|---|---|---|
| 1 | Paket soal semua mapel terkunci dan ter-cache ≥ H-1 | SEC-EXAM-04 |
| 2 | Uji restore backup dan load test terakhir lulus | SEC-DATA-09, NFR |
| 3 | WAF rules & pengecualian endpoint ujian diverifikasi | SEC-OPS-03 |
| 4 | Freeze deployment (tidak ada rilis selama jendela ujian kecuali hotfix kritis ber-approval) | SEC-OPS-06 |
| 5 | Dashboard monitoring & alert aktif; PIC on-call internal (bukan bantuan teknis peserta) | SEC-OPS-04 |
| 6 | Akses admin dibatasi ke staf bertugas | SEC-OPS-08 |
| 7 | Runbook insiden & keputusan DEC-34 tersedia | SEC-OPS-05 |

---

## 7. Keterbatasan Browser dalam Mencegah Kecurangan

### 7.1 Pernyataan Jujur

Ujian berlangsung di perangkat milik peserta tanpa pengawas. Aplikasi web **tidak dapat** mengendalikan perangkat atau lingkungan peserta. Seluruh kontrol di SEC-EXAM-06/07 adalah **deteksi dan pengumpulan bukti**, bukan pencegahan. Dokumentasi, materi promosi, dan aturan lomba **tidak boleh** mengklaim bahwa sistem "anti-curang" atau dapat menjamin peserta tidak berbuat curang.

### 7.2 Yang Dapat dan Tidak Dapat Dideteksi

| Perilaku | Dapat dideteksi? | Keterangan |
|---|---|---|
| Pindah tab / minimize browser | Sebagian | Page Visibility API andal di desktop; di mobile, notifikasi masuk, panggilan telepon, atau layar mati juga memicu event (**false positive**) |
| Pindah ke aplikasi lain (blur) | Sebagian | Dapat terpicu oleh pop-up sistem, keyboard virtual, ekstensi |
| Keluar fullscreen | Ya (desktop) | Fullscreen API tidak konsisten di iOS Safari; tidak dapat dipaksa |
| Split-screen / jendela berdampingan | Umumnya tidak | Halaman tetap "visible" |
| **Perangkat kedua** (HP lain, buku, kalkulator) | **Tidak** | Di luar jangkauan browser |
| **Joki** (orang lain mengerjakan) | **Tidak** | Hanya indikator tidak langsung (IP/perangkat berbeda dari biasanya) |
| **Dibantu orang lain** di samping peserta | **Tidak** | — |
| **Berbagi soal** (screenshot, foto layar, chat) | **Tidak** dapat dicegah | Screenshot tidak dapat diblokir di web; foto dari perangkat lain selalu mungkin. Watermark (SEC-EXAM-13) hanya membantu menelusuri sumber |
| Copy-paste soal | Sebagian | Event dapat dicatat/diblokir, tetapi mudah diakali |
| Ekstensi browser / DevTools | Tidak andal | Deteksi DevTools tidak andal dan mudah diakali; tidak direkomendasikan sebagai dasar sanksi |
| Remote desktop / virtual machine | Tidak | — |

### 7.3 Opsi Konsekuensi Pelanggaran (untuk Keputusan DEC-07 — Tidak Diputuskan di Dokumen Ini)

| Opsi | Mekanisme | Kelebihan | Kekurangan / Risiko |
|---|---|---|---|
| A. Log saja | Event dicatat, tidak ditampilkan ke peserta | Tidak ada false positive yang merugikan | Efek pencegahan rendah |
| B. Log + peringatan | Peringatan di layar setiap/berapa kali event terjadi | Efek pencegahan psikologis; adil | Tidak menghentikan kecurangan nyata |
| C. Ambang batas → auto-submit | Setelah N event (mis. N konfigurasi) sesi dikumpulkan otomatis | Tegas, otomatis | **Risiko tinggi false positive** di mobile (notifikasi, panggilan); tanpa bantuan teknis live (WV-30) peserta tidak dapat mengadu; berpotensi sengketa walau D2 menyatakan final |
| D. Ambang batas → flag review panitia | Sesi diberi flag; panitia meninjau sebelum publikasi ranking (terutama calon juara) | Keputusan manusia, berbasis bukti | Membutuhkan waktu review sebelum H+1; kriteria review harus tertulis |
| E. Diskualifikasi otomatis | Sesi/peserta dinyatakan gugur saat ambang terlampaui | Sangat tegas | Risiko tertinggi salah sanksi; tidak direkomendasikan berdasarkan sinyal browser saja |

Rekomendasi analis (bukan keputusan): kombinasi **B + D** — peringatan real-time dan flag untuk review panitia, dengan prioritas review pada calon juara. Apa pun keputusannya, aturan dan ambang batas harus diumumkan di Buku Panduan Event sebelum pendaftaran ditutup dan dicatat di settings (API-ADM-06).

### 7.4 Kontrol Non-Teknis yang Direkomendasikan

- Pakta integritas yang disetujui peserta sebelum memulai ujian (checkbox di halaman Exam Preparation).
- Jendela ujian serentak/sempit per mapel untuk mengurangi berbagi soal (terkait DEC-11).
- Review panitia terhadap calon juara (pola waktu penyelesaian sangat cepat dengan skor sangat tinggi, event aktivitas tinggi).
- Bila tingkat integritas lebih tinggi dibutuhkan di masa depan: proctoring (webcam/rekaman) adalah keputusan bisnis terpisah dengan implikasi privasi besar, terutama untuk peserta anak — **tidak termasuk ruang lingkup** saat ini.

---

## 8. Kepatuhan Perlindungan Data Pribadi (UU No. 27 Tahun 2022)

Status seluruh butir: **RECOMMENDED** (DEC-27), memerlukan tinjauan legal client. Dokumen ini bukan nasihat hukum.

| ID | Kebutuhan | Penerapan yang Diusulkan |
|---|---|---|
| PDP-01 | Dasar pemrosesan & persetujuan | Persetujuan eksplisit atas kebijakan privasi saat registrasi (checkbox tidak tercentang default); dicatat versi kebijakan & waktu persetujuan di `participant_profiles` |
| PDP-02 | Data anak | Peserta jenjang SD/SMP (dan peserta < 18 tahun) diperlakukan sebagai anak. UU PDP mensyaratkan persetujuan orang tua/wali untuk pemrosesan data anak. Usulan: field persetujuan wali (nama wali + pernyataan) pada registrasi jenjang SD/SMP; verifikasi wali yang kuat (mis. email/OTP wali) TBD. Karena batas usia tidak divalidasi (WV-06/DEC-28), penandaan anak berbasis jenjang |
| PDP-03 | Transparansi | Kebijakan privasi berbahasa Indonesia sederhana: data apa, tujuan (penyelenggaraan lomba, sertifikat, pengumuman), pihak ketiga (provider pembayaran, email service, hosting, Orderonline.id saat dialihkan), retensi, hak subjek data, kontak |
| PDP-04 | Minimisasi | SEC-DATA-04; tidak menampilkan data kontak di halaman publik; nama di leaderboard publik dapat disamarkan (pilihan desain TBD) |
| PDP-05 | Hak subjek data | Akses & koreksi profil (API-PART-01/02); permintaan penghapusan/penarikan persetujuan melalui kanal kontak, diproses panitia dengan audit. Pengecualian: data hasil lomba yang sudah dipublikasi dan sertifikat dapat dipertahankan sesuai retensi (perlu konfirmasi legal) |
| PDP-06 | Keamanan pemrosesan | Seluruh kontrol SEC-DATA & SEC-OPS |
| PDP-07 | Pemberitahuan kegagalan pelindungan data | Prosedur pemberitahuan tertulis kepada subjek data dan lembaga paling lambat 3×24 jam (SEC-OPS-05) |
| PDP-08 | Pemroses pihak ketiga | Perjanjian pemrosesan data dengan vendor hosting/email/pembayaran; lokasi penyimpanan data dicatat (preferensi region Indonesia/Asia Tenggara — keputusan infrastruktur) |
| PDP-09 | Publikasi di Instagram/WhatsApp | Pengumuman pemenang loyalty/olimpiade di media sosial (FC-06) memerlukan persetujuan publikasi nama (dan foto bila ada); untuk anak, persetujuan wali. Dicakup dalam syarat & ketentuan |

---

## 9. Keputusan Terbuka Terkait Keamanan

| DEC | Topik | Dampak Keamanan |
|---|---|---|
| DEC-06 | Mekanisme QRIS by Dana | Ada/tidaknya webhook; QRIS statis menaikkan risiko verifikasi manual (SEC-PAY-06) |
| DEC-07 | Sanksi pelanggaran | Opsi §7.3 |
| DEC-11 | Jadwal & mode waktu | Jendela fleksibel menaikkan risiko berbagi soal |
| DEC-23 | Anulir soal & rescore | Aksi kritis SUPER_ADMIN; interaksi dengan finalitas hasil (WV-27) |
| DEC-24 | Single active session | SEC-EXAM-05 |
| DEC-26 | Visibilitas hasil/kunci/pembahasan | Kapan kunci boleh diungkap (SEC-EXAM-12) |
| DEC-27 | Persetujuan wali & kebijakan privasi | §8 |
| DEC-32 | Peran FINANCE | Pemisahan tugas pembayaran |
| DEC-33 | Grace period | SEC-EXAM-02 |
| DEC-34 | Perpanjangan waktu saat gangguan | SEC-AUTHZ-05, runbook |
| Baru (usulan) | Four-eyes untuk rescore & publikasi ranking | SEC-AUTHZ-05 |
| Baru (usulan) | Retensi data | SEC-DATA-08 |
| Baru (usulan) | Watermark soal | SEC-EXAM-13 |
