# BUSINESS REQUIREMENTS DOCUMENT (BRD)
# AKSARA CHAMPION — ONLINE OLYMPIAD PLATFORM

---

## 1. Document Information

| Atribut | Keterangan |
|---|---|
| Project name | Aksara Champion — Online Olympiad & Competition Management Platform |
| Document | Business Requirements Document (BRD) |
| Document version | 1.0-draft |
| Author | Tim Analis Proyek |
| Date | 9 Desember 2026 |
| Approval status | Draft — menunggu review client |
| Acuan tunggal | [00-AUDIT/Requirement-Baseline.md](../00-AUDIT/Requirement-Baseline.md) v1.0-draft |
| Dokumen terkait | PRD ([02-PRD](../02-PRD/Product-Requirements-Document.md)), FSD ([03-FSD](../03-FSD/Functional-Specification-Document.md)), Decision Register, Risk Register, Traceability Matrix |

### 1.1 Revision History

| Versi | Tanggal | Perubahan | Oleh |
|---|---|---|---|
| 0.1 | 09-12-2026 | Stage 1 Requirement Audit (tanpa sumber asli) | Tim Analis Proyek |
| 1.0-draft | 09-12-2026 | BRD lengkap berdasarkan Requirement Baseline v1.0-draft setelah verifikasi PDF *Daftar Keputusan Olimpiade* dan Flowchart Website | Tim Analis Proyek |

### 1.2 Konvensi Status

| Status | Makna dalam dokumen ini |
|---|---|
| CONFIRMED | Berasal dari flowchart client (baseline proses) atau keputusan eksplisit, tanpa sumber yang bertentangan |
| PROVISIONAL | Catatan client pada *Daftar Keputusan Olimpiade.pdf* yang masih berstatus "Belum ditentukan"/"Sebagian ditentukan". Dipakai sebagai nilai kerja, wajib disahkan sebelum go-live |
| CONFLICT | Terdapat perbedaan antarsumber atau inkonsistensi internal |
| TBD | Belum ada informasi; dirujuk ke DEC-ID |
| RECOMMENDED | Usulan analis; tidak berlaku sebelum disetujui client |

> **Penting:** Dokumen sumber client menyatakan bahwa 25 keputusan bisnis "belum boleh diasumsikan". Karena itu, hampir seluruh parameter bisnis di BRD ini berstatus PROVISIONAL dan dirancang agar dapat dikonfigurasi tanpa perubahan kode.

---

## 2. Executive Summary

Aksara Champion adalah platform olimpiade online berbasis web untuk peserta jenjang SD/MI, SMP/MTs, SMA/SMK, dan Perguruan Tinggi dari seluruh Indonesia. Platform melayani seluruh siklus kompetisi dalam satu sistem: publikasi informasi, registrasi akun, pendaftaran event (Gratis bersyarat atau VIP berbayar), pembayaran QRIS, pemilihan mata pelajaran, ujian online, penilaian otomatis, ranking, pengumuman hasil, dan penerbitan sertifikat/piagam. Platform juga menyediakan katalog merchandise yang mengarahkan pembelian ke Orderonline.id serta leaderboard loyalty point.

Berdasarkan catatan client, setiap event berlangsung **satu babak** tanpa kuota kelulusan. Setiap mata pelajaran terdiri atas **30 soal** dengan bobot berjenjang (Easy 2, Medium 3, Hard 4, Very Hard 5 poin) dan durasi **120 menit** (Penalaran 90 menit). Ranking ditentukan oleh poin tertinggi, lalu waktu penyelesaian tercepat, dan diumumkan **satu hari setelah pelaksanaan**. Seluruh nilai ini masih PROVISIONAL.

Target teknis perencanaan adalah **3.000 peserta mengerjakan ujian secara bersamaan**. Target ini belum terbukti dan wajib divalidasi melalui load test dan stress test sebelum event pertama.

Terdapat **34 keputusan terbuka** (DEC-01 s.d. DEC-34). Keputusan dengan dampak terbesar terhadap jadwal pengembangan:
1. Mekanisme pembayaran QRIS by Dana (DEC-06).
2. Jadwal dan mode waktu ujian untuk hingga 5 mata pelajaran (DEC-11).
3. Syarat pendaftaran Gratis dan benefit VIP (DEC-09, DEC-10).
4. Nilai maksimum 102 vs 98 (DEC-04).
5. Lingkup ranking dan jumlah juara (DEC-12).

---

## 3. Business Background

### 3.1 Latar Belakang

Penyelenggara membutuhkan platform untuk mengadakan olimpiade akademik nasional secara daring yang menjangkau peserta dari seluruh Indonesia lintas jenjang pendidikan. Pelaksanaan manual (formulir terpisah, pembayaran via transfer dengan bukti tangkapan layar, soal di platform umum, rekap nilai di spreadsheet) memiliki keterbatasan:

| Masalah | Dampak Bisnis |
|---|---|
| Data pendaftaran, pembayaran, dan nilai tersebar di beberapa alat | Rekonsiliasi lambat dan rentan salah |
| Verifikasi pembayaran berbasis tangkapan layar | Risiko pemalsuan bukti bayar |
| Platform ujian umum tidak mendukung bobot per tingkat kesulitan dan tie-breaker berbasis waktu | Ranking harus diolah manual |
| Penerbitan sertifikat manual untuk ribuan peserta | Beban operasional tinggi, risiko salah nama |
| Tidak ada kanal terpusat untuk merchandise dan program loyalti | Peluang pendapatan tambahan dan retensi tidak termanfaatkan |

### 3.2 Kondisi Saat Ini

- Client telah menyusun **Flowchart Website** (Figma) yang menggambarkan alur discovery, registrasi, dashboard, pendaftaran event, ujian, pengumuman, sertifikat, merchandise, dan loyalty.
- Client telah mengisi catatan awal pada **Daftar Keputusan Olimpiade** (25 butir). Seluruhnya belum final.
- Branding dan logo dinyatakan sudah ada, tetapi asetnya belum diserahkan.
- Belum ada sistem berjalan. BRD ini menggambarkan kebutuhan untuk membangun sistem baru.

---

## 4. Business Objectives

| ID | Objective | Keterkaitan BR |
|---|---|---|
| BO-01 | Menyelenggarakan olimpiade daring berskala nasional untuk 4 jenjang pendidikan dalam satu platform terintegrasi | BR-001, BR-004, BR-005 |
| BO-02 | Mengotomatisasi pendaftaran Gratis/VIP dan pembayaran sehingga status pembayaran dapat dipercaya tanpa bukti tangkapan layar | BR-006–BR-009 |
| BO-03 | Menyelenggarakan ujian online yang andal bagi hingga 3.000 peserta bersamaan, tanpa kehilangan jawaban | BR-013, BR-028, BR-031 |
| BO-04 | Menghasilkan nilai dan ranking secara otomatis, konsisten, dan dapat diaudit | BR-015, BR-016, BR-027 |
| BO-05 | Mengumumkan hasil H+1 dan menerbitkan sertifikat digital untuk seluruh peserta | BR-017–BR-020 |
| BO-06 | Membuka kanal pendapatan tambahan melalui merchandise dan meningkatkan keterlibatan melalui loyalty point | BR-021–BR-023 |
| BO-07 | Memberi panitia kendali operasional penuh melalui dashboard admin berbasis peran | BR-024–BR-027 |
| BO-08 | Melindungi data pribadi peserta, termasuk peserta di bawah umur | BR-030 |

---

## 5. Business Goals & Success Metrics

Seluruh target di bawah ini merupakan **usulan analis** dan perlu disepakati client (kolom "Status").

| ID | Goal | Metrik | Target Usulan | Cara Ukur | Status |
|---|---|---|---|---|---|
| SM-01 | Pendaftaran berjalan mandiri | % pendaftar yang menyelesaikan registrasi akun hingga pendaftaran event tanpa bantuan panitia | ≥ 90% | Funnel analytics | RECOMMENDED — perlu disepakati |
| SM-02 | Pembayaran tervalidasi otomatis | % transaksi VIP berstatus PAID melalui webhook/inquiry (bukan manual) | ≥ 95% jika DEC-06 memilih QRIS dinamis; N/A jika QRIS statis | Laporan payments | TBD (DEC-06) |
| SM-03 | Waktu verifikasi pembayaran | Waktu dari bayar hingga status PAID | ≤ 1 menit (otomatis); ≤ 1×24 jam (manual) | Selisih timestamp | RECOMMENDED — perlu disepakati |
| SM-04 | Keandalan ujian | % jawaban yang tersimpan di server dibanding jawaban yang dikirim klien sebelum deadline | 100% untuk jawaban yang diterima server; 0 kehilangan jawaban tersimpan | Rekonsiliasi log autosave | RECOMMENDED — perlu disepakati |
| SM-05 | Ketersediaan saat ujian | Availability layanan ujian selama jendela ujian | ≥ 99,9% per jendela ujian | Uptime monitoring | RECOMMENDED — perlu disepakati |
| SM-06 | Kapasitas | Peserta ujian bersamaan dengan P95 autosave ≤ 500 ms dan error rate < 1% | 3.000 (diuji hingga 4.500 VU) | Load test k6 | TBD (DEC-08) |
| SM-07 | Ketepatan waktu pengumuman | Ranking dipublikasikan sesuai jadwal | H+1 setelah pelaksanaan (WV-25) | Timestamp publikasi | PROVISIONAL |
| SM-08 | Akurasi nilai | Selisih hasil scoring sistem vs perhitungan ulang independen pada sampel | 0 selisih | Uji rekonsiliasi pada UAT | RECOMMENDED |
| SM-09 | Ketersediaan sertifikat | % peserta eligible yang dapat mengunduh sertifikat setelah publikasi | 100% dalam ≤ 24 jam setelah publikasi | Laporan certificates | RECOMMENDED — perlu disepakati |
| SM-10 | Beban operasional panitia | Jumlah tiket/keluhan teknis per 1.000 peserta | Baseline diukur pada event pertama | Kanal kontak | TBD |
| SM-11 | Konversi VIP | % pendaftar memilih VIP | Baseline diukur pada event pertama | Laporan registrations | TBD (DEC-10) |
| SM-12 | Keterlibatan merchandise | Click-through ke Orderonline.id dari katalog/tawaran | Baseline diukur | Log API-MERCH-03 | TBD (DEC-20) |

---

## 6. Stakeholder Identification

| ID | Stakeholder | Tipe | Kepentingan | Pengaruh |
|---|---|---|---|---|
| SH-01 | Client / Penyelenggara Aksara Champion | Internal — pemilik bisnis | Keberhasilan event, pendapatan, reputasi | Tinggi |
| SH-02 | Panitia | Internal — operasional | Kemudahan mengelola event, pendaftaran, hasil | Tinggi |
| SH-03 | Examiner / Pembuat Soal | Internal — konten | Kerahasiaan dan kualitas soal | Sedang |
| SH-04 | Super Admin | Internal — teknis-operasional | Kontrol sistem, keamanan | Tinggi |
| SH-05 | Peserta (SD/MI, SMP/MTs, SMA/SMK, PT) | Eksternal — pengguna utama | Pendaftaran mudah, ujian lancar, hasil adil | Tinggi |
| SH-06 | Orang tua/wali peserta di bawah umur | Eksternal | Keamanan data anak, biaya | Sedang |
| SH-07 | Sekolah/kampus asal | Eksternal | Prestasi siswa | Rendah |
| SH-08 | Provider pembayaran (QRIS by Dana / aggregator) | Eksternal — vendor | Integrasi transaksi | Sedang |
| SH-09 | Orderonline.id | Eksternal — vendor | Checkout merchandise | Rendah |
| SH-10 | Tim pengembang & DevOps | Internal/vendor | Kejelasan requirement | Tinggi |
| SH-11 | Pihak ketiga pemeriksa sertifikat | Eksternal | Keaslian sertifikat | Rendah |

---

## 7. Stakeholder Responsibilities

| Stakeholder | Tanggung Jawab | Keputusan yang Dimiliki |
|---|---|---|
| Client (SH-01) | Menetapkan keputusan bisnis, menyerahkan aset branding, menyetujui BRD/PRD/FSD, menandatangani UAT | DEC-01–DEC-30, DEC-34 |
| Panitia (SH-02) | Mengelola event, review syarat Gratis, verifikasi pembayaran manual, monitoring ujian, publikasi ranking, sertifikat, pengumuman, merchandise, loyalty, pengumuman IG/WA | Persetujuan/penolakan pendaftaran Gratis; waktu publikasi |
| Examiner (SH-03) | Menyusun soal, memastikan kunci benar, menyusun paket 30 nomor, menjaga kerahasiaan | Isi soal dan kunci |
| Super Admin (SH-04) | Mengelola user staf, pengaturan sistem, MFA, audit log, aksi kritis (anulir soal & rescore jika disetujui, perpanjangan waktu) | Aksi kritis ber-audit |
| Peserta (SH-05) | Mengisi data benar, membayar/memenuhi syarat, mengikuti aturan ujian, memastikan perangkat & jaringan | — |
| Orang tua/wali (SH-06) | Memberi persetujuan pemrosesan data anak (jika DEC-27 disetujui) | Persetujuan |
| Provider pembayaran (SH-08) | Menyediakan QRIS, notifikasi status, laporan settlement | — |
| Tim pengembang (SH-10) | Membangun sesuai FSD, melakukan load test, menyiapkan infrastruktur | Keputusan teknis dalam batas FSD |

### 7.1 RACI Keputusan Utama

| Aktivitas | Client | Panitia | Examiner | Super Admin | Tim Pengembang |
|---|---|---|---|---|---|
| Penetapan parameter event (harga, durasi, jumlah soal) | A | R | C | C | I |
| Penyusunan soal & kunci | A | I | R | I | — |
| Penguncian paket soal | A | R | C | R | I |
| Publikasi ranking | A | R | I | C | I |
| Penerbitan sertifikat | A | R | — | C | I |
| Penanganan gangguan teknis saat ujian | A | C | — | R | R |
| Load test & go-live | A | I | — | C | R |

R = Responsible, A = Accountable, C = Consulted, I = Informed.

---

## 8. Target Users & User Personas

### 8.1 Segmen Pengguna

| Segmen | Jenjang | Mapel tersedia (WV-04, PROVISIONAL) | Karakteristik |
|---|---|---|---|
| Peserta SD/MI | SD | B. Indonesia, B. Inggris, Matematika, IPA, IPS, Pancasila | Di bawah umur; kemungkinan dibantu orang tua; perangkat bersama |
| Peserta SMP/MTs | SMP | B. Indonesia, B. Inggris, Matematika, IPA, IPS, Pancasila | Di bawah umur; dominan smartphone |
| Peserta SMA/SMK | SMA/SMK | B. Indonesia, B. Inggris, Matematika, Fisika, Kimia, Biologi, Ekonomi, Sejarah, Geografi, Sosiologi | Sebagian di bawah umur; mobile-first |
| Peserta Perguruan Tinggi | PT | Daftar SMA/SMK + Penalaran | Dewasa; laptop dan smartphone |
| Staf | — | — | Panitia, Examiner, Super Admin; desktop |

Batas usia tidak divalidasi; jenjang dipilih sendiri oleh peserta (WV-06, PROVISIONAL, DEC-28).

### 8.2 Personas

| Persona | Profil | Tujuan | Hambatan | Implikasi Kebutuhan |
|---|---|---|---|---|
| P1 — Nadia, siswi SD kelas 5 (Kab. Sleman) | Mendaftar dibantu ibunya melalui smartphone | Ikut olimpiade Matematika dan IPA, mendapat sertifikat | Kurang paham alur; jaringan seluler tidak stabil | Alur sederhana, panduan event, autosave & recovery, persetujuan wali (DEC-27) |
| P2 — Bima, siswa SMA kelas 11 (Makassar, WITA) | Kompetitif, mengincar juara | Ikut 5 mapel VIP, melihat ranking | Zona waktu berbeda; ingin hasil cepat | Label zona waktu, ranking H+1, tie-breaker transparan |
| P3 — Rani, mahasiswi (Jayapura, WIT) | Ikut Penalaran dan B. Inggris | Sertifikat untuk portofolio | Jaringan lemah | Sertifikat terverifikasi QR, recovery koneksi |
| P4 — Pak Dedi, panitia | Mengelola ribuan pendaftar | Verifikasi cepat, laporan rapi | Volume tinggi menjelang deadline | Review syarat Gratis massal, ekspor, verifikasi pembayaran otomatis |
| P5 — Bu Sari, examiner | Guru mata pelajaran | Input 30 soal per mapel per jenjang | Format soal (gambar/rumus) | Impor soal, validasi komposisi, kunci tidak bocor |
| P6 — Admin TI | Super admin | Sistem stabil di hari H | Tidak ada bantuan teknis live untuk peserta (WV-30) | Monitoring live, recovery otomatis, audit log |

---

## 9. Business Scope

### 9.1 In Scope

| No | Lingkup | BR | Status |
|---|---|---|---|
| 1 | Website publik informasi kompetisi (domain kerja aksarachampions.com, DEC-22) | BR-001 | CONFIRMED |
| 2 | Registrasi akun, login, verifikasi email, reset password | BR-002, BR-003 | CONFIRMED / RECOMMENDED |
| 3 | Master jenjang & mapel dinamis | BR-004 | CONFIRMED |
| 4 | Manajemen event 1 babak dengan buku panduan | BR-005 | PROVISIONAL |
| 5 | Pemilihan mapel (maks. 5) dan pendaftaran Gratis/VIP | BR-006–BR-008 | PROVISIONAL |
| 6 | Pembayaran VIP via QRIS by Dana, tanpa refund | BR-009 | PROVISIONAL |
| 7 | My Competition, exam room, timer server, autosave, recovery, auto-submit | BR-011, BR-013, BR-031 | CONFIRMED / PROVISIONAL |
| 8 | Log aktivitas & deteksi pindah tab | BR-014 | PROVISIONAL |
| 9 | Bank soal & paket 30 soal | BR-012 | PROVISIONAL |
| 10 | Penilaian otomatis, ranking, tie-breaker, publikasi H+1, ekspor | BR-015–BR-017, BR-026 | PROVISIONAL |
| 11 | Sertifikat partisipasi & piagam juara, verifikasi QR | BR-018–BR-020 | CONFIRMED / RECOMMENDED |
| 12 | Katalog merchandise + pengalihan ke Orderonline.id, tawaran upgrade merchandise | BR-021, BR-022 | CONFIRMED |
| 13 | Leaderboard loyalty point (mekanisme TBD) | BR-023 | CONFIRMED (alur) / TBD |
| 14 | Dashboard admin berbasis peran, pengumuman, notifikasi email & in-app, laporan, audit log | BR-024–BR-027 | CONFIRMED / RECOMMENDED |
| 15 | Kapasitas 3.000 concurrent dibuktikan dengan load test | BR-028 | TBD (DEC-08) |
| 16 | Responsif multi-perangkat | BR-029 | CONFIRMED |
| 17 | Kebijakan privasi & persetujuan data | BR-030 | RECOMMENDED |

### 9.2 Out of Scope

| No | Item | Alasan | Status |
|---|---|---|---|
| 1 | Babak penyisihan/semifinal/final dan kualifikasi | WV-15: 1 babak, tanpa kuota kelulusan | PROVISIONAL (DEC-01) |
| 2 | Refund pembayaran | WV-14 | PROVISIONAL |
| 3 | Banding/sanggahan nilai oleh peserta (F-050) | WV-27 / PDF D2 | PROVISIONAL |
| 4 | Koreksi nilai manual per peserta | WV-26 / PDF D1 | PROVISIONAL |
| 5 | Bantuan teknis live (chat/telepon) saat ujian | WV-30 / PDF D5 | PROVISIONAL |
| 6 | Verifikasi sekolah/kampus | WV-11 / PDF B3 | PROVISIONAL |
| 7 | Checkout & pembayaran merchandise di dalam platform | Ditangani Orderonline.id (WV-31) | CONFIRMED |
| 8 | Sinkronisasi status pesanan merchandise | Bergantung pada ketersediaan API Orderonline.id | TBD (DEC-20) |
| 9 | Notifikasi WhatsApp otomatis (F-042) | Won't (for now) | TBD (DEC-17) |
| 10 | Voucher (F-018) | "Soon"; tidak termasuk rilis awal | TBD (DEC-19) |
| 11 | Proctoring kamera/AI, lockdown browser | Tidak diminta; di luar kemampuan web standar | RECOMMENDED out of scope |
| 12 | Aplikasi mobile native | Tidak diminta; web responsif | RECOMMENDED out of scope |
| 13 | Pembuatan identitas visual baru | Branding sudah ada (WV-01, PDF A2) | CONFIRMED |
| 14 | Biaya developer | Di luar RAB infrastruktur | CONFIRMED (brief) |

---

## 10. Existing Business Process

### 10.1 Sumber dan Keterbatasan

Proses bisnis yang ada (as-is) direkonstruksi dari **Flowchart Website** client (Figma, 2 tangkapan layar). Flowchart diperlakukan sebagai baseline proses berstatus CONFIRMED. Keterbatasan:

- Tangkapan layar **terpotong**. Ada garis yang masuk ke kotak *Dashboard* dari sisi kiri layar dan label "Dashb…" di sisi kanan. Kemungkinan ada elemen yang tidak terlihat (DEC-31, RSK-14).
- Flowchart menggambarkan alur peserta. Alur panitia, examiner, dan super admin tidak digambarkan.

### 10.2 Rekonstruksi Flowchart Client (Apa Adanya)

```mermaid
flowchart TD
    subgraph A["Discovery dan Log in Register Area (FC-01, FC-02)"]
        S([Mulai]) --> W[Masuk Website Aksarachampions.com]
        W --> Q{Sudah punya akun?}
        Q -- Belum --> R[Registrasi]
        R -.- N["Needs: 1. Email 2. Nama Lengkap 3. Alamat Lengkap<br/>4. No Telepon WhatsApp 5. Asal Sekolah/Kampus 6. Password"]
        R --> L[Log in]
        Q -- Sudah --> L
    end
    L --> D[Dashboard]
    subgraph B["Dashboard Area (FC-03 s.d. FC-06)"]
        D --> E1[Pilih Event]
        E1 --> E2[Baca Buku Panduan Event]
        E2 --> E3[Pilih Mata Pelajaran]
        E3 --> E4{Pilih Jenis Pendaftaran}
        E4 -- Gratis --> E5[Lengkapi Syarat Pendaftaran Gratis]
        E4 -- VIP --> E6[Melakukan Pembayaran VIP]
        E5 --> E7[Masuk My Competition]
        E6 --> E7
        D --> M1[Menu Merchandise]
        M1 --> M2[Product Merchandise]
        M2 --> M3[Alihkan ke Orderonline.id]
        M3 --> M4[Checkout dan Payment]
        M4 --> M5[Pesanan diproses]
        D --> L1[Leaderboard Poin Loyalti]
        L1 --> L2([Live count dari seluruh peserta])
        L2 --> L3[Pengumumannya di Instagram dan contact-nya by WhatsApp]
        L3 --> L4[Pesanan Diproses]
    end
    subgraph C["Event Berlangsung (FC-07)"]
        E7 --> X1([Mengerjakan soal di exam room])
        X1 --> X2[Peserta Menyelesaikan Event]
    end
    X2 --> P1[Pengumuman Hasil]
    P1 --> P2[Peserta dapat mendownload Sertifikat/Piagam]
    subgraph O["Offering Merchandise (FC-08, FC-09)"]
        P2 --> U1([Tawaran Upgrade Merchandise])
        U1 --> U2{Tertarik?}
        U2 -- Ya --> U3[Menu Merchandise]
        U3 --> U4[Product Merchandise]
        U4 --> U5[Alihkan ke Orderonline.id]
        U5 --> U6[Checkout dan Payment]
        U6 --> U7[Pesanan diproses]
        U7 --> U8[Kembali ke Dashboard]
        U2 -- Tidak --> U8
    end
```

### 10.3 Proses yang Sudah Tergambar

| Kode | Proses | Pelaku | Catatan Analisis |
|---|---|---|---|
| FC-01 | Discovery, cek akun, registrasi, login | Pengunjung, Peserta | Tidak ada verifikasi email dan lupa password |
| FC-02 | Data registrasi 6 field | Peserta | Tidak ada field jenjang/kelas, padahal mapel bergantung pada jenjang (DEC-16) |
| FC-03 | Dashboard dengan 3 cabang: Event, Merchandise, Leaderboard Poin Loyalti | Peserta | Menu lain (profil, sertifikat, pengumuman) tidak digambarkan |
| FC-04 | Pilih event → baca buku panduan → pilih mapel → pilih jenis pendaftaran → Gratis/VIP → My Competition | Peserta | Pemilihan mapel **sebelum** pembayaran. Tidak ada titik verifikasi syarat Gratis maupun konfirmasi pembayaran |
| FC-05 | Merchandise via Orderonline.id | Peserta, Orderonline.id | Pembayaran merchandise di luar platform; "Pesanan diproses" terjadi di Orderonline.id |
| FC-06 | Leaderboard loyalty → live count → pengumuman IG & kontak WA → pesanan diproses | Peserta, Panitia | Sumber poin dan makna "Pesanan Diproses" (hadiah?) tidak dijelaskan (DEC-15, DEC-21) |
| FC-07 | Mengerjakan soal di exam room → selesai | Peserta | Tidak ada detail timer, autosave, submit, gangguan koneksi |
| FC-08 | Pengumuman hasil → unduh sertifikat/piagam | Peserta | Tidak ada proses scoring, ranking, dan publikasi di sisi panitia |
| FC-09 | Tawaran upgrade merchandise setelah sertifikat → Ya/Tidak → kembali ke dashboard | Peserta | Makna "upgrade" belum jelas (DEC-20) |

### 10.4 Proses yang Belum Dijelaskan (Gap)

| Gap | Proses | Dampak jika Tidak Dirancang | Penanganan di BRD | Rujukan |
|---|---|---|---|---|
| G-01 | Verifikasi email & lupa password | Akun palsu; peserta terkunci tanpa bantuan | Ditambahkan (RECOMMENDED) | BR-003 |
| G-02 | Penentuan jenjang peserta | Mapel tidak dapat difilter | Field jenjang & kelas (RECOMMENDED) | DEC-16 |
| G-03 | Isi dan verifikasi syarat Gratis | Modul tidak dapat difinalisasi | Mekanisme generik + review panitia; isi TBD | DEC-09 |
| G-04 | Konfirmasi pembayaran VIP | Status bayar tidak dapat dipercaya | Webhook/inquiry atau verifikasi manual | DEC-06 |
| G-05 | Jadwal ujian untuk hingga 5 mapel (maks. ±600 menit) | Bentrok jadwal, puncak beban | Jadwal per event-mapel configurable | DEC-11 |
| G-06 | Mekanisme ujian (timer, autosave, recovery, auto-submit) | Kehilangan jawaban; sengketa | Dirancang (CONFIRMED oleh brief) | BR-013, BR-031 |
| G-07 | Scoring, ranking, publikasi oleh panitia | Hasil tidak dapat diaudit | Snapshot ranking berversi, publikasi manual H+1 | BR-015–BR-017 |
| G-08 | Penerbitan sertifikat (template, nomor, syarat) | Sertifikat tidak konsisten | Template + generate massal | BR-018–BR-020, DEC-25 |
| G-09 | Sumber poin loyalty dan arti "Pesanan Diproses" | Fitur tidak dapat dibangun | TBD; ledger generik disiapkan | DEC-15, DEC-21 |
| G-10 | Alur admin (event, soal, peserta, laporan) | Panitia tidak dapat beroperasi | Dirancang di BR-024–BR-027 | BR-024 |
| G-11 | Penanganan gangguan teknis massal di hari H (tanpa bantuan teknis live) | Sengketa hasil | Perpanjangan waktu ber-audit oleh Super Admin | DEC-34, RSK-11 |
| G-12 | Persetujuan data peserta di bawah umur | Risiko kepatuhan UU PDP | Kebijakan privasi & persetujuan wali | DEC-27 |

---

## 11. Proposed Business Process

### 11.1 Proses Peserta (To-Be)

Kotak bertanda **✚** adalah penambahan terhadap flowchart client. Seluruh kotak flowchart asli dipertahankan.

```mermaid
flowchart TD
    S([Mulai]) --> W[Masuk Website Aksarachampions.com]
    W --> Q{Sudah punya akun?}
    Q -- Belum --> R[Registrasi: 6 data FC-02<br/>+ jenjang & kelas ✚<br/>+ persetujuan data ✚]
    R --> V[✚ Verifikasi email]
    V --> L[Log in]
    Q -- Sudah --> L
    L -- Lupa password --> FP[✚ Reset password via email]
    FP --> L
    L --> D[Dashboard]
    D --> E1[Pilih Event]
    E1 --> E2[Baca Buku Panduan Event]
    E2 --> E3[Pilih Mata Pelajaran<br/>sesuai jenjang, maks. 5]
    E3 --> E4{Pilih Jenis Pendaftaran}
    E4 -- Gratis --> G1[Lengkapi Syarat Pendaftaran Gratis]
    G1 --> G2{✚ Review syarat<br/>otomatis/panitia}
    G2 -- Ditolak --> G1
    G2 -- Disetujui --> MC
    E4 -- VIP --> P1[Melakukan Pembayaran VIP<br/>QRIS by Dana]
    P1 --> P2{✚ Status pembayaran<br/>terverifikasi server/admin?}
    P2 -- PAID --> MC[Masuk My Competition]
    P2 -- FAILED/EXPIRED --> P1
    MC --> PR[✚ Persiapan ujian:<br/>aturan & cek perangkat]
    PR --> X1([Mengerjakan soal di exam room<br/>timer server + autosave ✚])
    X1 --> X2[Peserta Menyelesaikan Event<br/>submit manual / auto-submit ✚]
    X2 --> SC[✚ Scoring otomatis]
    SC --> RK[✚ Ranking dihitung & dipublikasi panitia H+1]
    RK --> H[Pengumuman Hasil]
    H --> C[Peserta dapat mendownload Sertifikat/Piagam]
    C --> U1([Tawaran Upgrade Merchandise])
    U1 --> U2{Tertarik?}
    U2 -- Ya --> M1[Menu Merchandise] --> M2[Product Merchandise] --> M3[Alihkan ke Orderonline.id] --> M4[Checkout dan Payment] --> M5[Pesanan diproses] --> BD[Kembali ke Dashboard]
    U2 -- Tidak --> BD
    D --> DM[Menu Merchandise] --> M2
    D --> LY[Leaderboard Poin Loyalti] --> LC([Live count]) --> IG[Pengumuman Instagram & kontak WhatsApp<br/>dilakukan panitia] --> PD[Pesanan Diproses<br/>makna TBD DEC-21]
```

### 11.2 Proses Panitia, Examiner, dan Super Admin (To-Be, Penambahan Seluruhnya)

```mermaid
flowchart LR
    A[Super Admin: kelola user staf & pengaturan] --> B[Panitia: buat event,<br/>atur harga, batas mapel,<br/>jadwal, buku panduan, syarat Gratis]
    B --> C[Examiner: susun bank soal<br/>& paket 30 nomor]
    C --> D{Validasi komposisi<br/>& bobot lolos?}
    D -- Tidak --> C
    D -- Ya --> E[Kunci paket soal]
    E --> F[Panitia: terbitkan event]
    F --> G[Review syarat Gratis &<br/>pantau/verifikasi pembayaran]
    G --> H[Hari H: monitoring ujian live]
    H --> I[Sistem: auto-submit & scoring]
    I --> J[Panitia: hitung ranking snapshot]
    J --> K{Review OK?}
    K -- Tidak --> J
    K -- Ya --> L[Publikasi ranking H+1<br/>+ ekspor spreadsheet]
    L --> M[Generate sertifikat & piagam]
    M --> N[Pengumuman & notifikasi]
```

### 11.3 Daftar Perubahan terhadap Flowchart Client

| No | Penambahan/Perubahan | Alasan | Dampak | Status |
|---|---|---|---|---|
| CHG-01 | Verifikasi email setelah registrasi | Mencegah akun palsu/email salah ketik; kanal pengiriman sertifikat & reset password | Tambah 1 langkah; butuh email service | RECOMMENDED |
| CHG-02 | Reset password | Tanpa bantuan teknis live, peserta harus dapat memulihkan akun sendiri | Butuh email service | RECOMMENDED |
| CHG-03 | Field jenjang & kelas | Mapel bergantung pada jenjang | Tambah field pada form | RECOMMENDED (DEC-16) |
| CHG-04 | Persetujuan data/kebijakan privasi | Peserta di bawah umur; UU 27/2022 | Tambah checkbox & dokumen kebijakan | RECOMMENDED (DEC-27) |
| CHG-05 | Review syarat Gratis | Syarat harus dapat dibuktikan | Panitia memerlukan antrean review; dapat diatur otomatis | RECOMMENDED (DEC-09) |
| CHG-06 | Verifikasi status pembayaran | Redirect/screenshot bukan bukti sah | Peserta menunggu konfirmasi sebelum My Competition | RECOMMENDED (DEC-06) |
| CHG-07 | Persiapan ujian (aturan & cek perangkat) | Tidak ada bantuan teknis live (WV-30) | Tambah halaman sebelum exam room | RECOMMENDED |
| CHG-08 | Timer server, autosave, auto-submit | Keandalan dan keadilan ujian | Kompleksitas exam engine | CONFIRMED (brief) |
| CHG-09 | Scoring & ranking snapshot, publikasi oleh panitia | Hasil dapat diaudit, sesuai jadwal H+1 | Panitia memiliki langkah review | RECOMMENDED |
| CHG-10 | Alur admin lengkap | Flowchart belum memuat alur staf | Modul admin | RECOMMENDED |
| CHG-11 | Menu sertifikat, pengumuman, profil di dashboard | Akses ulang sertifikat dan informasi | Tambah menu dashboard | RECOMMENDED |

---

## 12. Business Requirements Catalogue

Prioritas: **H** (wajib untuk event pertama), **M** (penting), **L** (dapat ditunda). PIC konfirmasi "—" berarti tidak ada keputusan yang tertunda selain sign-off BRD.

| BR ID | Nama | Deskripsi | Sumber | Status | Prioritas | Dampak Sistem | PIC Konfirmasi | Acceptance Criteria |
|---|---|---|---|---|---|---|---|---|
| BR-001 | Publikasi informasi | Website publik menampilkan informasi kompetisi, jenjang, mapel, jadwal, aturan, FAQ, kontak, buku panduan | FC-01, Brief | CONFIRMED (fitur) / PROVISIONAL (konten) | H | M-01 | Client (konten) | Pengunjung tanpa login dapat melihat seluruh halaman publik; konten dapat diubah panitia tanpa deploy |
| BR-002 | Registrasi akun | Akun dibuat dengan email, nama lengkap, alamat lengkap, WhatsApp, asal sekolah/kampus, password | FC-02 | CONFIRMED | H | M-02, M-03 | — | Registrasi gagal bila salah satu field wajib kosong/invalid; email unik |
| BR-003 | Keamanan akses akun | Login, logout, verifikasi email, reset password, MFA untuk staf | FC-01, Analis | CONFIRMED (login) / RECOMMENDED (lainnya) | H | M-02 | Client | Akun belum terverifikasi tidak dapat mendaftar event; tautan reset kedaluwarsa dan sekali pakai |
| BR-004 | Jenjang & mapel dinamis | 4 jenjang dan mapel per jenjang (WV-03, WV-04) dikelola admin | PDF A3, A4, Brief | CONFIRMED (dinamis) / PROVISIONAL (isi) | H | M-04 | Client | Penambahan/nonaktif mapel dari admin langsung tercermin di pilihan peserta tanpa perubahan kode |
| BR-005 | Manajemen event | Event 1 babak (WV-15) dengan jadwal (WV-24), buku panduan, mapel per jenjang | PDF C1, C4, C7, FC-04 | PROVISIONAL | H | M-05 | Client (DEC-01, DEC-11, DEC-18) | Panitia dapat membuat, menerbitkan, dan menutup event; peserta hanya melihat event terbit |
| BR-006 | Pemilihan mapel | Peserta memilih mapel sesuai jenjangnya, maks. 5 untuk Gratis dan VIP (WV-10, configurable) | PDF B2, FC-04 | PROVISIONAL | H | M-06 | Client (DEC-30) | Pilihan ke-6 ditolak; mapel jenjang lain tidak tampil |
| BR-007 | Pendaftaran Gratis bersyarat | Peserta melengkapi syarat yang ditetapkan panitia per event | PDF B1, FC-04 | PROVISIONAL / TBD (isi syarat) | H | M-06 | Client (DEC-09) | Pendaftaran Gratis tidak aktif sebelum syarat dinyatakan terpenuhi |
| BR-008 | Pendaftaran VIP berbayar | Harga kerja Rp30.000 (WV-08), configurable per event; benefit VIP TBD | PDF B1, FC-04 | PROVISIONAL / CONFLICT (Rp100.000 rancangan) | H | M-06, M-07 | Client (DEC-02, DEC-10) | Harga mengikuti konfigurasi event; pendaftaran VIP aktif hanya setelah PAID |
| BR-009 | Pembayaran VIP | QRIS by Dana; status PAID hanya dari verifikasi server/admin; tanpa refund | PDF B4, B6 | PROVISIONAL / TBD (mekanisme) | H | M-07 | Client (DEC-06) | Redirect/screenshot tidak mengubah status; status mengikuti siklus Pending–Processing–Paid–Failed–Expired–Cancelled |
| BR-010 | Voucher | Kode voucher direncanakan "soon" | PDF B5 | TBD | L | M-07 | Client (DEC-19) | Ditetapkan setelah DEC-19 |
| BR-011 | My Competition | Peserta melihat event & mapel terdaftar beserta status dan akses ujian | FC-04 | CONFIRMED | H | M-09 | — | Hanya pendaftaran aktif yang menampilkan tombol mulai ujian sesuai jadwal |
| BR-012 | Bank & paket soal | 30 soal per mapel (WV-16) dengan nomor tetap per tingkat kesulitan (WV-18) | PDF C2, C5 | PROVISIONAL | H | M-08 | Client, Examiner (DEC-03, DEC-14) | Paket tidak dapat dikunci bila komposisi tidak sesuai aturan event |
| BR-013 | Pelaksanaan ujian | Exam room, durasi 120/90 menit (WV-17), timer server, autosave, recovery, auto-submit | FC-07, PDF C3, Brief | CONFIRMED (alur) / PROVISIONAL (durasi) | H | M-09 | Client (DEC-05, DEC-11) | Sisa waktu konsisten setelah refresh; jawaban tersimpan tidak hilang; sesi otomatis dikumpulkan saat deadline |
| BR-014 | Integritas ujian | Log aktivitas & deteksi pindah tab; sanksi TBD | Brief | PROVISIONAL / TBD | H | M-09 | Client (DEC-07, DEC-24) | Setiap kejadian pindah tab tercatat dengan waktu server dan dapat dilihat panitia |
| BR-015 | Penilaian otomatis | Bobot 2/3/4/5, salah/kosong 0, tanpa koreksi manual (WV-18, WV-20, WV-26) | PDF C5, D1 | PROVISIONAL / CONFLICT (nilai maks) | H | M-10 | Client (DEC-04) | Nilai sistem sama dengan perhitungan ulang independen; nilai maks sesuai komposisi |
| BR-016 | Ranking & tie-breaker | Urut poin tertinggi, lalu durasi tercepat berdasar waktu server (WV-21, WV-22) | PDF C6 | PROVISIONAL / TBD (titik mulai, tie-breaker 2) | H | M-11 | Client (DEC-12, DEC-13) | Dua peserta dengan poin sama diurutkan berdasarkan durasi server; hasil dapat direproduksi |
| BR-017 | Pengumuman hasil | H+1 di dashboard; fallback spreadsheet dari ekspor sistem (WV-25) | FC-08, PDF C8 | CONFIRMED (alur) / PROVISIONAL (waktu) | H | M-11 | — | Hasil tidak terlihat sebelum dipublikasikan; ekspor identik dengan data dashboard |
| BR-018 | Sertifikat partisipasi | Semua peserta dapat mengunduh sertifikat (WV-28) | FC-08, PDF D3 | CONFIRMED (alur) / PROVISIONAL / TBD (syarat, DEC-25) | H | M-12 | Client (DEC-25) | Peserta eligible dapat mengunduh PDF dengan nama dan data benar |
| BR-019 | Sertifikat/piagam juara | Pemenang mendapat piagam (WV-29); jumlah juara TBD | FC-08, PDF D4 | CONFIRMED (alur) / PROVISIONAL / TBD | H | M-12 | Client (DEC-12) | Piagam hanya terbit untuk peringkat juara pada ranking terpublikasi |
| BR-020 | Verifikasi sertifikat | Nomor unik + QR ke halaman verifikasi publik | Analis | RECOMMENDED | M | M-12 | Client | Kode valid menampilkan data sertifikat; kode tidak valid menampilkan "tidak ditemukan" |
| BR-021 | Katalog merchandise | Katalog produk + pengalihan ke Orderonline.id | FC-03, FC-05 | CONFIRMED | M | M-14 | — | Tombol beli membuka URL Orderonline.id produk terkait; tidak ada pembayaran di platform |
| BR-022 | Tawaran upgrade merchandise | Penawaran setelah unduh sertifikat, pilihan Ya/Tidak, kembali ke dashboard | FC-09 | CONFIRMED (alur) / TBD (isi) | M | M-14 | Client (DEC-20) | Tawaran tampil setelah unduh sertifikat; "Tidak" kembali ke dashboard |
| BR-023 | Loyalty point | Leaderboard poin, live count, pengumuman IG & kontak WA, pesanan diproses | FC-03, FC-06 | CONFIRMED (alur) / TBD (mekanisme) | M | M-15 | Client (DEC-15, DEC-21) | Leaderboard loyalty terpisah dari ranking nilai; setiap perubahan poin tercatat di ledger |
| BR-024 | Administrasi berbasis peran | Super Admin, Panitia, Examiner dengan hak terpisah | Brief | CONFIRMED (pemisahan) / PROVISIONAL (rincian) | H | M-16 | Client (DEC-32) | Akses di luar hak peran ditolak dan tercatat |
| BR-025 | Pengumuman & notifikasi | Pengumuman website/dashboard; notifikasi email & in-app | Analis | RECOMMENDED | H | M-13 | Client (DEC-17) | Pengumuman terbit tampil sesuai target; email transaksional terkirim |
| BR-026 | Laporan & ekspor | Ekspor peserta, pendaftaran, pembayaran, hasil, ranking (CSV/XLSX) | PDF C8 | CONFIRMED | H | M-16, M-11 | — | Ekspor tersedia dengan filter event/mapel/jenjang dan tercatat di audit log |
| BR-027 | Audit trail | Perubahan penting tercatat (aktor, aksi, sebelum/sesudah, waktu) | Brief | CONFIRMED | H | M-16 | — | Aksi kritis (publikasi, verifikasi manual, rescore, perpanjangan waktu, ubah harga) memiliki entri audit |
| BR-028 | Kapasitas | 3.000 peserta bersamaan, diuji hingga 4.500 VU (WV-32) | Brief | TBD (makna) / target desain | H | Infrastruktur | Client (DEC-08) | Load test 3.000 VU lolos ambang NFR sebelum go-live |
| BR-029 | Multi-perangkat | Desktop, laptop, tablet, smartphone | Brief | CONFIRMED | H | Seluruh UI | — | Alur utama dapat diselesaikan di layar 360 px s.d. desktop |
| BR-030 | Perlindungan data pribadi | Kebijakan privasi, persetujuan, perlindungan data anak | Analis | RECOMMENDED | M | M-02, keamanan | Client / Legal (DEC-27) | Persetujuan tercatat dengan waktu; data sensitif terenkripsi saat transit dan disimpan |
| BR-031 | Ujian self-service | Tanpa bantuan teknis live; panduan, cek perangkat, recovery otomatis | PDF D5 | PROVISIONAL | H | M-09, M-01 | Client | Peserta dapat melanjutkan ujian setelah refresh/putus koneksi tanpa intervensi panitia |
| BR-032 | Finalitas keputusan | Tidak ada banding; hasil terpublikasi final | PDF D2 | PROVISIONAL | M | M-11 | Client | Tidak ada fitur banding; perubahan pasca-publikasi hanya melalui aksi Super Admin ber-audit (jika DEC-23 disetujui) |

---

## 13. Business Rules

### 13.1 Prinsip Umum

| BRL ID | Aturan | Status | Sumber | BR |
|---|---|---|---|---|
| BRL-OPS-01 | Seluruh parameter bisnis yang berstatus PROVISIONAL, CONFLICT, atau TBD (harga, batas mapel, jumlah soal, durasi, bobot, jadwal, jumlah juara) wajib dapat dikonfigurasi panitia/super admin tanpa perubahan kode | RECOMMENDED | Analis, Baseline §2 | BR-005, BR-024 |
| BRL-OPS-02 | Seluruh waktu bisnis (mulai ujian, submit, pembayaran, publikasi) dicatat dengan waktu server dalam UTC dan ditampilkan dalam WIB dengan label zona waktu (WV-33) | RECOMMENDED | Analis | BR-013, BR-016 |
| BRL-OPS-03 | Aksi kritis (ubah harga, verifikasi pembayaran manual, kunci paket soal, publikasi ranking, perpanjangan waktu, anulir soal, penyesuaian poin loyalty) wajib tercatat di audit log beserta alasan | CONFIRMED | Brief | BR-027 |
| BRL-OPS-04 | Tidak tersedia bantuan teknis live saat ujian. Informasi bantuan disediakan melalui buku panduan event, FAQ, dan halaman persiapan ujian | PROVISIONAL | PDF D5 | BR-031 |
| BRL-OPS-05 | Keputusan panitia atas hasil yang telah dipublikasikan bersifat final; tidak ada mekanisme banding | PROVISIONAL | PDF D2 | BR-032 |
| BRL-OPS-06 | Penanganan gangguan sistemik (bukan gangguan perangkat/jaringan peserta) dapat berupa perpanjangan waktu oleh Super Admin dengan alasan tercatat. Kriteria gangguan dan bentuk kompensasi TBD | TBD (DEC-34) | Analis | BR-013, BR-031 |
| BRL-OPS-07 | Ranking nilai olimpiade dan leaderboard loyalty point adalah dua entitas terpisah dan tidak saling memengaruhi | CONFIRMED | Brief, FC-03 | BR-016, BR-023 |
| BRL-OPS-08 | Pembayaran pendaftaran VIP dan pembelian merchandise adalah dua proses terpisah. Orderonline.id hanya digunakan untuk merchandise | CONFIRMED | FC-04, FC-05 | BR-009, BR-021 |

---

## 14. Registration & Payment Business Rules

### 14.1 Registrasi Akun

| BRL ID | Aturan | Status | Sumber | BR |
|---|---|---|---|---|
| BRL-REG-01 | Data wajib registrasi: email, nama lengkap, alamat lengkap, nomor WhatsApp, asal sekolah/kampus, password | CONFIRMED | FC-02 | BR-002 |
| BRL-REG-02 | Satu email hanya untuk satu akun (case-insensitive) | RECOMMENDED | Analis | BR-002 |
| BRL-REG-03 | Nomor WhatsApp wajib format Indonesia dan dinormalisasi ke format +62. Verifikasi OTP WhatsApp tidak diwajibkan | RECOMMENDED | Analis | BR-002 |
| BRL-REG-04 | Asal sekolah/kampus diisi sebagai teks bebas dan tidak diverifikasi | PROVISIONAL | PDF B3 | BR-002 |
| BRL-REG-05 | Akun harus terverifikasi email sebelum dapat mendaftar event | RECOMMENDED | Analis | BR-003 |
| BRL-REG-06 | Password minimal 8 karakter dan tidak termasuk daftar password umum; disimpan dalam bentuk hash | RECOMMENDED | Analis | BR-003 |
| BRL-REG-07 | Peserta memilih jenjang (dan kelas/semester) pada profil/pendaftaran. Tidak ada validasi usia; jenjang dideklarasikan sendiri oleh peserta | RECOMMENDED (field, DEC-16) / PROVISIONAL (tanpa validasi usia, DEC-28) | PDF A6, Analis | BR-004, BR-006 |
| BRL-REG-08 | Peserta menyetujui syarat & ketentuan dan kebijakan privasi saat registrasi; untuk peserta di bawah umur disertai pernyataan persetujuan orang tua/wali | RECOMMENDED (DEC-27) | Analis | BR-030 |

### 14.2 Pendaftaran Event

| BRL ID | Aturan | Status | Sumber | BR |
|---|---|---|---|---|
| BRL-REG-09 | Urutan pendaftaran mengikuti flowchart: pilih event → baca buku panduan → pilih mapel → pilih jenis pendaftaran → Gratis (lengkapi syarat) / VIP (bayar) → My Competition | CONFIRMED | FC-04 | BR-005–BR-008 |
| BRL-REG-10 | Satu peserta hanya memiliki satu pendaftaran per event | RECOMMENDED | Analis | BR-006 |
| BRL-REG-11 | Mapel yang dapat dipilih hanya mapel aktif pada event untuk jenjang peserta | CONFIRMED | PDF A4, Brief | BR-006 |
| BRL-REG-12 | Batas mapel: Gratis maksimal 5, VIP maksimal 5; nilai dapat dikonfigurasi per event | PROVISIONAL | PDF B2 | BR-006 |
| BRL-REG-13 | Pendaftaran Gratis aktif setelah syarat Gratis dinyatakan terpenuhi (otomatis atau review panitia, sesuai konfigurasi event). Isi syarat TBD | PROVISIONAL / TBD (DEC-09) | PDF B1 | BR-007 |
| BRL-REG-14 | Pendaftaran VIP aktif setelah pembayaran berstatus PAID | PROVISIONAL | PDF B1 | BR-008 |
| BRL-REG-15 | Benefit VIP dibanding Gratis belum didefinisikan (batas mapel sama) | TBD (DEC-10) | — | BR-008 |
| BRL-REG-16 | Pilihan mapel terkunci sejak pendaftaran aktif (Gratis disetujui/VIP PAID); waktu kunci final TBD | TBD (DEC-30) | Analis | BR-006 |
| BRL-REG-17 | Perpindahan Gratis → VIP tidak didukung pada rilis awal | TBD (DEC-29) | Analis | BR-007, BR-008 |
| BRL-REG-18 | Pendaftaran ditutup sesuai tanggal tutup event yang ditetapkan panitia | RECOMMENDED | Analis | BR-005 |

### 14.3 Pembayaran VIP

| BRL ID | Aturan | Status | Sumber | BR |
|---|---|---|---|---|
| BRL-PAY-01 | Harga VIP kerja Rp30.000 per pendaftaran event, dapat diubah panitia per event. Rancangan sebelumnya Rp100.000 tidak dipakai | PROVISIONAL / CONFLICT (DEC-02) | PDF B1 | BR-008 |
| BRL-PAY-02 | Basis harga (per paket pendaftaran atau per mapel) | TBD (DEC-02) | — | BR-008 |
| BRL-PAY-03 | Metode pembayaran VIP: QRIS by Dana. Mekanisme teknis (QRIS statis + verifikasi manual, atau QRIS dinamis + webhook) TBD. Virtual Account dari rancangan sebelumnya tidak termasuk kecuali disetujui | PROVISIONAL / TBD (DEC-06) | PDF B4 | BR-009 |
| BRL-PAY-04 | Status pembayaran: PENDING, PROCESSING, PAID, FAILED, EXPIRED, CANCELLED. Hanya transisi yang diizinkan yang dapat terjadi; PAID bersifat final | CONFIRMED | Brief | BR-009 |
| BRL-PAY-05 | Status PAID hanya ditetapkan dari (a) webhook provider yang lolos verifikasi signature dan dikonfirmasi inquiry, atau (b) verifikasi manual staf berwenang dengan bukti mutasi dan audit log. Redirect, tangkapan layar, atau klaim peserta tidak pernah mengubah status | CONFIRMED | Brief | BR-009 |
| BRL-PAY-06 | Tidak ada refund dalam kondisi apa pun. Kebijakan ditampilkan sebelum pembayaran dan disetujui peserta | PROVISIONAL | PDF B6 | BR-009 |
| BRL-PAY-07 | Tagihan PENDING kedaluwarsa setelah batas waktu (durasi TBD); peserta dapat membuat tagihan baru | RECOMMENDED | Analis | BR-009 |
| BRL-PAY-08 | Satu pendaftaran hanya boleh memiliki satu pembayaran PAID. Pembayaran ganda dicatat untuk penanganan manual panitia (tanpa refund otomatis) | RECOMMENDED | Analis | BR-009 |
| BRL-PAY-09 | Setiap transaksi memiliki nomor referensi unik dan invoice yang dapat diunduh | RECOMMENDED | Analis | BR-009 |
| BRL-PAY-10 | Pihak yang menanggung biaya transaksi (MDR) | TBD | — | BR-009 |
| BRL-PAY-11 | Voucher belum berlaku | TBD (DEC-19) | PDF B5 | BR-010 |
| BRL-PAY-12 | Panitia melakukan rekonsiliasi transaksi sistem dengan laporan provider minimal sekali setelah pendaftaran ditutup | RECOMMENDED | Analis | BR-009, BR-026 |

---

## 15. Competition Business Rules

| BRL ID | Aturan | Status | Sumber | BR |
|---|---|---|---|---|
| BRL-CMP-01 | Setiap event terdiri atas 1 babak tanpa kuota kelulusan. Rancangan 3 babak (penyisihan, semifinal, final) tidak dipakai | PROVISIONAL (DEC-01) | PDF C1, C4 | BR-005 |
| BRL-CMP-02 | Setiap event memiliki buku panduan yang dapat dibaca/diunduh sebelum memilih mapel | CONFIRMED | FC-04 | BR-005 |
| BRL-CMP-03 | Event dilaksanakan di akhir bulan; tanggal pasti, frekuensi, dan pengaturan jadwal untuk hingga 5 mapel per peserta TBD | PROVISIONAL / TBD (DEC-11, DEC-18) | PDF C7 | BR-005, BR-013 |
| BRL-CMP-04 | Jumlah soal per mapel: 30. Rancangan 50 soal tidak dipakai | PROVISIONAL (DEC-03) | PDF C2 | BR-012 |
| BRL-CMP-05 | Durasi: 120 menit untuk semua jenjang, kecuali Penalaran 90 menit. Rancangan 90 menit untuk semua tidak dipakai | PROVISIONAL (DEC-05) | PDF C3 | BR-013 |
| BRL-CMP-06 | Nomor soal tetap per tingkat kesulitan: No. 1–8 Easy, No. 9–16 Medium, No. 17–24 Hard, No. 25–30 Very Hard | PROVISIONAL | PDF C5 | BR-012 |
| BRL-CMP-07 | Paket soal hanya dapat dikunci bila jumlah soal dan komposisi tingkat kesulitan sesuai aturan event; paket terkunci tidak dapat diubah | CONFIRMED (validasi) | Brief | BR-012 |
| BRL-CMP-08 | Tipe soal kerja: pilihan ganda dengan satu jawaban benar; jumlah opsi dan dukungan gambar/rumus TBD | TBD (DEC-14) | Analis | BR-012 |
| BRL-CMP-09 | Urutan soal tidak diacak karena nomor terikat tingkat kesulitan; pengacakan urutan opsi jawaban opsional | RECOMMENDED (opsi: TBD) | PDF C5, Analis | BR-014 |
| BRL-CMP-10 | Waktu mulai dan batas akhir setiap sesi ditentukan server; batas akhir = waktu mulai + durasi, tidak melewati akhir jendela ujian mapel | RECOMMENDED | Brief | BR-013 |
| BRL-CMP-11 | Sesi yang melewati batas akhir otomatis dikumpulkan oleh sistem; jawaban yang diterima setelah batas akhir (di luar grace period jaringan, TBD) ditolak | CONFIRMED (auto-submit) / TBD (grace, DEC-33) | Brief | BR-013 |
| BRL-CMP-12 | Peserta dapat melanjutkan sesi setelah refresh/putus koneksi; waktu tetap berjalan selama terputus | CONFIRMED | Brief | BR-013, BR-031 |
| BRL-CMP-13 | Satu sesi ujian per peserta per mapel; sesi yang telah dikumpulkan tidak dapat dibuka kembali | RECOMMENDED | Analis | BR-013 |
| BRL-CMP-14 | Single active session (satu perangkat aktif per sesi ujian) | TBD (DEC-24) | Brief | BR-014 |
| BRL-CMP-15 | Aktivitas pindah tab/keluar halaman dicatat sebagai bukti, bukan sebagai pencegahan. Sistem tidak menjamin tidak terjadi kecurangan | CONFIRMED (pencatatan) | Brief | BR-014 |
| BRL-CMP-16 | Konsekuensi pelanggaran (peringatan, auto-submit, diskualifikasi, review panitia) | TBD (DEC-07) | — | BR-014 |
| BRL-CMP-17 | Kunci jawaban tidak pernah dikirim ke perangkat peserta | CONFIRMED | Brief | BR-014 |

---

## 16. Scoring & Ranking Rules

### 16.1 Scoring

| BRL ID | Aturan | Status | Sumber | BR |
|---|---|---|---|---|
| BRL-SCR-01 | Bobot poin per tingkat kesulitan: Easy 2, Medium 3, Hard 4, Very Hard 5 | PROVISIONAL | PDF C5 | BR-015 |
| BRL-SCR-02 | Jawaban benar mendapat poin sesuai tingkat kesulitan; jawaban salah dan kosong mendapat 0; tidak ada nilai negatif | PROVISIONAL | PDF D1 | BR-015 |
| BRL-SCR-03 | Nilai maksimum per mapel = 102 (8×2 + 8×3 + 8×4 + 6×5). Brief menyebut 98; angka tersebut tidak sesuai komposisi pada PDF. Sistem menghitung nilai maksimum dari aturan scoring, tidak memakai angka tetap | CONFLICT (DEC-04) | PDF C5 | BR-015 |
| BRL-SCR-04 | Tidak ada koreksi nilai manual per peserta; nilai sepenuhnya dihitung dari kunci jawaban | PROVISIONAL | PDF D1 | BR-015 |
| BRL-SCR-05 | Soal yang terbukti bermasalah (kunci salah/soal cacat) dapat dianulir oleh Super Admin sebelum publikasi, diikuti rescore seluruh peserta mapel tersebut dengan aturan anulir yang sama (mis. semua dianggap benar atau soal dihapus dari perhitungan). Perlakuan anulir TBD | RECOMMENDED (DEC-23) | Analis | BR-015, BR-027 |
| BRL-SCR-06 | Scoring dihitung otomatis setelah submit; hasil memiliki versi aturan scoring dan dapat dihitung ulang dengan hasil identik | RECOMMENDED | Analis | BR-015 |
| BRL-SCR-07 | Nilai disimpan sebagai poin mentah (bukan skala 0–100). Konversi skala, bila dibutuhkan, TBD | RECOMMENDED | Analis | BR-015 |

### 16.2 Ranking & Tie-Breaker

| BRL ID | Aturan | Status | Sumber | BR |
|---|---|---|---|---|
| BRL-RNK-01 | Ranking diurutkan berdasarkan total poin tertinggi | PROVISIONAL | PDF C6 | BR-016 |
| BRL-RNK-02 | Jika poin sama, peringkat lebih tinggi diberikan kepada durasi penyelesaian tercepat. Durasi kerja = waktu submit (server) − waktu mulai sesi peserta (server) | PROVISIONAL / TBD (titik mulai, DEC-13) | PDF C6 | BR-016 |
| BRL-RNK-03 | Waktu browser tidak pernah dipakai untuk ranking | CONFIRMED | Brief | BR-016 |
| BRL-RNK-04 | Jika poin dan durasi identik (resolusi milidetik), aturan lanjutan TBD (opsi: jumlah benar Very Hard terbanyak, peringkat bersama) | TBD (DEC-13) | — | BR-016 |
| BRL-RNK-05 | Lingkup ranking kerja: per event per mapel per jenjang. Ranking agregat lintas mapel TBD | TBD (DEC-12) | Analis | BR-016 |
| BRL-RNK-06 | Jumlah dan kategori juara per lingkup ranking | TBD (DEC-12) | PDF D4 | BR-016, BR-019 |
| BRL-RNK-07 | Peserta yang tidak memulai ujian tidak masuk ranking; peserta yang dikumpulkan otomatis tetap masuk ranking dengan durasi = durasi penuh | RECOMMENDED | Analis | BR-016 |
| BRL-RNK-08 | Ranking disimpan sebagai snapshot berversi; hanya satu snapshot berstatus PUBLISHED per lingkup | RECOMMENDED | Analis | BR-016, BR-027 |
| BRL-RNK-09 | Ranking dipublikasikan satu hari setelah pelaksanaan dan dapat dilihat di dashboard | PROVISIONAL | PDF C8 | BR-017 |
| BRL-RNK-10 | Bila publikasi di web belum siap, hasil dapat dibagikan melalui spreadsheet. Spreadsheet wajib berasal dari ekspor snapshot sistem, bukan diolah manual | PROVISIONAL (fallback) / RECOMMENDED (sumber ekspor) | PDF C8 | BR-017, BR-026 |
| BRL-RNK-11 | Peserta tidak dapat melihat nilai/ranking sebelum publikasi. Visibilitas kunci jawaban/pembahasan setelah publikasi TBD | TBD (DEC-26) | Analis | BR-017 |
| BRL-RNK-12 | Hasil terpublikasi bersifat final; tidak ada banding | PROVISIONAL | PDF D2 | BR-032 |

---

## 17. Certificate Business Rules

| BRL ID | Aturan | Status | Sumber | BR |
|---|---|---|---|---|
| BRL-CRT-01 | Semua peserta mendapat sertifikat partisipasi | PROVISIONAL | PDF D3 | BR-018 |
| BRL-CRT-02 | Definisi "peserta" yang berhak sertifikat (terdaftar saja atau wajib menyelesaikan ujian) | TBD (DEC-25) | — | BR-018 |
| BRL-CRT-03 | Sertifikat diterbitkan per mapel yang diikuti atau satu per event | TBD (DEC-25); nilai kerja per mapel | — | BR-018 |
| BRL-CRT-04 | Pemenang mendapat sertifikat/piagam juara sesuai kategori juara (DEC-12) | PROVISIONAL | PDF D4 | BR-019 |
| BRL-CRT-05 | Sertifikat diterbitkan setelah ranking dipublikasikan dan dapat diunduh di website dalam format PDF | CONFIRMED (unduh) / RECOMMENDED (urutan) | FC-08 | BR-018, BR-019 |
| BRL-CRT-06 | Setiap sertifikat memiliki nomor unik dan kode/QR verifikasi yang dapat dicek publik | RECOMMENDED | Analis | BR-020 |
| BRL-CRT-07 | Data nama pada sertifikat diambil dari profil peserta pada saat penerbitan; perubahan nama setelah terbit memerlukan penerbitan ulang oleh panitia dengan audit log | RECOMMENDED | Analis | BR-018 |
| BRL-CRT-08 | Template menggunakan branding client yang sudah ada; tidak membuat identitas visual baru | CONFIRMED | PDF A2 | BR-018 |
| BRL-CRT-09 | Perbedaan sertifikat Gratis dan VIP | TBD (DEC-10) | — | BR-018 |

---

## 18. Merchandise & Loyalty Business Rules

### 18.1 Merchandise

| BRL ID | Aturan | Status | Sumber | BR |
|---|---|---|---|---|
| BRL-MER-01 | Merchandise diakses dari dashboard melalui Menu Merchandise → Product Merchandise → pengalihan ke Orderonline.id | CONFIRMED | FC-05 | BR-021 |
| BRL-MER-02 | Checkout, pembayaran, dan pemrosesan pesanan merchandise dilakukan di Orderonline.id, terpisah dari pembayaran VIP | CONFIRMED | FC-05 | BR-021 |
| BRL-MER-03 | Panitia mengelola katalog: nama, foto, harga tampilan, deskripsi, URL checkout Orderonline.id, status aktif | CONFIRMED (katalog) | Brief | BR-021 |
| BRL-MER-04 | Harga yang mengikat adalah harga di Orderonline.id; harga di katalog bersifat informasi | RECOMMENDED | Analis | BR-021 |
| BRL-MER-05 | Setelah mengunduh sertifikat, peserta ditawari "Upgrade Merchandise"; pilihan Tidak kembali ke dashboard | CONFIRMED (alur) | FC-09 | BR-022 |
| BRL-MER-06 | Isi penawaran "Upgrade Merchandise" (produk khusus, bundel, sertifikat fisik) | TBD (DEC-20) | — | BR-022 |
| BRL-MER-07 | Status dan riwayat pesanan hanya ditampilkan bila Orderonline.id menyediakan API/webhook yang dapat diakses | TBD (DEC-20) | Brief | BR-021 |

### 18.2 Loyalty Point

| BRL ID | Aturan | Status | Sumber | BR |
|---|---|---|---|---|
| BRL-LOY-01 | Leaderboard poin loyalti dapat diakses dari dashboard dan menampilkan live count dari seluruh peserta | CONFIRMED (alur) | FC-06 | BR-023 |
| BRL-LOY-02 | Leaderboard loyalty terpisah dari ranking nilai olimpiade; poin loyalty tidak memengaruhi nilai atau ranking | CONFIRMED | Brief | BR-023 |
| BRL-LOY-03 | Sumber perolehan poin, nilai poin per aktivitas, dan masa berlaku poin | TBD (DEC-15) | — | BR-023 |
| BRL-LOY-04 | Setiap perubahan poin dicatat sebagai transaksi ledger yang tidak dapat diubah atau dihapus; saldo dihitung dari ledger | RECOMMENDED | Analis | BR-023 |
| BRL-LOY-05 | Penyesuaian poin manual hanya oleh Panitia/Super Admin dengan alasan wajib dan audit log | RECOMMENDED | Analis | BR-023, BR-027 |
| BRL-LOY-06 | Poin diberikan oleh sistem berdasarkan peristiwa terverifikasi (mis. pembayaran PAID, ujian disubmit), bukan klaim peserta; satu peristiwa hanya menghasilkan satu transaksi | RECOMMENDED (bergantung DEC-15) | Analis | BR-023 |
| BRL-LOY-07 | Pengumuman pemenang loyalty dilakukan panitia melalui Instagram dan kontak via WhatsApp secara manual; sistem menyediakan ekspor leaderboard | CONFIRMED (kanal) / RECOMMENDED (ekspor) | FC-06 | BR-023 |
| BRL-LOY-08 | Makna "Pesanan Diproses" pada alur loyalty (penukaran hadiah/pemrosesan hadiah) | TBD (DEC-21) | FC-06 | BR-023 |
| BRL-LOY-09 | Penukaran poin menjadi merchandise/diskon | TBD (DEC-15) | — | BR-023 |

---

## 19. Operational Requirements

| OPR ID | Kebutuhan Operasional | Pelaku | Status | BR |
|---|---|---|---|---|
| OPR-01 | Panitia menyiapkan event (harga, batas mapel, jadwal per mapel, buku panduan, syarat Gratis) paling lambat sebelum pendaftaran dibuka. Tenggat persiapan TBD | Panitia | RECOMMENDED | BR-005 |
| OPR-02 | Examiner menyelesaikan dan mengunci paket soal setiap event-mapel sebelum H-3 pelaksanaan (usulan) | Examiner, Super Admin | RECOMMENDED — perlu disepakati | BR-012 |
| OPR-03 | Review syarat Gratis diselesaikan maksimal 2×24 jam sejak diajukan (usulan) dan sebelum pendaftaran ditutup | Panitia | RECOMMENDED — perlu disepakati | BR-007 |
| OPR-04 | Bila pembayaran diverifikasi manual (DEC-06), panitia memverifikasi minimal 1× per hari kerja dan seluruh transaksi selesai sebelum pendaftaran ditutup | Panitia | TBD (DEC-06) | BR-009 |
| OPR-05 | Load test dan simulasi kompetisi dilakukan sebelum event pertama dan sebelum setiap event dengan perubahan kapasitas signifikan | Tim pengembang | CONFIRMED (brief) | BR-028 |
| OPR-06 | Pada hari ujian, Super Admin dan tim teknis memantau dashboard monitoring selama seluruh jendela ujian, meskipun tidak ada bantuan teknis live untuk peserta | Super Admin, Tim teknis | RECOMMENDED | BR-013, BR-031 |
| OPR-07 | Panitia meninjau snapshot ranking sebelum publikasi H+1 | Panitia | RECOMMENDED | BR-016, BR-017 |
| OPR-08 | Sertifikat digenerate dan tersedia ≤ 24 jam setelah publikasi ranking (usulan) | Panitia, Sistem | RECOMMENDED — perlu disepakati | BR-018, BR-019 |
| OPR-09 | Pengumuman jadwal, perubahan, dan hasil disampaikan melalui halaman pengumuman, dashboard, dan email | Panitia | RECOMMENDED (DEC-17) | BR-025 |
| OPR-10 | Rekonsiliasi pembayaran dengan laporan provider setelah pendaftaran ditutup dan setelah event | Panitia | RECOMMENDED | BR-009, BR-026 |
| OPR-11 | Backup data harian dan sebelum/sesudah setiap jendela ujian, dengan uji pemulihan berkala | Tim teknis | RECOMMENDED | BR-027 |
| OPR-12 | Akses staf ditinjau ulang setiap event; akun staf yang tidak aktif dinonaktifkan | Super Admin | RECOMMENDED | BR-024 |
| OPR-13 | Buku panduan event dan FAQ memuat petunjuk perangkat, jaringan, zona waktu, dan langkah saat koneksi terputus (pengganti bantuan teknis live) | Panitia | RECOMMENDED | BR-031 |

---

## 20. Business Risks

Skala Probabilitas (P) dan Dampak (D) 1–5; Skor = P × D. Rincian mitigasi teknis terdapat pada Risk Register (07-PROJECT-PLANNING/Risk-Register.md).

| RSK ID | Risiko | P | D | Skor | Dampak Bisnis | Mitigasi Bisnis | Pemilik |
|---|---|---:|---:|---:|---|---|---|
| RSK-01 | Keputusan client tertunda | 4 | 4 | 16 | Jadwal mundur; fitur tidak dapat difinalisasi | Decision register dengan tenggat; parameter configurable | Client, PM |
| RSK-02 | Lonjakan beban saat ujian dimulai | 4 | 5 | 20 | Peserta gagal masuk ujian; reputasi | Load test, paket soal di-cache, penjadwalan bertahap | Tim teknis |
| RSK-03 | Kehilangan jawaban karena jaringan peserta | 4 | 5 | 20 | Sengketa nilai | Autosave idempoten, antrean lokal, recovery sesi | Tim teknis |
| RSK-04 | Verifikasi pembayaran manual tidak skalabel | 3 | 4 | 12 | Peserta VIP tertahan, keluhan | QRIS dinamis + webhook; tenggat verifikasi manual | Client (DEC-06) |
| RSK-05 | Kecurangan tidak dapat dicegah penuh oleh browser | 5 | 3 | 15 | Keadilan dipertanyakan | Log aktivitas, aturan jelas, review panitia, tidak mengklaim anti-cheat penuh | Client (DEC-07) |
| RSK-06 | Kebocoran soal/kunci | 2 | 5 | 10 | Event harus diulang | RBAC examiner, kunci tidak dikirim ke klien, audit akses | Super Admin |
| RSK-07 | Inkonsistensi nilai maksimum/scoring (102 vs 98) | 3 | 5 | 15 | Ranking salah | Validasi komposisi di sistem; konfirmasi DEC-04 | Client |
| RSK-08 | Kepatuhan UU PDP data anak | 2 | 4 | 8 | Sanksi hukum, reputasi | Kebijakan privasi, persetujuan wali, minimisasi data | Client / Legal |
| RSK-09 | Orderonline.id tanpa API | 3 | 2 | 6 | Status pesanan tidak tampil | Rilis awal sebatas katalog + link | Tim teknis |
| RSK-10 | Tanpa bantuan teknis live saat ujian | 4 | 4 | 16 | Peserta yang terkendala tidak tertolong; keluhan | Panduan, halaman persiapan, recovery otomatis, monitoring internal | Client |
| RSK-11 | Sengketa hasil karena gangguan teknis (tanpa banding) | 3 | 4 | 12 | Reputasi, keluhan publik | SOP gangguan sistemik, perpanjangan waktu ber-audit (DEC-34) | Client |
| RSK-12 | Spreadsheet fallback diolah manual | 3 | 4 | 12 | Hasil berbeda antarkanal | Spreadsheet wajib dari ekspor snapshot | Panitia |
| RSK-13 | Puncak beban dari jadwal 5 mapel | 3 | 4 | 12 | Beberapa puncak beban per hari | Penjadwalan per mapel dengan simulasi (DEC-11) | Client, Tim teknis |
| RSK-14 | Flowchart terpotong/elemen terlewat | 3 | 3 | 9 | Requirement terlewat | Minta ekspor penuh Figma (DEC-31) | Client |
| RSK-15 | Ketergantungan provider pembayaran (Dana/QRIS) | 3 | 4 | 12 | Pendaftaran VIP terhenti saat provider gangguan | Adapter provider; fallback verifikasi manual | Tim teknis |
| RSK-16 | Serangan DDoS/bot saat registrasi & ujian | 2 | 5 | 10 | Layanan tidak tersedia | CDN/WAF, rate limiting, CAPTCHA registrasi | Tim teknis |
| RSK-17 | Mekanisme loyalty dapat dimanipulasi | 3 | 3 | 9 | Leaderboard tidak kredibel | Ledger immutable, poin dari peristiwa terverifikasi | Tim teknis |
| RSK-18 | Kapasitas 3.000 belum terbukti | 3 | 5 | 15 | Event gagal | Load test bertahap hingga 4.500 VU sebelum go-live | Tim teknis |
| RSK-19 | Akses perangkat/jaringan lemah di daerah | 4 | 3 | 12 | Peserta tertinggal | Halaman ringan, mobile-first, payload kecil | Tim teknis |
| RSK-20 | Kesalahan zona waktu WIB/WITA/WIT | 3 | 3 | 9 | Peserta terlambat | Label zona waktu di semua jadwal, UTC di server | Tim teknis, Panitia |

---

## 21. Assumptions & Constraints

### 21.1 Assumptions

ID asumsi lokal (A-nn) berikut akan dikonsolidasikan ke Assumption Register pada Decision Register.

| ID | Asumsi | Dasar | Dampak bila Salah |
|---|---|---|---|
| A-01 | Catatan client pada PDF dapat dipakai sebagai nilai kerja selama belum ada keputusan final | PDF menyatakan belum final; brief meminta dokumentasi berjalan | Perubahan konfigurasi dan dokumen |
| A-02 | "Satu kali kompetisi" berarti satu babak per event tanpa kualifikasi | PDF C1, C4 | Perlu modul kualifikasi & multi-babak |
| A-03 | Satu event dapat memuat seluruh jenjang, masing-masing dengan mapelnya | PDF A3, A4 | Struktur event per jenjang |
| A-04 | Peserta mendaftar satu jenjang per event | Analis | Validasi pendaftaran |
| A-05 | Harga VIP berlaku per pendaftaran (paket hingga 5 mapel) | Analis (DEC-02) | Perhitungan tagihan |
| A-06 | Soal berbentuk pilihan ganda dengan satu jawaban benar | Analis (DEC-14) | Struktur soal & scoring |
| A-07 | Pengumuman IG/WA untuk loyalty dilakukan manual oleh panitia | FC-06 | Integrasi API media sosial |
| A-08 | Orderonline.id diakses melalui tautan produk (redirect), tanpa integrasi API | FC-05 | Modul pesanan |
| A-09 | Peserta memiliki email aktif | Analis | Verifikasi & pemulihan akun |
| A-10 | Angka 3.000 adalah target peserta ujian bersamaan pada satu waktu | Brief (DEC-08) | Ukuran infrastruktur & biaya |
| A-11 | Branding client tersedia dalam format digital yang dapat dipakai untuk website dan sertifikat | PDF A2 | Jadwal desain |

### 21.2 Constraints

| ID | Batasan | Sumber |
|---|---|---|
| C-01 | Tidak ada refund | PDF B6 |
| C-02 | Tidak ada banding dan koreksi nilai manual | PDF D1, D2 |
| C-03 | Tidak ada bantuan teknis live saat ujian | PDF D5 |
| C-04 | Pembayaran VIP menggunakan QRIS by Dana | PDF B4 |
| C-05 | Merchandise melalui Orderonline.id | FC-05 |
| C-06 | Branding tidak boleh diubah/dibuat baru | PDF A2, Brief |
| C-07 | Platform berbasis web; harus dapat dipakai di smartphone | Brief |
| C-08 | Browser tidak dapat mencegah kecurangan secara penuh | Brief |
| C-09 | Kapasitas harus dibuktikan dengan load test, bukan klaim spesifikasi | Brief |
| C-10 | Kepatuhan UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi | Regulasi |

---

## 22. Open Issues & Decisions

Seluruh keputusan berikut dimiliki client kecuali dinyatakan lain. Kolom "Blocking" menunjukkan BR yang tidak dapat difinalisasi tanpa keputusan tersebut.

| DEC | Keputusan | Nilai Kerja | Status | Blocking | Prioritas |
|---|---|---|---|---|---|
| DEC-01 | Struktur babak | 1 babak, tanpa kualifikasi | PROVISIONAL | BR-005 | Tinggi |
| DEC-02 | Harga & basis harga VIP | Rp30.000 per pendaftaran | PROVISIONAL / TBD (basis) | BR-008, BR-009 | Tinggi |
| DEC-03 | Jumlah soal | 30 | PROVISIONAL | BR-012 | Tinggi |
| DEC-04 | Komposisi & nilai maksimum | 8/8/8/6 → 102 | CONFLICT (brief 98) | BR-015 | Tinggi |
| DEC-05 | Durasi | 120 / Penalaran 90 | PROVISIONAL | BR-013 | Tinggi |
| DEC-06 | Mekanisme QRIS by Dana | — | TBD | BR-009 | Tinggi |
| DEC-07 | Sanksi pelanggaran ujian | Catat + peringatan | TBD | BR-014 | Tinggi |
| DEC-08 | Makna angka 3.000 | Target concurrent | TBD | BR-028 | Tinggi |
| DEC-09 | Syarat Gratis | Mekanisme generik | TBD | BR-007 | Tinggi |
| DEC-10 | Benefit VIP | — | TBD | BR-008 | Tinggi |
| DEC-11 | Jadwal & mode waktu, pengaturan 5 mapel | Akhir bulan | TBD | BR-005, BR-013 | Tinggi |
| DEC-12 | Lingkup ranking & jumlah juara | Per event-mapel | TBD | BR-016, BR-019 | Tinggi |
| DEC-13 | Titik mulai tie-breaker & tie-breaker lanjutan | started_at sesi peserta | TBD | BR-016 | Tinggi |
| DEC-14 | Tipe & format soal | Pilihan ganda 1 jawaban | TBD | BR-012 | Tinggi |
| DEC-15 | Mekanisme loyalty point | — | TBD | BR-023 | Sedang |
| DEC-16 | Field jenjang & kelas | Ditambahkan | RECOMMENDED | BR-002, BR-006 | Tinggi |
| DEC-17 | Kanal notifikasi otomatis | Email + in-app | TBD | BR-025 | Sedang |
| DEC-18 | Tanggal event & anggaran | Akhir bulan | TBD | BR-005, BR-028 | Tinggi |
| DEC-19 | Voucher | Ditunda | TBD | BR-010 | Rendah |
| DEC-20 | Makna "Tawaran Upgrade Merchandise" & API Orderonline | Link keluar | TBD | BR-021, BR-022 | Sedang |
| DEC-21 | Makna "Pesanan Diproses" pada alur loyalty | — | TBD | BR-023 | Sedang |
| DEC-22 | Domain aksarachampions.com vs nama Aksara Champion | aksarachampions.com | TBD | BR-001 | Sedang |
| DEC-23 | Anulir soal bermasalah + rescore | Hanya Super Admin, ber-audit | RECOMMENDED | BR-015, BR-032 | Sedang |
| DEC-24 | Single active session ujian | Aktif | TBD | BR-014 | Sedang |
| DEC-25 | Sertifikat per mapel/per event & syarat partisipasi | Per mapel, wajib submit | TBD | BR-018 | Sedang |
| DEC-26 | Visibilitas hasil | Skor + rincian per tingkat | TBD | BR-017 | Sedang |
| DEC-27 | Persetujuan wali & kebijakan privasi | Ditambahkan | RECOMMENDED | BR-030 | Sedang |
| DEC-28 | Validasi usia | Tidak ada | PROVISIONAL | BR-006 | Rendah |
| DEC-29 | Upgrade Gratis → VIP | Tidak didukung | TBD | BR-007, BR-008 | Rendah |
| DEC-30 | Kapan pilihan mapel terkunci | Saat aktif (disetujui/PAID) | TBD | BR-006 | Sedang |
| DEC-31 | Ekspor penuh flowchart Figma | — | TBD | Seluruh BR | Sedang |
| DEC-32 | Peran FINANCE terpisah | Tidak (izin di PANITIA) | RECOMMENDED | BR-024 | Rendah |
| DEC-33 | Grace period jaringan setelah deadline | 30 detik | TBD | BR-013 | Sedang |
| DEC-34 | Perpanjangan waktu saat gangguan | Hanya Super Admin untuk gangguan sistemik | TBD | BR-013, BR-031 | Sedang |

---

## 23. Business Acceptance Criteria

Sistem dinyatakan memenuhi kebutuhan bisnis apabila seluruh kriteria berikut terpenuhi pada UAT dan simulasi kompetisi.

| BAC ID | Kriteria | BR | Cara Verifikasi |
|---|---|---|---|
| BAC-01 | Peserta baru dapat menyelesaikan alur FC-01 → FC-04 (registrasi hingga My Competition) di smartphone dan desktop tanpa bantuan panitia | BR-002, BR-005–BR-011, BR-029 | UAT skenario end-to-end |
| BAC-02 | Seluruh elemen flowchart client (FC-01 s.d. FC-09) tersedia dalam sistem | Semua | Checklist flowchart |
| BAC-03 | Pendaftaran Gratis hanya aktif setelah syarat terpenuhi; VIP hanya aktif setelah PAID terverifikasi | BR-007–BR-009 | Uji fungsional + uji negatif |
| BAC-04 | Status pembayaran tidak dapat diubah oleh redirect, manipulasi request, atau webhook tanpa signature valid | BR-009 | Payment & security testing |
| BAC-05 | Parameter event (harga, batas mapel, jumlah soal, durasi, bobot, jadwal) dapat diubah dari admin tanpa deploy | BR-004, BR-005, BRL-OPS-01 | UAT admin |
| BAC-06 | Paket soal yang tidak sesuai komposisi tidak dapat dikunci | BR-012 | Uji fungsional |
| BAC-07 | Pada simulasi, jawaban yang tersimpan sebelum refresh/putus koneksi tetap ada saat sesi dilanjutkan, dan sisa waktu konsisten dengan waktu server | BR-013, BR-031 | Recovery testing |
| BAC-08 | Sesi otomatis dikumpulkan saat deadline tanpa intervensi | BR-013 | Uji fungsional |
| BAC-09 | Nilai sistem identik dengan perhitungan ulang independen pada sampel ≥ 100 lembar jawaban | BR-015 | UAT rekonsiliasi |
| BAC-10 | Ranking mengikuti poin lalu durasi server, dan dapat direproduksi dari snapshot | BR-016 | Uji fungsional |
| BAC-11 | Hasil hanya terlihat setelah publikasi; ekspor spreadsheet identik dengan dashboard | BR-017, BR-026 | UAT |
| BAC-12 | Semua peserta eligible dapat mengunduh sertifikat dan juara dapat mengunduh piagam; kode verifikasi valid | BR-018–BR-020 | UAT |
| BAC-13 | Tombol beli merchandise membuka Orderonline.id; tawaran upgrade tampil setelah unduh sertifikat | BR-021, BR-022 | UAT |
| BAC-14 | Leaderboard loyalty terpisah dari ranking nilai dan setiap perubahan poin tercatat | BR-023 | UAT (setelah DEC-15) |
| BAC-15 | Pengguna tidak dapat mengakses fungsi di luar perannya | BR-024 | Security testing |
| BAC-16 | Aksi kritis tercatat di audit log | BR-027 | Inspeksi audit log |
| BAC-17 | Load test 3.000 VU memenuhi ambang NFR, dan pengujian headroom 4.500 VU terdokumentasi | BR-028 | Laporan load test |
| BAC-18 | Seluruh keputusan berstatus TBD/CONFLICT yang memblokir fitur rilis telah diputuskan dan didokumentasikan | Semua | Decision Register |

---

## 24. Approval & Sign-off

Dengan menandatangani dokumen ini, para pihak menyatakan bahwa BRD versi 1.0-draft telah direview. Butir yang masih berstatus PROVISIONAL, CONFLICT, atau TBD tetap mengikuti Decision Register dan tidak dianggap disetujui hanya karena dokumen ini ditandatangani, kecuali dinyatakan secara tertulis pada kolom catatan.

| Peran | Nama | Keputusan (Setuju / Setuju dengan catatan / Tolak) | Tanggal | Tanda Tangan | Catatan |
|---|---|---|---|---|---|
| Client / Pemilik Bisnis | | | | | |
| Ketua Panitia | | | | | |
| Perwakilan Examiner | | | | | |
| Product Owner | | | | | |
| Lead Developer / Arsitek | | | | | |
| Tim Analis Proyek | | | | | |
