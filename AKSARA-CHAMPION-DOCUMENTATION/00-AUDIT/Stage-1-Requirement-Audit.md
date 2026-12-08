# AKSARA CHAMPION — STAGE 1: REQUIREMENT AUDIT

| Atribut | Keterangan |
|---|---|
| Proyek | Aksara Champion — Online Olympiad & Competition Management Platform |
| Dokumen | Stage 1 — Requirement Audit |
| Versi | 0.2 (Draft, setelah verifikasi sumber) |
| Tanggal | 9 Desember 2026 |
| Penyusun | Tim Analis Proyek |
| Status | Draft — menunggu keputusan client pada Decision-Register.md |
| Dokumen terkait | Requirement-Baseline.md (acuan tunggal), 07-PROJECT-PLANNING/Decision-Register.md, 07-PROJECT-PLANNING/Risk-Register.md |

### Revision History

| Versi | Tanggal | Perubahan | Oleh |
|---|---|---|---|
| 0.1 | 09-12-2026 | Draft awal audit berdasarkan ringkasan brief (sumber asli belum tersedia) | Tim Analis Proyek |
| 0.2 | 09-12-2026 | Verifikasi terhadap *Daftar Keputusan Olimpiade.pdf* dan 2 tangkapan layar flowchart: reklasifikasi status, item baru, pembaruan CF-01/CF-05/CF-09, gap, ringkasan klasifikasi, rujukan ke Decision Register | Tim Analis Proyek |

---

## 0. Status Sumber Informasi

| Kode | Sumber | Prioritas | Status Akses | Catatan |
|---|---|---|---|---|
| S1 | Keputusan eksplisit client | 1 | Belum ada keputusan yang disahkan | PDF menyatakan seluruh 25 butir belum boleh diasumsikan |
| S2 | *Daftar Keputusan Olimpiade.pdf* (8 Des 2026) | 2 | **Tersedia** | 22 butir "Belum ditentukan", 3 butir "Sebagian ditentukan" (A5, B4, C1), 0 butir "Sudah diputuskan" |
| S3 | Flowchart Website (Figma) | 3 | **Tersedia sebagian** — 2 tangkapan layar ponsel | Terpotong: ada garis masuk ke kotak Dashboard dari sisi kiri dan label "Dashb…" di sisi kanan. Ekspor penuh diminta (DEC-31) |
| S4 | Rancangan teknis sebelumnya | 4 | Tersedia sebagai ringkasan di brief | Dipakai sebagai pembanding konflik |
| S5 | Rekomendasi analis | 5 | Dokumen ini | Selalu ditandai RECOMMENDED |
| S6 | Brief proyek (instruksi tim proyek) | — | Tersedia | Instruksi teknis tim proyek (mis. mapel tidak di-hardcode, waktu server) diperlakukan sebagai requirement CONFIRMED |

### Aturan Klasifikasi (Direvisi pada v0.2)

| Status | Kriteria |
|---|---|
| CONFIRMED | Elemen flowchart client (baseline proses) atau instruksi eksplisit tim proyek dalam brief, tanpa sumber yang bertentangan |
| PROVISIONAL | Catatan client di PDF (status "Belum ditentukan"/"Sebagian ditentukan"), atau konflik yang telah diselesaikan sementara berdasarkan prioritas sumber. Dipakai sebagai nilai kerja yang configurable |
| CONFLICT | Sumber bertentangan dan belum ada nilai kerja yang dapat dipertanggungjawabkan, atau data tidak konsisten secara internal |
| TBD | Tidak ada informasi |
| RECOMMENDED | Usulan analis; berlaku setelah disetujui client |

**Perubahan utama dari v0.1:** catatan client yang sebelumnya diklasifikasikan CONFIRMED kini menjadi PROVISIONAL, karena PDF sendiri menyatakan seluruh butir belum diputuskan.

---

## A. Project Understanding

### A.1 Ringkasan

Aksara Champion adalah platform olimpiade online berbasis web (domain pada flowchart: **aksarachampions.com**) untuk peserta SD/MI, SMP/MTs, SMA/SMK, dan Perguruan Tinggi dari seluruh Indonesia. Platform mencakup siklus event: informasi publik, registrasi akun, pemilihan event, buku panduan event, pemilihan mapel, pendaftaran Gratis (bersyarat) atau VIP (berbayar via QRIS), ujian online satu babak, penilaian otomatis berbobot, ranking dengan tie-breaker waktu, pengumuman hasil H+1, sertifikat/piagam, serta merchandise (melalui Orderonline.id) dan loyalty point.

Target kapasitas perencanaan 3.000 peserta ujian bersamaan **belum terbukti** dan harus divalidasi melalui load test dan stress test.

### A.2 Alur Bisnis Berdasarkan Flowchart Client

Diagram berikut disusun dari tangkapan layar flowchart (FC-01..FC-09). Bagian yang terpotong belum tercakup.

```mermaid
flowchart TD
    subgraph DISC[Discovery dan Log in Register Area]
        A([Mulai]) --> B[Masuk Website aksarachampions.com]
        B --> C{Sudah punya akun?}
        C -- Belum --> D[Registrasi<br/>Email, Nama Lengkap, Alamat Lengkap,<br/>No WhatsApp, Asal Sekolah/Kampus, Password]
        C -- Sudah --> E[Log in]
        D --> E
    end
    E --> F[Dashboard]
    subgraph DASH[Dashboard Area]
        F --> G[Pilih Event]
        G --> H[Baca Buku Panduan Event]
        H --> I[Pilih Mata Pelajaran]
        I --> J{Pilih Jenis Pendaftaran}
        J -- Gratis --> K[Lengkapi Syarat Pendaftaran Gratis]
        J -- VIP --> L[Melakukan Pembayaran VIP]
        K --> M[Masuk My Competition]
        L --> M
        F --> N[Menu Merchandise] --> O[Product Merchandise] --> P[Alihkan ke Orderonline.id] --> Q[Checkout dan Payment] --> R[Pesanan diproses]
        F --> S[Leaderboard Poin Loyalti] --> T([Live count dari seluruh peserta]) --> U[Pengumuman di Instagram dan kontak via WhatsApp] --> V[Pesanan Diproses]
    end
    subgraph EVT[Event Berlangsung]
        M --> W([Mengerjakan soal di exam room]) --> X[Peserta Menyelesaikan Event]
    end
    X --> Y[Pengumuman Hasil] --> Z[Peserta dapat mengunduh Sertifikat/Piagam]
    subgraph OFF[Offering Merchandise]
        Z --> AA([Tawaran Upgrade Merchandise]) --> AB{Tertarik?}
        AB -- Ya --> AC[Menu Merchandise] --> AD[Product Merchandise] --> AE[Alihkan ke Orderonline.id] --> AF[Checkout dan Payment] --> AG[Pesanan diproses] --> AH[Kembali ke Dashboard]
        AB -- Tidak --> AH
    end
```

Temuan dari flowchart:
1. Pemilihan mapel dilakukan **sebelum** memilih jenis pendaftaran dan sebelum pembayaran.
2. Orderonline.id hanya muncul pada alur merchandise. Pembayaran VIP adalah langkah tersendiri.
3. Terdapat langkah **Baca Buku Panduan Event** dan konsep **Event** (peserta memilih event), yang tidak disebut di brief.
4. Terdapat alur **Tawaran Upgrade Merchandise** setelah unduh sertifikat.
5. Alur loyalty berakhir pada "Pesanan Diproses"; maknanya belum jelas (DEC-21).

### A.3 Aktor

| ID | Aktor | Sumber | Status | Keterangan |
|---|---|---|---|---|
| ACT-01 | Pengunjung (GUEST) | FC-01 | CONFIRMED | Mengakses website publik |
| ACT-02 | Peserta | FC-01..FC-09 | CONFIRMED | Pelajar/mahasiswa terdaftar |
| ACT-03 | Panitia | Brief, PDF (panitia menetapkan keputusan) | PROVISIONAL | Operasional event |
| ACT-04 | Examiner | Brief | PROVISIONAL | Bank soal dan paket soal |
| ACT-05 | Super Admin | Brief | PROVISIONAL | Konfigurasi sistem, user staf, aksi kritis |
| ACT-06 | Verifikator pembayaran | Analis | RECOMMENDED | Izin melekat pada Panitia (DEC-32) |
| ACT-07 | Orang tua/wali | Analis | RECOMMENDED | Persetujuan data peserta anak (DEC-27) |
| ACT-08 | Pemeriksa sertifikat (publik) | Analis | RECOMMENDED | Verifikasi via QR |
| EXT-01 | Provider QRIS (Dana) | PDF B4 | PROVISIONAL | Mekanisme teknis TBD (DEC-06) |
| EXT-02 | Orderonline.id | FC-05, FC-09 | CONFIRMED | Ketersediaan API belum diperiksa |
| EXT-03 | Instagram & WhatsApp | FC-06 | CONFIRMED | Diasumsikan dioperasikan manual (ASM-06) |
| EXT-04 | Email service | Analis | RECOMMENDED | Verifikasi akun, reset password, notifikasi |

---

## B. Requirement Inventory

Kode sumber: PDF butir A1–D5 · FC-01..FC-09 · S4 rancangan teknis · S5 analis · S6 brief.
Prioritas: **H** (High) · **M** (Medium) · **L** (Low).

### B.1 Umum & Branding

| Req ID | Nama | Deskripsi | Sumber | Status | Prioritas | Dampak Sistem | PIC |
|---|---|---|---|---|---|---|---|
| REQ-GEN-001 | Nama kompetisi | "Aksara Champion" | PDF A1 | PROVISIONAL | H | Konten, sertifikat | Client |
| REQ-GEN-002 | Branding tersedia | Logo/branding sudah ada; tidak dibuat baru | PDF A2 | PROVISIONAL | H | UI/UX, sertifikat | Client (serahkan aset) |
| REQ-GEN-003 | Multi-perangkat | Desktop, laptop, tablet, smartphone | S6 | CONFIRMED | H | Responsive design | — |
| REQ-GEN-004 | Wilayah | Seluruh Indonesia | PDF A5 (sebagian ditentukan) | PROVISIONAL | M | Zona waktu, jaringan | Client |
| REQ-GEN-005 | Kapasitas 3.000 | Target 3.000 peserta ujian bersamaan; makna angka belum jelas | S4 | TBD (DEC-08) | H | Infrastruktur, RAB | Client |
| REQ-GEN-006 | Domain | aksarachampions.com (berbeda ejaan dengan nama "Aksara Champion") | FC-01 | PROVISIONAL (DEC-22) | M | DNS, email pengirim, sertifikat | Client |
| REQ-GEN-007 | Batas usia | Semua usia berdasarkan jenjang; tanpa validasi usia | PDF A6 | PROVISIONAL (DEC-28) | L | Validasi registrasi | Client |

### B.2 Jenjang & Mata Pelajaran

| Req ID | Nama | Deskripsi | Sumber | Status | Prioritas | Dampak Sistem | PIC |
|---|---|---|---|---|---|---|---|
| REQ-EDU-001 | Empat jenjang | SD/MI, SMP/MTs, SMA/SMK, Perguruan Tinggi | PDF A3 | PROVISIONAL | H | Master data | Client |
| REQ-EDU-002 | Mapel SD & SMP | B. Indonesia, B. Inggris, Matematika, IPA, IPS, Pancasila | PDF A4 | PROVISIONAL | H | Master data | Client |
| REQ-EDU-003 | Mapel SMA/SMK | B. Indonesia, B. Inggris, Matematika, Fisika, Kimia, Biologi, Ekonomi, Sejarah, Geografi, Sosiologi | PDF A4 | PROVISIONAL | H | Master data | Client |
| REQ-EDU-004 | Mapel Perguruan Tinggi | Daftar SMA/SMK + Penalaran | PDF A4 | PROVISIONAL | H | Master data | Client |
| REQ-EDU-005 | Mapel dinamis | Dikelola melalui admin panel, tidak di-hardcode | S6 | CONFIRMED | H | Admin panel | — |
| REQ-EDU-006 | Soal berbeda per jenjang | Mapel bernama sama memiliki bank soal terpisah per jenjang | S5 | RECOMMENDED | H | Model data mapel per jenjang | Client |

### B.3 Registrasi Akun

| Req ID | Nama | Deskripsi | Sumber | Status | Prioritas | Dampak Sistem | PIC |
|---|---|---|---|---|---|---|---|
| REQ-REG-001 | Data registrasi | Email, nama lengkap, alamat lengkap, nomor WhatsApp, asal sekolah/kampus, password | FC-02 | CONFIRMED | H | Form, tabel profil | — |
| REQ-REG-002 | Tanpa verifikasi sekolah | Asal sekolah berupa teks bebas | PDF B3 | PROVISIONAL | M | Tidak ada master sekolah | Client |
| REQ-REG-003 | Email unik | Satu email satu akun | S5 | RECOMMENDED | H | Unique constraint | — |
| REQ-REG-004 | Verifikasi email | Aktivasi akun melalui tautan email | S5 | RECOMMENDED | H | Email service | Client |
| REQ-REG-005 | Validasi WhatsApp | Normalisasi ke format +62; OTP opsional | S5 | RECOMMENDED | M | Validasi | Client |
| REQ-REG-006 | Kebijakan password | Minimal 8 karakter, hash Argon2id/bcrypt, cek password umum | S5 | RECOMMENDED | H | Keamanan | — |
| REQ-REG-007 | Reset password | Tautan bertoken dengan masa berlaku | S5 | RECOMMENDED | H | Email service | — |
| REQ-REG-008 | Jenjang & kelas | Field jenjang dan kelas/semester (di luar FC-02) | S5 | RECOMMENDED (DEC-16) | H | Menambah field | Client |
| REQ-REG-009 | Persetujuan wali & privasi | Untuk peserta anak (UU No. 27/2022) | S5 | RECOMMENDED (DEC-27) | M | Field persetujuan | Client / Legal |
| REQ-REG-010 | Alur akun | Masuk website → cek akun → registrasi atau login → dashboard | FC-01 | CONFIRMED | H | Alur autentikasi | — |

### B.4 Event & Pendaftaran (Gratis/VIP)

| Req ID | Nama | Deskripsi | Sumber | Status | Prioritas | Dampak Sistem | PIC |
|---|---|---|---|---|---|---|---|
| REQ-PRG-001 | Dua jenis pendaftaran | Gratis dan VIP | FC-04 | CONFIRMED | H | Model registrasi | — |
| REQ-PRG-002 | Syarat Gratis | Harus memenuhi persyaratan; isi syarat belum ada | PDF B1, FC-04 | TBD (DEC-09) | H | Mekanisme bukti syarat | Client |
| REQ-PRG-003 | Harga VIP | Rp30.000 (rancangan sebelumnya Rp100.000) | PDF B1 vs S4 | PROVISIONAL (CF-02, DEC-02) | H | Payment | Client |
| REQ-PRG-004 | Harga configurable | Harga diatur admin | S6 | CONFIRMED | H | Konfigurasi per event | — |
| REQ-PRG-005 | Batas mapel | Gratis maks. 5, VIP maks. 5 | PDF B2 | PROVISIONAL | H | Validasi | Client |
| REQ-PRG-006 | Batas configurable | Diatur dari admin panel | S6 | CONFIRMED | M | Konfigurasi | — |
| REQ-PRG-007 | Benefit VIP | Pembeda VIP belum didefinisikan | — | TBD (DEC-10) | H | Hak akses | Client |
| REQ-PRG-008 | Upgrade Gratis → VIP | — | — | TBD (DEC-29) | M | Alur pembayaran | Client |
| REQ-PRG-009 | Basis harga VIP | Per pendaftaran atau per mapel | — | TBD (DEC-02) | H | Perhitungan tagihan | Client |
| REQ-PRG-010 | Kode voucher | Direncanakan "soon" | PDF B5 | TBD (DEC-19) | L | Diskon pada pembayaran | Client |
| REQ-PRG-011 | Alur event | Pilih Event → Buku Panduan → Pilih Mapel → Jenis Pendaftaran → Gratis/VIP → My Competition | FC-03, FC-04 | CONFIRMED | H | Urutan langkah pendaftaran | — |
| REQ-PRG-012 | Buku Panduan Event | Peserta membaca buku panduan sebelum memilih mapel | FC-04 | CONFIRMED | M | File panduan per event | — |

### B.5 Pembayaran

| Req ID | Nama | Deskripsi | Sumber | Status | Prioritas | Dampak Sistem | PIC |
|---|---|---|---|---|---|---|---|
| REQ-PAY-001 | Metode pembayaran VIP | QRIS by Dana | PDF B4 (sebagian ditentukan) | PROVISIONAL (CF-05) | H | Integrasi | Client |
| REQ-PAY-002 | Tanpa refund | Pembayaran tidak dikembalikan | PDF B6 | PROVISIONAL | H | Tanpa modul refund; dicantumkan di S&K | Client |
| REQ-PAY-003 | Status pembayaran | Pending, Processing, Paid, Failed, Expired, Cancelled | S6 | CONFIRMED | H | State machine | — |
| REQ-PAY-004 | Bukti sah | PAID hanya dari webhook/inquiry terverifikasi atau verifikasi manual ber-audit | S6 | CONFIRMED | H | Keamanan pembayaran | — |
| REQ-PAY-005 | Invoice & referensi | Nomor referensi dan invoice unik | S5 | RECOMMENDED | M | Kolom pada payments | Client |
| REQ-PAY-006 | Rekonsiliasi | Laporan pencocokan dengan provider | S5 | RECOMMENDED | M | Laporan admin | Client |
| REQ-PAY-007 | Masa berlaku tagihan | Tagihan pending kedaluwarsa | S5 | RECOMMENDED | M | Job terjadwal | Client |
| REQ-PAY-008 | Biaya MDR | Ditanggung penyelenggara atau peserta | — | TBD | M | Harga akhir, RAB | Client |
| REQ-PAY-009 | Mekanisme QRIS | QRIS statis (manual) atau dinamis (webhook) | — | TBD (DEC-06) | H | Otomatisasi status | Client |

### B.6 Kompetisi & Ujian

| Req ID | Nama | Deskripsi | Sumber | Status | Prioritas | Dampak Sistem | PIC |
|---|---|---|---|---|---|---|---|
| REQ-CMP-001 | Struktur babak | Satu kali kompetisi (1 babak) | PDF C1 vs S4 | PROVISIONAL (CF-01, DEC-01) | H | Model event | Client |
| REQ-CMP-002 | Jumlah soal | 30 soal per mapel | PDF C2 vs S4 | PROVISIONAL (CF-03, DEC-03) | H | Paket soal | Client |
| REQ-CMP-003 | Durasi | 120 menit; Penalaran 90 menit | PDF C3 vs S4 | PROVISIONAL (CF-04, DEC-05) | H | Timer | Client |
| REQ-CMP-004 | Bobot | Easy 2, Medium 3, Hard 4, Very Hard 5 | PDF C5 | PROVISIONAL | H | Scoring rule | Client |
| REQ-CMP-005 | Komposisi & nilai maksimum | 8/8/8/6 soal → 102 poin; brief menyebut 98 | PDF C5 vs brief | CONFLICT (CF-09, DEC-04) | H | Nilai maksimum | Client |
| REQ-CMP-006 | Tanpa nilai negatif | Salah/kosong = 0 | PDF D1 | PROVISIONAL | H | Scoring | Client |
| REQ-CMP-007 | Tipe soal | Diasumsikan pilihan ganda 1 jawaban | — | TBD (DEC-14) | H | Struktur soal | Client |
| REQ-CMP-008 | Pengaturan jadwal 5 mapel | Peserta dapat menempuh hingga ±600 menit | — | TBD (DEC-11) | H | Jadwal, beban puncak | Client |
| REQ-CMP-009 | Mode waktu | Serentak atau jendela fleksibel | — | TBD (DEC-11) | H | Tie-breaker, kapasitas | Client |
| REQ-CMP-010 | Acak opsi jawaban | Urutan opsi diacak per peserta; urutan nomor soal tetap (lihat CMP-014) | S5 | RECOMMENDED | M | Mitigasi kecurangan | Client |
| REQ-CMP-011 | Validasi paket soal | Paket yang tidak sesuai komposisi ditolak | S6 | CONFIRMED | H | Validasi admin | — |
| REQ-CMP-012 | Tanpa kuota kelulusan | Tidak ada babak lanjutan | PDF C4 | PROVISIONAL | M | Tidak ada tabel kualifikasi | Client |
| REQ-CMP-013 | Jadwal akhir bulan | Ujian dilaksanakan di akhir bulan | PDF C7 | PROVISIONAL (DEC-18) | H | Roadmap | Client |
| REQ-CMP-014 | Nomor soal tetap per tingkat | No. 1–8 Easy, 9–16 Medium, 17–24 Hard, 25–30 Very Hard | PDF C5 | PROVISIONAL | H | Urutan soal tidak diacak lintas tingkat | Client |
| REQ-CMP-015 | Exam room | Mengerjakan soal di exam room hingga menyelesaikan event | FC-07 | CONFIRMED | H | Exam engine | — |

### B.7 Keamanan & Operasional Ujian

| Req ID | Nama | Deskripsi | Sumber | Status | Prioritas | Dampak Sistem | PIC |
|---|---|---|---|---|---|---|---|
| REQ-SEC-001 | Advanced security | Keamanan ujian tingkat lanjut | S4 | PROVISIONAL | H | Exam engine | Client |
| REQ-SEC-002 | Deteksi pindah tab | Mencatat visibility/blur/fullscreen exit | S4 | PROVISIONAL | H | Tabel exam_events | Client |
| REQ-SEC-003 | Sanksi pelanggaran | — | — | TBD (CF-06, DEC-07) | H | Aturan, UI | Client |
| REQ-SEC-004 | Timer server-side | Waktu mulai/selesai oleh server | S6 | CONFIRMED | H | Exam engine | — |
| REQ-SEC-005 | Autosave & recovery | Jawaban tersimpan berkala; sesi dapat dilanjutkan | S6 | CONFIRMED | H | Exam engine | — |
| REQ-SEC-006 | Single active session | Satu sesi ujian aktif per peserta | S6 (opsi) | TBD (DEC-24) | M | Session locking | Client |
| REQ-SEC-007 | Perlindungan kunci | Kunci tidak dikirim ke browser | S6 | CONFIRMED | H | API ujian | — |
| REQ-SEC-008 | Auto-submit | Otomatis dikumpulkan saat waktu habis | S6 | CONFIRMED | H | Worker | — |
| REQ-SEC-009 | Ujian self-service | Tidak ada bantuan teknis saat ujian; sistem harus memandu dan memulihkan sesi secara mandiri | PDF D5 | PROVISIONAL | H | Halaman persiapan, recovery, FAQ | Client |

### B.8 Penilaian, Ranking & Hasil

| Req ID | Nama | Deskripsi | Sumber | Status | Prioritas | Dampak Sistem | PIC |
|---|---|---|---|---|---|---|---|
| REQ-RNK-001 | Pengumuman H+1 | 1 hari setelah pelaksanaan | PDF C8 | PROVISIONAL | H | Workflow publikasi | Client |
| REQ-RNK-002 | Ranking di dashboard | Dilihat melalui dashboard | PDF C8 | PROVISIONAL | H | Halaman leaderboard | Client |
| REQ-RNK-003 | Fallback spreadsheet | Spreadsheet jika web belum selesai | PDF C8 | PROVISIONAL | M | Ekspor | Client |
| REQ-RNK-004 | Urutan ranking | Poin tertinggi | PDF C6 | PROVISIONAL | H | Algoritma | Client |
| REQ-RNK-005 | Tie-breaker waktu | Waktu penyelesaian tercepat sejak mapel dimulai | PDF C6 | PROVISIONAL (titik mulai: DEC-13) | H | Timestamp server | Client |
| REQ-RNK-006 | Waktu server | Timestamp dari server | S6 | CONFIRMED | H | Exam engine | — |
| REQ-RNK-007 | Lingkup ranking | Per mapel-jenjang / agregat | — | TBD (DEC-12) | H | Struktur hasil | Client |
| REQ-RNK-008 | Jumlah juara | — | — | TBD (DEC-12) | H | Piagam juara | Client |
| REQ-RNK-009 | Tie-breaker lanjutan | Jika poin dan waktu identik | — | TBD (DEC-13) | M | Algoritma | Client |
| REQ-RNK-010 | Ranking dapat diaudit & diekspor | Snapshot berversi, ekspor | S6 | CONFIRMED | H | Tabel ranking | — |
| REQ-RNK-011 | Visibilitas hasil | Skor/kunci/pembahasan | — | TBD (DEC-26) | M | Halaman hasil | Client |
| REQ-RNK-012 | Pengumuman Hasil | Tahap pengumuman hasil setelah event | FC-08 | CONFIRMED | H | Publikasi hasil | — |
| REQ-RNK-013 | Tanpa koreksi nilai manual | Nilai murni dari kunci jawaban | PDF D1 | PROVISIONAL | H | Tidak ada edit nilai per peserta | Client |
| REQ-RNK-014 | Tanpa banding | Keputusan final tidak dapat diganggu gugat | PDF D2 | PROVISIONAL | M | Fitur banding Won't Have | Client |
| REQ-RNK-015 | Anulir soal & rescore | Soal bermasalah dianulir oleh Super Admin sebelum publikasi, ber-audit | S5 | RECOMMENDED (DEC-23) | M | Rescore berversi | Client |

### B.9 Sertifikat

| Req ID | Nama | Deskripsi | Sumber | Status | Prioritas | Dampak Sistem | PIC |
|---|---|---|---|---|---|---|---|
| REQ-CRT-001 | Sertifikat semua peserta | Ya | PDF D3 | PROVISIONAL | H | Generator PDF | Client |
| REQ-CRT-002 | Piagam juara | Ya | PDF D4 | PROVISIONAL | H | Template juara | Client |
| REQ-CRT-003 | Unduh di website | Peserta dapat mengunduh sertifikat/piagam | FC-08 | CONFIRMED | H | Storage | — |
| REQ-CRT-004 | Nomor unik & QR verifikasi | Halaman verifikasi publik | S5 | RECOMMENDED | M | Halaman publik | Client |
| REQ-CRT-005 | Per mapel / per event | — | — | TBD (DEC-25) | M | Jumlah dokumen | Client |
| REQ-CRT-006 | Syarat partisipasi | Wajib submit atau cukup terdaftar | — | TBD (DEC-25) | M | Aturan penerbitan | Client |
| REQ-CRT-007 | Perbedaan Gratis/VIP | — | — | TBD (DEC-10) | M | Template | Client |

### B.10 Merchandise

| Req ID | Nama | Deskripsi | Sumber | Status | Prioritas | Dampak Sistem | PIC |
|---|---|---|---|---|---|---|---|
| REQ-MER-001 | Alur merchandise | Menu → Product → Orderonline.id → Checkout & Payment → Pesanan diproses | FC-05 | CONFIRMED | M | Katalog + tautan keluar | — |
| REQ-MER-002 | Katalog produk | Nama, foto, harga, deskripsi, tautan checkout | S6 | CONFIRMED | M | Tabel produk | — |
| REQ-MER-003 | Pembayaran terpisah | Merchandise via Orderonline.id, terpisah dari VIP | FC-05, FC-09 | CONFIRMED | M | Tidak melalui modul payment | — |
| REQ-MER-004 | Status & riwayat pesanan | Bergantung API Orderonline.id | S6 | TBD (DEC-20) | L | Integrasi | Tim Teknis |
| REQ-MER-005 | Tawaran upgrade pasca-sertifikat | Tawaran → Tertarik? → alur merchandise / kembali ke dashboard | FC-09 | CONFIRMED | M | Halaman penawaran | — |
| REQ-MER-006 | Makna "upgrade" | Produk biasa / bundling / sertifikat fisik | — | TBD (DEC-20) | M | Isi penawaran | Client |

### B.11 Loyalty Point

| Req ID | Nama | Deskripsi | Sumber | Status | Prioritas | Dampak Sistem | PIC |
|---|---|---|---|---|---|---|---|
| REQ-LOY-001 | Leaderboard loyalty | Terpisah dari ranking olimpiade | FC-03, FC-06 | CONFIRMED | M | Halaman & tabel terpisah | — |
| REQ-LOY-002 | Live count | "Live count dari seluruh peserta"; makna belum jelas | FC-06 | PROVISIONAL | M | Pembaruan real-time | Client |
| REQ-LOY-003 | Pengumuman IG & kontak WA | Dioperasikan panitia | FC-06 | CONFIRMED | L | Ekspor data pemenang | — |
| REQ-LOY-004 | Sumber poin | — | — | TBD (DEC-15) | H (modul) | Aturan & ledger | Client |
| REQ-LOY-005 | Ledger anti-manipulasi | Transaksi immutable; penyesuaian beralasan + audit | S5 | RECOMMENDED | M | Tabel loyalty_transactions | — |
| REQ-LOY-006 | Penukaran poin | — | — | TBD (DEC-15) | L | Integrasi | Client |
| REQ-LOY-007 | Pesanan Diproses (loyalty) | Langkah akhir alur loyalty; makna belum jelas | FC-06 | CONFIRMED (alur) — makna DEC-21 | M | Proses hadiah | Client |

### B.12 Dashboard, Administrasi & Notifikasi

| Req ID | Nama | Deskripsi | Sumber | Status | Prioritas | Dampak Sistem | PIC |
|---|---|---|---|---|---|---|---|
| REQ-DSH-001 | Dashboard peserta 3 cabang | Pilih Event, Menu Merchandise, Leaderboard Poin Loyalti | FC-03 | CONFIRMED | H | Navigasi dashboard | — |
| REQ-ADM-001 | Dashboard admin & panitia | Pengelolaan event, peserta, soal, hasil | S6 | CONFIRMED | H | Admin panel | — |
| REQ-ADM-002 | Pemisahan peran | Peserta, Panitia, Examiner, Super Admin | S6 | CONFIRMED | H | RBAC | — |
| REQ-ADM-003 | MFA staf | — | S5 | RECOMMENDED | H | Auth | — |
| REQ-ADM-004 | Audit log | Perubahan penting tercatat | S6 | CONFIRMED | H | Tabel audit | — |
| REQ-ADM-005 | Laporan & ekspor | Peserta, pembayaran, hasil, ranking | S6, PDF C8 | CONFIRMED | H | Reporting | — |
| REQ-NTF-001 | Notifikasi email | Verifikasi, reset, pembayaran, jadwal, hasil | S5 | RECOMMENDED | M | Email service | Client |
| REQ-NTF-002 | WhatsApp otomatis | WA Business API atau manual | — | TBD (DEC-17) | L | Biaya | Client |
| REQ-NTF-003 | Notifikasi in-app | Di dashboard peserta | S5 | RECOMMENDED | M | Tabel notifikasi | — |

---

## C. Requirement Classification Summary

| Status | Jumlah | Requirement ID |
|---|---:|---|
| CONFIRMED | 33 | GEN-003; EDU-005; REG-001, REG-010; PRG-001, 004, 006, 011, 012; PAY-003, 004; CMP-011, 015; SEC-004, 005, 007, 008; RNK-006, 010, 012; CRT-003; MER-001, 002, 003, 005; LOY-001, 003, 007; DSH-001; ADM-001, 002, 004, 005 |
| PROVISIONAL | 35 | GEN-001, 002, 004, 006, 007; EDU-001–004; REG-002; PRG-003, 005; PAY-001, 002; CMP-001, 002, 003, 004, 006, 012, 013, 014; SEC-001, 002, 009; RNK-001–005, 013, 014; CRT-001, 002; LOY-002 |
| CONFLICT | 1 | CMP-005 |
| TBD | 25 | GEN-005; PRG-002, 007, 008, 009, 010; PAY-008, 009; CMP-007, 008, 009; SEC-003, 006; RNK-007, 008, 009, 011; CRT-005, 006, 007; MER-004, 006; LOY-004, 006; NTF-002 |
| RECOMMENDED | 18 | EDU-006; REG-003–009; PAY-005, 006, 007; CMP-010; RNK-015; CRT-004; LOY-005; ADM-003; NTF-001, 003 |
| **Total** | **112** | |

Perbandingan dengan v0.1: total bertambah dari 80 menjadi 112 karena item baru dari PDF dan flowchart. Jumlah CONFIRMED turun karena catatan PDF direklasifikasi menjadi PROVISIONAL.

---

## D. Gap Analysis

| Gap ID | Area | Deskripsi | Dampak | Usulan Penanganan | Status | DEC |
|---|---|---|---|---|---|---|
| GAP-01 | Registrasi | FC-02 tidak memuat jenjang/kelas, padahal mapel bergantung jenjang | Pemilihan mapel tidak dapat difilter | Tambah field jenjang dan kelas/semester | Open | DEC-16 |
| GAP-02 | Pendaftaran | Isi syarat Gratis belum dijelaskan | Alur Gratis tidak dapat diuji | Mekanisme syarat generik yang dikelola admin | Open | DEC-09 |
| GAP-03 | Jadwal | Hingga 5 mapel × 120 menit; PDF C7 hanya menyebut "akhir bulan" | Bentrok jadwal, beban puncak tidak terhitung | Jadwal bertahap per mapel atau jendela fleksibel | Open | DEC-11, DEC-18 |
| GAP-04 | Pendaftaran | Benefit VIP belum didefinisikan (batas mapel sama) | Hak akses VIP tidak dapat dimodelkan | Client mendefinisikan | Open | DEC-10 |
| GAP-05 | Ranking | Titik mulai "sejak mata pelajaran dimulai" ambigu | Tie-breaker dipersoalkan | Waktu mulai sesi peserta (server) | Open | DEC-13 |
| GAP-06 | Ranking | Lingkup ranking dan jumlah juara belum ada | Ranking & piagam tidak final | Client menetapkan | Open | DEC-12 |
| GAP-07 | Alur | Urutan pilih mapel vs bayar | — | **Sebagian terjawab** oleh FC-04: mapel dipilih sebelum jenis pendaftaran/pembayaran. Sisa: kapan pilihan terkunci | Partially resolved | DEC-30 |
| GAP-08 | Pembayaran | QRIS statis tidak memiliki webhook | Verifikasi manual tidak skalabel | QRIS dinamis + webhook; fallback manual | Open | DEC-06 |
| GAP-09 | Soal | Tipe soal, jumlah opsi, format impor, gambar/rumus | Bank soal tidak final | Pilihan ganda 1 jawaban, gambar & notasi matematika, impor spreadsheet | Open | DEC-14 |
| GAP-10 | Loyalty | Sumber poin dan makna live count | Modul tidak dapat dispesifikasikan penuh | Client menjelaskan | Open | DEC-15 |
| GAP-11 | Data pribadi | Data anak tanpa kebijakan privasi | Risiko UU PDP | Kebijakan privasi & persetujuan wali | Open | DEC-27 |
| GAP-12 | Zona waktu | WIB/WITA/WIT | Salah baca jadwal | UTC di server, label zona di tampilan | Open | — |
| GAP-13 | Operasional | SOP gangguan massal saat ujian; lebih penting karena PDF D5 tidak menyediakan bantuan teknis | Sengketa hasil | SOP insiden + perpanjangan waktu sistemik ber-audit | Open | DEC-34 |
| GAP-14 | Keberatan | Mekanisme banding | — | **Ditutup**: PDF D2 menyatakan tidak ada banding → fitur banding Won't Have. Anulir soal oleh Super Admin tetap diusulkan terpisah (bukan banding) | Closed (Won't) | DEC-23 |
| GAP-15 | Event | Tanggal pasti dan frekuensi event | Roadmap & RAB | PDF C7 "akhir bulan"; tanggal spesifik TBD | Open | DEC-18 |
| GAP-16 | Akun | Satu akun lintas jenjang antar-event | Model registrasi | Jenjang dicatat per pendaftaran event | Open | — |
| GAP-17 | Merchandise | Makna "Tawaran Upgrade Merchandise" | Isi penawaran | Client menjelaskan | Open | DEC-20 |
| GAP-18 | Loyalty | Makna "Pesanan Diproses" pada alur loyalty | Proses hadiah tidak jelas | Client menjelaskan | Open | DEC-21 |
| GAP-19 | Event | Format Buku Panduan Event | Penyimpanan dan tampilan | Unggah PDF per event + ringkasan di halaman event | Open (RECOMMENDED) | — |
| GAP-20 | Sumber | Flowchart terpotong | Elemen terlewat | Ekspor penuh Figma | Open | DEC-31 |
| GAP-21 | Pembayaran | Voucher "soon" tanpa aturan | Struktur diskon | Ditunda; desain pembayaran siap untuk diskon | Open | DEC-19 |
| GAP-22 | Registrasi | Peserta SD mungkin tidak memiliki email sendiri | Gagal registrasi | Izinkan email wali (ASM-01) | Open | DEC-27 |

---

## E. Conflict Analysis

| ID | Topik | Sumber A | Sumber B | Temuan Setelah Verifikasi | Resolusi Kerja | Status |
|---|---|---|---|---|---|---|
| CF-01 | Jumlah babak | Rancangan: 3 babak | PDF C1: satu kali kompetisi (sebagian ditentukan) | PDF C4 (kuota kelulusan: tidak ada) dan flowchart tanpa babak mendukung 1 babak | 1 babak tanpa kualifikasi | Resolved-provisional (DEC-01) |
| CF-02 | Harga VIP | PDF B1: 30K | Rancangan: Rp100.000 | Catatan client lebih tinggi prioritasnya | Rp30.000 configurable | Resolved-provisional (DEC-02) |
| CF-03 | Jumlah soal | PDF C2: 30 | Rancangan: 50 | Komposisi PDF C5 = 30 soal | 30 soal | Resolved-provisional (DEC-03) |
| CF-04 | Durasi | PDF C3: 120 / Penalaran 90 | Rancangan: 90 | — | 120 / Penalaran 90 | Resolved-provisional (DEC-05) |
| CF-05 | Pembayaran | Flowchart: Orderonline.id | PDF B4: QRIS by Dana; rancangan: QRIS + VA | Orderonline.id hanya pada alur merchandise (FC-05, FC-09); pembayaran VIP (FC-04) tidak melalui Orderonline.id | VIP: QRIS by Dana; merchandise: Orderonline.id; VA tidak dipakai. Mekanisme QRIS TBD | Partially resolved (DEC-06) |
| CF-06 | Sanksi pelanggaran | Rancangan: deteksi tab | — | Tidak ada di PDF | Catat + peringatan | Open (DEC-07) |
| CF-07 | Struktur kompetisi | Rancangan: multiple rounds | PDF C1 | Sama dengan CF-01 | Lihat CF-01 | Resolved-provisional (DEC-01) |
| CF-08 | Makna 3.000 | Rancangan: concurrent | — | Tidak ada di PDF | Target desain concurrent | Open (DEC-08) |
| CF-09 | Nilai maksimum | Brief: maks. 98 | PDF C5: 8×2 + 8×3 + 8×4 + 6×5 | **Angka 98 tidak terdapat di PDF.** Komposisi PDF menghasilkan 16 + 24 + 32 + 30 = **102** | Nilai kerja 102; konfirmasi client | Open — CONFLICT (DEC-04) |

---

## F. Risk Analysis

Register lengkap (penyebab, mitigasi, kontinjensi, trigger) ada di **07-PROJECT-PLANNING/Risk-Register.md**. Ringkasan:

| Risk ID | Risiko | Skor | Level |
|---|---|---:|---|
| RSK-01 | Keputusan client tertunda | 16 | Tinggi |
| RSK-02 | Lonjakan beban saat ujian dimulai | 20 | Kritis |
| RSK-03 | Kehilangan jawaban karena jaringan peserta | 20 | Kritis |
| RSK-04 | Verifikasi pembayaran manual tidak skalabel | 12 | Tinggi |
| RSK-05 | Kecurangan tidak dapat dicegah penuh oleh browser | 15 | Tinggi |
| RSK-06 | Kebocoran soal/kunci | 10 | Sedang |
| RSK-07 | Inkonsistensi nilai maksimum/scoring | 15 | Tinggi |
| RSK-08 | Kepatuhan UU PDP data anak | 8 | Sedang |
| RSK-09 | Orderonline.id tanpa API | 6 | Sedang |
| RSK-10 | Tanpa bantuan teknis live saat ujian | 16 | Tinggi |
| RSK-11 | Sengketa hasil karena gangguan teknis (tanpa banding) | 12 | Tinggi |
| RSK-12 | Spreadsheet fallback diolah manual | 12 | Tinggi |
| RSK-13 | Puncak beban dari jadwal 5 mapel | 12 | Tinggi |
| RSK-14 | Flowchart terpotong/elemen terlewat | 9 | Sedang |
| RSK-15 | Ketergantungan provider pembayaran (Dana/QRIS) | 12 | Tinggi |
| RSK-16 | Serangan DDoS/bot saat registrasi & ujian | 15 | Tinggi |
| RSK-17 | Mekanisme loyalty dapat dimanipulasi | 9 | Sedang |
| RSK-18 | Kapasitas 3.000 belum terbukti | 20 | Kritis |
| RSK-19 | Akses perangkat/jaringan lemah di daerah | 12 | Tinggi |
| RSK-20 | Kesalahan zona waktu WIB/WITA/WIT | 12 | Tinggi |

---

## G. Open Decision Register

Register lengkap DEC-01..DEC-34 (opsi, nilai kerja, rekomendasi, dampak, phase terblokir, PIC) dipindahkan ke **07-PROJECT-PLANNING/Decision-Register.md**, beserta Conflict Register dan Assumption Register (ASM-01..ASM-16).

| Status | Jumlah |
|---|---:|
| PROVISIONAL | 5 |
| CONFLICT | 1 |
| TBD | 24 |
| RECOMMENDED | 4 |
| DECIDED | 0 |
| **Total** | **34** |

---

## H. Recommended Solution (Rekomendasi Analis — Belum Disetujui)

### H.1 Prinsip Desain

1. **Configuration over hardcode.** Harga, batas mapel, jumlah soal, durasi, komposisi bobot, dan jadwal disimpan sebagai konfigurasi per event/mapel, karena seluruh nilai tersebut masih PROVISIONAL.
2. **Reliability exam engine.** Timer server, autosave idempoten, recovery sesi, auto-submit oleh worker, timestamp server. Prioritasnya lebih tinggi karena PDF D5 menyatakan tidak ada bantuan teknis saat ujian.
3. **Nomor soal tetap per tingkat kesulitan** (PDF C5). Pengacakan hanya untuk urutan opsi jawaban, kecuali client menyetujui pengacakan di dalam blok tingkat kesulitan.
4. **Pemisahan domain.** Ranking nilai terpisah dari leaderboard loyalty; pembayaran VIP terpisah dari merchandise (Orderonline.id).
5. **Auditability tanpa banding.** Karena tidak ada banding (PDF D2) dan tidak ada koreksi manual (PDF D1), ranking disimpan sebagai snapshot berversi, dan perubahan hanya melalui anulir soal ber-audit sebelum publikasi (DEC-23).
6. **Spreadsheet dari sistem.** Fallback spreadsheet (PDF C8) wajib berasal dari ekspor snapshot ranking, bukan pengolahan manual.

### H.2 Arsitektur Baseline

| Aspek | Rekomendasi | Alasan |
|---|---|---|
| Pola | Modular monolith | Tim kecil, domain belum stabil |
| Aplikasi | Next.js + TypeScript (UI & REST API), worker Node.js terpisah | Satu bahasa; job berat dipisah dari request |
| Database | PostgreSQL + connection pooler | Integritas transaksi jawaban, pembayaran, ranking |
| Cache/antrean | Redis | Cache paket soal, rate limit, antrean job |
| Storage & CDN | Object storage + CDN | Buku panduan, gambar soal, sertifikat, foto merchandise |
| Edge security | CDN/WAF dengan DDoS protection | Lonjakan trafik dan bot |
| Pembayaran | Adapter provider QRIS + webhook bertanda tangan + verifikasi manual | Mekanisme QRIS Dana belum final |
| Validasi kapasitas | k6 bertahap 100 → 3.000 VU, headroom 4.500 VU | Kapasitas dibuktikan dengan pengujian |

### H.3 Usulan Rilis

| Rilis | Cakupan |
|---|---|
| MVP (event pertama) | Website publik, akun, event & buku panduan, pendaftaran Gratis/VIP, pembayaran QRIS, bank soal, ujian, scoring, ranking, ekspor, pengumuman hasil, sertifikat, admin inti |
| Rilis lanjutan | Status pesanan Orderonline.id (bila API ada), mekanisme loyalty lengkap, voucher, WhatsApp otomatis |

Merchandise (katalog + tautan) dan leaderboard loyalty tetap ada sesuai flowchart; hanya kelengkapan fiturnya yang bergantung pada keputusan client.

---

## I. Requirement Approval Checklist

Checklist final (36 butir, merujuk DEC-ID, dengan kolom tanda tangan) ada di **07-PROJECT-PLANNING/Decision-Register.md bagian D**. Butir prioritas tertinggi untuk ditandatangani lebih dahulu:

| No | Item | DEC |
|---|---|---|
| 1 | Ekspor penuh flowchart Figma | DEC-31 |
| 2 | Komposisi soal & nilai maksimum (98 vs 102) | DEC-04 |
| 3 | Mekanisme QRIS by Dana | DEC-06 |
| 4 | Syarat Gratis & benefit VIP | DEC-09, DEC-10 |
| 5 | Jadwal, mode waktu, dan tanggal event | DEC-11, DEC-18 |
| 6 | Lingkup ranking, jumlah juara, tie-breaker | DEC-12, DEC-13 |
| 7 | Sanksi pelanggaran ujian | DEC-07 |
| 8 | Makna angka 3.000 | DEC-08 |

---

## J. Pertanyaan Klarifikasi untuk Client (Diperbarui)

Pertanyaan v0.1 yang sudah terjawab oleh sumber: struktur babak (C1/C4, menunggu pengesahan), jumlah soal (C2), durasi (C3), metode pembayaran VIP vs merchandise (B4 + flowchart), urutan pilih mapel vs bayar (FC-04), banding (D2).

| No | Pertanyaan | DEC | Sifat |
|---|---|---|---|
| Q-01 | Mohon kirim ekspor penuh papan Figma "Flowchart Website". Tangkapan layar terpotong di sisi kiri dan kanan Dashboard. | DEC-31 | **[BLOCKER]** |
| Q-02 | Komposisi C5 (8×2 + 8×3 + 8×4 + 6×5) menghasilkan nilai maksimum 102. Apakah benar 102, atau ada angka yang perlu dikoreksi? | DEC-04 | **[BLOCKER]** |
| Q-03 | "QRIS by Dana" dijalankan seperti apa: QR statis yang dicek manual, atau QRIS dinamis yang terkonfirmasi otomatis? Apakah sudah ada akun merchant? Siapa yang menanggung biaya transaksi? | DEC-06 | **[BLOCKER]** |
| Q-04 | Apa syarat pendaftaran Gratis, bagaimana peserta membuktikannya, dan apakah perlu disetujui panitia? | DEC-09 | **[BLOCKER]** |
| Q-05 | Apa keuntungan VIP dibanding Gratis, mengingat batas mapel sama (5)? Apakah harga Rp30.000 untuk satu pendaftaran (hingga 5 mapel) atau per mapel? | DEC-10, DEC-02 | **[BLOCKER]** |
| Q-06 | "Akhir bulan" — bulan dan tanggal berapa event pertama? Apakah event diadakan setiap bulan? Bagaimana jadwal jika peserta memilih 5 mapel (satu hari, beberapa hari, atau bebas dalam rentang waktu)? | DEC-11, DEC-18 | **[BLOCKER]** |
| Q-07 | Ranking dihitung per mapel per jenjang, total per jenjang, atau keduanya? Berapa juara per kategori? | DEC-12 | **[BLOCKER]** |
| Q-08 | "Waktu sejak mata pelajaran dimulai" dihitung dari jam jadwal dibuka atau dari saat peserta menekan Mulai? Jika poin dan waktu sama persis, bagaimana penentuannya? | DEC-13 | Penting |
| Q-09 | Apa konsekuensi jika peserta terdeteksi berpindah tab berulang kali? | DEC-07 | Penting |
| Q-10 | Apakah 3.000 adalah peserta yang mengerjakan ujian bersamaan, atau perkiraan total pendaftar? | DEC-08 | Penting |
| Q-11 | Bentuk soal: pilihan ganda berapa opsi, ada gambar/rumus, format penyerahan soal? | DEC-14 | Penting |
| Q-12 | Bolehkah form registrasi ditambah jenjang dan kelas/semester, serta persetujuan orang tua/wali untuk peserta di bawah umur? | DEC-16, DEC-27 | Penting |
| Q-13 | Domain resmi aksarachampions.com (dengan "s") atau mengikuti nama "Aksara Champion"? | DEC-22 | Penting |
| Q-14 | Apa yang dimaksud "Tawaran Upgrade Merchandise" setelah sertifikat? | DEC-20 | Dapat ditunda |
| Q-15 | Loyalty point diperoleh dari apa, apa arti "live count dari seluruh peserta", dan apa yang dimaksud "Pesanan Diproses" pada alur loyalty (hadiah untuk pemenang)? | DEC-15, DEC-21 | Dapat ditunda |
| Q-16 | Sertifikat partisipasi diterbitkan per mapel atau per event? Apakah peserta yang tidak mengerjakan ujian tetap mendapat sertifikat? | DEC-25 | Dapat ditunda |
| Q-17 | Jika server mengalami gangguan saat ujian (tanpa bantuan teknis), apakah panitia boleh memberikan perpanjangan waktu atau anulir soal bermasalah? | DEC-34, DEC-23 | Penting |

---

## K. Langkah Berikutnya

1. Client menjawab pertanyaan BLOCKER (Q-01 s.d. Q-07) dan mengisi Decision-Register.md.
2. Keputusan final diteruskan ke Requirement-Baseline.md (nilai WV → DECIDED), lalu dokumen Stage 2 diperbarui.
3. Approval Checklist (Decision-Register.md bagian D) ditandatangani.
4. Stage 2 berjalan dengan nilai kerja PROVISIONAL yang configurable. Butir TBD tetap ditandai TBD di seluruh dokumen sampai diputuskan.
