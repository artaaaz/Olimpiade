# AKSARA CHAMPION — PROJECT ROADMAP

| Atribut | Keterangan |
|---|---|
| Proyek | Aksara Champion — Online Olympiad Platform |
| Dokumen | Project Roadmap |
| Versi | 1.0-draft |
| Tanggal | 9 Desember 2026 |
| Penyusun | Tim Analis Proyek |
| Status | Draft |
| Acuan | 00-AUDIT/Requirement-Baseline.md, Decision-Register.md, Risk-Register.md |

### Revision History

| Versi | Tanggal | Perubahan | Oleh |
|---|---|---|---|
| 1.0-draft | 09-12-2026 | Roadmap berbasis dependency Phase 0–15 | Tim Analis Proyek |

---

## 1. Prinsip Penyusunan Roadmap

1. **Berbasis dependency dan risiko, bukan tanggal.** Durasi tidak ditetapkan karena ruang lingkup final (34 keputusan terbuka) dan kapasitas tim belum diketahui.
2. **Gate keputusan.** Setiap phase memiliki daftar DEC yang wajib berstatus DECIDED sebelum phase dimulai. Jika belum, phase dapat berjalan dengan nilai kerja PROVISIONAL yang configurable, dengan risiko rework dicatat (RSK-01).
3. **Examination engine diprioritaskan.** Reliability dan integritas data ujian (Phase 7–8) menjadi jalur kritis.
4. **Load test dan UAT tidak boleh dipangkas.** Kapasitas 3.000 peserta hanya dianggap terpenuhi setelah Phase 13 lulus (RSK-18).
5. **Phase dapat berjalan paralel** jika dependency terpenuhi (lihat diagram §2).

---

## 2. Diagram Dependency

```mermaid
flowchart TD
    P0[Phase 0<br/>Requirement Audit] --> P1[Phase 1<br/>BRD, PRD & FSD Approval]
    P1 --> P2[Phase 2<br/>UI/UX Design]
    P1 --> P3[Phase 3<br/>Database & Architecture Setup]
    P2 --> P4[Phase 4<br/>Auth & Participant Management]
    P3 --> P4
    P4 --> P5[Phase 5<br/>Registration & Payment]
    P3 --> P6[Phase 6<br/>Competition & Question Management]
    P4 --> P6
    P5 --> P7[Phase 7<br/>Examination Engine]
    P6 --> P7
    P7 --> P8[Phase 8<br/>Scoring & Ranking]
    P8 --> P9[Phase 9<br/>Certificate & Announcement]
    P4 --> P10[Phase 10<br/>Merchandise & Loyalty]
    P5 --> P11[Phase 11<br/>Admin Panel Completion]
    P9 --> P11
    P10 --> P11
    P11 --> P12[Phase 12<br/>Functional & Security Testing]
    P12 --> P13[Phase 13<br/>Load & Stress Testing]
    P13 --> P14[Phase 14<br/>UAT & Competition Simulation]
    P14 --> P15[Phase 15<br/>Production Deployment]

    classDef critical fill:#fde2e2,stroke:#c0392b;
    class P7,P8,P13,P14 critical;
```

Jalur kritis (ditandai merah): Phase 0 → 1 → 3 → 4 → 5/6 → **7 → 8** → 9 → 11 → 12 → **13 → 14** → 15.

Catatan paralelisme:
- Phase 2 dan Phase 3 dapat berjalan bersamaan setelah Phase 1.
- Phase 5 dan Phase 6 dapat berjalan bersamaan setelah Phase 4.
- Phase 10 dapat berjalan paralel dengan Phase 7–9 karena tidak berada pada jalur kritis ujian.
- Pengujian unit dan integrasi berjalan sepanjang Phase 4–11; Phase 12 adalah pengujian menyeluruh.

---

## 3. Gate Keputusan per Phase

```mermaid
flowchart LR
    D1[DEC-31] --> G1((Gate P1))
    D3[DEC-01, DEC-08, DEC-22] --> G3((Gate P3))
    D4[DEC-16, DEC-27, DEC-28, DEC-32] --> G4((Gate P4))
    D5[DEC-02, DEC-06, DEC-09, DEC-10, DEC-29, DEC-30] --> G5((Gate P5))
    D6[DEC-03, DEC-04, DEC-05, DEC-14] --> G6((Gate P6))
    D7[DEC-07, DEC-11, DEC-24, DEC-33, DEC-34] --> G7((Gate P7))
    D8[DEC-12, DEC-13, DEC-23, DEC-26] --> G8((Gate P8))
    D9[DEC-17, DEC-25] --> G9((Gate P9))
    D10[DEC-15, DEC-20, DEC-21] --> G10((Gate P10))
    D13[DEC-18] --> G13((Gate P13-15))
```

---

## 4. Rincian Phase

### PHASE 0 — Requirement Audit

| Aspek | Keterangan |
|---|---|
| Objectives | Mengaudit seluruh sumber (PDF, flowchart, rancangan teknis), mengidentifikasi konflik, gap, aktor, dan risiko |
| Deliverables | Stage-1-Requirement-Audit.md v0.2; Requirement-Baseline.md; daftar pertanyaan klarifikasi |
| Dependencies | Sumber client tersedia (PDF diterima; flowchart diterima terpotong) |
| Decisions required | — |
| Risks | RSK-01, RSK-14 |
| Acceptance criteria | Seluruh butir PDF A1–D5 dan elemen FC-01..FC-09 terpetakan ke requirement dengan status; konflik CF-01..CF-09 tercatat |
| Definition of Done | Audit v0.2 dan baseline dikirim ke client; pertanyaan klarifikasi diterima client |

### PHASE 1 — BRD, PRD & FSD Approval

| Aspek | Keterangan |
|---|---|
| Objectives | Menyusun dan mengesahkan BRD, PRD, FSD, dokumen teknis, QA, RAB, dan perencanaan proyek |
| Deliverables | Seluruh dokumen di folder 01–07; Traceability Matrix; Approval Checklist ditandatangani |
| Dependencies | Phase 0 |
| Decisions required | DEC-31; sebanyak mungkin DEC lain diputuskan pada phase ini |
| Risks | RSK-01, RSK-14 |
| Acceptance criteria | Tidak ada gap BRD→PRD→FSD pada Traceability Matrix; setiap requirement memiliki ID, status, dan test case |
| Definition of Done | Dokumen berstatus Approved (atau Approved with TBD) dan ditandatangani client; daftar TBD tersisa memiliki PIC dan tenggat |

### PHASE 2 — UI/UX Design

| Aspek | Keterangan |
|---|---|
| Objectives | Merancang wireframe dan desain visual berdasarkan flowchart client dan branding yang sudah ada |
| Deliverables | Sitemap; wireframe seluruh halaman UI-PUB/UI-PAR/UI-ADM; desain responsif (mobile & desktop); prototipe alur registrasi–ujian; design system turunan branding client |
| Dependencies | Phase 1; aset branding client (ASM-11) |
| Decisions required | DEC-16, DEC-26 (memengaruhi halaman profil dan hasil) |
| Risks | RSK-14, RSK-19 |
| Acceptance criteria | Seluruh alur FC-01..FC-09 tergambar pada prototipe; desain lulus review aksesibilitas dasar (kontras, ukuran target sentuh) |
| Definition of Done | Desain disetujui client; tidak membuat identitas visual baru di luar branding client |

### PHASE 3 — Database & Architecture Setup

| Aspek | Keterangan |
|---|---|
| Objectives | Menyiapkan fondasi teknis: repositori, environment, skema database, CI/CD, observability dasar |
| Deliverables | Skema 32 tabel (baseline §8) dengan migrasi; environment development & staging; pipeline CI; konfigurasi CDN/WAF dasar; logging & error tracking |
| Dependencies | Phase 1 |
| Decisions required | DEC-01, DEC-08, DEC-22 |
| Risks | RSK-01, RSK-18 |
| Acceptance criteria | Migrasi berjalan bersih di staging; constraint unik dan foreign key sesuai Database-Specification; backup otomatis aktif |
| Definition of Done | Staging dapat di-deploy otomatis dari repositori; restore backup berhasil diuji |

### PHASE 4 — Authentication & Participant Management

| Aspek | Keterangan |
|---|---|
| Objectives | Registrasi, login, verifikasi email, reset password, profil, dashboard peserta, RBAC staf |
| Deliverables | F-004–F-010, F-044 (dasar), F-049; API-AUTH-01..10, API-PART-01..05 |
| Dependencies | Phase 2, Phase 3 |
| Decisions required | DEC-16, DEC-27, DEC-28, DEC-32 |
| Risks | RSK-08, RSK-16 |
| Acceptance criteria | Test case TC-AUTH dan TC-PART prioritas tinggi lulus; email duplikat ditolak; password tersimpan sebagai hash; rate limiting login aktif |
| Definition of Done | Fitur ter-deploy di staging, lulus code review dan unit/integration test |

### PHASE 5 — Registration & Payment

| Aspek | Keterangan |
|---|---|
| Objectives | Alur Pilih Event → Panduan → Pilih Mapel → Jenis Pendaftaran → Gratis/VIP → My Competition (FC-04) |
| Deliverables | F-011–F-017 (F-018 opsional); API-REG-01..09, API-PAY-01..07; integrasi provider QRIS (sandbox) dan verifikasi manual |
| Dependencies | Phase 4 |
| Decisions required | DEC-02, DEC-06, DEC-09, DEC-10, DEC-29, DEC-30 (DEC-19 opsional) |
| Risks | RSK-04, RSK-15 |
| Acceptance criteria | Status PAID hanya berubah melalui webhook terverifikasi/inquiry atau verifikasi manual ber-audit; webhook idempoten; batas 5 mapel tervalidasi server |
| Definition of Done | Uji end-to-end pembayaran sandbox lulus, termasuk skenario gagal, kedaluwarsa, dan webhook ganda |

### PHASE 6 — Competition & Question Management

| Aspek | Keterangan |
|---|---|
| Objectives | Master jenjang & mapel, manajemen event, bank soal, paket soal 30 nomor berbobot |
| Deliverables | F-025–F-028; API-SUBJ-01..05, API-COMP-01..08, API-QST-01..07; scoring rule per event |
| Dependencies | Phase 3, Phase 4 |
| Decisions required | DEC-03, DEC-04, DEC-05, DEC-14 |
| Risks | RSK-06, RSK-07 |
| Acceptance criteria | Paket soal yang tidak sesuai komposisi (nomor 1–8 Easy, 9–16 Medium, 17–24 Hard, 25–30 Very Hard) ditolak oleh validasi; kunci jawaban tidak muncul di respons API peserta |
| Definition of Done | Examiner dapat menyusun, memvalidasi, dan mengunci paket soal di staging |

### PHASE 7 — Examination Engine

| Aspek | Keterangan |
|---|---|
| Objectives | Exam room dengan timer server, autosave idempoten, recovery, auto-submit, log aktivitas |
| Deliverables | F-019–F-024, F-045; API-EXAM-01..08, API-ANS-01..02, API-ADM-08..09; worker auto-submit |
| Dependencies | Phase 5, Phase 6 |
| Decisions required | DEC-07, DEC-11, DEC-24, DEC-33, DEC-34 |
| Risks | RSK-02, RSK-03, RSK-05, RSK-10, RSK-19, RSK-20 |
| Acceptance criteria | Jawaban tidak hilang pada uji refresh, putus koneksi, dan pergantian perangkat; jawaban setelah deadline + grace period ditolak; sesi melewati deadline otomatis disubmit |
| Definition of Done | Seluruh TC-EXAM dan TC-REC prioritas tinggi lulus; uji chaos jaringan dasar dilakukan |

### PHASE 8 — Scoring & Ranking

| Aspek | Keterangan |
|---|---|
| Objectives | Penilaian otomatis deterministik, ranking snapshot berversi, tie-breaker, publikasi H+1, ekspor spreadsheet |
| Deliverables | F-029–F-033, F-051; API-SCR-01..03, API-RNK-01..05 |
| Dependencies | Phase 7 |
| Decisions required | DEC-04, DEC-12, DEC-13, DEC-23, DEC-26 |
| Risks | RSK-07, RSK-11, RSK-12 |
| Acceptance criteria | Hasil scoring cocok dengan perhitungan referensi pada dataset uji; tie-breaker memakai waktu server; ekspor XLSX identik dengan snapshot |
| Definition of Done | Ranking dapat dihitung ulang dengan hasil sama (deterministik) dan setiap publikasi tercatat di audit log |

### PHASE 9 — Certificate & Announcement

| Aspek | Keterangan |
|---|---|
| Objectives | Template, generate massal, unduh, verifikasi sertifikat; pengumuman dan notifikasi |
| Deliverables | F-034–F-036, F-040, F-041; API-CERT-01..06, API-NTF-01..05 |
| Dependencies | Phase 8 |
| Decisions required | DEC-12, DEC-17, DEC-25 |
| Risks | RSK-11 |
| Acceptance criteria | Nomor sertifikat unik; QR mengarah ke halaman verifikasi; generate massal berjalan asinkron tanpa mengganggu layanan lain |
| Definition of Done | Seluruh peserta memenuhi syarat menerima sertifikat pada simulasi |

### PHASE 10 — Merchandise & Loyalty

| Aspek | Keterangan |
|---|---|
| Objectives | Katalog merchandise dan pengalihan ke Orderonline.id (FC-05), tawaran upgrade pasca-sertifikat (FC-09), leaderboard loyalty (FC-06) |
| Deliverables | F-037–F-039; API-MERCH-01..04, API-LOY-01..04; laporan pemeriksaan API Orderonline.id |
| Dependencies | Phase 4 (dapat paralel dengan Phase 7–9) |
| Decisions required | DEC-15, DEC-20, DEC-21 |
| Risks | RSK-09, RSK-17 |
| Acceptance criteria | Alur merchandise sesuai flowchart tanpa menyentuh modul pembayaran VIP; leaderboard loyalty terpisah dari ranking nilai; setiap perubahan poin tercatat di ledger |
| Definition of Done | Alur FC-05, FC-06, FC-09 dapat didemonstrasikan; jika DEC-15 belum diputuskan, modul loyalty ditandai rilis parsial |

### PHASE 11 — Admin Panel Completion

| Aspek | Keterangan |
|---|---|
| Objectives | Melengkapi dashboard admin, manajemen peserta/staf, laporan, audit log, pengaturan |
| Deliverables | F-043, F-044, F-046–F-048; API-ADM-01..07 |
| Dependencies | Phase 5, Phase 9, Phase 10 |
| Decisions required | DEC-32 |
| Risks | RSK-12 |
| Acceptance criteria | Matriks izin peran sesuai Role Permission Matrix; seluruh aksi kritis tercatat di audit log |
| Definition of Done | Panitia dapat menjalankan seluruh operasional event tanpa akses langsung ke database |

### PHASE 12 — Functional & Security Testing

| Aspek | Keterangan |
|---|---|
| Objectives | Pengujian fungsional menyeluruh, API, UI, responsif, pembayaran, dan keamanan |
| Deliverables | Laporan eksekusi Test-Cases; laporan uji keamanan (OWASP Top 10, otorisasi, webhook); daftar defect dan perbaikan |
| Dependencies | Phase 11 |
| Decisions required | — |
| Risks | RSK-05, RSK-06, RSK-16 |
| Acceptance criteria | Tidak ada defect Critical/High terbuka; temuan keamanan High diperbaiki |
| Definition of Done | Laporan uji disetujui QA lead |

### PHASE 13 — Load & Stress Testing

| Aspek | Keterangan |
|---|---|
| Objectives | Membuktikan kapasitas 100 → 500 → 1.000 → 2.000 → 3.000 VU dan headroom 4.500 VU pada environment setara produksi |
| Deliverables | Skrip k6; laporan latensi P95/P99, error rate, CPU/memori, koneksi DB, antrean; rekomendasi sizing final |
| Dependencies | Phase 12; environment setara produksi |
| Decisions required | DEC-08, DEC-11 |
| Risks | RSK-02, RSK-13, RSK-18 |
| Acceptance criteria | Target NFR performa terpenuhi pada 3.000 VU; perilaku sistem pada 4.500 VU terdokumentasi (degradasi terkendali, bukan kehilangan data) |
| Definition of Done | Laporan load test disetujui; tidak ada klaim kapasitas yang melebihi hasil uji |

### PHASE 14 — UAT & Competition Simulation

| Aspek | Keterangan |
|---|---|
| Objectives | Client/panitia menguji alur bisnis dan menjalankan simulasi event lengkap (registrasi → ujian → ranking → sertifikat) |
| Deliverables | Skenario UAT; laporan simulasi; SOP hari ujian dan SOP insiden; panduan peserta & FAQ final |
| Dependencies | Phase 13 |
| Decisions required | DEC-34, DEC-18 |
| Risks | RSK-10, RSK-11, RSK-19, RSK-20 |
| Acceptance criteria | Simulasi dengan peserta uji dari beberapa zona waktu dan jenis perangkat berhasil; UAT sign-off |
| Definition of Done | Dokumen UAT ditandatangani client |

### PHASE 15 — Production Deployment

| Aspek | Keterangan |
|---|---|
| Objectives | Go-live dengan konfigurasi produksi, monitoring, dan rencana rollback |
| Deliverables | Checklist go-live; runbook hari ujian; konfigurasi scale-up hari kompetisi; backup & restore teruji; dashboard monitoring |
| Dependencies | Phase 14 |
| Decisions required | Seluruh DEC blocking telah DECIDED |
| Risks | RSK-02, RSK-16, RSK-18 |
| Acceptance criteria | Smoke test produksi lulus; alert aktif; tim siaga hari ujian ditetapkan |
| Definition of Done | Event pertama berjalan dan laporan pasca-event (post-mortem) disusun |

---

## 5. Faktor Penentu Durasi

Durasi tiap phase belum dapat ditetapkan. Tabel berikut menjelaskan faktor yang harus diketahui sebelum estimasi disusun.

| Faktor | Pengaruh terhadap Durasi | Status Informasi |
|---|---|---|
| Jumlah dan kecepatan keputusan client (DEC-01..DEC-34) | Keputusan yang terlambat menghentikan atau mengulang phase | 0 dari 34 berstatus DECIDED |
| Komposisi dan kapasitas tim (jumlah developer, QA, desainer) | Menentukan paralelisme Phase 5/6 dan 7/10 | Belum diketahui |
| Mekanisme pembayaran (DEC-06) | Onboarding merchant dan integrasi webhook dapat memakan waktu di luar kendali tim | TBD |
| Ketersediaan soal dari examiner | Paket soal untuk setiap jenjang × mapel diperlukan sebelum simulasi | Belum diketahui |
| Ketersediaan aset branding | Menentukan mulai Phase 2 | "Sudah ada", belum diserahkan |
| Hasil load test | Jika target belum tercapai, diperlukan iterasi optimasi dan uji ulang | Belum dilakukan |
| Cakupan rilis awal (MVP vs penuh) | Merchandise dan loyalty dapat dirilis setelah MVP bila disetujui | Belum diputuskan |
| Kesiapan peserta uji untuk simulasi | Memengaruhi Phase 14 | Belum diketahui |

---

## 6. Catatan Jadwal Event "Akhir Bulan"

PDF butir C7 menyebut jadwal ujian "di akhir bulan" tanpa menyebut bulan dan tahun. Tanggal event pertama (DEC-18) harus dibandingkan dengan perkiraan selesainya **Phase 13 (Load & Stress Testing)** dan **Phase 14 (UAT & Competition Simulation)**.

| Kondisi | Rekomendasi |
|---|---|
| Phase 13 dan 14 dapat selesai sebelum tanggal event dengan waktu cadangan untuk perbaikan | Event berjalan sesuai jadwal |
| Phase 13 atau 14 tidak dapat selesai sebelum tanggal event | **Tunda event pertama ke akhir bulan berikutnya** atau setelahnya. Jangan memangkas load test atau UAT, karena kapasitas 3.000 peserta dan keandalan penyimpanan jawaban belum terbukti tanpa kedua phase tersebut (RSK-18, RSK-03) |
| Waktu terbatas tetapi event tidak dapat ditunda | Kurangi cakupan rilis (mis. merchandise dan loyalty dirilis setelah event), bukan mengurangi pengujian. Keputusan ini memerlukan persetujuan client |

---

## 7. Usulan Cakupan Rilis

| Rilis | Cakupan | Catatan |
|---|---|---|
| MVP (event pertama) | Phase 0–9, 11–15: website publik, akun, registrasi Gratis/VIP, pembayaran, bank soal, ujian, scoring, ranking, sertifikat, pengumuman, admin inti | Wajib untuk event berjalan |
| Rilis lanjutan | Phase 10 penuh (status pesanan Orderonline.id bila API tersedia, mekanisme loyalty lengkap), voucher (DEC-19), WhatsApp otomatis (DEC-17) | Merchandise dan loyalty tetap ada sesuai flowchart; hanya urutan rilis yang diusulkan, menunggu persetujuan client |
