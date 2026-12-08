# AKSARA CHAMPION — TEST CASES

| Atribut | Keterangan |
|---|---|
| Proyek | Aksara Champion — Online Olympiad & Competition Management Platform |
| Dokumen | Test Cases |
| Versi | 1.0-draft |
| Tanggal | 9 Desember 2026 |
| Penyusun | Tim Analis Proyek |
| Status | Draft |
| Acuan | 00-AUDIT/Requirement-Baseline.md v1.0-draft, 05-QA/Test-Plan.md |

**Konvensi:**
- Test ID: `TC-<KODE>-nnn` sesuai baseline §4.2.
- Priority: P1 (wajib lulus sebelum rilis), P2 (penting), P3 (pelengkap).
- Status awal seluruh test case: **Not Run**.
- "(bergantung DEC-xx)" berarti expected result memakai nilai kerja yang belum final dan wajib ditinjau ulang setelah keputusan ditetapkan.
- Seluruh data uji sintetis (Test-Plan §5).

---

## 1. Public Website — PUB (M-01)

| Test ID | Module | F-ID | API-ID | Scenario | Preconditions | Test Steps | Expected Result | Priority | Status |
|---|---|---|---|---|---|---|---|---|---|
| TC-PUB-001 | M-01 | F-001 | API-COMP-01 | Landing page menampilkan event terbit | 1 event PUBLISHED, 1 DRAFT | Buka halaman utama tanpa login | Hanya event PUBLISHED tampil beserta CTA Registrasi/Login; event DRAFT tidak tampil | P1 | Not Run |
| TC-PUB-002 | M-01 | F-002 | API-SUBJ-01, API-SUBJ-02 | Informasi jenjang & mapel dari master data | DS-01 dimuat | Buka halaman jenjang, pilih SMA/SMK | 10 mapel SMA/SMK tampil sesuai master data; tidak ada daftar hardcode (ubah nama mapel di admin → halaman ikut berubah) | P1 | Not Run |
| TC-PUB-003 | M-01 | F-003 | API-COMP-02, API-COMP-03 | Jadwal, aturan, buku panduan | Event dengan buku panduan PDF | Buka detail event, unduh buku panduan | Jadwal tampil dengan label zona waktu (WIB); file buku panduan terunduh | P1 | Not Run |
| TC-PUB-004 | M-01 | F-003 | — | FAQ & kontak tersedia | Konten FAQ diisi | Buka halaman FAQ dan Kontak | FAQ memuat panduan teknis ujian mandiri (BR-031) dan informasi kontak non-ujian | P2 | Not Run |

## 2. Authentication & Account — AUTH (M-02)

| Test ID | Module | F-ID | API-ID | Scenario | Preconditions | Test Steps | Expected Result | Priority | Status |
|---|---|---|---|---|---|---|---|---|---|
| TC-AUTH-001 | M-02 | F-004 | API-AUTH-01 | Registrasi dengan data lengkap & valid | Email belum terdaftar | Isi email, nama lengkap, alamat lengkap, nomor WhatsApp, asal sekolah/kampus, password; kirim | Akun dibuat status UNVERIFIED; email verifikasi terkirim; password tersimpan sebagai hash | P1 | Not Run |
| TC-AUTH-002 | M-02 | F-004 | API-AUTH-01 | Email duplikat ditolak | Email sudah terdaftar | Registrasi dengan email yang sama (beda kapitalisasi) | Ditolak dengan pesan generik; tidak ada akun ganda (email dinormalisasi lowercase) | P1 | Not Run |
| TC-AUTH-003 | M-02 | F-004 | API-AUTH-01 | Validasi field wajib & format | — | Kirim form dengan email tidak valid, WhatsApp "12345", password 5 karakter, field kosong | Ditolak 422 dengan pesan per field; nomor WA valid "0812…" dinormalisasi ke +62 | P1 | Not Run |
| TC-AUTH-004 | M-02 | F-005 | API-AUTH-02 | Verifikasi email dengan token valid | Akun UNVERIFIED, token belum kedaluwarsa | Klik tautan verifikasi | Akun ACTIVE; token tidak dapat dipakai ulang | P1 | Not Run |
| TC-AUTH-005 | M-02 | F-005 | API-AUTH-02, API-AUTH-03 | Token verifikasi kedaluwarsa & kirim ulang | Token kedaluwarsa | Klik tautan lama; minta kirim ulang | Tautan lama ditolak; token baru terkirim; kirim ulang dibatasi rate limit | P2 | Not Run |
| TC-AUTH-006 | M-02 | F-006 | API-AUTH-04, API-AUTH-08 | Login berhasil | Akun ACTIVE | Login dengan kredensial benar | Sesi dibuat (cookie HttpOnly, Secure, SameSite); diarahkan ke dashboard | P1 | Not Run |
| TC-AUTH-007 | M-02 | F-006 | API-AUTH-04 | Login gagal & pembatasan percobaan | Akun ACTIVE | Login password salah 10× berturut-turut | Pesan generik (tidak membedakan email/password); setelah ambang, percobaan dibatasi sementara | P1 | Not Run |
| TC-AUTH-008 | M-02 | F-006 | API-AUTH-04 | Login akun belum terverifikasi | Akun UNVERIFIED | Login | Ditolak dengan opsi kirim ulang verifikasi | P2 | Not Run |
| TC-AUTH-009 | M-02 | F-006 | API-AUTH-05 | Logout mencabut sesi | Sesi aktif | Logout; gunakan cookie lama untuk API-AUTH-08 | 401; sesi tercatat dicabut di user_sessions | P1 | Not Run |
| TC-AUTH-010 | M-02 | F-007 | API-AUTH-06, API-AUTH-07 | Reset password | Akun ACTIVE | Minta reset; buka tautan; set password baru; login | Reset berhasil; seluruh sesi lama dicabut; token sekali pakai; respons forgot-password sama untuk email terdaftar/tidak terdaftar | P1 | Not Run |
| TC-AUTH-011 | M-02 | F-008 | API-AUTH-09, API-AUTH-10 | MFA wajib untuk staf | Akun PANITIA dengan MFA aktif | Login dengan password benar, lalu kode TOTP salah, lalu benar | Tanpa kode benar tidak dapat mengakses /admin; kode salah dicatat dan dibatasi | P1 | Not Run |
| TC-AUTH-012 | M-02 | F-049 | API-AUTH-01 | Persetujuan kebijakan privasi & wali | Peserta jenjang SD/SMP | Registrasi tanpa mencentang persetujuan | Registrasi ditolak sampai persetujuan dicentang; waktu persetujuan tersimpan (bergantung DEC-27) | P2 | Not Run |

## 3. Participant Profile & Dashboard — PART (M-03)

| Test ID | Module | F-ID | API-ID | Scenario | Preconditions | Test Steps | Expected Result | Priority | Status |
|---|---|---|---|---|---|---|---|---|---|
| TC-PART-001 | M-03 | F-009 | API-PART-01, API-PART-02 | Lihat & ubah profil | Peserta login | Ubah alamat, WhatsApp, sekolah, jenjang & kelas | Data tersimpan; email tidak dapat diubah dari form ini; perubahan tercatat (bergantung DEC-16) | P1 | Not Run |
| TC-PART-002 | M-03 | F-009 | API-PART-02 | Jenjang tidak dapat diubah saat ada pendaftaran aktif | Peserta punya pendaftaran aktif | Ubah jenjang profil | Jenjang default profil berubah, tetapi snapshot jenjang pada pendaftaran aktif tidak berubah | P2 | Not Run |
| TC-PART-003 | M-03 | F-010 | API-PART-04 | Dashboard menampilkan 3 cabang FC-03 | Peserta login | Buka dashboard | Terlihat menu Pilih Event, Menu Merchandise, Leaderboard Poin Loyalti, serta ringkasan pendaftaran | P1 | Not Run |
| TC-PART-004 | M-03 | F-010 | API-PART-04 | Dashboard peserta baru (empty state) | Peserta tanpa pendaftaran | Buka dashboard | Empty state dengan CTA "Pilih Event" | P2 | Not Run |
| TC-PART-005 | M-03 | F-009 | API-PART-03 | Ganti password | Peserta login | Ganti password dengan password lama salah, lalu benar | Password lama salah ditolak; berhasil dengan benar; sesi lain dicabut | P2 | Not Run |

## 4. Master Data — MST (M-04)

| Test ID | Module | F-ID | API-ID | Scenario | Preconditions | Test Steps | Expected Result | Priority | Status |
|---|---|---|---|---|---|---|---|---|---|
| TC-MST-001 | M-04 | F-025 | API-SUBJ-03 | Tambah jenjang | Login PANITIA | Tambah jenjang baru | Jenjang tersimpan; muncul di API-SUBJ-01 bila aktif; tercatat di audit log | P1 | Not Run |
| TC-MST-002 | M-04 | F-025 | API-SUBJ-04 | Tambah mapel per jenjang | Jenjang PT ada | Tambah mapel "Penalaran" untuk PT | Mapel tersimpan dengan education_level_id PT; tidak muncul di jenjang lain | P1 | Not Run |
| TC-MST-003 | M-04 | F-025 | API-SUBJ-04 | Duplikat mapel dalam satu jenjang ditolak | "Matematika" SMA ada | Tambah "Matematika" untuk SMA lagi | Ditolak (unique jenjang + nama/kode); "Matematika" SD tetap diperbolehkan | P2 | Not Run |
| TC-MST-004 | M-04 | F-025 | API-SUBJ-05 | Nonaktifkan mapel yang sudah dipakai | Mapel terpakai di event | Nonaktifkan mapel | Mapel tidak bisa dipilih di event baru; data event lama tetap utuh (tidak hard delete) | P2 | Not Run |
| TC-MST-005 | M-04 | F-025 | API-SUBJ-03 | Peran EXAMINER tidak dapat mengubah master | Login EXAMINER | Panggil API-SUBJ-03 | 403 | P2 | Not Run |

## 5. Competition Management — COMP (M-05)

| Test ID | Module | F-ID | API-ID | Scenario | Preconditions | Test Steps | Expected Result | Priority | Status |
|---|---|---|---|---|---|---|---|---|---|
| TC-COMP-001 | M-05 | F-026 | API-COMP-04 | Buat event | Login PANITIA | Isi nama, slug, periode pendaftaran, harga VIP Rp30.000, batas mapel Gratis 5/VIP 5, unggah buku panduan | Event DRAFT tersimpan dengan nilai default dari nilai kerja (bergantung DEC-02) | P1 | Not Run |
| TC-COMP-002 | M-05 | F-026 | API-COMP-07, API-COMP-08 | Tambah mapel ke event dengan durasi | Event DRAFT | Tambah Matematika SMA (120 menit) dan Penalaran PT (90 menit), 30 soal, window waktu | Tersimpan; durasi per mapel benar (bergantung DEC-05) | P1 | Not Run |
| TC-COMP-003 | M-05 | F-026 | API-COMP-08 | Validasi jadwal | Event DRAFT | Set window_end lebih awal dari window_start; durasi lebih panjang dari window | Ditolak dengan pesan validasi | P1 | Not Run |
| TC-COMP-004 | M-05 | F-026 | API-COMP-06 | Publikasi event menuntut kelengkapan | Event tanpa paket soal terkunci | Publish event | Event dapat dipublikasi untuk pendaftaran, tetapi mapel tanpa paket terkunci tidak dapat dimulai ujiannya; peringatan tampil | P2 | Not Run |
| TC-COMP-005 | M-05 | F-011 | API-COMP-02, API-COMP-03 | Peserta memilih event & membaca buku panduan | Event PUBLISHED | Peserta login → Pilih Event → buka buku panduan | Alur sesuai FC-04; tombol lanjut ke Pilih Mata Pelajaran tersedia setelah halaman panduan | P1 | Not Run |
| TC-COMP-006 | M-05 | F-026 | API-COMP-05 | Ubah parameter kritis setelah ujian dimulai ditolak | Ujian mapel sudah berjalan | Ubah durasi/jumlah soal | Ditolak; hanya SUPER_ADMIN via perpanjangan waktu ber-audit (API-ADM-08) | P1 | Not Run |

## 6. Registration — REG (M-06)

| Test ID | Module | F-ID | API-ID | Scenario | Preconditions | Test Steps | Expected Result | Priority | Status |
|---|---|---|---|---|---|---|---|---|---|
| TC-REG-001 | M-06 | F-012 | API-REG-01 | Pilih mapel sesuai jenjang | Peserta SMP, event PUBLISHED | Mulai pendaftaran, lihat daftar mapel | Hanya 6 mapel SMP yang tersedia | P1 | Not Run |
| TC-REG-002 | M-06 | F-012 | API-REG-01 | Batas maksimal 5 mapel | Peserta SMA | Pilih 6 mapel | Ditolak di UI dan server (422); 5 mapel diterima (bergantung DEC-02/WV-10) | P1 | Not Run |
| TC-REG-003 | M-06 | F-012 | API-REG-01 | Manipulasi mapel lintas jenjang | Peserta SD | Kirim request dengan subject_id milik SMA | Ditolak 422 oleh validasi server | P1 | Not Run |
| TC-REG-004 | M-06 | F-012 | API-REG-01 | Satu pendaftaran per event | Peserta sudah mendaftar event X | Buat pendaftaran kedua di event X | Ditolak (unique user + event); diarahkan ke pendaftaran yang ada | P1 | Not Run |
| TC-REG-005 | M-06 | F-013 | API-REG-01 | Pilih jenis pendaftaran setelah memilih mapel | Mapel sudah dipilih | Pilih Gratis / VIP | Urutan mengikuti FC-04: mapel → jenis → syarat/pembayaran | P1 | Not Run |
| TC-REG-006 | M-06 | F-014 | API-REG-05, API-PART-05 | Lengkapi syarat Gratis | Event memiliki syarat contoh (upload + link) | Unggah bukti & isi link; submit | Bukti tersimpan; status PENDING_REVIEW (mode review) (bergantung DEC-09) | P1 | Not Run |
| TC-REG-007 | M-06 | F-014 | API-REG-06 | Submit Gratis dengan syarat belum lengkap | Satu syarat wajib kosong | Submit | Ditolak dengan daftar syarat yang belum dipenuhi | P1 | Not Run |
| TC-REG-008 | M-06 | F-014 | API-REG-08 | Panitia menyetujui syarat Gratis | Pendaftaran PENDING_REVIEW | Panitia approve | Status APPROVED; mapel terkunci; muncul di My Competition; notifikasi terkirim; audit log tercatat | P1 | Not Run |
| TC-REG-009 | M-06 | F-014 | API-REG-08 | Panitia menolak dengan alasan | Pendaftaran PENDING_REVIEW | Reject tanpa alasan, lalu dengan alasan | Tanpa alasan ditolak validasi; dengan alasan → status REJECTED, peserta melihat alasan dan dapat memperbaiki bukti | P2 | Not Run |
| TC-REG-010 | M-06 | F-014 | API-REG-09 | Mode auto-approve syarat Gratis | Event dikonfigurasi auto-approve | Peserta submit syarat lengkap | Langsung APPROVED tanpa review (bergantung DEC-09) | P3 | Not Run |
| TC-REG-011 | M-06 | F-012 | API-REG-04 | Ubah mapel sebelum terkunci | Pendaftaran DRAFT / VIP belum PAID | Ganti 1 mapel | Diterima; setelah APPROVED/PAID perubahan ditolak (bergantung DEC-30) | P2 | Not Run |
| TC-REG-012 | M-06 | F-043 | API-REG-07 | Panitia memfilter pendaftaran | ≥ 50 pendaftaran | Filter per event, jenjang, tipe, status; ekspor | Hasil filter benar; paginasi berfungsi | P2 | Not Run |

## 7. Payment — PAY (M-07)

| Test ID | Module | F-ID | API-ID | Scenario | Preconditions | Test Steps | Expected Result | Priority | Status |
|---|---|---|---|---|---|---|---|---|---|
| TC-PAY-001 | M-07 | F-015 | API-PAY-01 | Buat tagihan QRIS VIP | Pendaftaran VIP DRAFT | Klik bayar | Payment PENDING dengan referensi unik, nominal Rp30.000, QR tampil, expires_at terisi (bergantung DEC-02, DEC-06) | P1 | Not Run |
| TC-PAY-002 | M-07 | F-015 | API-PAY-01 | Idempotensi pembuatan tagihan | Payment PENDING aktif | Klik bayar 2× cepat / kirim Idempotency-Key sama | Tidak ada tagihan ganda; tagihan aktif dikembalikan | P1 | Not Run |
| TC-PAY-003 | M-07 | F-015 | API-PAY-03 | Webhook PAID valid | Payment PENDING | Kirim webhook sandbox bertanda tangan valid | Signature terverifikasi; inquiry status ke provider sukses; payment PAID; pendaftaran aktif; notifikasi terkirim | P1 | Not Run |
| TC-PAY-004 | M-07 | F-015 | API-PAY-03 | Webhook signature tidak valid | Payment PENDING | Kirim webhook dengan signature salah | Ditolak 401; status tidak berubah; tercatat di payment_webhooks sebagai invalid | P1 | Not Run |
| TC-PAY-005 | M-07 | F-015 | API-PAY-03 | Webhook duplikat | Payment sudah PAID | Kirim ulang webhook yang sama | Respons 200; tidak ada efek ganda (idempotent) | P1 | Not Run |
| TC-PAY-006 | M-07 | F-015 | API-PAY-03 | Nominal webhook tidak sesuai | Payment Rp30.000 | Webhook valid dengan nominal Rp3.000 | Tidak menjadi PAID; ditandai untuk investigasi; alert ke panitia | P1 | Not Run |
| TC-PAY-007 | M-07 | F-015 | API-PAY-02 | Redirect sukses tanpa webhook | Payment PENDING | Akses halaman "pembayaran berhasil" / manipulasi query string | Status tetap PENDING sampai webhook/inquiry/verifikasi manual | P1 | Not Run |
| TC-PAY-008 | M-07 | F-015 | — | Tagihan kedaluwarsa | Payment PENDING melewati expires_at | Jalankan job expiry | Status EXPIRED; peserta dapat membuat tagihan baru | P1 | Not Run |
| TC-PAY-009 | M-07 | F-015 | API-PAY-03 | Pembayaran gagal | Payment PENDING | Webhook FAILED | Status FAILED; peserta melihat opsi coba lagi | P2 | Not Run |
| TC-PAY-010 | M-07 | F-017 | API-PAY-05 | Verifikasi manual (QRIS statis) | Payment PENDING, mode manual | Panitia verifikasi dengan referensi bank/Dana + unggah bukti | Status PAID metode MANUAL; nama verifikator & bukti tercatat di audit log (bergantung DEC-06) | P1 | Not Run |
| TC-PAY-011 | M-07 | F-017 | API-PAY-05 | Verifikasi manual oleh EXAMINER ditolak | Login EXAMINER | Panggil API-PAY-05 | 403 | P1 | Not Run |
| TC-PAY-012 | M-07 | F-016 | API-PAY-07 | Unduh invoice | Payment PAID | Unduh invoice | Invoice berisi nomor invoice, referensi, nominal, tanggal, pernyataan tanpa refund (WV-14); tidak dapat diunduh peserta lain | P2 | Not Run |
| TC-PAY-013 | M-07 | F-016 | API-PAY-06 | Rekonsiliasi | Transaksi PAID campuran webhook & manual | Jalankan laporan rekonsiliasi periode tertentu | Total dan daftar transaksi cocok dengan data uji; selisih ditandai | P2 | Not Run |
| TC-PAY-014 | M-07 | F-015 | API-PAY-01 | Tidak ada refund | Payment PAID | Cari opsi refund/pembatalan di UI & API | Tidak tersedia; pendaftaran PAID tidak dapat dibatalkan peserta (WV-14) | P2 | Not Run |

## 8. Question Bank & Exam Package — QST (M-08)

| Test ID | Module | F-ID | API-ID | Scenario | Preconditions | Test Steps | Expected Result | Priority | Status |
|---|---|---|---|---|---|---|---|---|---|
| TC-QST-001 | M-08 | F-027 | API-QST-02 | Buat soal pilihan ganda | Login EXAMINER | Buat soal Matematika SMA, kesulitan Hard, opsi dengan 1 jawaban benar | Tersimpan; validasi tepat 1 opsi benar (bergantung DEC-14) | P1 | Not Run |
| TC-QST-002 | M-08 | F-027 | API-QST-02 | Soal tanpa jawaban benar / >1 benar | Login EXAMINER | Simpan soal 0 atau 2 opsi benar | Ditolak 422 | P1 | Not Run |
| TC-QST-003 | M-08 | F-027 | API-QST-04 | Impor soal massal | File impor sesuai template | Unggah file 100 soal (5 baris rusak) | Job async; 95 berhasil; laporan error per baris untuk 5 baris | P2 | Not Run |
| TC-QST-004 | M-08 | F-027 | API-QST-03 | Edit soal yang sudah dipakai paket terkunci | Soal ada di paket LOCKED | Edit konten | Versi baru dibuat; paket terkunci tetap memakai versi lama | P1 | Not Run |
| TC-QST-005 | M-08 | F-028 | API-QST-05, API-QST-06 | Susun paket valid | 30 soal tersedia sesuai kesulitan | Petakan No. 1–8 Easy, 9–16 Medium, 17–24 Hard, 25–30 Very Hard; validasi | Validasi lulus; nilai maksimum terhitung 102 (bergantung DEC-04) | P1 | Not Run |
| TC-QST-006 | M-08 | F-028 | API-QST-06 | Paket dengan kesulitan salah nomor | Soal Hard ditempatkan di No. 5 | Validasi | Gagal dengan pesan nomor & kesulitan yang tidak sesuai scoring_rules | P1 | Not Run |
| TC-QST-007 | M-08 | F-028 | API-QST-06 | Paket kurang dari 30 soal | 29 soal dipetakan | Validasi | Gagal: jumlah soal tidak sesuai competition_subjects (bergantung DEC-03) | P1 | Not Run |
| TC-QST-008 | M-08 | F-028 | API-QST-07 | Kunci paket | Paket valid | PANITIA/SUPER_ADMIN lock | Status LOCKED; perubahan pemetaan ditolak; audit log tercatat | P1 | Not Run |
| TC-QST-009 | M-08 | F-028 | API-QST-07 | Kunci paket tidak valid ditolak | Paket gagal validasi | Lock | Ditolak | P1 | Not Run |
| TC-QST-010 | M-08 | F-027 | API-QST-01 | Akses soal oleh PESERTA/PANITIA dibatasi | Login PESERTA | Panggil API-QST-01 | 403; akses bank soal hanya EXAMINER & SUPER_ADMIN | P1 | Not Run |

## 9. Examination Engine — EXAM (M-09)

| Test ID | Module | F-ID | API-ID | Scenario | Preconditions | Test Steps | Expected Result | Priority | Status |
|---|---|---|---|---|---|---|---|---|---|
| TC-EXAM-001 | M-09 | F-019 | API-EXAM-01 | My Competition menampilkan mapel terdaftar | Pendaftaran APPROVED/PAID dengan 3 mapel | Buka My Competition | 3 mapel tampil dengan jadwal (WIB) dan status (Belum dibuka/Dapat dimulai/Selesai) | P1 | Not Run |
| TC-EXAM-002 | M-09 | F-019 | API-EXAM-01 | Pendaftaran belum aktif tidak dapat ujian | VIP PENDING / Gratis PENDING_REVIEW | Buka My Competition | Mapel tampil dengan status menunggu pembayaran/review; tombol mulai tidak tersedia | P1 | Not Run |
| TC-EXAM-003 | M-09 | F-020 | API-EXAM-02 | Halaman persiapan ujian | Mapel dapat dimulai | Buka detail mapel | Aturan ujian, durasi, jumlah soal, pemeriksaan koneksi & perangkat tampil; persetujuan aturan wajib dicentang | P1 | Not Run |
| TC-EXAM-004 | M-09 | F-021 | API-EXAM-03 | Mulai sebelum window dibuka | window_start di masa depan | Panggil API-EXAM-03 | Ditolak 409 dengan waktu buka | P1 | Not Run |
| TC-EXAM-005 | M-09 | F-021 | API-EXAM-03 | Mulai ujian & penetapan deadline server | Window terbuka; durasi 120 menit | Mulai sesi | started_at = waktu server; deadline_at = min(started_at + 120 menit, window_end_at) (bergantung DEC-05, DEC-11) | P1 | Not Run |
| TC-EXAM-006 | M-09 | F-021 | API-EXAM-03 | Durasi Penalaran 90 menit | Mapel Penalaran PT | Mulai sesi | deadline_at = started_at + 90 menit (bergantung DEC-05) | P1 | Not Run |
| TC-EXAM-007 | M-09 | F-021 | API-EXAM-03 | Mulai idempoten (double click) | Window terbuka | Kirim API-EXAM-03 dua kali bersamaan | Hanya satu exam_session; request kedua mengembalikan sesi yang sama | P1 | Not Run |
| TC-EXAM-008 | M-09 | F-021 | API-EXAM-05 | Paket soal tanpa kunci jawaban | Sesi aktif | Ambil paket soal; periksa payload JSON, HTML, dan network log | 30 soal dengan nomor tetap; tidak ada `is_correct`, skor per opsi, atau pembahasan dalam payload | P1 | Not Run |
| TC-EXAM-009 | M-09 | F-021 | API-EXAM-04, API-EXAM-05 | Akses sesi milik peserta lain (IDOR) | Dua peserta A dan B | Peserta A memanggil endpoint sesi milik B | 403/404; tidak ada data bocor | P1 | Not Run |
| TC-EXAM-010 | M-09 | F-021 | API-EXAM-08 | Timer mengikuti waktu server | Jam perangkat klien dimajukan 10 menit | Buka exam room | Sisa waktu dihitung dari waktu server (selisih ≤ 2 detik); mengubah jam perangkat tidak memperpanjang/memperpendek waktu | P1 | Not Run |
| TC-EXAM-011 | M-09 | F-022 | API-ANS-01 | Autosave jawaban | Sesi aktif | Pilih jawaban No. 5 | Indikator "Tersimpan" tampil setelah respons; exam_answers berisi opsi & waktu server | P1 | Not Run |
| TC-EXAM-012 | M-09 | F-022 | API-ANS-01 | Autosave idempoten | Sesi aktif | Kirim PUT jawaban No. 5 dengan client_seq yang sama dua kali | Satu baris jawaban; respons kedua sukses tanpa perubahan | P1 | Not Run |
| TC-EXAM-013 | M-09 | F-022 | API-ANS-01 | Seq usang ditolak | Jawaban No. 5 tersimpan dengan seq 7 | Kirim jawaban No. 5 dengan seq 6 (datang terlambat) | Ditolak/diabaikan; jawaban dengan seq 7 tetap berlaku | P1 | Not Run |
| TC-EXAM-014 | M-09 | F-022 | API-ANS-02 | Sinkronisasi offline | Sesi aktif | Putus jaringan; jawab 5 soal; sambungkan kembali | Jawaban tersimpan di antrean lokal, indikator "Belum tersinkron"; setelah online, batch sync berhasil dan semua 5 jawaban ada di DB | P1 | Not Run |
| TC-EXAM-015 | M-09 | F-022 | API-EXAM-04 | Refresh recovery | Sesi aktif dengan 10 jawaban | Refresh browser / tutup dan buka kembali tab | Sesi berlanjut; 10 jawaban dipulihkan dari server; sisa waktu tidak di-reset | P1 | Not Run |
| TC-EXAM-016 | M-09 | F-022 | API-EXAM-04 | Ganti perangkat di tengah ujian | Sesi aktif di laptop | Login di smartphone dan lanjutkan | Perilaku sesuai kebijakan single session: sesi lama dinonaktifkan dan sesi baru melanjutkan dengan jawaban & waktu yang sama (bergantung DEC-24) | P1 | Not Run |
| TC-EXAM-017 | M-09 | F-022 | API-EXAM-04 | Single active session | Sesi aktif di tab/perangkat A | Buka ujian di perangkat B; lalu kirim autosave dari A | Hanya perangkat terakhir yang aktif; autosave dari A ditolak dengan pesan "sesi dibuka di perangkat lain" (bergantung DEC-24) | P1 | Not Run |
| TC-EXAM-018 | M-09 | F-022 | API-ANS-01 | Jawaban setelah deadline dalam grace period | Deadline lewat 10 detik | Kirim jawaban dengan waktu klien sebelum deadline | Diterima bila dalam grace period 30 detik dan seq valid (bergantung DEC-33) | P1 | Not Run |
| TC-EXAM-019 | M-09 | F-022 | API-ANS-01 | Jawaban setelah grace period ditolak | Deadline lewat 2 menit | Kirim jawaban | Ditolak 409 "waktu habis"; jawaban tidak tersimpan | P1 | Not Run |
| TC-EXAM-020 | M-09 | F-023 | API-EXAM-06 | Submit manual | Sesi aktif | Klik Kumpulkan → konfirmasi (tampil jumlah soal belum dijawab) | Status SUBMITTED, submit_type MANUAL, submitted_at waktu server; jawaban terkunci; job scoring masuk queue | P1 | Not Run |
| TC-EXAM-021 | M-09 | F-023 | API-EXAM-06 | Double submit | Sesi aktif | Kirim submit dua kali bersamaan | Satu kali submit; tidak ada scoring ganda; submitted_at tidak berubah | P1 | Not Run |
| TC-EXAM-022 | M-09 | F-023 | — | Auto-submit oleh worker | Peserta menutup browser sebelum deadline | Tunggu deadline + grace | Worker mengubah status SUBMITTED, submit_type AUTO, submitted_at = deadline_at; jawaban tersimpan terakhir dinilai | P1 | Not Run |
| TC-EXAM-023 | M-09 | F-024 | API-EXAM-07 | Deteksi pindah tab dicatat | Sesi aktif | Pindah tab 3×, minimize, keluar fullscreen | exam_events mencatat event dengan waktu server; peringatan tampil ke peserta; ujian tidak otomatis dihentikan (bergantung DEC-07) | P1 | Not Run |
| TC-EXAM-024 | M-09 | F-024 | API-EXAM-07 | Batch event aktivitas & batas ukuran | Sesi aktif | Kirim batch 1.000 event palsu / payload besar | Ditolak/dipotong sesuai batas; rate limit berlaku; tidak mengganggu autosave | P2 | Not Run |
| TC-EXAM-025 | M-09 | F-045 | API-ADM-09, API-ADM-08 | Monitoring & perpanjangan waktu | Ujian berlangsung | PANITIA buka monitoring; SUPER_ADMIN perpanjang sesi 10 menit dengan alasan | Monitoring menampilkan jumlah sesi aktif/submit; deadline sesi bertambah 10 menit; audit log berisi alasan; PANITIA tidak dapat memperpanjang (bergantung DEC-34) | P2 | Not Run |

## 10. Scoring — SCR (M-10)

| Test ID | Module | F-ID | API-ID | Scenario | Preconditions | Test Steps | Expected Result | Priority | Status |
|---|---|---|---|---|---|---|---|---|---|
| TC-SCR-001 | M-10 | F-029 | — | Semua jawaban benar | Paket 8/8/8/6 | Jawab 30 soal benar; submit | Total = 102 (16+24+32+30) (bergantung DEC-04) | P1 | Not Run |
| TC-SCR-002 | M-10 | F-029 | — | Semua salah / kosong | Paket valid | Submit tanpa jawaban; sesi lain semua salah | Total = 0; tidak ada nilai negatif (WV-20) | P1 | Not Run |
| TC-SCR-003 | M-10 | F-029 | — | Bobot per tingkat kesulitan | Paket valid | Benar No. 1 (Easy), 9 (Medium), 17 (Hard), 25 (Very Hard) saja | Total = 2+3+4+5 = 14; rincian per tingkat benar | P1 | Not Run |
| TC-SCR-004 | M-10 | F-029 | — | Durasi pengerjaan dari waktu server | started_at 08:00:00, submitted_at 09:12:30 (server) | Scoring | duration_ms = 4.350.000; waktu klien tidak dipakai | P1 | Not Run |
| TC-SCR-005 | M-10 | F-029 | — | Scoring idempoten | Sesi sudah dinilai | Proses ulang job yang sama | exam_results tidak duplikat; nilai identik | P1 | Not Run |
| TC-SCR-006 | M-10 | F-033 | API-SCR-03 | Hasil peserta hanya setelah publikasi | Ranking belum dipublikasi | Peserta buka hasil | Hasil belum tampil (status menunggu pengumuman); setelah publikasi tampil skor & rincian per tingkat (bergantung DEC-26) | P1 | Not Run |
| TC-SCR-007 | M-10 | F-051 | API-SCR-02 | Anulir soal & rescore | Satu soal dinyatakan bermasalah | SUPER_ADMIN anulir soal No. 10 dengan alasan; rescore | Versi scoring baru; perlakuan soal anulir sesuai keputusan; ranking lama ditandai perlu dihitung ulang; audit log lengkap (bergantung DEC-23) | P2 | Not Run |
| TC-SCR-008 | M-10 | F-029 | API-SCR-01 | Tidak ada koreksi nilai manual per peserta | Login PANITIA | Cari fitur ubah nilai peserta di UI/API | Tidak tersedia (WV-26); hasil hanya dapat dilihat & diekspor | P2 | Not Run |

## 11. Ranking & Result Publication — RNK (M-11)

| Test ID | Module | F-ID | API-ID | Scenario | Preconditions | Test Steps | Expected Result | Priority | Status |
|---|---|---|---|---|---|---|---|---|---|
| TC-RNK-001 | M-11 | F-030 | API-RNK-01 | Urutan berdasarkan poin | DS-06 | Hitung ranking run | Peringkat terurut poin tertinggi | P1 | Not Run |
| TC-RNK-002 | M-11 | F-030 | API-RNK-01 | Tie-breaker durasi tercepat | Dua peserta 80 poin, durasi 70 dan 65 menit | Hitung ranking | Durasi 65 menit di peringkat lebih tinggi (bergantung DEC-13) | P1 | Not Run |
| TC-RNK-003 | M-11 | F-030 | API-RNK-01 | Poin & durasi identik (hingga milidetik) | Dua peserta identik | Hitung ranking | Diperlakukan sesuai aturan tie-breaker lanjutan; sementara diberi peringkat sama dan ditandai untuk keputusan panitia (bergantung DEC-13) | P1 | Not Run |
| TC-RNK-004 | M-11 | F-030 | API-RNK-01 | Ranking hanya dari sesi SUBMITTED | Ada sesi IN_PROGRESS | Hitung ranking sebelum window tutup | Ditolak/diperingatkan; ranking hanya boleh dihitung setelah window tutup dan auto-submit selesai | P1 | Not Run |
| TC-RNK-005 | M-11 | F-030 | API-RNK-01, API-RNK-02 | Snapshot berversi | Ranking run v1 ada | Hitung ulang setelah rescore | Run v2 dibuat; v1 tetap tersimpan (SUPERSEDED setelah v2 dipublikasi); parameter run tercatat | P1 | Not Run |
| TC-RNK-006 | M-11 | F-031 | API-RNK-03 | Publikasi ranking | Run DRAFT | Publish | Status PUBLISHED; peserta dapat melihat; notifikasi terkirim; audit log tercatat | P1 | Not Run |
| TC-RNK-007 | M-11 | F-031 | API-RNK-05 | Leaderboard sebelum publikasi tidak tersedia | Run DRAFT | Peserta/guest panggil API-RNK-05 | Tidak ada data ranking yang bocor | P1 | Not Run |
| TC-RNK-008 | M-11 | F-032 | API-RNK-04 | Ekspor spreadsheet = data dashboard | Run PUBLISHED | Ekspor XLSX; bandingkan dengan leaderboard | Isi identik (peringkat, nama, sekolah, poin, durasi, versi run) | P1 | Not Run |
| TC-RNK-009 | M-11 | F-031 | API-RNK-05 | Lingkup ranking per event-mapel per jenjang | Event multi-jenjang | Buka leaderboard Matematika SD dan Matematika SMA | Ranking terpisah per mapel-jenjang; tidak tercampur (bergantung DEC-12) | P1 | Not Run |
| TC-RNK-010 | M-11 | F-030 | API-RNK-01 | Penandaan kategori juara | Jumlah juara dikonfigurasi 3 | Hitung ranking | Peringkat 1–3 diberi kategori juara; dipakai untuk piagam (bergantung DEC-12) | P2 | Not Run |

## 12. Certificate — CERT (M-12)

| Test ID | Module | F-ID | API-ID | Scenario | Preconditions | Test Steps | Expected Result | Priority | Status |
|---|---|---|---|---|---|---|---|---|---|
| TC-CERT-001 | M-12 | F-034 | API-CERT-04 | Buat template partisipasi & piagam juara | Login PANITIA, aset branding tersedia | Unggah desain, atur placeholder (nama, sekolah, mapel, jenjang, peringkat, nomor, QR) | Template tersimpan; pratinjau PDF memakai data contoh | P1 | Not Run |
| TC-CERT-002 | M-12 | F-035 | API-CERT-05 | Generate massal setelah publikasi ranking | Ranking PUBLISHED | Jalankan generate | Job async; sertifikat partisipasi untuk peserta yang memenuhi syarat dan piagam untuk juara (bergantung DEC-25, DEC-12) | P1 | Not Run |
| TC-CERT-003 | M-12 | F-035 | API-CERT-05 | Generate sebelum ranking dipublikasi | Ranking DRAFT | Jalankan generate | Ditolak | P1 | Not Run |
| TC-CERT-004 | M-12 | F-035 | API-CERT-05 | Nomor sertifikat unik & generate ulang idempoten | Sertifikat sudah terbit | Jalankan generate ulang | Tidak ada nomor duplikat; sertifikat yang ada tidak diterbitkan ganda | P1 | Not Run |
| TC-CERT-005 | M-12 | F-035 | API-CERT-01, API-CERT-02 | Peserta mengunduh sertifikat | Sertifikat terbit | Buka menu Sertifikat; unduh | PDF terunduh via signed URL berumur pendek | P1 | Not Run |
| TC-CERT-006 | M-12 | F-035 | API-CERT-02 | Unduh sertifikat milik orang lain | Dua peserta | Peserta A memanggil download sertifikat B | 403/404 | P1 | Not Run |
| TC-CERT-007 | M-12 | F-036 | API-CERT-03 | Verifikasi publik via QR | Sertifikat terbit | Scan QR / buka /certificates/verify/{code} | Menampilkan status VALID, nama (sebagian disamarkan sesuai kebijakan privasi), event, jenis sertifikat | P2 | Not Run |
| TC-CERT-008 | M-12 | F-036 | API-CERT-03 | Kode tidak valid / dicabut | — | Buka kode acak dan kode sertifikat yang REVOKED | "Tidak ditemukan" / "Dicabut"; endpoint dibatasi rate limit terhadap enumerasi | P2 | Not Run |

## 13. Announcement & Notification — NTF (M-13)

| Test ID | Module | F-ID | API-ID | Scenario | Preconditions | Test Steps | Expected Result | Priority | Status |
|---|---|---|---|---|---|---|---|---|---|
| TC-NTF-001 | M-13 | F-040 | API-NTF-04, API-NTF-03 | Buat & terbitkan pengumuman | Login PANITIA | Buat pengumuman event dengan jadwal terbit | Tampil di halaman publik/dashboard sesuai waktu terbit | P1 | Not Run |
| TC-NTF-002 | M-13 | F-040 | API-NTF-04 | Konten pengumuman disanitasi | Login PANITIA | Masukkan `<script>` pada isi pengumuman | Skrip tidak dieksekusi saat ditampilkan (XSS dicegah) | P1 | Not Run |
| TC-NTF-003 | M-13 | F-041 | API-NTF-01, API-NTF-02 | Notifikasi in-app | Pembayaran PAID / pendaftaran disetujui | Buka notifikasi; tandai dibaca | Notifikasi tampil; status dibaca tersimpan | P1 | Not Run |
| TC-NTF-004 | M-13 | F-041 | — | Email transaksional | Email sandbox | Picu registrasi, reset password, PAID, publikasi ranking | Email terkirim dengan template benar; kegagalan kirim dicoba ulang dan tercatat | P1 | Not Run |
| TC-NTF-005 | M-13 | F-041 | API-NTF-05 | Broadcast ke peserta event | 500 peserta event | Kirim broadcast email + in-app | Diproses async via queue; tidak memblokir aplikasi; jumlah terkirim/gagal tercatat (bergantung DEC-17) | P2 | Not Run |

## 14. Merchandise — MERCH (M-14)

| Test ID | Module | F-ID | API-ID | Scenario | Preconditions | Test Steps | Expected Result | Priority | Status |
|---|---|---|---|---|---|---|---|---|---|
| TC-MERCH-001 | M-14 | F-037 | API-MERCH-04 | Kelola produk | Login PANITIA | Tambah produk: nama, foto, harga tampilan, deskripsi, URL Orderonline.id | Tersimpan; URL wajib domain Orderonline.id yang diizinkan | P2 | Not Run |
| TC-MERCH-002 | M-14 | F-037 | API-MERCH-01, API-MERCH-02 | Katalog & detail produk | 3 produk aktif, 1 nonaktif | Peserta buka Menu Merchandise → Product | Hanya produk aktif tampil; detail lengkap | P2 | Not Run |
| TC-MERCH-003 | M-14 | F-037 | API-MERCH-03 | Pengalihan ke Orderonline.id | Produk aktif | Klik beli | Klik tercatat; peserta diarahkan ke URL Orderonline.id (tab baru); tidak ada pembayaran merchandise di sistem internal (WV-31) | P2 | Not Run |
| TC-MERCH-004 | M-14 | F-037 | API-MERCH-03 | Open redirect dicegah | — | Manipulasi product id / parameter URL tujuan | Redirect hanya ke URL tersimpan milik produk | P1 | Not Run |
| TC-MERCH-005 | M-14 | F-038 | — | Tawaran upgrade merchandise pasca-sertifikat | Peserta baru mengunduh sertifikat | Unduh sertifikat; pilih "Tertarik" lalu ulangi dengan "Tidak" | Ya → Menu Merchandise; Tidak → Kembali ke Dashboard (FC-09) (isi tawaran bergantung DEC-20) | P2 | Not Run |

## 15. Loyalty Point — LOY (M-15)

| Test ID | Module | F-ID | API-ID | Scenario | Preconditions | Test Steps | Expected Result | Priority | Status |
|---|---|---|---|---|---|---|---|---|---|
| TC-LOY-001 | M-15 | F-039 | API-LOY-01 | Leaderboard loyalty terpisah dari ranking nilai | Data ledger & ranking ada | Buka Leaderboard Poin Loyalti | Hanya poin loyalty yang tampil; tidak memakai skor olimpiade | P2 | Not Run |
| TC-LOY-002 | M-15 | F-039 | API-LOY-01 | Live count | Transaksi poin baru masuk | Refresh leaderboard | Total/jumlah diperbarui dalam batas latensi cache (makna live count bergantung DEC-15) | P2 | Not Run |
| TC-LOY-003 | M-15 | F-039 | API-LOY-02 | Riwayat poin = saldo | Peserta dengan 5 transaksi | Buka riwayat | Saldo = jumlah delta ledger | P2 | Not Run |
| TC-LOY-004 | M-15 | F-039 | API-LOY-03 | Penyesuaian manual wajib alasan | Login PANITIA | Tambah 50 poin tanpa alasan, lalu dengan alasan | Tanpa alasan ditolak; dengan alasan tercatat sebagai transaksi baru + audit log | P2 | Not Run |
| TC-LOY-005 | M-15 | F-039 | — | Ledger immutable | Transaksi ada | Coba ubah/hapus transaksi via UI/API | Tidak tersedia; koreksi hanya lewat transaksi pembalik | P2 | Not Run |
| TC-LOY-006 | M-15 | F-039 | API-LOY-04 | Ekspor untuk pengumuman IG/WA | Leaderboard berisi data | Ekspor | File berisi peringkat, nama, poin, nomor WhatsApp (khusus staf) untuk kontak manual | P3 | Not Run |

## 16. Administration — ADM (M-16)

| Test ID | Module | F-ID | API-ID | Scenario | Preconditions | Test Steps | Expected Result | Priority | Status |
|---|---|---|---|---|---|---|---|---|---|
| TC-ADM-001 | M-16 | F-044 | API-ADM-04 | SUPER_ADMIN membuat akun staf | Login SUPER_ADMIN | Buat akun EXAMINER | Akun dibuat; wajib set MFA saat login pertama; audit log tercatat | P1 | Not Run |
| TC-ADM-002 | M-16 | F-044 | API-ADM-04 | PANITIA tidak dapat mengelola staf | Login PANITIA | Panggil API-ADM-04 | 403 | P1 | Not Run |
| TC-ADM-003 | M-16 | F-044 | — | Matriks izin per peran | Akun setiap peran | Akses seluruh menu admin per peran | Sesuai Role Permission Matrix; EXAMINER tidak melihat pembayaran & data pribadi peserta | P1 | Not Run |
| TC-ADM-004 | M-16 | F-043 | API-ADM-02, API-ADM-03 | Kelola peserta | Login PANITIA | Cari peserta; nonaktifkan akun | Peserta nonaktif tidak dapat login; sesi dicabut; audit log | P1 | Not Run |
| TC-ADM-005 | M-16 | F-046 | API-ADM-07 | Laporan async | ≥ 5.000 peserta | Minta ekspor peserta & pembayaran | Job async; file tersedia via signed URL; aplikasi tetap responsif | P1 | Not Run |
| TC-ADM-006 | M-16 | F-046 | API-ADM-07 | Ekspor dibatasi per peran | Login EXAMINER | Minta ekspor pembayaran | 403 | P2 | Not Run |
| TC-ADM-007 | M-16 | F-047 | API-ADM-05 | Audit log aksi kritis | Aksi: verifikasi manual, publikasi ranking, lock paket, ubah setting | Buka audit log | Setiap aksi tercatat dengan aktor, waktu, entitas, sebelum/sesudah, IP; log tidak dapat diubah dari UI | P1 | Not Run |
| TC-ADM-008 | M-16 | F-048 | API-ADM-06 | Ubah pengaturan sistem | Login SUPER_ADMIN | Ubah setting global (mis. grace period default) | Tersimpan; berlaku untuk sesi baru; audit log | P2 | Not Run |
| TC-ADM-009 | M-16 | F-043 | API-ADM-01 | Statistik dashboard admin | Data uji lengkap | Buka dashboard admin | Jumlah pendaftar, Gratis/VIP, PAID/PENDING, peserta per jenjang/mapel sesuai data | P2 | Not Run |
| TC-ADM-010 | M-16 | F-044 | — | Sesi staf idle timeout | Login PANITIA | Diamkan melewati batas idle | Sesi berakhir; perlu login + MFA ulang | P2 | Not Run |

## 17. Performance — PERF

Ambang mengikuti Test-Plan §8.6 (PROVISIONAL).

| Test ID | Module | F-ID | API-ID | Scenario | Preconditions | Test Steps | Expected Result | Priority | Status |
|---|---|---|---|---|---|---|---|---|---|
| TC-PERF-001 | M-09 | F-021, F-022 | Profil §8.3 | LT-01 baseline 100 VU | Lingkungan performance siap | Jalankan LT-01 | Error < 0,1%; baseline latensi tercatat | P1 | Not Run |
| TC-PERF-002 | M-09 | F-021, F-022 | Profil §8.3 | LT-02 500 VU | TC-PERF-001 lulus | Jalankan LT-02 | Seluruh ambang §8.6 terpenuhi | P1 | Not Run |
| TC-PERF-003 | M-09 | F-021, F-022 | Profil §8.3 | LT-03 1.000 VU | TC-PERF-002 lulus | Jalankan LT-03 | Seluruh ambang §8.6 terpenuhi | P1 | Not Run |
| TC-PERF-004 | M-09 | F-021, F-022 | Profil §8.3 | LT-04 2.000 VU | TC-PERF-003 lulus | Jalankan LT-04 | Seluruh ambang §8.6 terpenuhi | P1 | Not Run |
| TC-PERF-005 | M-09 | F-019–F-023 | Profil §8.3 | **LT-05 3.000 VU siklus ujian penuh** | TC-PERF-004 lulus | Jalankan LT-05 tiga kali | Ambang §8.6 terpenuhi 3× berturut-turut; 0 jawaban hilang (NFR-PERF-01/02/03, NFR-SCAL-01, NFR-REL-01) | P1 | Not Run |
| TC-PERF-006 | M-09 | F-021 | Profil §8.3 | LT-06 headroom 4.500 VU | TC-PERF-005 lulus | Jalankan LT-06 | Hasil dicatat sebagai margin; **bukan klaim kapasitas** | P2 | Not Run |
| TC-PERF-007 | M-02 | F-006 | API-AUTH-04 | Login burst 3.000 dalam 5 menit | Akun DS-04 | OP-1 | P95 login ≤ 1.500 ms; rate limiter tidak memblokir pengguna sah | P1 | Not Run |
| TC-PERF-008 | M-09 | F-021 | API-EXAM-03, API-EXAM-05 | Spike start 0 → 3.000 dalam 60 detik (SP-01) | Paket soal di-cache | OP-3, OP-4 | P95 ≤ 1.500 ms; tidak ada sesi ganda; cache hit paket soal ≥ 99% | P1 | Not Run |
| TC-PERF-009 | M-10, M-11 | F-029, F-030, F-031 | API-RNK-01, API-RNK-05, API-SCR-03 | Scoring backlog & publikasi ranking | 3.000 sesi SUBMITTED | OP-7, OP-8 | Queue habis ≤ 15 menit; ranking run selesai; lonjakan baca hasil 3.000 peserta dalam 10 menit memenuhi P95 ≤ 1.000 ms | P1 | Not Run |
| TC-PERF-010 | Semua | — | Profil §8.3 | Soak 1.500 VU 4 jam (SK-01) & stress hingga titik patah (ST-01) | TC-PERF-005 lulus | Jalankan SK-01 dan ST-01 | Soak: memori stabil, latensi naik ≤ 20%. Stress: breaking point terdokumentasi; setelah beban turun sistem pulih tanpa kehilangan data | P2 | Not Run |

## 18. Security — SEC

| Test ID | Module | F-ID | API-ID | Scenario | Preconditions | Test Steps | Expected Result | Priority | Status |
|---|---|---|---|---|---|---|---|---|---|
| TC-SEC-001 | M-02 | F-004 | API-AUTH-01 | Password disimpan sebagai hash kuat | Akun dibuat | Periksa kolom password di DB | Hash Argon2id/bcrypt; tidak ada plaintext di DB maupun log | P1 | Not Run |
| TC-SEC-002 | M-02 | F-006 | — | Atribut cookie sesi | Login | Periksa cookie | HttpOnly, Secure, SameSite=Lax/Strict; ID sesi berganti setelah login (anti session fixation) | P1 | Not Run |
| TC-SEC-003 | Semua | — | Endpoint state-changing | CSRF | Sesi aktif | Kirim POST dari origin lain tanpa token CSRF | Ditolak | P1 | Not Run |
| TC-SEC-004 | Semua | F-009, F-040 | API-PART-02, API-NTF-04 | Stored/reflected XSS | — | Sisipkan payload XSS di profil, nama sekolah, pengumuman, konten soal | Payload di-escape/disanitasi; CSP aktif | P1 | Not Run |
| TC-SEC-005 | Semua | — | Endpoint dengan parameter | SQL injection | — | Fuzzing parameter filter/sort/search | Tidak ada error SQL atau kebocoran data (query terparameterisasi) | P1 | Not Run |
| TC-SEC-006 | Semua | — | Endpoint ber-ID | IDOR lintas peserta | Dua akun peserta | Akses registrasi, payment, invoice, sesi, sertifikat milik akun lain | 403/404 untuk semua | P1 | Not Run |
| TC-SEC-007 | M-16 | F-044 | /admin/* | Eskalasi hak akses | Akun PESERTA | Panggil seluruh endpoint /admin/* | 403; tidak ada data admin bocor | P1 | Not Run |
| TC-SEC-008 | M-02 | F-006, F-007 | API-AUTH-04, API-AUTH-06 | Rate limit & brute force | — | Kirim 100 request/menit dari satu IP & ke satu akun | Dibatasi (429) sesuai konfigurasi; tidak memblokir massal peserta di balik NAT yang sama secara berlebihan | P1 | Not Run |
| TC-SEC-009 | M-07 | F-015 | API-PAY-03 | Webhook replay & pemalsuan | — | Replay webhook lama; webhook tanpa signature; dari IP tidak dikenal | Ditolak/diabaikan; status hanya berubah setelah verifikasi signature + inquiry | P1 | Not Run |
| TC-SEC-010 | M-09 | F-021 | API-EXAM-05, API-ANS-01 | Kebocoran kunci jawaban | Sesi aktif | Inspeksi seluruh respons, source map, bundle JS, cache CDN | Tidak ada kunci jawaban di klien; respons ANS tidak mengungkap benar/salah | P1 | Not Run |
| TC-SEC-011 | M-09 | F-022 | API-ANS-01 | Manipulasi jawaban | Sesi aktif | Kirim nomor soal 31, opsi milik soal lain, sesi SUBMITTED | Ditolak 422/409 oleh validasi server | P1 | Not Run |
| TC-SEC-012 | Semua | F-014 | API-PART-05 | Keamanan upload file | — | Unggah file .exe/.html berganti ekstensi, file > batas | Ditolak berdasarkan MIME/magic bytes & ukuran; file disajikan dari domain storage terpisah dengan Content-Disposition | P1 | Not Run |
| TC-SEC-013 | Semua | — | — | Header keamanan & TLS | — | Scan header & konfigurasi TLS | HSTS, CSP, X-Content-Type-Options, frame-ancestors; TLS 1.2+ | P2 | Not Run |
| TC-SEC-014 | M-16 | F-047 | API-ADM-05 | Integritas audit log | Login SUPER_ADMIN | Coba ubah/hapus audit log via UI/API | Tidak tersedia; akses DB aplikasi ke audit_logs hanya INSERT/SELECT (bergantung desain DB) | P2 | Not Run |
| TC-SEC-015 | Semua | — | — | Scan otomatis OWASP ZAP & dependency audit | Staging | Jalankan ZAP baseline + audit dependensi | Tidak ada temuan High/Critical terbuka | P1 | Not Run |

## 19. Recovery — REC

| Test ID | Module | F-ID | API-ID | Scenario | Preconditions | Test Steps | Expected Result | Priority | Status |
|---|---|---|---|---|---|---|---|---|---|
| TC-REC-001 | M-09 | F-022 | API-ANS-01 | Instance aplikasi mati saat ujian (RC-01a) | LT-05 berjalan | Matikan 1 instance | Trafik dialihkan; error sementara diretry klien; 0 jawaban hilang | P1 | Not Run |
| TC-REC-002 | M-09 | F-021, F-022 | API-EXAM-05 | Restart Redis (RC-01b) | Ujian berjalan | Restart Redis | Paket soal di-cache ulang; jawaban tetap utuh di PostgreSQL | P1 | Not Run |
| TC-REC-003 | M-09 | F-022 | API-ANS-01 | Failover database (RC-01c) | Arsitektur HA | Picu failover | Klien menahan jawaban di antrean lokal; sinkron setelah pulih; downtime tulis sesuai NFR-AVL (PROVISIONAL) | P1 | Not Run |
| TC-REC-004 | M-10 | F-023, F-029 | — | Worker mati saat submit burst (RC-01d) | Banyak sesi melewati deadline | Matikan worker 5 menit lalu hidupkan | Auto-submit & scoring diproses setelah pulih; submitted_at tetap = deadline_at; tidak ada skor ganda | P1 | Not Run |
| TC-REC-005 | M-09 | F-022 | API-ANS-02 | Klien offline massal (RC-01e) | LT-05 berjalan | 30% VU offline 3 menit | Batch sync berhasil; deadline tetap dari server | P1 | Not Run |
| TC-REC-006 | M-16 | — | — | Restore backup database | Backup terjadwal tersedia | Restore ke lingkungan terpisah; verifikasi data | Restore berhasil dalam RTO; kehilangan data ≤ RPO (NFR-DR, PROVISIONAL) | P2 | Not Run |

## 20. Responsive & Compatibility — RESP

| Test ID | Module | F-ID | API-ID | Scenario | Preconditions | Test Steps | Expected Result | Priority | Status |
|---|---|---|---|---|---|---|---|---|---|
| TC-RESP-001 | M-01 | F-001 | — | Landing page di smartphone 360×640 | Android Chrome | Buka landing, navigasi menu | Tidak ada scroll horizontal; menu dapat digunakan | P1 | Not Run |
| TC-RESP-002 | M-02, M-06 | F-004, F-012 | — | Registrasi & pendaftaran di smartphone | iOS Safari & Android Chrome | Registrasi, pilih mapel, bayar QRIS | Form mudah diisi (keyboard tipe sesuai: email, tel); QR dapat dipindai/diunduh dari perangkat yang sama | P1 | Not Run |
| TC-RESP-003 | M-09 | F-021 | — | Exam room di smartphone entry-level | Android RAM 2–3 GB | Kerjakan 30 soal dengan gambar & rumus | Navigasi nomor soal, timer, indikator simpan terlihat; tidak lag berarti | P1 | Not Run |
| TC-RESP-004 | M-09 | F-021 | — | Exam room di tablet & desktop | iPad, Chrome/Edge/Firefox/Safari desktop | Kerjakan ujian | Tata letak menyesuaikan; fungsi identik | P1 | Not Run |
| TC-RESP-005 | M-09 | F-022 | — | Rotasi layar & aplikasi ke background | Smartphone | Putar layar; pindah ke aplikasi lain lalu kembali | State jawaban & timer tetap; event visibility tercatat | P2 | Not Run |
| TC-RESP-006 | M-16 | F-043 | — | Admin panel di tablet | Tablet | Buka daftar peserta & monitoring | Dapat digunakan; tabel lebar dapat digulir | P3 | Not Run |

## 21. User Acceptance — UAT

| Test ID | Module | F-ID | API-ID | Scenario | Preconditions | Test Steps | Expected Result | Priority | Status |
|---|---|---|---|---|---|---|---|---|---|
| TC-UAT-001 | M-01, M-02 | F-001, F-004, F-006 | — | Discovery & registrasi (FC-01, FC-02) | Staging siap | Peserta masuk website → registrasi → login | Alur sesuai flowchart client | P1 | Not Run |
| TC-UAT-002 | M-05, M-06, M-07 | F-011–F-015 | — | Pendaftaran Gratis & VIP (FC-04) | Event aktif | Pilih Event → Buku Panduan → Mapel → Jenis → Syarat/Bayar → My Competition | Kedua jalur berakhir di My Competition | P1 | Not Run |
| TC-UAT-003 | M-09 | F-019–F-024 | — | Ujian (FC-07) | Pendaftaran aktif | Kerjakan soal di exam room hingga selesai | Peserta menyelesaikan event; jawaban & waktu tercatat | P1 | Not Run |
| TC-UAT-004 | M-10, M-11 | F-029–F-033 | — | Pengumuman hasil H+1 (FC-08) | Ujian selesai | Panitia hitung & publikasi ranking; peserta lihat hasil; ekspor spreadsheet | Hasil sesuai aturan scoring & tie-breaker; spreadsheet = dashboard | P1 | Not Run |
| TC-UAT-005 | M-12 | F-034–F-036 | — | Sertifikat & piagam (FC-08) | Ranking terpublikasi | Peserta & juara mengunduh; verifikasi QR | Sertifikat benar, dapat diverifikasi | P1 | Not Run |
| TC-UAT-006 | M-14 | F-037, F-038 | — | Merchandise & offering (FC-05, FC-09) | Produk tersedia | Dari dashboard dan setelah unduh sertifikat → Orderonline.id → kembali ke dashboard | Alur sesuai flowchart | P2 | Not Run |
| TC-UAT-007 | M-15 | F-039 | — | Loyalty (FC-06) | Data poin contoh | Buka leaderboard; panitia ekspor untuk IG/WA | Alur sesuai flowchart (bergantung DEC-15, DEC-21) | P2 | Not Run |
| TC-UAT-008 | Semua | Semua Must | — | Simulasi kompetisi penuh (Test-Plan §8.8) | Exit criteria load & security terpenuhi | Jalankan dry run dengan peserta riil + beban k6 3.000 VU | Tidak ada defect Blocker/Critical; keputusan go/no-go dicatat | P1 | Not Run |

---

## 22. Ringkasan Jumlah Test Case

| Kode | Jumlah |
|---|---:|
| PUB | 4 |
| AUTH | 12 |
| PART | 5 |
| MST | 5 |
| COMP | 6 |
| REG | 12 |
| PAY | 14 |
| QST | 10 |
| EXAM | 25 |
| SCR | 8 |
| RNK | 10 |
| CERT | 8 |
| NTF | 5 |
| MERCH | 5 |
| LOY | 6 |
| ADM | 10 |
| PERF | 10 |
| SEC | 15 |
| REC | 6 |
| RESP | 6 |
| UAT | 8 |
| **Total** | **190** |

## 23. Cakupan F-ID → TC-ID

| F-ID | Prioritas | Test Case |
|---|---|---|
| F-001 | Must | TC-PUB-001, TC-RESP-001, TC-UAT-001 |
| F-002 | Must | TC-PUB-002 |
| F-003 | Must | TC-PUB-003, TC-PUB-004 |
| F-004 | Must | TC-AUTH-001, 002, 003, TC-SEC-001, TC-RESP-002, TC-UAT-001 |
| F-005 | Must | TC-AUTH-004, 005 |
| F-006 | Must | TC-AUTH-006–009, TC-SEC-002, TC-SEC-008, TC-PERF-007 |
| F-007 | Must | TC-AUTH-010, TC-SEC-008 |
| F-008 | Should | TC-AUTH-011 |
| F-009 | Must | TC-PART-001, 002, 005, TC-SEC-004 |
| F-010 | Must | TC-PART-003, 004 |
| F-011 | Must | TC-COMP-005, TC-UAT-002 |
| F-012 | Must | TC-REG-001–004, 011, TC-RESP-002 |
| F-013 | Must | TC-REG-005 |
| F-014 | Must | TC-REG-006–010, TC-SEC-012 |
| F-015 | Must | TC-PAY-001–009, 014, TC-SEC-009 |
| F-016 | Should | TC-PAY-012, 013 |
| F-017 | Must | TC-PAY-010, 011 |
| F-018 | Could | — (TBD, DEC-19) |
| F-019 | Must | TC-EXAM-001, 002 |
| F-020 | Must | TC-EXAM-003 |
| F-021 | Must | TC-EXAM-004–010, TC-SEC-010, TC-RESP-003, 004, TC-PERF-005, 008 |
| F-022 | Must | TC-EXAM-011–019, TC-SEC-011, TC-REC-001–005 |
| F-023 | Must | TC-EXAM-020–022, TC-REC-004 |
| F-024 | Must | TC-EXAM-023, 024 |
| F-025 | Must | TC-MST-001–005 |
| F-026 | Must | TC-COMP-001–004, 006 |
| F-027 | Must | TC-QST-001–004, 010 |
| F-028 | Must | TC-QST-005–009 |
| F-029 | Must | TC-SCR-001–005, 008, TC-PERF-009 |
| F-030 | Must | TC-RNK-001–005, 010 |
| F-031 | Must | TC-RNK-006, 007, 009 |
| F-032 | Must | TC-RNK-008 |
| F-033 | Must | TC-SCR-006 |
| F-034 | Must | TC-CERT-001 |
| F-035 | Must | TC-CERT-002–006 |
| F-036 | Should | TC-CERT-007, 008 |
| F-037 | Should | TC-MERCH-001–004 |
| F-038 | Should | TC-MERCH-005 |
| F-039 | Should | TC-LOY-001–006 |
| F-040 | Must | TC-NTF-001, 002 |
| F-041 | Must | TC-NTF-003, 004, 005 |
| F-042 | Won't | — (out of scope) |
| F-043 | Must | TC-REG-012, TC-ADM-004, 009, TC-RESP-006 |
| F-044 | Must | TC-ADM-001–003, 010, TC-SEC-007 |
| F-045 | Should | TC-EXAM-025 |
| F-046 | Must | TC-ADM-005, 006 |
| F-047 | Must | TC-ADM-007, TC-SEC-014 |
| F-048 | Must | TC-ADM-008 |
| F-049 | Should | TC-AUTH-012 |
| F-050 | Won't | — (ditolak, PDF D2) |
| F-051 | Should | TC-SCR-007 |

Seluruh F-ID berprioritas Must tercakup minimal satu test case.
