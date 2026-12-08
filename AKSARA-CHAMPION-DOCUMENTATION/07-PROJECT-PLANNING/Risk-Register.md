# AKSARA CHAMPION — RISK REGISTER

| Atribut | Keterangan |
|---|---|
| Proyek | Aksara Champion — Online Olympiad Platform |
| Dokumen | Risk Register |
| Versi | 1.0-draft |
| Tanggal | 9 Desember 2026 |
| Penyusun | Tim Analis Proyek |
| Status | Draft |
| Acuan | 00-AUDIT/Requirement-Baseline.md |

### Revision History

| Versi | Tanggal | Perubahan | Oleh |
|---|---|---|---|
| 1.0-draft | 09-12-2026 | Register risiko awal (RSK-01 s.d. RSK-20) | Tim Analis Proyek |

---

## 1. Metode Penilaian

| Skala | Probabilitas (P) | Dampak (D) |
|---|---|---|
| 1 | Sangat jarang (< 10%) | Dapat diabaikan; tidak memengaruhi peserta |
| 2 | Jarang (10–30%) | Gangguan kecil; ada solusi sementara |
| 3 | Mungkin (30–50%) | Gangguan sebagian fitur atau sebagian peserta |
| 4 | Sering/kemungkinan besar (50–80%) | Gangguan signifikan pada event atau integritas hasil |
| 5 | Hampir pasti (> 80%) | Event gagal, hasil tidak sah, atau pelanggaran hukum |

**Skor = P × D.** Level: **Kritis** (≥ 20), **Tinggi** (12–19), **Sedang** (6–11), **Rendah** (≤ 5).

Status risiko: **Open** (teridentifikasi, mitigasi belum berjalan), **Mitigating** (mitigasi sedang berjalan), **Closed** (tidak relevan lagi). Seluruh risiko saat ini berstatus Open karena proyek masih di tahap dokumentasi.

---

## 2. Register Risiko

| ID | Risiko | Kategori | Penyebab | Dampak | P | D | Skor | Level | Mitigasi | Kontinjensi | Pemilik | Trigger | Status | Terkait |
|---|---|---|---|---|---:|---:|---:|---|---|---|---|---|---|---|
| RSK-01 | Keputusan client tertunda | Proyek | 25 butir PDF berstatus belum diputuskan; banyak TBD (DEC-01..DEC-34) | Phase pengembangan terblokir; rework jika nilai kerja berubah | 4 | 4 | 16 | Tinggi | Decision Register dengan tenggat per phase; nilai kerja dibuat configurable; review keputusan mingguan | Lanjutkan dengan nilai kerja PROVISIONAL yang configurable; tunda fitur yang terblokir ke rilis berikutnya | PM | DEC blocking belum diputuskan saat phase terkait akan dimulai | Open | DEC-01..DEC-34 |
| RSK-02 | Lonjakan beban saat ujian dimulai | Performa | Ribuan peserta login, membuka exam room, dan mengambil soal di menit yang sama | Timeout, gagal mulai ujian, keterlambatan waktu mulai | 4 | 5 | 20 | Kritis | Paket soal di-cache Redis dan dikirim sekali; aset via CDN; connection pooling; pre-warm cache; jendela mulai dibuka beberapa menit sebelum jadwal; load test bertahap | Scale-up server sebelum event; perlebar jendela mulai; perpanjangan waktu terkontrol (DEC-34) | Tim Teknis | P95 API-EXAM-03 melewati target NFR pada load test; error rate > ambang | Open | DEC-08, DEC-11, F-021, NFR-PERF, NFR-SCAL |
| RSK-03 | Kehilangan jawaban karena jaringan peserta | Reliability | Koneksi seluler tidak stabil, refresh, baterai habis, browser tertutup | Jawaban hilang; sengketa nilai | 4 | 5 | 20 | Kritis | Autosave idempoten per jawaban (client_seq); antrean lokal di browser; sinkron batch (API-ANS-02); recovery sesi (API-EXAM-04); indikator status simpan | Grace period jaringan (DEC-33); log server sebagai bukti jawaban tersimpan | Tim Teknis | Rasio gagal autosave meningkat; laporan peserta tentang jawaban hilang | Open | DEC-33, F-022, NFR-REL, NFR-DI |
| RSK-04 | Verifikasi pembayaran manual tidak skalabel | Operasional | QRIS by Dana berupa QRIS statis tanpa webhook (DEC-06 belum diputuskan) | Antrean verifikasi menumpuk; peserta VIP tidak dapat masuk My Competition tepat waktu | 3 | 4 | 12 | Tinggi | Rekomendasikan QRIS dinamis dengan webhook; sediakan fitur verifikasi manual terstruktur (F-017) dan rekonsiliasi | Tambah petugas verifikasi; perpanjang batas pendaftaran VIP | Client / Tim Teknis | DEC-06 memilih QRIS statis; antrean PENDING melebihi kapasitas petugas | Open | DEC-06, F-015, F-017 |
| RSK-05 | Kecurangan tidak dapat dicegah penuh oleh browser | Integritas | Browser tidak dapat mengendalikan perangkat lain, tab lain, atau orang lain di sekitar peserta | Integritas ranking dipertanyakan | 5 | 3 | 15 | Tinggi | Log aktivitas & deteksi pindah tab sebagai bukti; single active session (DEC-24); paket soal dirilis hanya saat jendela ujian; aturan dikomunikasikan jelas; tidak mengklaim anti-cheat penuh | Review panitia berbasis log sebelum publikasi; sanksi sesuai DEC-07 | Client / Panitia | Pola jawaban identik; frekuensi event pindah tab tinggi | Open | DEC-07, DEC-24, F-024, NFR-SEC |
| RSK-06 | Kebocoran soal/kunci | Keamanan | Kunci jawaban terkirim ke klien; akses examiner berlebihan; soal disebar peserta setelah dibuka | Event tidak sah; soal harus diganti | 2 | 5 | 10 | Sedang | Kunci tidak pernah dikirim ke browser; RBAC examiner; paket soal dikunci (API-QST-07); audit log akses soal; MFA staf | Paket soal cadangan; anulir soal (DEC-23) | Tim Teknis / Examiner | Soal beredar di media sosial sebelum jendela ujian | Open | DEC-23, F-027, F-028, NFR-SEC |
| RSK-07 | Inkonsistensi nilai maksimum/scoring | Integritas | Brief menyebut maks. 98, komposisi PDF C5 menghasilkan 102 | Nilai dan ranking salah; kepercayaan peserta turun | 3 | 5 | 15 | Tinggi | Konfirmasi DEC-04; validasi paket soal otomatis (API-QST-06); scoring rule disimpan per event | Rescore dengan versi baru sebelum publikasi | Client | DEC-04 belum diputuskan saat Phase 6 dimulai | Open | DEC-04, F-028, F-029 |
| RSK-08 | Kepatuhan UU PDP data anak | Kepatuhan | Peserta SD/SMP adalah anak; data alamat dan WhatsApp dikumpulkan | Sanksi hukum; reputasi | 2 | 4 | 8 | Sedang | Kebijakan privasi; persetujuan wali (DEC-27); minimisasi data; enkripsi; kontrol akses data pribadi | Penonaktifan pengumpulan data tertentu; respons insiden data | Client / Legal | Belum ada kebijakan privasi saat Phase 4 | Open | DEC-27, F-049, NFR-SEC |
| RSK-09 | Orderonline.id tanpa API | Integrasi | API/webhook Orderonline.id belum diperiksa | Status/riwayat pesanan tidak dapat ditampilkan di website | 3 | 2 | 6 | Sedang | Rilis awal berupa katalog + tautan keluar (sesuai flowchart); pemeriksaan API di Phase 10 | Pesanan dikelola sepenuhnya di Orderonline.id | Tim Teknis | Hasil pemeriksaan API negatif | Open | DEC-20, F-037, F-038 |
| RSK-10 | Tanpa bantuan teknis live saat ujian | Operasional | PDF D5: tidak ada bantuan teknis saat ujian | Peserta yang mengalami masalah tidak dapat dibantu; tingkat penyelesaian turun | 4 | 4 | 16 | Tinggi | Halaman persiapan & cek perangkat (F-020); FAQ & panduan; recovery otomatis; pesan error yang jelas; simulasi ujian sebelum event | Halaman status gangguan; kebijakan perpanjangan untuk gangguan sistemik (DEC-34) | Client / Panitia | Banyak sesi tidak tuntas pada simulasi/UAT | Open | DEC-34, F-020, F-022, BR-031 |
| RSK-11 | Sengketa hasil karena gangguan teknis (tanpa banding) | Operasional | PDF D2: tidak ada banding; gangguan sistem dapat merugikan peserta | Keluhan publik; reputasi | 3 | 4 | 12 | Tinggi | SOP insiden; audit log lengkap; perpanjangan waktu ber-audit untuk gangguan sistemik; ranking snapshot berversi | Rescore/re-run ranking sebelum publikasi; komunikasi resmi melalui pengumuman | Client / Panitia | Insiden pada hari ujian | Open | DEC-34, DEC-23, F-045, BR-032 |
| RSK-12 | Spreadsheet fallback diolah manual | Integritas | PDF C8 mengizinkan spreadsheet jika web belum selesai | Hasil berbeda dengan sistem; salah ranking | 3 | 4 | 12 | Tinggi | Spreadsheet hanya dari ekspor snapshot ranking (API-RNK-04); larangan pengolahan ulang manual; checksum/versi pada file | Publikasi ulang dari sistem setelah koreksi | Panitia | Panitia mengolah data di luar sistem | Open | F-032, BR-017 |
| RSK-13 | Puncak beban dari jadwal 5 mapel | Performa | Peserta dapat memilih 5 mapel; pengaturan jadwal belum diputuskan (DEC-11) | Beberapa puncak beban dalam satu hari; bentrok jadwal | 3 | 4 | 12 | Tinggi | Simulasi beban per skenario jadwal; jadwal mapel dibuat bertahap; desain mendukung mode serentak dan jendela fleksibel | Penjadwalan ulang mapel ke hari berbeda | Client / Tim Teknis | DEC-11 menetapkan seluruh mapel serentak di satu hari | Open | DEC-11, F-026, NFR-SCAL |
| RSK-14 | Flowchart terpotong/elemen terlewat | Requirement | Flowchart diterima sebagai tangkapan layar terpotong (garis masuk Dashboard dari kiri, label "Dashb…") | Requirement terlewat; rework | 3 | 3 | 9 | Sedang | Minta ekspor penuh papan Figma (DEC-31); review silang dengan client | Change request terkontrol setelah approval | Analis | Ekspor penuh belum diterima saat Phase 1 | Open | DEC-31 |
| RSK-15 | Ketergantungan provider pembayaran (Dana/QRIS) | Integrasi | Satu provider; downtime atau perubahan API; proses onboarding merchant | Pendaftaran VIP terhenti | 3 | 4 | 12 | Tinggi | Adapter provider; verifikasi manual sebagai fallback; uji sandbox; mulai onboarding merchant lebih awal | Perpanjang batas pendaftaran; beralih ke verifikasi manual | Client / Tim Teknis | Provider down; webhook gagal berulang | Open | DEC-06, F-015, F-017 |
| RSK-16 | Serangan DDoS/bot saat registrasi & ujian | Keamanan | Event publik; registrasi gratis menarik bot; target serangan saat hari ujian | Layanan tidak tersedia; akun palsu | 3 | 5 | 15 | Tinggi | CDN/WAF dengan DDoS protection; rate limiting; CAPTCHA pada registrasi/login; verifikasi email | Mode "under attack" WAF; pembatasan sementara pendaftaran | Tim Teknis | Lonjakan request anomali; akun baru tidak wajar | Open | F-004, NFR-SEC, NFR-AVL |
| RSK-17 | Mekanisme loyalty dapat dimanipulasi | Integritas | Mekanisme perolehan poin belum ditentukan (DEC-15) | Leaderboard loyalti tidak kredibel; hadiah salah sasaran | 3 | 3 | 9 | Sedang | Ledger immutable; poin hanya dari event sistem atau penyesuaian staf beralasan + audit log; batas perolehan | Koreksi ledger dengan transaksi pembalik | Client / Tim Teknis | Akumulasi poin tidak wajar | Open | DEC-15, DEC-21, F-039 |
| RSK-18 | Kapasitas 3.000 belum terbukti | Performa | Target ditetapkan dari perencanaan, belum diuji | Sistem gagal di hari ujian | 4 | 5 | 20 | Kritis | Load test bertahap 100 → 3.000 VU dan headroom 4.500 VU (Phase 13); tidak mengklaim kapasitas sebelum lulus uji | Tunda event; tambah kapasitas; batasi peserta per sesi | Tim Teknis | Load test gagal memenuhi NFR | Open | DEC-08, NFR-PERF, NFR-SCAL |
| RSK-19 | Akses perangkat/jaringan lemah di daerah | Usability | Peserta di daerah dengan sinyal lemah atau perangkat spesifikasi rendah | Peserta gagal mengikuti ujian | 4 | 3 | 12 | Tinggi | Halaman ringan; paket soal kecil; gambar teroptimasi; autosave tahan putus; cek perangkat sebelum ujian | Jendela waktu fleksibel (DEC-11); panduan koneksi | Tim Teknis | Rasio reconnect tinggi pada simulasi | Open | DEC-11, F-020, F-022, NFR-CMP, NFR-PERF |
| RSK-20 | Kesalahan zona waktu WIB/WITA/WIT | Usability | Peserta di tiga zona waktu; jadwal ditulis tanpa label | Peserta terlambat atau melewatkan ujian | 3 | 4 | 12 | Tinggi | Server menyimpan UTC; tampilan dengan label zona (WV-33); jadwal juga ditampilkan dalam zona waktu perangkat; pengingat notifikasi | Perpanjangan jendela untuk kasus sistemik | Tim Teknis / Panitia | Banyak peserta tidak memulai sesi pada simulasi | Open | DEC-11, F-003, F-041 |

---

## 3. Heat Map

Sel berisi ID risiko pada kombinasi Probabilitas (baris) × Dampak (kolom).

| P \ D | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|
| **5** | | | RSK-05 | | |
| **4** | | | RSK-19 | RSK-01, RSK-10 | RSK-02, RSK-03, RSK-18 |
| **3** | | RSK-09 | RSK-14, RSK-17 | RSK-04, RSK-11, RSK-12, RSK-13, RSK-15, RSK-20 | RSK-07, RSK-16 |
| **2** | | | | RSK-08 | RSK-06 |
| **1** | | | | | |

---

## 4. Ringkasan per Level

| Level | Jumlah | Risiko |
|---|---:|---|
| Kritis (≥ 20) | 3 | RSK-02, RSK-03, RSK-18 |
| Tinggi (12–19) | 12 | RSK-01, RSK-04, RSK-05, RSK-07, RSK-10, RSK-11, RSK-12, RSK-13, RSK-15, RSK-16, RSK-19, RSK-20 |
| Sedang (6–11) | 5 | RSK-06, RSK-08, RSK-09, RSK-14, RSK-17 |
| Rendah (≤ 5) | 0 | — |
| **Total** | **20** | |

---

## 5. Prosedur Pengelolaan Risiko

1. Register ditinjau setiap akhir phase dan setiap kali ada keputusan baru di Decision Register.
2. Risiko Kritis wajib memiliki bukti mitigasi (hasil uji, dokumen, atau konfigurasi) sebelum Phase 15 (Production Deployment).
3. Risiko baru diberi ID berurutan mulai RSK-21; ID tidak boleh dipakai ulang.
4. Perubahan skor dicatat di revision history beserta alasannya.
