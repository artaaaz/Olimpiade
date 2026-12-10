# AKSARA CHAMPION — REQUIREMENT BASELINE (SINGLE SOURCE OF TRUTH)

| Atribut | Keterangan |
|---|---|
| Versi | 1.0-draft |
| Tanggal | 9 Desember 2026 |
| Status | DRAFT — berlaku sebagai acuan tunggal seluruh dokumen Stage 2 |
| Dasar | Stage 1 Audit v0.2, *Daftar Keputusan Olimpiade.pdf* (8 Des 2026), Flowchart Website (2 tangkapan layar Figma) |

> **Aturan konsistensi:** Seluruh dokumen (BRD, PRD, FSD, teknis, QA, RAB, perencanaan) WAJIB memakai nilai, status, dan ID pada dokumen ini. Jika suatu dokumen membutuhkan perubahan nilai, ubah dokumen ini terlebih dahulu.

---

## 1. Hasil Verifikasi Sumber

### 1.1 Status Dokumen *Daftar Keputusan Olimpiade.pdf*

Dokumen tersebut menyatakan bahwa **25 keputusan belum boleh diasumsikan**. Status per butir: 22 "Belum ditentukan", 3 "Sebagian ditentukan" (A5, B4, C1). Tidak ada satu pun butir berstatus "Sudah diputuskan".

**Konsekuensi klasifikasi:**
- Catatan client pada PDF → **PROVISIONAL** (nilai kerja), bukan CONFIRMED.
- Elemen flowchart client → **CONFIRMED sebagai baseline proses** (artefak client, tidak ada sumber yang bertentangan). Perubahan alur wajib dicatat.
- Nilai kerja PROVISIONAL dipakai untuk merancang sistem, tetapi seluruhnya dibuat **dapat dikonfigurasi** dan wajib disahkan sebelum go-live.

### 1.2 Isi PDF (kutipan per butir)

| No PDF | Pertanyaan | Status PDF | Catatan client |
|---|---|---|---|
| A1 | Nama olimpiade | Belum ditentukan | Aksara Champion |
| A2 | Logo & branding | Belum ditentukan | Sudah ada |
| A3 | Jenjang | Belum ditentukan | SD/MI, SMP/MTs, SMA/K, Perguruan Tinggi |
| A4 | Mata pelajaran | Belum ditentukan | SD & SMP: B. Indo, B. Inggris, Matematika, IPA, IPS, Pancasila. SMA: B. Indo, B. Inggris, Matematika, Fisika, Kimia, Biologi, Ekonomi, Sejarah, Geografi, Sosiologi. PT: daftar SMA + Penalaran |
| A5 | Wilayah | Sebagian ditentukan | Seluruh Indonesia |
| A6 | Batas usia | Belum ditentukan | Semua usia berdasarkan jenjang |
| B1 | Harga | Belum ditentukan | Gratis: harus memenuhi persyaratan. VIP: 30K |
| B2 | Jumlah bidang | Belum ditentukan | Gratis maks. 5, VIP maks. 5 |
| B3 | Verifikasi sekolah | Belum ditentukan | Tidak |
| B4 | Metode pembayaran | Sebagian ditentukan | QRIS by Dana |
| B5 | Kode voucher | Belum ditentukan | (soon) |
| B6 | Refund | Belum ditentukan | Tidak |
| C1 | Jumlah babak | Sebagian ditentukan | Satu kali kompetisi |
| C2 | Jumlah soal | Belum ditentukan | 30 soal per mata pelajaran |
| C3 | Durasi | Belum ditentukan | 120 menit semua jenjang, kecuali Penalaran 90 menit |
| C4 | Kuota kelulusan per babak | Belum ditentukan | Tidak ada |
| C5 | Scoring | Belum ditentukan | Easy 2 poin: 8 soal (No. 1–8); Medium 3 poin: 8 soal (No. 9–16); Hard 4 poin: 8 soal (No. 17–24); Very Hard 5 poin: 6 soal (No. 25–30) |
| C6 | Tie-breaker | Belum ditentukan | Poin tertinggi; jika sama, waktu penyelesaian tercepat (timestamp) sejak mata pelajaran dimulai |
| C7 | Jadwal ujian | Belum ditentukan | Di akhir bulan |
| C8 | Pengumuman ranking | Belum ditentukan | 1 hari setelah pelaksanaan; dapat dilihat di dashboard/spreadsheet jika (web) belum selesai |
| D1 | Koreksi nilai oleh panitia | Belum ditentukan | Sudah ada sistem jawaban benar; salah = tidak dapat poin |
| D2 | Banding | Belum ditentukan | Keputusan final tidak dapat diganggu gugat |
| D3 | Sertifikat semua peserta | Belum ditentukan | Ya |
| D4 | Sertifikat juara | Belum ditentukan | Ya |
| D5 | Bantuan teknis saat ujian | Belum ditentukan | Tidak |

### 1.3 Isi Flowchart (Figma "Flowchart Website")

| Kode | Area | Alur |
|---|---|---|
| FC-01 | Discovery dan Log in Register Area | Mulai → Masuk Website **Aksarachampions.com** → Sudah punya akun? → (Belum) Registrasi → Log in; (Sudah) Log in |
| FC-02 | Data registrasi | Needs: 1. Email 2. Nama Lengkap 3. Alamat Lengkap 4. No Telepon WhatsApp 5. Asal Sekolah/Kampus 6. Password |
| FC-03 | Dashboard Area | Dashboard bercabang ke: Pilih Event · Menu Merchandise · Leaderboard Poin Loyalti |
| FC-04 | Alur event | Pilih Event → Baca Buku Panduan Event → Pilih Mata Pelajaran → Pilih Jenis Pendaftaran → (Gratis) Lengkapi Syarat Pendaftaran Gratis / (VIP) Melakukan Pembayaran VIP → Masuk My Competition |
| FC-05 | Alur merchandise (dari dashboard) | Menu Merchandise → Product Merchandise → Alihkan ke Orderonline.id → Checkout dan Payment → Pesanan diproses |
| FC-06 | Alur loyalty | Leaderboard Poin Loyalti → Live count dari seluruh peserta → Pengumumannya di Instagram dan contact-nya by WhatsApp → Pesanan Diproses |
| FC-07 | Event Berlangsung | Mengerjakan soal di exam room → Peserta menyelesaikan event |
| FC-08 | Pasca-event | Pengumuman Hasil → Peserta dapat mendownload Sertifikat/Piagam |
| FC-09 | Offering Merchandise | Tawaran Upgrade Merchandise → Tertarik? → (Ya) Menu Merchandise → Product → Orderonline.id → Checkout & Payment → Pesanan diproses → Kembali ke Dashboard; (Tidak) → Kembali ke Dashboard |

**Catatan keterbatasan flowchart:** tangkapan layar terpotong. Terdapat garis yang masuk ke kotak Dashboard dari sisi kiri layar dan label "Dashb…" di sisi kanan. Mungkin ada elemen yang tidak terlihat. Ekspor penuh papan Figma diperlukan (DEC-31).

### 1.4 Koreksi terhadap Audit Stage 1 v0.1

| Topik | Audit v0.1 | Setelah verifikasi sumber |
|---|---|---|
| Status catatan client | Banyak ditandai CONFIRMED | Menjadi PROVISIONAL (PDF menyatakan belum diputuskan) |
| CF-05 Pembayaran | Konflik Orderonline vs Dana | Flowchart: Orderonline.id **hanya untuk merchandise**; pembayaran VIP tidak melalui Orderonline. Pembayaran VIP = QRIS by Dana (PROVISIONAL); mekanisme teknis QRIS TBD |
| CF-01 Babak | Konflik 1 vs 3 babak | C1 "Satu kali kompetisi" + C4 "kuota kelulusan: tidak ada" + flowchart tanpa babak → nilai kerja **1 babak tanpa kualifikasi** (PROVISIONAL) |
| CF-09 Nilai maksimum | Brief menyebut maks. 98 | PDF tidak menyebut 98. Komposisi PDF menghasilkan **102**. Angka 98 berasal dari brief dan diduga salah hitung. Nilai kerja 102, wajib dikonfirmasi |
| Urutan pilih mapel vs bayar | GAP-07 terbuka | Flowchart: pilih mapel **sebelum** pilih jenis pendaftaran/pembayaran |
| Banding (GAP-14) | Usulan fitur sanggahan | D2: tidak ada banding → fitur banding **Won't Have** |
| Koreksi nilai | — | D1: tidak ada koreksi manual nilai per peserta |
| Bantuan teknis | — | D5: tidak ada bantuan teknis saat ujian → sistem wajib self-service (panduan, recovery otomatis) |
| Item baru | — | Batas usia (A6), voucher (B5), jadwal akhir bulan (C7), Buku Panduan Event, Tawaran Upgrade Merchandise, nomor soal tetap per tingkat kesulitan, domain aksarachampions.com |

---

## 2. Nilai Kerja (Working Values) & Status

| Kode | Parameter | Nilai Kerja | Status | Configurable | Sumber |
|---|---|---|---|---|---|
| WV-01 | Nama kompetisi | Aksara Champion | PROVISIONAL | Konten | PDF A1 |
| WV-02 | Domain | aksarachampions.com | PROVISIONAL (konfirmasi DEC-22) | — | FC-01 |
| WV-03 | Jenjang | SD/MI, SMP/MTs, SMA/SMK, Perguruan Tinggi | PROVISIONAL | Ya (master data) | PDF A3 |
| WV-04 | Mapel per jenjang | Sesuai PDF A4 (SD 6, SMP 6, SMA/SMK 10, PT 11) | PROVISIONAL | Ya (master data) | PDF A4 |
| WV-05 | Wilayah | Seluruh Indonesia | PROVISIONAL | — | PDF A5 |
| WV-06 | Batas usia | Tidak ada validasi usia; jenjang dipilih sendiri oleh peserta | PROVISIONAL | — | PDF A6 |
| WV-07 | Jenis pendaftaran | Gratis (bersyarat) & VIP (berbayar) | PROVISIONAL | — | PDF B1, FC-04 |
| WV-08 | Harga VIP | Rp30.000 | PROVISIONAL (CONFLICT dengan rancangan Rp100.000; diselesaikan ke catatan client berdasarkan prioritas sumber) | Ya (per event) | PDF B1 |
| WV-09 | Basis harga VIP | Per pendaftaran event (paket hingga 5 mapel) | TBD (DEC-02) | Ya | — |
| WV-10 | Maks. mapel | Gratis 5, VIP 5 | PROVISIONAL | Ya (per event) | PDF B2 |
| WV-11 | Verifikasi sekolah | Tidak ada | PROVISIONAL | — | PDF B3 |
| WV-12 | Metode bayar VIP | QRIS by Dana | PROVISIONAL (sebagian ditentukan); mekanisme teknis TBD (DEC-06) | Adapter provider | PDF B4 |
| WV-13 | Voucher | Direncanakan "soon" | TBD (DEC-19) | — | PDF B5 |
| WV-14 | Refund | Tidak ada | PROVISIONAL | — | PDF B6 |
| WV-15 | Babak | 1 babak per event, tanpa kuota kelulusan | PROVISIONAL | — | PDF C1, C4 |
| WV-16 | Jumlah soal | 30 per mapel | PROVISIONAL (CONFLICT dgn rancangan 50; diselesaikan ke catatan client) | Ya (per event-mapel) | PDF C2 |
| WV-17 | Durasi | 120 menit; Penalaran 90 menit | PROVISIONAL (CONFLICT dgn rancangan 90; diselesaikan ke catatan client) | Ya (per event-mapel) | PDF C3 |
| WV-18 | Komposisi & bobot | No. 1–8 Easy (2), 9–16 Medium (3), 17–24 Hard (4), 25–30 Very Hard (5) | PROVISIONAL | Ya (scoring rule per event) | PDF C5 |
| WV-19 | Nilai maksimum | 102 (hasil hitung: 16+24+32+30) | CONFLICT (brief menyebut 98) → DEC-04 | Turunan | PDF C5 |
| WV-20 | Nilai salah/kosong | 0, tanpa nilai negatif | PROVISIONAL | — | PDF D1 |
| WV-21 | Urutan ranking | Total poin tertinggi | PROVISIONAL | — | PDF C6 |
| WV-22 | Tie-breaker 1 | Durasi pengerjaan tercepat = `submitted_at − started_at` (waktu server) | PROVISIONAL; titik mulai TBD (DEC-13) | — | PDF C6 |
| WV-23 | Tie-breaker 2 | — | TBD (DEC-13) | — | — |
| WV-24 | Jadwal | Akhir bulan; tanggal & pengaturan 5 mapel TBD | PROVISIONAL / TBD (DEC-11, DEC-18) | Ya | PDF C7 |
| WV-25 | Pengumuman ranking | H+1 setelah pelaksanaan, di dashboard; fallback spreadsheet (hasil ekspor sistem) | PROVISIONAL | — | PDF C8 |
| WV-26 | Koreksi nilai manual | Tidak ada | PROVISIONAL | — | PDF D1 |
| WV-27 | Banding | Tidak ada; keputusan final | PROVISIONAL | — | PDF D2 |
| WV-28 | Sertifikat partisipasi | Semua peserta | PROVISIONAL; syarat "peserta" (wajib submit?) TBD (DEC-25) | — | PDF D3 |
| WV-29 | Sertifikat/piagam juara | Ada; jumlah juara TBD (DEC-12) | PROVISIONAL | Ya | PDF D4 |
| WV-30 | Bantuan teknis saat ujian | Tidak ada | PROVISIONAL | — | PDF D5 |
| WV-31 | Pembayaran merchandise | Melalui Orderonline.id, terpisah dari pembayaran VIP | CONFIRMED (flowchart) | — | FC-05, FC-09 |
| WV-32 | Kapasitas | 3.000 peserta ujian bersamaan, diuji hingga 4.500 VU | TBD makna angka (DEC-08); target desain | — | Brief |
| WV-33 | Zona waktu | Server menyimpan UTC; tampilan WIB dengan label zona | RECOMMENDED | — | Analis |

---

## 3. Aktor & Peran

| Kode Peran | Nama | Deskripsi | Status |
|---|---|---|---|
| GUEST | Pengunjung | Akses website publik, verifikasi sertifikat | CONFIRMED (FC-01) |
| PESERTA | Peserta | Registrasi, daftar event, bayar, ujian, hasil, sertifikat, merchandise, loyalty | CONFIRMED |
| PANITIA | Panitia | Operasional event: event, pendaftaran, review syarat Gratis, verifikasi pembayaran manual, monitoring ujian, publikasi ranking, sertifikat, pengumuman, merchandise, loyalty, laporan | PROVISIONAL |
| EXAMINER | Examiner / Pembuat Soal | Bank soal, paket soal per event-mapel; tidak dapat melihat data pembayaran | PROVISIONAL |
| SUPER_ADMIN | Super Admin | Seluruh hak termasuk user staf, pengaturan sistem, audit log, aksi kritis (anulir soal, rescore) | PROVISIONAL |
| SYSTEM | Sistem/Worker | Job terjadwal: auto-submit, expiry pembayaran, scoring, generate sertifikat, email | — |
| EXT-PAY | Provider pembayaran (QRIS Dana / aggregator) | Webhook status pembayaran | TBD (DEC-06) |
| EXT-ORDER | Orderonline.id | Checkout merchandise (redirect keluar) | CONFIRMED (FC-05); API TBD |
| EXT-SOC | Instagram & WhatsApp | Kanal pengumuman loyalty dan kontak; dioperasikan manual oleh panitia | CONFIRMED (FC-06) |
| EXT-MAIL | Email service | Verifikasi akun, reset password, notifikasi | RECOMMENDED |

Peran FINANCE terpisah: RECOMMENDED opsional (DEC-32). Default: izin verifikasi pembayaran melekat pada PANITIA dan SUPER_ADMIN.

---

## 4. Registry ID (Wajib Dipakai)

### 4.1 Skema ID

| Jenis | Format | Contoh | Didefinisikan di |
|---|---|---|---|
| Business Requirement | BR-nnn | BR-013 | Baseline §5 / BRD |
| Business Rule | BRL-<AREA>-nn (AREA: REG, PAY, CMP, SCR, RNK, CRT, MER, LOY, OPS, SEC) | BRL-SCR-01 | BRD |
| Product Feature | F-nnn | F-021 | Baseline §6 / PRD |
| Modul | M-nn | M-09 | Baseline §7 |
| Functional Requirement | FR-<nn modul>-nn | FR-09-04 | FSD |
| Flow | FLW-nn (1–25 sesuai daftar FSD bagian B) | FLW-14 | FSD |
| Halaman UI | UI-PUB-nn, UI-PAR-nn, UI-ADM-nn | UI-PAR-09 | FSD |
| NFR | NFR-<PERF/SCAL/AVL/REL/SEC/USA/MNT/CMP/ACC/DI/DR/OBS>-nn | NFR-PERF-01 | FSD bagian H |
| Security control | SEC-<AUTH/AUTHZ/DATA/APP/PAY/EXAM/OPS>-nn | SEC-EXAM-03 | Security-Specification |
| Tabel database | nama tabel (snake_case) | exam_answers | Baseline §8 |
| API endpoint | API-<GRUP>-nn | API-EXAM-03 | Baseline §9 |
| Test case | TC-<KODE MODUL>-nnn | TC-EXAM-001 | Test-Cases |
| Risiko | RSK-nn | RSK-02 | Risk-Register |
| Keputusan | DEC-nn | DEC-06 | Decision-Register |
| Asumsi | ASM-nn | ASM-03 | Decision-Register |
| Nilai kerja | WV-nn | WV-18 | Baseline §2 |

### 4.2 Kode Modul untuk Test Case

PUB (M-01), AUTH (M-02), PART (M-03), MST (M-04), COMP (M-05), REG (M-06), PAY (M-07), QST (M-08), EXAM (M-09), SCR (M-10), RNK (M-11), CERT (M-12), NTF (M-13), MERCH (M-14), LOY (M-15), ADM (M-16). Non-fungsional: PERF, SEC, REC (recovery), RESP (responsive), UAT.

---

## 5. Business Requirements (BR)

| BR ID | Nama | Deskripsi Ringkas | Status | Sumber |
|---|---|---|---|---|
| BR-001 | Publikasi informasi | Website publik berisi informasi kompetisi, jenjang, mapel, jadwal, aturan, FAQ, kontak | CONFIRMED (FC-01) / konten PROVISIONAL | FC-01, Brief |
| BR-002 | Registrasi akun | Akun peserta dengan 6 data FC-02 | CONFIRMED | FC-02 |
| BR-003 | Keamanan akses akun | Login, verifikasi email, reset password | CONFIRMED (login) / RECOMMENDED (verifikasi, reset) | FC-01, Analis |
| BR-004 | Jenjang & mapel dinamis | Master data dikelola admin, tidak di-hardcode | PROVISIONAL (isi) / CONFIRMED (dinamis) | PDF A3–A4, Brief |
| BR-005 | Manajemen event | Event kompetisi 1 babak dengan jadwal, buku panduan, mapel per jenjang | PROVISIONAL | PDF C1, C7, FC-04 |
| BR-006 | Pemilihan mapel | Peserta memilih mapel sesuai jenjang, maks. 5 (configurable) | PROVISIONAL | PDF B2, FC-04 |
| BR-007 | Pendaftaran Gratis bersyarat | Peserta melengkapi syarat Gratis; syarat dikelola admin | PROVISIONAL; isi syarat TBD | PDF B1, FC-04 |
| BR-008 | Pendaftaran VIP berbayar | Harga Rp30.000 (configurable); benefit VIP TBD | PROVISIONAL | PDF B1, FC-04 |
| BR-009 | Pembayaran VIP | QRIS by Dana; status sah hanya dari verifikasi server/admin; tanpa refund | PROVISIONAL | PDF B4, B6 |
| BR-010 | Voucher | Kode voucher direncanakan | TBD | PDF B5 |
| BR-011 | My Competition | Peserta melihat event & mapel terdaftar dan mengakses ujian | CONFIRMED | FC-04 |
| BR-012 | Bank & paket soal | 30 soal per mapel dengan nomor tetap per tingkat kesulitan | PROVISIONAL | PDF C2, C5 |
| BR-013 | Pelaksanaan ujian | Exam room, timer server, autosave, recovery, auto-submit | CONFIRMED (FC-07) / PROVISIONAL (durasi) | FC-07, PDF C3, Brief |
| BR-014 | Integritas ujian | Log aktivitas & deteksi pindah tab; sanksi TBD | PROVISIONAL / TBD | Brief |
| BR-015 | Penilaian otomatis | Bobot per tingkat kesulitan, tanpa nilai negatif, tanpa koreksi manual | PROVISIONAL | PDF C5, D1 |
| BR-016 | Ranking & tie-breaker | Poin tertinggi, lalu waktu tercepat (server) | PROVISIONAL | PDF C6 |
| BR-017 | Pengumuman hasil | H+1 di dashboard; fallback spreadsheet dari ekspor sistem | CONFIRMED (FC-08) / PROVISIONAL (waktu) | FC-08, PDF C8 |
| BR-018 | Sertifikat partisipasi | Semua peserta dapat mengunduh sertifikat | CONFIRMED (FC-08) / PROVISIONAL | FC-08, PDF D3 |
| BR-019 | Sertifikat/piagam juara | Pemenang mendapat piagam | CONFIRMED (FC-08) / PROVISIONAL | FC-08, PDF D4 |
| BR-020 | Verifikasi keaslian sertifikat | Nomor unik + QR ke halaman verifikasi publik | RECOMMENDED | Analis |
| BR-021 | Katalog merchandise | Katalog produk dan pengalihan ke Orderonline.id | CONFIRMED | FC-03, FC-05 |
| BR-022 | Tawaran upgrade merchandise | Penawaran merchandise setelah unduh sertifikat | CONFIRMED (alur) / makna "upgrade" TBD | FC-09 |
| BR-023 | Loyalty point | Leaderboard poin loyalti, live count, pengumuman IG, kontak WA, pesanan diproses | CONFIRMED (alur) / mekanisme TBD | FC-03, FC-06 |
| BR-024 | Administrasi berbasis peran | Dashboard dan hak akses terpisah: Super Admin, Panitia, Examiner | CONFIRMED (pemisahan) / PROVISIONAL (rincian) | Brief |
| BR-025 | Pengumuman & notifikasi | Pengumuman di website/dashboard; notifikasi email & in-app | RECOMMENDED (kanal) | Analis |
| BR-026 | Laporan & ekspor | Ekspor peserta, pendaftaran, pembayaran, hasil, ranking | CONFIRMED (spreadsheet fallback) | PDF C8 |
| BR-027 | Audit trail | Perubahan penting tercatat dan dapat ditelusuri | CONFIRMED | Brief |
| BR-028 | Kapasitas | 3.000 peserta ujian bersamaan, dibuktikan dengan load test | TBD (makna) / target desain | Brief |
| BR-029 | Multi-perangkat | Desktop, laptop, tablet, smartphone | CONFIRMED | Brief |
| BR-030 | Perlindungan data pribadi | Kebijakan privasi, persetujuan, perlindungan data anak (UU 27/2022) | RECOMMENDED | Analis |
| BR-031 | Ujian self-service | Tanpa bantuan teknis live; panduan, cek perangkat, dan recovery otomatis | PROVISIONAL | PDF D5 |
| BR-032 | Finalitas keputusan | Tidak ada banding; hasil yang dipublikasikan final | PROVISIONAL | PDF D2 |

---

## 6. Product Features (F) & Prioritas MoSCoW

| F ID | Fitur | BR | Modul | Prioritas | Status |
|---|---|---|---|---|---|
| F-001 | Landing page & informasi kompetisi | BR-001 | M-01 | Must | CONFIRMED |
| F-002 | Informasi jenjang & mapel publik | BR-001, BR-004 | M-01 | Must | PROVISIONAL |
| F-003 | Jadwal, aturan, FAQ, kontak | BR-001, BR-031 | M-01 | Must | PROVISIONAL |
| F-004 | Registrasi akun | BR-002 | M-02 | Must | CONFIRMED |
| F-005 | Verifikasi email | BR-003 | M-02 | Must | RECOMMENDED |
| F-006 | Login, logout, manajemen sesi | BR-003 | M-02 | Must | CONFIRMED |
| F-007 | Lupa & reset password | BR-003 | M-02 | Must | RECOMMENDED |
| F-008 | MFA untuk akun staf | BR-024, BR-027 | M-02 | Should | RECOMMENDED |
| F-009 | Profil peserta (termasuk jenjang/kelas) | BR-002, BR-006 | M-03 | Must | PROVISIONAL (field jenjang: DEC-16) |
| F-010 | Dashboard peserta (3 cabang FC-03) | BR-011, BR-021, BR-023 | M-03 | Must | CONFIRMED |
| F-011 | Pilih event & baca buku panduan | BR-005 | M-05 | Must | CONFIRMED |
| F-012 | Pilih mata pelajaran | BR-006 | M-06 | Must | CONFIRMED |
| F-013 | Pilih jenis pendaftaran | BR-007, BR-008 | M-06 | Must | CONFIRMED |
| F-014 | Lengkapi syarat Gratis + review panitia | BR-007 | M-06 | Must | PROVISIONAL (syarat TBD) |
| F-015 | Pembayaran VIP via QRIS | BR-009 | M-07 | Must | PROVISIONAL |
| F-016 | Status, invoice, riwayat pembayaran | BR-009 | M-07 | Should | RECOMMENDED |
| F-017 | Verifikasi pembayaran manual (fallback) | BR-009 | M-07 | Must | RECOMMENDED |
| F-018 | Kode voucher | BR-010 | M-07 | Could | TBD |
| F-019 | My Competition | BR-011 | M-09 | Must | CONFIRMED |
| F-020 | Persiapan ujian (aturan, cek perangkat) | BR-013, BR-031 | M-09 | Must | RECOMMENDED |
| F-021 | Exam room | BR-013 | M-09 | Must | CONFIRMED |
| F-022 | Autosave & recovery sesi | BR-013, BR-031 | M-09 | Must | CONFIRMED |
| F-023 | Submit manual & auto-submit | BR-013 | M-09 | Must | CONFIRMED |
| F-024 | Log aktivitas & deteksi pindah tab | BR-014 | M-09 | Must | PROVISIONAL (sanksi TBD) |
| F-025 | Master jenjang & mapel | BR-004 | M-04 | Must | CONFIRMED |
| F-026 | Manajemen event | BR-005 | M-05 | Must | PROVISIONAL |
| F-027 | Bank soal & impor soal | BR-012 | M-08 | Must | PROVISIONAL (format DEC-14) |
| F-028 | Paket soal 30 nomor + validasi komposisi | BR-012, BR-015 | M-08 | Must | PROVISIONAL |
| F-029 | Penilaian otomatis | BR-015 | M-10 | Must | PROVISIONAL |
| F-030 | Ranking & tie-breaker | BR-016 | M-11 | Must | PROVISIONAL |
| F-031 | Publikasi hasil & leaderboard nilai | BR-017 | M-11 | Must | CONFIRMED |
| F-032 | Ekspor hasil/spreadsheet | BR-017, BR-026 | M-11 | Must | CONFIRMED |
| F-033 | Halaman hasil peserta | BR-017 | M-10 | Must | PROVISIONAL (visibilitas DEC-26) |
| F-034 | Template sertifikat | BR-018, BR-019 | M-12 | Must | CONFIRMED |
| F-035 | Generate & unduh sertifikat/piagam | BR-018, BR-019 | M-12 | Must | CONFIRMED |
| F-036 | Verifikasi sertifikat publik (QR) | BR-020 | M-12 | Should | RECOMMENDED |
| F-037 | Katalog merchandise & pengalihan ke Orderonline.id | BR-021 | M-14 | Should | CONFIRMED |
| F-038 | Tawaran upgrade merchandise pasca-sertifikat | BR-022 | M-14 | Should | CONFIRMED (alur) / TBD (isi) |
| F-039 | Leaderboard & ledger loyalty point | BR-023 | M-15 | Should | CONFIRMED (alur) / TBD (mekanisme, DEC-15) |
| F-040 | Manajemen pengumuman | BR-025 | M-13 | Must | RECOMMENDED |
| F-041 | Notifikasi email & in-app | BR-025 | M-13 | Must | RECOMMENDED |
| F-042 | Notifikasi WhatsApp otomatis | BR-025 | M-13 | Won't (for now) | TBD (DEC-17) |
| F-043 | Manajemen peserta & pendaftaran | BR-024 | M-16 | Must | CONFIRMED |
| F-044 | Manajemen user staf & RBAC | BR-024 | M-16 | Must | CONFIRMED |
| F-045 | Monitoring ujian live & perpanjangan waktu | BR-013, BR-031 | M-09 | Should | RECOMMENDED |
| F-046 | Laporan & ekspor | BR-026 | M-16 | Must | CONFIRMED |
| F-047 | Audit log | BR-027 | M-16 | Must | CONFIRMED |
| F-048 | Pengaturan sistem | BR-024 | M-16 | Must | CONFIRMED |
| F-049 | Persetujuan data & kebijakan privasi | BR-030 | M-02 | Should | RECOMMENDED (DEC-27) |
| F-050 | Banding/sanggahan nilai | BR-032 | — | Won't | Ditolak oleh PDF D2 |
| F-051 | Anulir soal bermasalah & rescore (Super Admin) | BR-015, BR-027 | M-10 | Should | RECOMMENDED (DEC-23) |

---

## 7. Modul Sistem

| M ID | Modul | Fitur |
|---|---|---|
| M-01 | Public Website | F-001–F-003 |
| M-02 | Authentication & Account | F-004–F-008, F-049 |
| M-03 | Participant Profile & Dashboard | F-009, F-010 |
| M-04 | Master Data (Jenjang & Mapel) | F-025 |
| M-05 | Competition (Event) Management | F-011, F-026 |
| M-06 | Registration (Gratis/VIP) | F-012–F-014 |
| M-07 | Payment | F-015–F-018 |
| M-08 | Question Bank & Exam Package | F-027, F-028 |
| M-09 | Examination Engine | F-019–F-024, F-045 |
| M-10 | Scoring | F-029, F-033, F-051 |
| M-11 | Ranking & Result Publication | F-030–F-032 |
| M-12 | Certificate | F-034–F-036 |
| M-13 | Announcement & Notification | F-040–F-042 |
| M-14 | Merchandise | F-037, F-038 |
| M-15 | Loyalty Point | F-039 |
| M-16 | Administration (User, RBAC, Report, Audit, Settings) | F-043, F-044, F-046–F-048 |

Arsitektur baseline (RECOMMENDED): **modular monolith** — satu aplikasi Next.js (TypeScript) untuk UI dan REST API `/api/v1`, satu proses worker Node.js untuk job latar belakang, PostgreSQL, Redis, object storage, CDN/WAF. Satu codebase, modul dipisah per folder domain.

---

## 8. Database — Tabel Terpilih (PostgreSQL)

### 8.1 Tabel yang Dibuat (32)

| No | Tabel | Modul | Fungsi |
|---|---|---|---|
| 1 | users | M-02 | Akun semua pengguna; kolom `role` (enum: PESERTA, PANITIA, EXAMINER, SUPER_ADMIN), status, email unik, password hash, mfa |
| 2 | participant_profiles | M-03 | Profil 1:1 peserta: nama, alamat, WhatsApp, nama sekolah/kampus (teks bebas), jenjang default, kelas/semester, persetujuan |
| 3 | user_sessions | M-02 | Sesi login server-side (revocable, single active session opsional) |
| 4 | auth_tokens | M-02 | Token verifikasi email, reset password, (hash) dengan tipe & kedaluwarsa |
| 5 | education_levels | M-04 | Master jenjang |
| 6 | subjects | M-04 | Master mapel **per jenjang** (FK education_level_id; satu baris per pasangan jenjang–mapel) |
| 7 | competitions | M-05 | Event: nama, slug, jadwal, status, harga VIP, batas mapel Gratis/VIP, URL buku panduan, mode pendaftaran Gratis (auto/review) |
| 8 | competition_subjects | M-05 | Mapel yang dilombakan dalam event: jendela mulai/akhir, durasi, jumlah soal, status paket soal |
| 9 | free_requirements | M-06 | Daftar syarat Gratis per event (tipe: checkbox/upload/link/teks) |
| 10 | registrations | M-06 | Pendaftaran peserta ke event: tipe FREE/VIP, status, snapshot jenjang & sekolah. Unik (user_id, competition_id) |
| 11 | registration_subjects | M-06 | Mapel yang dipilih per pendaftaran |
| 12 | registration_requirement_submissions | M-06 | Bukti pemenuhan syarat Gratis + status review |
| 13 | payments | M-07 | Transaksi VIP: referensi unik, nomor invoice, nominal, provider, status (PENDING, PROCESSING, PAID, FAILED, EXPIRED, CANCELLED), expires_at, metode verifikasi (WEBHOOK/INQUIRY/MANUAL) |
| 14 | payment_webhooks | M-07 | Log mentah webhook + hasil verifikasi signature + idempotency key |
| 15 | questions | M-08 | Soal per mapel-jenjang: konten, tingkat kesulitan, status, versi, pembahasan (opsional) |
| 16 | question_options | M-08 | Opsi jawaban; `is_correct` tidak pernah dikirim ke peserta |
| 17 | competition_subject_questions | M-08 | Paket soal: pemetaan nomor 1–30 → soal untuk satu event-mapel; status lock |
| 18 | scoring_rules | M-10 | Aturan per event: tingkat kesulitan, rentang nomor, jumlah soal, poin |
| 19 | exam_sessions | M-09 | Sesi ujian per (registration_subject): started_at, deadline_at, submitted_at, submit_type (MANUAL/AUTO/ADMIN), status, versi |
| 20 | exam_answers | M-09 | Jawaban per (session, nomor soal): opsi terpilih, waktu server, client_seq (idempotensi). Unik (exam_session_id, question_number) |
| 21 | exam_events | M-09 | Log aktivitas: visibility change, blur, reconnect, fullscreen exit; insert batch |
| 22 | exam_results | M-10 | Hasil per sesi: total poin, jumlah benar per tingkat, durasi_ms, versi scoring |
| 23 | ranking_runs | M-11 | Snapshot perhitungan ranking per event-mapel: versi, status (DRAFT/PUBLISHED/SUPERSEDED), parameter |
| 24 | ranking_results | M-11 | Baris ranking per run: peringkat, poin, durasi, kategori juara |
| 25 | certificate_templates | M-12 | Template sertifikat partisipasi & piagam juara per event |
| 26 | certificates | M-12 | Sertifikat terbit: nomor unik, kode verifikasi, tipe, file key, status |
| 27 | announcements | M-13 | Pengumuman publik/peserta per event |
| 28 | notifications | M-13 | Notifikasi in-app + log pengiriman email |
| 29 | merchandise_products | M-14 | Katalog: nama, foto, harga tampilan, deskripsi, URL checkout Orderonline, status |
| 30 | loyalty_transactions | M-15 | Ledger poin immutable: user, delta, sumber, referensi, alasan, created_by |
| 31 | audit_logs | M-16 | Jejak audit: aktor, aksi, entitas, sebelum/sesudah, IP, waktu |
| 32 | settings | M-16 | Konfigurasi global key-value |

### 8.2 Tabel yang Dievaluasi dan TIDAK Dibuat

| Tabel kandidat | Keputusan | Alasan |
|---|---|---|
| roles, permissions | Tidak dibuat | Hanya 4 peran; kolom enum `users.role` + matriks izin di kode. Dapat ditambahkan bila peran dinamis dibutuhkan |
| user_profiles | Diganti `participant_profiles` | Profil hanya relevan untuk peserta |
| schools | Tidak dibuat | Tanpa verifikasi sekolah (WV-11); teks bebas cukup |
| competition_categories | Tidak dibuat | Kategori = jenjang |
| invoices | Digabung ke `payments` | Relasi 1:1, tanpa refund |
| question_banks | Tidak dibuat | Soal dikelompokkan langsung per `subjects` (mapel-jenjang) |
| qualifications | Tidak dibuat | 1 babak, tanpa kuota kelulusan (WV-15) |
| merchandise_orders | Ditunda | Belum ada kepastian API Orderonline.id (DEC-20/RSK) |
| loyalty_points | Tidak dibuat | Saldo dihitung dari ledger `loyalty_transactions` (+ cache Redis untuk leaderboard) |
| vouchers | Ditunda | Fitur "soon" (DEC-19) |

---

## 9. API Catalogue Baseline (REST, prefix `/api/v1`)

| API ID | Method | Endpoint | Ringkas | Role |
|---|---|---|---|---|
| **Authentication** |||||
| API-AUTH-01 | POST | /auth/register | Registrasi akun peserta | GUEST |
| API-AUTH-02 | POST | /auth/verify-email | Verifikasi email dengan token | GUEST |
| API-AUTH-03 | POST | /auth/resend-verification | Kirim ulang email verifikasi | GUEST |
| API-AUTH-04 | POST | /auth/login | Login | GUEST |
| API-AUTH-05 | POST | /auth/logout | Logout & cabut sesi | Semua |
| API-AUTH-06 | POST | /auth/forgot-password | Minta tautan reset | GUEST |
| API-AUTH-07 | POST | /auth/reset-password | Reset password dengan token | GUEST |
| API-AUTH-08 | GET | /auth/me | Data sesi aktif | Semua |
| API-AUTH-09 | POST | /auth/mfa/setup | Aktivasi MFA (TOTP) | Staf |
| API-AUTH-10 | POST | /auth/mfa/verify | Verifikasi MFA saat login | Staf |
| **Participant** |||||
| API-PART-01 | GET | /me/profile | Lihat profil | PESERTA |
| API-PART-02 | PATCH | /me/profile | Ubah profil | PESERTA |
| API-PART-03 | PATCH | /me/password | Ganti password | Semua |
| API-PART-04 | GET | /me/dashboard | Ringkasan dashboard | PESERTA |
| API-PART-05 | POST | /uploads/presign | URL unggah file (bukti syarat, aset admin) | PESERTA, Staf |
| **Subject / Master Data** |||||
| API-SUBJ-01 | GET | /education-levels | Daftar jenjang aktif | Publik |
| API-SUBJ-02 | GET | /education-levels/{id}/subjects | Mapel per jenjang | Publik |
| API-SUBJ-03 | POST, PATCH | /admin/education-levels[/{id}] | Kelola jenjang | SUPER_ADMIN, PANITIA |
| API-SUBJ-04 | POST | /admin/subjects | Tambah mapel | SUPER_ADMIN, PANITIA |
| API-SUBJ-05 | PATCH | /admin/subjects/{id} | Ubah/nonaktifkan mapel | SUPER_ADMIN, PANITIA |
| **Competition** |||||
| API-COMP-01 | GET | /competitions | Daftar event terbit | Publik |
| API-COMP-02 | GET | /competitions/{slug} | Detail event | Publik |
| API-COMP-03 | GET | /competitions/{id}/guidebook | Unduh buku panduan | Publik |
| API-COMP-04 | POST | /admin/competitions | Buat event | PANITIA, SUPER_ADMIN |
| API-COMP-05 | PATCH | /admin/competitions/{id} | Ubah event | PANITIA, SUPER_ADMIN |
| API-COMP-06 | POST | /admin/competitions/{id}/publish | Terbitkan/tutup event | PANITIA, SUPER_ADMIN |
| API-COMP-07 | POST | /admin/competitions/{id}/subjects | Tambah mapel ke event | PANITIA, SUPER_ADMIN |
| API-COMP-08 | PATCH | /admin/competition-subjects/{id} | Atur jadwal/durasi/jumlah soal | PANITIA, SUPER_ADMIN |
| **Registration** |||||
| API-REG-01 | POST | /registrations | Buat pendaftaran (event, jenjang, mapel, tipe) | PESERTA |
| API-REG-02 | GET | /me/registrations | Daftar pendaftaran saya | PESERTA |
| API-REG-03 | GET | /registrations/{id} | Detail pendaftaran | PESERTA (pemilik) |
| API-REG-04 | PUT | /registrations/{id}/subjects | Ubah pilihan mapel (sebelum terkunci) | PESERTA |
| API-REG-05 | POST | /registrations/{id}/free-requirements | Kirim bukti syarat Gratis | PESERTA |
| API-REG-06 | POST | /registrations/{id}/submit | Ajukan pendaftaran | PESERTA |
| API-REG-07 | GET | /admin/registrations | Daftar & filter pendaftaran | PANITIA, SUPER_ADMIN |
| API-REG-08 | POST | /admin/registrations/{id}/review | Setujui/tolak syarat Gratis | PANITIA, SUPER_ADMIN |
| API-REG-09 | PUT | /admin/competitions/{id}/free-requirements | Kelola syarat Gratis | PANITIA, SUPER_ADMIN |
| **Payment** |||||
| API-PAY-01 | POST | /registrations/{id}/payments | Buat tagihan QRIS (idempotent) | PESERTA |
| API-PAY-02 | GET | /payments/{id} | Status pembayaran | PESERTA (pemilik) |
| API-PAY-03 | POST | /payments/webhooks/{provider} | Callback provider (signature) | EXT-PAY |
| API-PAY-04 | GET | /admin/payments | Daftar transaksi | PANITIA, SUPER_ADMIN |
| API-PAY-05 | POST | /admin/payments/{id}/verify-manual | Verifikasi manual + bukti | PANITIA, SUPER_ADMIN |
| API-PAY-06 | GET | /admin/payments/reconciliation | Rekonsiliasi & ekspor | PANITIA, SUPER_ADMIN |
| API-PAY-07 | GET | /payments/{id}/invoice | Unduh invoice | PESERTA (pemilik), Staf |
| **Question** |||||
| API-QST-01 | GET | /admin/questions | Daftar soal (filter mapel, kesulitan, status) | EXAMINER, SUPER_ADMIN |
| API-QST-02 | POST | /admin/questions | Buat soal | EXAMINER, SUPER_ADMIN |
| API-QST-03 | PATCH | /admin/questions/{id} | Ubah soal (versi baru jika sudah dipakai) | EXAMINER, SUPER_ADMIN |
| API-QST-04 | POST | /admin/questions/import | Impor soal massal (async) | EXAMINER, SUPER_ADMIN |
| API-QST-05 | PUT | /admin/competition-subjects/{id}/questions | Susun paket nomor 1–30 | EXAMINER, SUPER_ADMIN |
| API-QST-06 | POST | /admin/competition-subjects/{id}/questions/validate | Validasi komposisi & bobot | EXAMINER, SUPER_ADMIN |
| API-QST-07 | POST | /admin/competition-subjects/{id}/questions/lock | Kunci paket | SUPER_ADMIN, PANITIA |
| **Examination** |||||
| API-EXAM-01 | GET | /me/competitions | My Competition | PESERTA |
| API-EXAM-02 | GET | /me/competition-subjects/{id} | Detail mapel & kesiapan ujian | PESERTA |
| API-EXAM-03 | POST | /exam-sessions | Mulai/lanjutkan sesi (idempotent) | PESERTA |
| API-EXAM-04 | GET | /exam-sessions/{id} | State sesi: sisa waktu, jawaban tersimpan (recovery) | PESERTA (pemilik) |
| API-EXAM-05 | GET | /exam-sessions/{id}/questions | Paket soal tanpa kunci | PESERTA (pemilik) |
| API-EXAM-06 | POST | /exam-sessions/{id}/submit | Kumpulkan (idempotent) | PESERTA (pemilik) |
| API-EXAM-07 | POST | /exam-sessions/{id}/events | Log aktivitas (batch) | PESERTA (pemilik) |
| API-EXAM-08 | POST | /exam-sessions/{id}/heartbeat | Sinkron waktu server & status | PESERTA (pemilik) |
| **Answer** |||||
| API-ANS-01 | PUT | /exam-sessions/{id}/answers/{questionNumber} | Simpan satu jawaban (idempotent, client_seq) | PESERTA (pemilik) |
| API-ANS-02 | POST | /exam-sessions/{id}/answers/batch | Sinkron antrean jawaban offline | PESERTA (pemilik) |
| **Scoring** |||||
| API-SCR-01 | GET | /admin/competition-subjects/{id}/results | Hasil per peserta | PANITIA, SUPER_ADMIN |
| API-SCR-02 | POST | /admin/competition-subjects/{id}/rescore | Hitung ulang (setelah anulir soal) | SUPER_ADMIN |
| API-SCR-03 | GET | /me/results | Hasil saya (setelah publikasi) | PESERTA |
| **Ranking** |||||
| API-RNK-01 | POST | /admin/competition-subjects/{id}/ranking-runs | Hitung ranking (snapshot) | PANITIA, SUPER_ADMIN |
| API-RNK-02 | GET | /admin/ranking-runs/{id} | Lihat hasil run | PANITIA, SUPER_ADMIN |
| API-RNK-03 | POST | /admin/ranking-runs/{id}/publish | Publikasi ranking | SUPER_ADMIN, PANITIA |
| API-RNK-04 | GET | /admin/ranking-runs/{id}/export | Ekspor XLSX/CSV | PANITIA, SUPER_ADMIN |
| API-RNK-05 | GET | /competitions/{id}/leaderboard | Leaderboard nilai terpublikasi | PESERTA (lingkup publik TBD) |
| **Certificate** |||||
| API-CERT-01 | GET | /me/certificates | Daftar sertifikat saya | PESERTA |
| API-CERT-02 | GET | /me/certificates/{id}/download | Unduh PDF (signed URL) | PESERTA (pemilik) |
| API-CERT-03 | GET | /certificates/verify/{code} | Verifikasi publik | Publik |
| API-CERT-04 | POST, PATCH | /admin/certificate-templates[/{id}] | Kelola template | PANITIA, SUPER_ADMIN |
| API-CERT-05 | POST | /admin/competitions/{id}/certificates/generate | Generate massal (async) | PANITIA, SUPER_ADMIN |
| API-CERT-06 | GET | /admin/certificates | Daftar & status sertifikat | PANITIA, SUPER_ADMIN |
| **Merchandise** |||||
| API-MERCH-01 | GET | /merchandise/products | Katalog | PESERTA |
| API-MERCH-02 | GET | /merchandise/products/{id} | Detail produk | PESERTA |
| API-MERCH-03 | POST | /merchandise/products/{id}/checkout-redirect | Catat klik & kembalikan URL Orderonline.id | PESERTA |
| API-MERCH-04 | POST, PATCH | /admin/merchandise/products[/{id}] | Kelola produk | PANITIA, SUPER_ADMIN |
| **Loyalty** |||||
| API-LOY-01 | GET | /loyalty/leaderboard | Leaderboard & live count | PESERTA |
| API-LOY-02 | GET | /me/loyalty/transactions | Riwayat poin saya | PESERTA |
| API-LOY-03 | POST | /admin/loyalty/adjustments | Penyesuaian poin (wajib alasan) | PANITIA, SUPER_ADMIN |
| API-LOY-04 | GET | /admin/loyalty/leaderboard/export | Ekspor untuk pengumuman IG/WA | PANITIA, SUPER_ADMIN |
| **Admin** |||||
| API-ADM-01 | GET | /admin/dashboard/stats | Statistik dashboard admin | Staf |
| API-ADM-02 | GET | /admin/participants | Daftar peserta | PANITIA, SUPER_ADMIN |
| API-ADM-03 | GET, PATCH | /admin/participants/{id} | Detail/ubah status peserta | PANITIA, SUPER_ADMIN |
| API-ADM-04 | GET, POST, PATCH | /admin/users[/{id}] | Kelola user staf & peran | SUPER_ADMIN |
| API-ADM-05 | GET | /admin/audit-logs | Audit log | SUPER_ADMIN |
| API-ADM-06 | GET, PUT | /admin/settings | Pengaturan sistem | SUPER_ADMIN |
| API-ADM-07 | POST, GET | /admin/exports[/{id}] | Job laporan & unduh | PANITIA, SUPER_ADMIN |
| API-ADM-08 | POST | /admin/exam-sessions/{id}/extend | Perpanjangan waktu (wajib alasan) | SUPER_ADMIN |
| API-ADM-09 | GET | /admin/competition-subjects/{id}/monitoring | Monitoring ujian live | PANITIA, SUPER_ADMIN |
| **Notification** |||||
| API-NTF-01 | GET | /me/notifications | Notifikasi saya | PESERTA |
| API-NTF-02 | PATCH | /me/notifications/{id}/read | Tandai dibaca | PESERTA |
| API-NTF-03 | GET | /announcements | Pengumuman terbit | Publik/PESERTA |
| API-NTF-04 | POST, PATCH | /admin/announcements[/{id}] | Kelola pengumuman | PANITIA, SUPER_ADMIN |
| API-NTF-05 | POST | /admin/notifications/broadcast | Kirim notifikasi email/in-app massal | PANITIA, SUPER_ADMIN |

---

## 10. Prinsip Desain Kunci (RECOMMENDED, mengikat untuk konsistensi dokumen)

1. **Timer & timestamp server.** `started_at` dan `deadline_at` ditetapkan server saat API-EXAM-03. `deadline_at = min(started_at + durasi, competition_subjects.window_end_at)`. Klien hanya menampilkan hitung mundur yang disinkronkan via API-EXAM-08.
2. **Paket soal dikirim sekali** saat sesi dimulai (API-EXAM-05), disajikan dari cache Redis per event-mapel dan tanpa `is_correct`. Gambar soal melalui CDN dengan URL bertanda tangan.
3. **Autosave idempoten**: tiap perubahan jawaban → API-ANS-01 dengan `client_seq` naik monoton; server menolak seq lebih kecil. Klien menyimpan antrean lokal (IndexedDB/localStorage) dan menyinkronkan via API-ANS-02 saat koneksi pulih.
4. **Jawaban setelah deadline ditolak** (toleransi grace period jaringan configurable, mis. 30 detik, TBD). Auto-submit dilakukan worker untuk sesi yang melewati deadline.
5. **Scoring asinkron** setelah submit (queue), deterministik, dapat diulang (rescore) dengan versi.
6. **Ranking sebagai snapshot berversi** (ranking_runs); publikasi manual oleh panitia pada H+1; ekspor XLSX dari snapshot yang sama dipakai sebagai fallback spreadsheet.
7. **Pembayaran**: status PAID hanya dari (a) webhook bertanda tangan yang diverifikasi + inquiry ke provider, atau (b) verifikasi manual staf yang tercatat di audit log. Redirect/screenshot tidak pernah mengubah status. Adapter provider memungkinkan QRIS dinamis (webhook) atau QRIS statis (manual).
8. **Deteksi tab hanya sebagai bukti**, bukan pencegah. Default: catat + tampilkan peringatan; sanksi mengikuti DEC-07.
9. **Pemisahan domain**: ranking nilai ≠ leaderboard loyalty; pembayaran VIP ≠ pembelian merchandise (Orderonline.id).
10. **Mode jadwal ujian** didukung dua-duanya via konfigurasi `competition_subjects`: serentak (window sempit) atau jendela fleksibel, menunggu DEC-11.

---

## 11. Open Decision Register (Ringkas)

| DEC | Keputusan | Nilai Kerja | Status |
|---|---|---|---|
| DEC-01 | Struktur babak | 1 babak, tanpa kualifikasi | PROVISIONAL |
| DEC-02 | Harga & basis harga VIP | Rp30.000 per pendaftaran | PROVISIONAL / TBD (basis) |
| DEC-03 | Jumlah soal | 30 | PROVISIONAL |
| DEC-04 | Komposisi & nilai maksimum | 8/8/8/6 → 102 | CONFLICT (brief 98) |
| DEC-05 | Durasi | 120 / Penalaran 90 | PROVISIONAL |
| DEC-06 | Mekanisme QRIS by Dana | — (statis manual vs dinamis + webhook) | TBD |
| DEC-07 | Sanksi pelanggaran ujian | Catat + peringatan | TBD |
| DEC-08 | Makna angka 3.000 | Target concurrent | TBD |
| DEC-09 | Syarat Gratis | Mekanisme generik | TBD |
| DEC-10 | Benefit VIP | — | TBD |
| DEC-11 | Jadwal & mode waktu, pengaturan 5 mapel | Akhir bulan | TBD |
| DEC-12 | Lingkup ranking & jumlah juara | Per event-mapel (desain) | TBD |
| DEC-13 | Titik mulai tie-breaker & tie-breaker lanjutan | started_at sesi peserta | TBD |
| DEC-14 | Tipe & format soal | Pilihan ganda 1 jawaban | TBD |
| DEC-15 | Mekanisme loyalty point | — | TBD |
| DEC-16 | Field jenjang & kelas di registrasi/profil | Ditambahkan | RECOMMENDED |
| DEC-17 | Kanal notifikasi otomatis | Email + in-app | TBD |
| DEC-18 | Tanggal event & anggaran | Akhir bulan | TBD |
| DEC-19 | Voucher | Ditunda | TBD |
| DEC-20 | Makna "Tawaran Upgrade Merchandise" & API Orderonline | Link keluar | TBD |
| DEC-21 | Makna "Pesanan Diproses" pada alur loyalty (hadiah?) | — | TBD |
| DEC-22 | Domain aksarachampions.com vs nama Aksara Champion | aksarachampions.com | TBD |
| DEC-23 | Anulir soal bermasalah + rescore | Hanya Super Admin, ber-audit | RECOMMENDED |
| DEC-24 | Single active session ujian | Aktif | TBD |
| DEC-25 | Sertifikat per mapel/per event & syarat partisipasi | Per mapel, wajib submit | TBD |
| DEC-26 | Visibilitas hasil (skor/kunci/pembahasan) | Skor + rincian per tingkat | TBD |
| DEC-27 | Persetujuan wali & kebijakan privasi | Ditambahkan | RECOMMENDED |
| DEC-28 | Validasi usia | Tidak ada | PROVISIONAL |
| DEC-29 | Upgrade Gratis → VIP | Tidak didukung | TBD |
| DEC-30 | Kapan pilihan mapel terkunci | Saat pendaftaran disetujui/PAID | TBD |
| DEC-31 | Ekspor penuh flowchart Figma | — | TBD |
| DEC-32 | Peran FINANCE terpisah | Tidak (izin di PANITIA) | RECOMMENDED |
| DEC-33 | Grace period jaringan setelah deadline | 30 detik | TBD |
| DEC-34 | Perpanjangan waktu individual saat gangguan (tanpa bantuan teknis live) | Hanya Super Admin untuk gangguan sistemik | TBD |
| DEC-35 | Penanggung biaya MDR QRIS | Ditanggung penyelenggara (merchant); menurut ketentuan BI, MDR QRIS tidak boleh dibebankan ke pembayar. Wajib dikonfirmasi ulang ke provider terpilih | PROVISIONAL |
| DEC-36 | Masa berlaku tagihan QRIS (PENDING → EXPIRED) | 60 menit | TBD |
| DEC-37 | Perlakuan soal yang dianulir (dianggap benar untuk semua / dikeluarkan dari perhitungan) | — | TBD |
| DEC-38 | Jumlah sesi login peserta bersamaan (di luar sesi ujian) | Beberapa sesi login diizinkan; sesi ujian mengikuti DEC-24 | TBD |
| DEC-39 | Persetujuan dua orang (four-eyes) untuk rescore dan publikasi ranking | Disarankan | RECOMMENDED |
| DEC-40 | Kebijakan retensi data (log ujian, webhook, data pembayaran, akun tidak aktif) | Angka usulan di Database-Specification | TBD (perlu tinjauan legal) |
| DEC-41 | Persetujuan identitas visual (brand guideline usulan vs branding resmi client, PDF A2) | Usulan di 08-BRAND/Brand-Guideline.md | TBD |

---

## 12. Daftar Status Resmi & Aturan Tambahan (Hasil Konsolidasi Stage 2)

Ditetapkan pada konsolidasi antardokumen 9 Desember 2026 (RECOMMENDED). Kode status ditulis dalam Bahasa Inggris (dipakai di database dan API); label tampilan di UI boleh Bahasa Indonesia sesuai tabel pemetaan.

### 12.1 Enum Status

| Tabel.kolom | Nilai resmi | Label UI (Bahasa Indonesia) |
|---|---|---|
| users.status | PENDING_VERIFICATION, ACTIVE, SUSPENDED, DEACTIVATED | Menunggu Verifikasi, Aktif, Ditangguhkan, Nonaktif |
| competitions.status | DRAFT, PUBLISHED, REGISTRATION_CLOSED, ONGOING, COMPLETED, ARCHIVED | Draf, Terbit, Pendaftaran Ditutup, Berlangsung, Selesai, Diarsipkan |
| competition_subjects.status | SCHEDULED, ONGOING, CLOSED, SCORED, RANKED, PUBLISHED | Terjadwal, Berlangsung, Ditutup, Dinilai, Diranking, Dipublikasikan |
| registrations.status | DRAFT, AWAITING_PAYMENT, PENDING_REVIEW, ACTIVE, REJECTED, CANCELLED | Draf, Menunggu Pembayaran, Menunggu Review, Aktif, Ditolak, Dibatalkan |
| registration_requirement_submissions.status | SUBMITTED, APPROVED, REJECTED | Terkirim, Disetujui, Ditolak |
| payments.status | PENDING, PROCESSING, PAID, FAILED, EXPIRED, CANCELLED | Menunggu, Diproses, Lunas, Gagal, Kedaluwarsa, Dibatalkan |
| questions.status | DRAFT, REVIEW, APPROVED, ARCHIVED | Draf, Ditinjau, Disetujui, Diarsipkan |
| exam_sessions.status | IN_PROGRESS, SUBMITTED, SCORED, VOID (NOT_STARTED = status turunan tampilan, tanpa baris sesi) | Sedang Dikerjakan, Terkumpul, Dinilai, Dibatalkan |
| exam_sessions.submit_type | MANUAL, AUTO, ADMIN | — |
| ranking_runs.status | DRAFT, PUBLISHED, SUPERSEDED | — |
| certificates.status | PENDING, ISSUED, FAILED, REVOKED | Diproses, Terbit, Gagal, Dicabut |
| announcements.status | DRAFT, PUBLISHED, ARCHIVED | — |
| merchandise_products.status | DRAFT, ACTIVE, INACTIVE | — |

**Aturan eligibility:** hanya `registrations.status = ACTIVE` yang dapat mengakses ujian, baik untuk pendaftaran Gratis yang disetujui maupun VIP yang lunas.

### 12.2 Kolom & Aturan Tambahan yang Dibakukan

| Kode | Aturan | Status |
|---|---|---|
| BL-01 | Kolom `competitions.free_registration_mode` dengan nilai AUTO_APPROVE / REVIEW (default REVIEW) sampai DEC-09 diputuskan | RECOMMENDED |
| BL-02 | Untuk auto-submit oleh worker, `submitted_at = deadline_at` (bukan waktu worker berjalan), agar tie-breaker adil. Disahkan bersama DEC-13 | RECOMMENDED |
| BL-03 | Konvensi primary key: UUID v7 untuk entitas yang diekspos API; BIGINT identity untuk tabel log bervolume tinggi | RECOMMENDED |
| BL-04 | ID aturan: `BRL-*` (business rule) dimiliki BRD; `FRL-*` (functional rule) dimiliki FSD dengan penomoran sendiri. Jika isi berbeda, BRL yang berlaku | Konvensi dokumen |
| BL-05 | Nilai kerja masa berlaku tagihan QRIS 60 menit (DEC-36) | TBD |

### 12.3 Usulan dari Dokumen Stage 2 yang Belum Masuk Baseline

Usulan berikut tercatat di lampiran masing-masing dokumen dan **belum** menjadi bagian baseline. Usulan tersebut ditinjau bersama client pada Phase 1:

| Sumber | Usulan |
|---|---|
| PRD Lampiran B | Clone event (event bulanan), penugasan examiner per mapel, riwayat sertifikat lintas event, pengingat cek nama sebelum generate sertifikat, frekuensi tampil tawaran merchandise, larangan mode pemeliharaan saat ujian |
| FSD Lampiran / bagian C-D | SOP pembayaran ganda/terlambat, definisi window ujian untuk NFR-AVL-01, kolom tambahan (`is_annulled`, `extended_minutes`, `guidebook_acknowledged_at`, dll.), endpoint tambahan (settings publik, batal tagihan, logout-all, cabut sertifikat, anulir soal) |
| API-Specification §21 | Perpanjangan waktu massal, cabut sertifikat, preview template, impor settlement, status job, ganti email |
| Database-Specification §17 | Kolom denormalisasi `exam_sessions.user_id`, `exam_sessions.competition_subject_id`, `exam_answers.question_id`; `ranking_runs.scope` kondisional DEC-12 |
