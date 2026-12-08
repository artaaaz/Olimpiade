# AKSARA CHAMPION — TEST PLAN

| Atribut | Keterangan |
|---|---|
| Proyek | Aksara Champion — Online Olympiad & Competition Management Platform |
| Dokumen | Test Plan |
| Versi | 1.0-draft |
| Tanggal | 9 Desember 2026 |
| Penyusun | Tim Analis Proyek |
| Status | Draft |
| Acuan | 00-AUDIT/Requirement-Baseline.md v1.0-draft, 05-QA/Test-Cases.md |

### Revision History

| Versi | Tanggal | Perubahan | Oleh |
|---|---|---|---|
| 1.0-draft | 09-12-2026 | Draft awal test plan | Tim Analis Proyek |

---

## 1. Tujuan

1. Memastikan seluruh fitur prioritas Must (F-ID pada baseline §6) berfungsi sesuai acceptance criteria di PRD dan FSD.
2. Membuktikan reliability examination engine: tidak ada jawaban yang hilang, timer akurat berdasarkan waktu server, dan sesi dapat dipulihkan setelah gangguan.
3. Memastikan integritas data penilaian, ranking, dan pembayaran.
4. **Membuktikan secara terukur** bahwa sistem mampu melayani target 3.000 peserta ujian bersamaan (BR-028). Kapasitas tidak dianggap terpenuhi berdasarkan spesifikasi server, tetapi berdasarkan hasil load test dan stress test.
5. Memverifikasi kontrol keamanan (Security-Specification) dan kesiapan operasional tanpa bantuan teknis live saat ujian (BR-031).

## 2. Ruang Lingkup

### 2.1 In Scope

| Area | Modul | Catatan |
|---|---|---|
| Website publik | M-01 | Konten mengikuti nilai kerja PROVISIONAL |
| Autentikasi & akun | M-02 | Termasuk MFA staf (F-008) |
| Profil & dashboard peserta | M-03 | |
| Master data | M-04 | |
| Event kompetisi | M-05 | |
| Pendaftaran Gratis/VIP | M-06 | Syarat Gratis diuji memakai syarat contoh (DEC-09) |
| Pembayaran VIP | M-07 | Diuji pada sandbox provider dan alur manual (DEC-06) |
| Bank & paket soal | M-08 | |
| Examination engine | M-09 | Prioritas tertinggi |
| Scoring, ranking | M-10, M-11 | |
| Sertifikat | M-12 | |
| Pengumuman & notifikasi | M-13 | |
| Merchandise | M-14 | Sebatas katalog dan pengalihan ke Orderonline.id |
| Loyalty point | M-15 | Ledger dan leaderboard; aturan perolehan menunggu DEC-15 |
| Administrasi | M-16 | |
| Non-fungsional | PERF, SEC, REC, RESP | |

### 2.2 Out of Scope

| Item | Alasan |
|---|---|
| Proses checkout & pembayaran di Orderonline.id | Sistem pihak ketiga; hanya pengalihan yang diuji |
| Notifikasi WhatsApp otomatis (F-042) | Won't (for now) |
| Banding/sanggahan (F-050) | Ditolak (PDF D2) |
| Voucher (F-018) | TBD (DEC-19); diuji bila disetujui |
| Pengumuman Instagram/WhatsApp | Dilakukan manual oleh panitia; hanya ekspor datanya yang diuji |

## 3. Strategi Pengujian

| No | Jenis | Tujuan | Ruang Lingkup | Teknik/Tool (rekomendasi) | Pelaksana | Kapan |
|---|---|---|---|---|---|---|
| 1 | Unit Testing | Memverifikasi logika domain secara terisolasi | Scoring, tie-breaker, perhitungan deadline, state machine pembayaran & pendaftaran, validasi komposisi paket, idempotensi autosave | Vitest/Jest; cakupan minimal 80% pada modul M-07, M-09, M-10, M-11 (PROVISIONAL) | Developer | Setiap commit (CI) |
| 2 | Integration Testing | Memverifikasi interaksi modul dengan PostgreSQL, Redis, queue, storage | Transaksi DB, cache paket soal, worker auto-submit, scoring job, generate sertifikat | Test container PostgreSQL & Redis | Developer | Setiap pull request |
| 3 | Functional Testing | Memverifikasi perilaku fitur terhadap FSD | Seluruh TC fungsional di Test-Cases.md | Manual + otomatis | QA | Per sprint/phase |
| 4 | API Testing | Memverifikasi kontrak, validasi, kode error, otorisasi, rate limit, idempotensi | Seluruh endpoint API-* baseline §9 | Postman/Newman atau Playwright API | QA | Per sprint & regresi |
| 5 | UI Testing | Memverifikasi halaman, state loading/empty/error | Halaman UI-PUB, UI-PAR, UI-ADM | Playwright end-to-end | QA | Per sprint |
| 6 | Responsive Testing | Memverifikasi tampilan & fungsi di berbagai perangkat | Halaman utama dan exam room | Matriks perangkat §5.3 | QA | Sebelum UAT |
| 7 | Payment Testing | Memverifikasi alur QRIS, webhook, expiry, verifikasi manual, rekonsiliasi | M-07 | Sandbox provider (DEC-06), simulasi webhook bertanda tangan | QA + Panitia keuangan | Phase 5 & 12 |
| 8 | Security Testing | Memverifikasi kontrol keamanan | Auth, authZ (IDOR), XSS, CSRF, SQLi, rate limit, webhook signature, kebocoran kunci jawaban | OWASP ZAP, review manual, checklist OWASP ASVS L2 | Security engineer / pihak ketiga (rekomendasi) | Phase 12 |
| 9 | Load Testing | Memverifikasi performa pada beban target | Skenario §8 | k6 (alternatif: Locust, Artillery) | DevOps + QA | Phase 13 |
| 10 | Stress Testing | Menemukan titik patah dan perilaku degradasi | Beban di atas 3.000 VU | k6 | DevOps | Phase 13 |
| 11 | Recovery Testing | Memverifikasi pemulihan dari gangguan klien dan server | Putus koneksi, refresh, restart instance, Redis, failover DB | Chaos manual terjadwal + k6 | DevOps + QA | Phase 13 |
| 12 | User Acceptance Testing | Konfirmasi client bahwa sistem memenuhi kebutuhan bisnis | Alur end-to-end FC-01 s.d. FC-09 + simulasi kompetisi | Skenario UAT (TC-UAT-*) | Client/Panitia | Phase 14 |

## 4. Lingkungan Uji

| Lingkungan | Tujuan | Data | Integrasi Eksternal | Catatan |
|---|---|---|---|---|
| Local/Dev | Unit & integration | Seed sintetis kecil | Mock | — |
| Staging | Functional, API, UI, payment, security, UAT | Seed sintetis menengah | Sandbox provider pembayaran, email sandbox | Konfigurasi identik dengan production |
| Performance | Load, stress, recovery | Seed sintetis skala penuh (≥ 5.000 akun peserta) | Provider pembayaran di-mock; email dinonaktifkan/sandbox | Spesifikasi infrastruktur **sama** dengan rencana production hari kompetisi (Infrastructure-Specification) |
| Production (pre-event) | Smoke test & dry run terbatas | Akun uji khusus yang dihapus setelahnya | Live | Tidak menjalankan load test penuh tanpa persetujuan |

## 5. Data Uji

### 5.1 Prinsip
- **Hanya data sintetis.** Data peserta asli (nama, alamat, nomor WhatsApp, email) tidak boleh dipakai di lingkungan non-production (BR-030).
- Email uji memakai domain yang dikendalikan tim atau layanan sandbox; nomor WhatsApp memakai rentang fiktif.
- Soal uji adalah soal dummy; soal asli kompetisi tidak dimuat ke staging/performance untuk mencegah kebocoran (RSK kebocoran soal).

### 5.2 Set Data

| Set | Isi |
|---|---|
| DS-01 Master | 4 jenjang, mapel sesuai WV-04 (33 baris subjects) |
| DS-02 Event | 1 event aktif, 1 event draft, 1 event selesai; mapel dengan durasi 120 dan Penalaran 90 menit |
| DS-03 Paket soal | Paket 30 soal valid (8/8/8/6), paket tidak valid (komposisi salah, kurang soal, soal nonaktif) |
| DS-04 Peserta | 50 akun fungsional; 5.000 akun untuk performance (tersebar di 4 jenjang) |
| DS-05 Pendaftaran | Gratis pending/approved/rejected; VIP pending/paid/expired |
| DS-06 Hasil | Set jawaban dengan nilai identik dan durasi berbeda/identik untuk uji tie-breaker |
| DS-07 Staf | 1 akun per peran (SUPER_ADMIN, PANITIA, EXAMINER) dengan MFA |

### 5.3 Matriks Perangkat (Responsive & Compatibility)

| Kategori | Perangkat/Browser Minimum |
|---|---|
| Desktop | Chrome, Edge, Firefox (2 versi terakhir), Safari macOS terbaru |
| Android | Chrome Android pada perangkat RAM 2–3 GB (kelas entry-level), layar 360×640 |
| iOS | Safari iOS 2 versi mayor terakhir |
| Tablet | iPad Safari, tablet Android Chrome |
| Jaringan | 4G normal, 3G lambat (throttling), koneksi putus-sambung |

> Daftar perangkat minimum adalah PROVISIONAL dan mengikuti NFR-CMP pada FSD.

## 6. Entry & Exit Criteria

### 6.1 Entry Criteria

| Tahap | Kriteria |
|---|---|
| Functional/API | Build terdeploy di staging; FSD modul terkait disetujui; data uji tersedia; tidak ada defect Blocker terbuka dari smoke test |
| Payment | Kredensial sandbox provider tersedia (bergantung DEC-06) |
| Load/Stress | Seluruh TC P1 fungsional EXAM, SCR, RNK lulus; lingkungan performance setara production; monitoring aktif; persetujuan tertulis dari pemilik infrastruktur dan pengaturan WAF/rate limit untuk IP load generator |
| UAT | Exit criteria functional, security, dan load terpenuhi; client menyetujui skenario UAT |

### 6.2 Exit Criteria

| Tahap | Kriteria |
|---|---|
| Functional/API | 100% TC P1 lulus; ≥ 95% TC P2 lulus; tidak ada defect Blocker/Critical terbuka |
| Security | Tidak ada temuan High/Critical terbuka; temuan Medium memiliki rencana mitigasi yang disetujui |
| Load | Seluruh ambang §8.6 terpenuhi pada skenario 3.000 VU, tiga kali berturut-turut; **0 jawaban hilang** pada verifikasi data pasca-uji |
| Recovery | Seluruh TC-REC lulus |
| UAT | Seluruh TC-UAT lulus dan sign-off client |

## 7. Klasifikasi Defect

| Severity | Definisi | Contoh | Target Respons |
|---|---|---|---|
| Blocker | Menghentikan alur utama, tidak ada workaround | Ujian tidak dapat dimulai; jawaban hilang | Perbaiki segera; blokir rilis |
| Critical | Kesalahan data/keamanan berdampak besar | Skor salah; status PAID tanpa pembayaran sah; kunci jawaban bocor | Perbaiki sebelum rilis |
| Major | Fungsi penting salah, ada workaround | Ekspor gagal untuk event besar | Perbaiki dalam phase berjalan |
| Minor | Gangguan kecil fungsional/UI | Label salah, layout bergeser di satu perangkat | Dijadwalkan |
| Trivial | Kosmetik | Typo | Backlog |

Prioritas test case: **P1** (wajib lulus sebelum rilis), **P2** (penting), **P3** (pelengkap).

## 8. Performance & Load Testing

### 8.1 Prinsip
1. Target 3.000 concurrent adalah **target desain** (BR-028, WV-32; makna angka masih DEC-08). Target ini dinyatakan tercapai hanya bila skenario 3.000 VU lulus seluruh ambang §8.6.
2. **4.500 VU adalah target uji headroom (150%), bukan kapasitas yang terbukti.** Hasilnya dipakai untuk mengetahui margin, bukan untuk klaim kapasitas.
3. Uji dijalankan bertahap; uji tahap berikutnya hanya dijalankan bila tahap sebelumnya lulus atau bottleneck sudah dianalisis.
4. Setiap uji menghasilkan laporan: konfigurasi infrastruktur, versi build, profil beban, metrik, bottleneck, dan tindakan perbaikan.

### 8.2 Tool & Lokasi Load Generator

| Aspek | Ketentuan |
|---|---|
| Tool utama | **k6** (skrip dalam repositori, versi dicatat). Alternatif: Locust, Artillery |
| Eksekusi | k6 terdistribusi (beberapa mesin) atau layanan cloud load testing; satu mesin generator dibatasi agar CPU generator < 70% supaya generator tidak menjadi bottleneck |
| Lokasi | Region cloud **Jakarta/Singapura** (dekat pengguna Indonesia), ditambah satu generator dari jaringan seluler/ISP lokal untuk sampel latensi riil |
| CDN/WAF | Cloudflare/WAF **wajib dikonfigurasi** untuk uji: allowlist IP generator atau aturan bypass khusus, karena rate limiting, bot protection, dan DDoS protection dapat memblokir trafik uji dan menghasilkan hasil palsu. Satu putaran tambahan dijalankan **dengan** WAF aktif untuk mengukur pengaruhnya |
| Pihak terkait | Notifikasi ke provider hosting bila disyaratkan kebijakan mereka; provider pembayaran tidak dilibatkan (mock) |
| Data | Akun DS-04 dibuat sebelum uji; token login tidak dibagi antar-VU |

### 8.3 Profil Beban Realistis Hari Ujian

Satu VU merepresentasikan satu peserta yang menjalankan perjalanan berikut.

| Fase | Perilaku | Asumsi Beban (PROVISIONAL) | API |
|---|---|---|---|
| P1 Login burst | Peserta login 15–30 menit sebelum window dibuka; 60% login dalam 5 menit terakhir | Puncak ±3.000 login dalam 5 menit | API-AUTH-04, API-AUTH-08, API-PART-04 |
| P2 Dashboard & My Competition | Membuka dashboard, My Competition, detail mapel; refresh berulang menjelang mulai | 2–4 request per peserta per menit | API-PART-04, API-EXAM-01, API-EXAM-02 |
| P3 Start burst | Saat window dibuka, mayoritas peserta menekan "Mulai" dalam 60–120 detik (mode serentak, bergantung DEC-11) | 3.000 start dalam ≤ 2 menit | API-EXAM-03, API-EXAM-05 |
| P4 Pengerjaan | Setiap perubahan jawaban memicu autosave; peserta mengganti jawaban ±1,5× per soal; heartbeat berkala | 30 soal × 1,5 = 45 autosave per peserta per 120 menit; heartbeat tiap 30 detik (interval PROVISIONAL) | API-ANS-01, API-EXAM-08, API-EXAM-07 |
| P5 Gangguan klien | 5–10% VU memutus koneksi 1–5 menit lalu sinkron batch; 5% melakukan refresh | — | API-EXAM-04, API-ANS-02 |
| P6 Submit burst | 40% submit manual menyebar di 30 menit terakhir; sisanya auto-submit saat deadline | Hingga ±1.800 sesi berakhir pada menit yang sama | API-EXAM-06, worker auto-submit |
| P7 Scoring | Job scoring diproses dari queue | 3.000 sesi per mapel | Worker scoring |
| P8 Ranking & publikasi | Hitung ranking, publikasi, lalu peserta membuka hasil dan leaderboard (H+1) | Lonjakan baca 3.000 peserta dalam 10 menit | API-RNK-01, API-RNK-03, API-SCR-03, API-RNK-05, API-CERT-01 |

> Estimasi kasar (bukan klaim): P4 menghasilkan rata-rata ±19 request autosave/detik ditambah ±100 heartbeat/detik pada 3.000 peserta; puncak P3 dan P6 jauh lebih tinggi daripada rata-rata, sehingga keduanya menjadi fokus uji.

### 8.4 Operasi yang Diuji

| Kode | Operasi | Skenario k6 | Fokus Pengukuran |
|---|---|---|---|
| OP-1 | Simultaneous login | Ramp login burst | Latensi hashing password, CPU app, koneksi DB, rate limiter |
| OP-2 | Dashboard loading | Baca berulang | Cache hit ratio, query dashboard |
| OP-3 | Exam start | Start burst | Kontensi pembuatan sesi, idempotensi |
| OP-4 | Question retrieval | Ambil paket soal | Cache Redis paket soal, CDN gambar |
| OP-5 | Answer autosave | Tulis berkelanjutan + batch sync | Latensi tulis DB, lock, idempotensi seq |
| OP-6 | Exam submission | Submit burst + auto-submit | Worker throughput, konsistensi status |
| OP-7 | Scoring | Queue 3.000 sesi | Waktu habis antrean, backlog |
| OP-8 | Ranking publication | Hitung + baca massal | Waktu komputasi ranking, cache leaderboard |

### 8.5 Skenario Bertahap

| ID | Skenario | VU | Durasi Steady | Ramp | Tujuan | Kriteria Lanjut |
|---|---|---:|---|---|---|---|
| LT-01 | Baseline | 100 | 15 menit | 2 menit | Validasi skrip & baseline latensi | Error < 0,1% |
| LT-02 | Load 500 | 500 | 30 menit | 5 menit | Deteksi bottleneck awal | Ambang §8.6 terpenuhi |
| LT-03 | Load 1.000 | 1.000 | 30 menit | 5 menit | Validasi pooling & cache | Ambang §8.6 terpenuhi |
| LT-04 | Load 2.000 | 2.000 | 45 menit | 5 menit | Validasi scaling | Ambang §8.6 terpenuhi |
| LT-05 | **Target 3.000** | 3.000 | Siklus ujian penuh (120 menit, dapat dipercepat dengan durasi uji 30 menit untuk iterasi) | Mengikuti profil §8.3 | **Pembuktian target BR-028** | Lulus 3× berturut-turut |
| LT-06 | Headroom 4.500 | 4.500 | 30 menit | 10 menit | Mengukur margin; **bukan klaim kapasitas** | Dicatat sebagai temuan |
| ST-01 | Stress hingga titik patah | Naik 500 VU tiap 5 menit dari 3.000 | Hingga error > 5% atau P95 > 5 detik | Bertahap | Menemukan breaking point & mode kegagalan | Sistem pulih tanpa kehilangan data setelah beban turun |
| SP-01 | Spike | 0 → 3.000 dalam 60 detik | 15 menit | Spike | Simulasi start burst ekstrem | Tidak ada jawaban hilang; error ≤ ambang |
| SK-01 | Soak | 1.500 | 4 jam | 10 menit | Kebocoran memori, pertumbuhan koneksi, degradasi | Memori stabil; latensi tidak naik > 20% |
| RC-01 | Recovery under load | 3.000 | Lihat §8.7 | — | Pemulihan saat beban | TC-REC lulus |

### 8.6 Metrik & Ambang Lulus

Seluruh ambang berstatus **PROVISIONAL** dan merujuk NFR pada FSD bagian H. Jika terdapat perbedaan angka, nilai pada FSD bagian H yang berlaku. Nilai final disepakati bersama client dan tim teknis.

| Metrik | Ambang Lulus pada 3.000 VU | Rujukan |
|---|---|---|
| Response time P95 — autosave (API-ANS-01) | ≤ 500 ms | NFR-PERF-01 |
| Response time P99 — autosave | ≤ 1.000 ms | NFR-PERF-01 |
| Response time P95 / P99 — mulai sesi & ambil paket soal (API-EXAM-03/05), ramp 2 menit | ≤ 2.000 ms / ≤ 4.000 ms | NFR-PERF-02 |
| Response time P95 — submit ujian (API-EXAM-06), 3.000 submit dalam 5 menit | ≤ 1.000 ms | NFR-PERF-04 |
| Response time P95 — hasil & leaderboard saat publikasi H+1 | ≤ 1.000 ms | NFR-PERF-08 |
| Response time P95 — halaman dashboard/My Competition (API) | ≤ 1.500 ms | NFR-PERF-03 |
| Response time P95 — login | ≤ 1.500 ms | NFR-PERF-03 |
| Requests per second | Mampu melayani puncak profil §8.3 tanpa antrean bertumbuh | NFR-SCAL-01 |
| Error rate (HTTP 5xx + timeout) | < 0,5% keseluruhan; **0** kegagalan autosave permanen setelah retry | NFR-REL-01 |
| Jawaban hilang | **0** (verifikasi: jumlah jawaban terakhir di klien = di DB) | NFR-REL-01 |
| CPU aplikasi | Rata-rata < 70%, puncak < 85% | NFR-SCAL-01 |
| Memori aplikasi | < 80% dan tidak tumbuh terus selama soak | NFR-SCAL-01 |
| Koneksi DB | < 80% batas pooler; tidak ada error "too many connections" | NFR-SCAL-01 |
| Latensi query DB P95 | ≤ 50 ms untuk query autosave & state sesi | NFR-PERF-01 |
| Queue backlog scoring | Habis ≤ 15 menit setelah window ditutup | NFR-PERF-05 |
| Perhitungan ranking per event-mapel | ≤ 2 menit untuk 3.000 hasil | NFR-PERF-06 |
| Auto-submit | Seluruh sesi lewat deadline berstatus SUBMITTED ≤ 2 menit setelah deadline + grace (DEC-33) | NFR-REL-04 |
| Akurasi timer | Selisih sisa waktu klien vs server ≤ 2 detik setelah sinkronisasi | NFR-REL-03 |

### 8.7 Recovery Test

| ID | Gangguan | Cara | Ekspektasi |
|---|---|---|---|
| RC-01a | Satu instance aplikasi mati saat ujian | Hentikan 1 instance pada menit ke-20 LT-05 | Load balancer mengalihkan trafik; klien retry; 0 jawaban hilang |
| RC-01b | Restart Redis | Restart Redis pada fase P4 | Paket soal di-cache ulang dari DB; rate limit/sesi kembali normal; tidak ada jawaban hilang (jawaban disimpan di PostgreSQL) |
| RC-01c | Failover database | Picu failover replika (bila arsitektur HA) | Downtime tulis ≤ target NFR-AVL (PROVISIONAL); klien menahan jawaban di antrean lokal lalu sinkron |
| RC-01d | Worker mati | Hentikan worker saat submit burst | Job tertahan di queue dan diproses setelah worker hidup; tidak ada skor ganda |
| RC-01e | Koneksi klien putus massal | 30% VU offline 3 menit | Batch sync berhasil; deadline tetap dihitung server |

### 8.8 Simulasi Kompetisi Penuh (UAT Dry Run)

| Langkah | Kegiatan |
|---|---|
| 1 | Panitia membuat event uji, mapel, paket soal dummy, jadwal nyata (termasuk Penalaran 90 menit) |
| 2 | Peserta uji (tim client + relawan, ditambah k6 untuk melengkapi hingga 3.000 VU) mendaftar Gratis dan VIP (pembayaran sandbox/manual) |
| 3 | Ujian dijalankan dengan perangkat riil (desktop dan smartphone) bersamaan dengan beban k6 |
| 4 | Gangguan terencana: refresh, mode pesawat, pindah tab |
| 5 | Scoring, ranking run, verifikasi tie-breaker, publikasi H+1 (dapat dipercepat) |
| 6 | Generate sertifikat dan verifikasi QR |
| 7 | Ekspor spreadsheet fallback dan pencocokan dengan dashboard |
| 8 | Retrospektif: insiden, SOP, keputusan go/no-go |

### 8.9 Pelaporan
Laporan setiap uji memuat: tanggal, build, konfigurasi infrastruktur, skenario, grafik latensi (P50/P95/P99), RPS, error rate per endpoint, resource utilization, query lambat, backlog queue, bottleneck, tindakan, dan status lulus/gagal per ambang.

## 9. Peran & Tanggung Jawab

| Peran | Tanggung Jawab |
|---|---|
| QA Lead | Menyusun & memelihara test plan, test case, laporan, rekomendasi go/no-go |
| QA Engineer | Eksekusi functional, API, UI, responsive, regresi |
| Developer | Unit & integration test, perbaikan defect |
| DevOps | Lingkungan performance, k6 terdistribusi, monitoring, recovery test |
| Security Engineer | Security testing & verifikasi perbaikan |
| Panitia (client) | Data uji bisnis, UAT, verifikasi alur pembayaran manual |
| Product Owner | Prioritas defect, sign-off UAT |

## 10. Jadwal & Keterkaitan Roadmap

| Kegiatan | Phase Roadmap |
|---|---|
| Unit & integration | Phase 4–11 (berkelanjutan) |
| Functional & API per modul | Akhir setiap phase modul |
| Security testing | Phase 12 |
| Load, stress, recovery | Phase 13 |
| UAT & simulasi kompetisi | Phase 14 |
| Smoke test production | Phase 15 |

Durasi tidak ditetapkan dalam dokumen ini karena bergantung pada ruang lingkup final dan kapasitas tim.

## 11. Risiko Pengujian

| Risiko | Mitigasi |
|---|---|
| Keputusan TBD (DEC-04, DEC-06, DEC-07, DEC-11, DEC-13) mengubah expected result | Test case ditandai "(bergantung DEC-xx)" dan diperbarui saat keputusan final |
| Lingkungan performance tidak setara production | Wajib setara spesifikasi hari kompetisi; perbedaan dicatat di laporan |
| WAF memblokir trafik uji | Allowlist generator + satu putaran dengan WAF aktif |
| Sandbox provider pembayaran tidak tersedia | Uji dengan simulator webhook bertanda tangan + alur verifikasi manual |
| Tidak ada bantuan teknis live saat ujian (BR-031) | Prioritaskan TC recovery dan UX pesan error yang jelas |
