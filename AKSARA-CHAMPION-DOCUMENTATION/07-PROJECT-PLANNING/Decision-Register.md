# AKSARA CHAMPION — DECISION, CONFLICT & ASSUMPTION REGISTER

| Atribut | Keterangan |
|---|---|
| Proyek | Aksara Champion — Online Olympiad Platform |
| Dokumen | Decision Register (Open Decisions, Conflicts, Assumptions, Approval Checklist) |
| Versi | 1.0-draft |
| Tanggal | 9 Desember 2026 |
| Penyusun | Tim Analis Proyek |
| Status | Draft |
| Acuan | 00-AUDIT/Requirement-Baseline.md §2, §11 |

### Revision History

| Versi | Tanggal | Perubahan | Oleh |
|---|---|---|---|
| 1.0-draft | 09-12-2026 | Register awal DEC-01..DEC-34, CF-01..CF-09, ASM-01..ASM-16 | Tim Analis Proyek |
| 1.0-draft-r1 | 09-12-2026 | Tambah DEC-35..DEC-40 hasil konsolidasi antardokumen | Tim Analis Proyek |
| 1.0-draft-r2 | 10-12-2026 | Tambah DEC-41 (identitas visual) dan DEC-42 (tech stack) | Tim Analis Proyek |
| 1.0-draft-r3 | 10-12-2026 | Tambah DEC-43 (tampilan nama di leaderboard nilai) | Tim Analis Proyek |

### Cara Menggunakan

1. Client/panitia mengisi kolom keputusan final pada salinan register ini, menetapkan PIC dan tenggat, lalu mengubah status menjadi **DECIDED**.
2. Setiap keputusan final wajib diteruskan ke Requirement-Baseline.md (nilai WV terkait) sebelum dokumen lain diperbarui.
3. Status yang dipakai: **TBD** (belum ada informasi), **PROVISIONAL** (ada nilai kerja dari catatan client, belum disahkan), **CONFLICT** (sumber bertentangan), **RECOMMENDED** (usulan analis menunggu persetujuan), **DECIDED** (sudah disahkan).
4. Kolom "Rekomendasi analis" bukan keputusan. Kolom tersebut hanya menjadi masukan bagi client.

---

## A. Open Decision Register

Referensi sumber: butir PDF *Daftar Keputusan Olimpiade* (A1–D5) dan kode flowchart (FC-01..FC-09) sesuai baseline §1.2–§1.3. Phase merujuk ke Roadmap.md.

| ID | Keputusan | Latar / Sumber | Opsi | Nilai Kerja Saat Ini | Rekomendasi Analis | Dampak jika Tertunda | Phase Terblokir | PIC | Tenggat | Status |
|---|---|---|---|---|---|---|---|---|---|---|
| DEC-01 | Struktur babak | PDF C1 (sebagian ditentukan: satu kali kompetisi), C4 (kuota kelulusan: tidak ada); rancangan awal 3 babak | (a) 1 babak tanpa kualifikasi; (b) 3 babak (penyisihan, semifinal, final) | 1 babak, tanpa kualifikasi | Sahkan opsi (a); struktur data tetap memungkinkan penambahan babak di masa depan tanpa tabel kualifikasi | Model event dan ranking tidak dapat difinalisasi | 3, 6 | Client | TBD | PROVISIONAL |
| DEC-02 | Harga & basis harga VIP | PDF B1 (VIP 30K); rancangan awal Rp100.000 | Harga: Rp30.000 / Rp100.000 / lainnya. Basis: per pendaftaran (paket ≤ 5 mapel) / per mapel | Rp30.000 per pendaftaran | Rp30.000 per pendaftaran, configurable per event | Modul pembayaran & RAB biaya transaksi tidak dapat dihitung | 5 | Client | TBD | PROVISIONAL (harga) / TBD (basis) |
| DEC-03 | Jumlah soal per mapel | PDF C2 (30 soal); rancangan awal 50 | 30 / 50 | 30 | Sahkan 30 (konsisten dengan komposisi PDF C5) | Validasi paket soal dan kebutuhan pembuatan soal tidak final | 6 | Client | TBD | PROVISIONAL |
| DEC-04 | Komposisi soal & nilai maksimum | PDF C5 (8/8/8/6 dengan bobot 2/3/4/5); brief menyebut maks. 98 | (a) Komposisi PDF → maks. 102; (b) komposisi dikoreksi agar maks. 98 | 8/8/8/6, maks. 102 | Konfirmasi bahwa angka 98 adalah salah hitung dan nilai maks. = 102 | Nilai dan ranking berisiko salah (RSK-07) | 6, 8 | Client | TBD | CONFLICT |
| DEC-05 | Durasi ujian | PDF C3 (120 menit; Penalaran 90 menit); rancangan awal 90 menit | 120/90 / 90 untuk semua | 120 menit; Penalaran 90 menit | Sahkan nilai PDF, configurable per event-mapel | Timer dan jadwal tidak final | 6, 7 | Client | TBD | PROVISIONAL |
| DEC-06 | Mekanisme QRIS by Dana | PDF B4 (sebagian ditentukan: QRIS by Dana) | (a) QRIS statis, verifikasi manual; (b) QRIS dinamis via Dana Business/payment gateway dengan webhook; (c) payment aggregator yang menerima pembayaran QRIS | — | Opsi (b) atau (c) dengan webhook; verifikasi manual tetap tersedia sebagai fallback | Integrasi pembayaran tidak dapat dibangun; risiko antrean verifikasi (RSK-04, RSK-15) | 5 | Client | TBD | TBD |
| DEC-07 | Sanksi pelanggaran ujian | Kebutuhan deteksi pindah tab (rancangan teknis); tidak ada di PDF | (a) Catat saja; (b) peringatan; (c) auto-submit setelah N pelanggaran; (d) diskualifikasi otomatis; (e) review panitia | Catat + peringatan | (a)+(b)+(e); hindari diskualifikasi otomatis karena deteksi browser tidak akurat sepenuhnya | UI peringatan dan aturan ujian tidak final | 7 | Client | TBD | TBD |
| DEC-08 | Makna angka 3.000 | Brief (target perencanaan) | (a) Peserta ujian bersamaan minimum; (b) estimasi total pendaftar | Target concurrent | Konfirmasi; tetap uji hingga 3.000 VU + headroom 4.500 VU | Ukuran infrastruktur dan RAB tidak akurat | 3, 13 | Client | TBD | TBD |
| DEC-09 | Syarat pendaftaran Gratis | PDF B1 (Gratis harus memenuhi persyaratan); FC-04 (Lengkapi syarat pendaftaran Gratis) | Isi syarat ditetapkan client; bukti berupa checkbox/upload/link/teks | Mekanisme generik | Tetapkan syarat dan apakah diperlukan review panitia atau persetujuan otomatis | Alur Gratis tidak dapat diuji | 5 | Client | TBD | TBD |
| DEC-10 | Benefit VIP | PDF B1–B2 (batas mapel Gratis = VIP = 5) | Ditetapkan client | — | Definisikan pembeda (mis. tanpa syarat Gratis, benefit lain) | Hak akses VIP tidak dapat dimodelkan; nilai jual VIP tidak jelas | 5 | Client | TBD | TBD |
| DEC-11 | Jadwal, mode waktu, pengaturan 5 mapel | PDF C7 (di akhir bulan) | (a) Serentak per mapel pada jam tetap; (b) jendela waktu fleksibel; (c) mapel tersebar di beberapa hari | Akhir bulan | Mapel dijadwalkan bertahap (tidak seluruhnya bersamaan); mode ditentukan setelah simulasi beban | Exam engine, tie-breaker, dan kapasitas puncak tidak final (RSK-13) | 7, 13 | Client | TBD | TBD |
| DEC-12 | Lingkup ranking & jumlah juara | PDF C6, D4 | Ranking per event-mapel-jenjang / agregat per jenjang / keduanya; jumlah juara (mis. 1–3) | Per event-mapel (desain) | Ranking per mapel per jenjang; jumlah juara configurable | Ranking & piagam juara tidak final | 8, 9 | Client | TBD | TBD |
| DEC-13 | Titik mulai tie-breaker & tie-breaker lanjutan | PDF C6 (waktu tercepat sejak mata pelajaran dimulai) | Titik mulai: waktu peserta memulai sesi / waktu jadwal mapel dibuka. Tie-breaker lanjutan: jumlah benar Very Hard, peringkat sama, dll. | started_at sesi peserta | Waktu mulai sesi peserta (server); tie-breaker lanjutan: peringkat bersama atau jumlah benar tingkat tertinggi | Algoritma ranking tidak final | 8 | Client | TBD | TBD |
| DEC-14 | Tipe & format soal | Tidak ada di sumber | Pilihan ganda (jumlah opsi), dukungan gambar/rumus, format impor | Pilihan ganda 1 jawaban | Pilihan ganda 1 jawaban, mendukung gambar & notasi matematika, impor dari spreadsheet | Bank soal & editor tidak final | 6 | Client / Examiner | TBD | TBD |
| DEC-15 | Mekanisme loyalty point | FC-03, FC-06 | Sumber poin, aturan akumulasi, penukaran | — | Tetapkan sumber poin dari aktivitas tercatat sistem; jika belum siap, modul tampil sebagai leaderboard dasar | Modul loyalty tidak dapat dispesifikasikan penuh | 10 | Client | TBD | TBD |
| DEC-16 | Field jenjang & kelas di registrasi/profil | FC-02 tidak memuat jenjang; mapel bergantung jenjang | Tambah / tidak | Ditambahkan | Tambah jenjang dan kelas/semester | Pemilihan mapel tidak dapat difilter | 4 | Client | TBD | RECOMMENDED |
| DEC-17 | Kanal notifikasi otomatis | Tidak ada di sumber | Email + in-app / + WhatsApp API (berbayar) | Email + in-app | Email + in-app; WhatsApp tetap manual pada rilis awal | Notifikasi tidak final; RAB | 9 | Client | TBD | TBD |
| DEC-18 | Tanggal event & anggaran infrastruktur | PDF C7 | Tanggal spesifik; batas anggaran | Akhir bulan | Tetapkan tanggal setelah membandingkan kesiapan Phase 13–14 | Roadmap & RAB tidak final | 0, 13–15 | Client | TBD | TBD |
| DEC-19 | Voucher | PDF B5 ("soon") | Masuk rilis awal / ditunda | Ditunda | Ditunda; desain pembayaran disiapkan agar diskon dapat ditambahkan | Tidak memblokir MVP | 5 (opsional) | Client | TBD | TBD |
| DEC-20 | Makna "Tawaran Upgrade Merchandise" & API Orderonline.id | FC-09 | Penawaran produk biasa / bundling / upgrade sertifikat fisik; API tersedia/tidak | Tautan keluar | Penawaran produk dengan tautan ke Orderonline.id; pemeriksaan API di Phase 10 | Isi halaman tawaran tidak final | 10 | Client / Tim Teknis | TBD | TBD |
| DEC-21 | Makna "Pesanan Diproses" pada alur loyalty | FC-06 | Hadiah loyalty dikirim / penukaran poin / lainnya | — | Klarifikasi apakah pemenang loyalty menerima hadiah fisik yang diproses panitia | Alur loyalty tidak lengkap | 10 | Client | TBD | TBD |
| DEC-22 | Domain | FC-01 (Aksarachampions.com) vs nama "Aksara Champion" (PDF A1) | aksarachampions.com / aksarachampion.com / lainnya | aksarachampions.com | Konfirmasi dan amankan domain lebih awal | Email pengirim, sertifikat, SSL | 3 | Client | TBD | TBD |
| DEC-23 | Anulir soal bermasalah + rescore | PDF D1 (tidak ada koreksi nilai manual) | Diizinkan (Super Admin, ber-audit) / tidak | Hanya Super Admin, ber-audit | Izinkan anulir soal (bukan koreksi nilai per peserta) sebelum publikasi | Tanpa mekanisme ini, soal salah tidak dapat diperbaiki | 8 | Client | TBD | RECOMMENDED |
| DEC-24 | Single active session ujian | Rancangan teknis (opsi) | Aktif / nonaktif | Aktif | Aktif; sesi lain otomatis dikeluarkan dan dicatat | Exam engine & recovery | 7 | Client | TBD | TBD |
| DEC-25 | Sertifikat per mapel/per event & syarat partisipasi | PDF D3, D4 | Per mapel / satu per event; wajib submit / cukup terdaftar | Per mapel, wajib submit | Per mapel bagi peserta yang memulai dan mengumpulkan ujian | Generator & template tidak final | 9 | Client | TBD | TBD |
| DEC-26 | Visibilitas hasil | PDF C8 | Skor saja / skor + rincian per tingkat / + kunci & pembahasan | Skor + rincian per tingkat | Skor + rincian per tingkat; kunci tidak dibuka jika soal akan dipakai ulang | Halaman hasil tidak final | 8 | Client | TBD | TBD |
| DEC-27 | Persetujuan wali & kebijakan privasi | UU No. 27/2022 (PDP); peserta SD/SMP | Ditambahkan / tidak | Ditambahkan | Tambahkan persetujuan pada registrasi dan kebijakan privasi | Risiko kepatuhan (RSK-08) | 4 | Client / Legal | TBD | RECOMMENDED |
| DEC-28 | Validasi usia | PDF A6 (semua usia berdasarkan jenjang) | Tanpa validasi / validasi tanggal lahir | Tanpa validasi | Tanpa validasi usia; jenjang dipilih sendiri | Kecil | 4 | Client | TBD | PROVISIONAL |
| DEC-29 | Upgrade Gratis → VIP | Tidak ada di sumber | Didukung / tidak | Tidak didukung | Tetapkan bersama DEC-10 | Alur pembayaran tambahan | 5 | Client | TBD | TBD |
| DEC-30 | Kapan pilihan mapel terkunci | FC-04 (pilih mapel sebelum jenis pendaftaran) | Saat submit / saat disetujui atau PAID / saat batas pendaftaran | Saat disetujui/PAID | Terkunci saat pendaftaran disetujui (Gratis) atau PAID (VIP); tanpa refund | Sengketa peserta | 5 | Client | TBD | TBD |
| DEC-31 | Ekspor penuh flowchart Figma | Tangkapan layar terpotong | — | — | Kirim ekspor PDF/PNG penuh papan Figma | Requirement dapat terlewat (RSK-14) | 1 | Client | TBD | TBD |
| DEC-32 | Peran FINANCE terpisah | Analis | Terpisah / izin pada PANITIA | Izin pada PANITIA | Tidak terpisah pada rilis awal | Kecil | 4 | Client | TBD | RECOMMENDED |
| DEC-33 | Grace period jaringan setelah deadline | Analis | 0 / 30 / 60 detik | 30 detik | 30 detik untuk jawaban yang terkirim sebelum deadline tetapi tiba terlambat | Exam engine | 7 | Client / Tim Teknis | TBD | TBD |
| DEC-34 | Perpanjangan waktu saat gangguan | PDF D5 (tanpa bantuan teknis) | Tidak ada / hanya gangguan sistemik oleh Super Admin / individual | Hanya gangguan sistemik oleh Super Admin | Hanya gangguan sistemik, ber-audit, diumumkan | SOP insiden tidak final (RSK-11) | 7, 14 | Client | TBD | TBD |
| DEC-35 | Penanggung biaya MDR QRIS | PDF B4; temuan RAB (ketentuan BI) | Penyelenggara / peserta | Ditanggung penyelenggara | Ikuti ketentuan BI: MDR QRIS ditanggung merchant; konfirmasi ke provider terpilih | Harga akhir & RAB tidak pasti | 5 | Client | TBD | PROVISIONAL |
| DEC-36 | Masa berlaku tagihan QRIS | Analis (FSD/PRD) | 15 / 30 / 60 menit | 60 menit | 60 menit, dengan tombol buat tagihan ulang | State machine pembayaran tidak final | 5 | Client / Tim Teknis | TBD | TBD |
| DEC-37 | Perlakuan soal yang dianulir | PDF D1 (tanpa koreksi manual) | Dianggap benar untuk semua / dikeluarkan dari perhitungan | — | Dikeluarkan dari perhitungan agar nilai maksimum turun sama untuk semua peserta; hanya Super Admin, ber-audit | Rescore tidak dapat dispesifikasikan | 8 | Client | TBD | TBD |
| DEC-38 | Jumlah sesi login peserta bersamaan (di luar sesi ujian) | Security-Specification SEC-AUTH-10 | Satu sesi / beberapa sesi | Beberapa sesi | Beberapa sesi login; sesi ujian tetap mengikuti DEC-24 | Kebijakan sesi tidak final | 4 | Client / Tim Teknis | TBD | TBD |
| DEC-39 | Persetujuan dua orang (four-eyes) untuk rescore & publikasi ranking | API-Specification §21 | Ya / tidak | Ya | Ya, untuk mengurangi risiko kesalahan publikasi (RSK-11) | Kontrol publikasi lemah | 8 | Client | TBD | RECOMMENDED |
| DEC-40 | Kebijakan retensi data | Database-Specification | Angka usulan / sesuai legal | Angka usulan (PROVISIONAL) | Tinjau bersama legal terkait UU PDP | Risiko kepatuhan (RSK-08) | 12, 15 | Client / Legal | TBD | TBD |
| DEC-41 | Persetujuan identitas visual (logo, warna, font, tagline) | PDF A2 ("Sudah ada", file belum diterima) | Pakai branding resmi client / setujui usulan Brand-Guideline / kombinasi | Usulan Brand-Guideline v0.1 | Minta file branding resmi lebih dulu; jika tidak ada, setujui usulan | Phase 2 UI/UX tertunda | 2 | Client | TBD | TBD |
| DEC-42 | Tech stack aplikasi | Requirement-Baseline §7, FSD §arsitektur (arsitektur RECOMMENDED); NFR 3.000 peserta serentak | (a) Next.js (App Router) + TypeScript, worker Node.js, PostgreSQL 16 + PgBouncer, Redis + BullMQ, Prisma ORM, Tailwind CSS, Zod, TanStack Query, object storage S3-compatible + CDN; (b) framework lain (mis. Laravel/PHP) dengan komponen data yang sama | Opsi (a) | Opsi (a), di-deploy sebagai server Node (container) multi-instance di belakang load balancer, bukan serverless murni, agar koneksi database terkendali saat ujian serentak; region data center Indonesia. Kandidat hosting dari client: VPS ASNET 2 vCPU / 8 GB RAM / 60 GB, Ubuntu, Rp600.000/bulan + PPN 11% (Rp666.000), sudah termasuk monitoring; domain .com termasuk layanan email. Satu VPS ukuran ini perlu diuji beban (Phase 13) untuk target 3.000 peserta serentak sebelum disahkan | Setup project dan pengembangan tertunda | 3 | Client / Tim Teknis | TBD | RECOMMENDED |
| DEC-43 | Tampilan nama di leaderboard nilai olimpiade | FSD UI-PAR-11 (kolom publik TBD untuk privasi); peserta termasuk anak di bawah umur | (a) Nama lengkap + sekolah; (b) nama disamarkan (mis. "Nad** P."); (c) campuran: juara ditampilkan lengkap, lainnya disamarkan | Nama lengkap + sekolah (dipilih tim proyek 10-12-2026; prototipe sudah memakai opsi ini) | Opsi (a) dengan dasar persetujuan publikasi nama pada registrasi dan persetujuan wali untuk peserta di bawah umur (terkait DEC-27); leaderboard hanya dapat diakses peserta yang login sampai akses publik diputuskan | Kebijakan privasi dan teks persetujuan registrasi tidak final | 4, 8 | Client / Legal | TBD | RECOMMENDED |

### A.1 Ringkasan Status Keputusan

| Status | Jumlah | DEC |
|---|---:|---|
| PROVISIONAL | 6 | DEC-01, DEC-02, DEC-03, DEC-05, DEC-28, DEC-35 |
| CONFLICT | 1 | DEC-04 |
| TBD | 29 | DEC-06–DEC-15, DEC-17–DEC-22, DEC-24–DEC-26, DEC-29–DEC-31, DEC-33, DEC-34, DEC-36–DEC-38, DEC-40, DEC-41 |
| RECOMMENDED | 7 | DEC-16, DEC-23, DEC-27, DEC-32, DEC-39, DEC-42, DEC-43 |
| DECIDED | 0 | — |
| **Total** | **43** | |

> DEC-02 berstatus ganda (harga PROVISIONAL, basis harga TBD) dan dihitung pada PROVISIONAL.

### A.2 Keputusan Blocking per Phase

| Phase | DEC yang wajib diputuskan sebelum phase dimulai |
|---|---|
| Phase 1 — Approval dokumen | DEC-31 |
| Phase 3 — Database & Architecture | DEC-01, DEC-08, DEC-22, DEC-42 |
| Phase 4 — Auth & Participant | DEC-16, DEC-27, DEC-28, DEC-32, DEC-43 |
| Phase 5 — Registration & Payment | DEC-02, DEC-06, DEC-09, DEC-10, DEC-29, DEC-30, DEC-35, DEC-36 (DEC-19 opsional) |
| Phase 6 — Competition & Question | DEC-03, DEC-04, DEC-05, DEC-14 |
| Phase 7 — Examination Engine | DEC-07, DEC-11, DEC-24, DEC-33, DEC-34 |
| Phase 8 — Scoring & Ranking | DEC-04, DEC-12, DEC-13, DEC-23, DEC-26, DEC-37, DEC-39 |
| Phase 9 — Certificate & Announcement | DEC-12, DEC-17, DEC-25 |
| Phase 10 — Merchandise & Loyalty | DEC-15, DEC-20, DEC-21 |
| Phase 13–15 — Load test, UAT, Deployment | DEC-08, DEC-11, DEC-18 |

---

## B. Conflict Register (Setelah Verifikasi Sumber)

| ID | Topik | Sumber yang Bertentangan | Temuan Setelah Verifikasi | Resolusi Kerja | Status | DEC |
|---|---|---|---|---|---|---|
| CF-01 | Jumlah babak | Rancangan awal: 3 babak; PDF C1: satu kali kompetisi | PDF C4 "kuota kelulusan: tidak ada" dan flowchart tanpa babak mendukung 1 babak | 1 babak tanpa kualifikasi (prioritas sumber: catatan client > rancangan) | Resolved-provisional | DEC-01 |
| CF-02 | Harga VIP | PDF B1: 30K; rancangan: Rp100.000 | PDF berstatus belum ditentukan | Rp30.000, configurable | Resolved-provisional | DEC-02 |
| CF-03 | Jumlah soal | PDF C2: 30; rancangan: 50 | Komposisi PDF C5 berjumlah 30 soal | 30 soal | Resolved-provisional | DEC-03 |
| CF-04 | Durasi | PDF C3: 120 / Penalaran 90; rancangan: 90 | Catatan client lebih spesifik | 120 / Penalaran 90 | Resolved-provisional | DEC-05 |
| CF-05 | Pembayaran | Flowchart: Orderonline.id; PDF B4: QRIS by Dana; rancangan: QRIS + VA | Orderonline.id hanya muncul pada alur merchandise (FC-05, FC-09); pembayaran VIP pada FC-04 tidak melalui Orderonline.id | VIP: QRIS by Dana; merchandise: Orderonline.id; VA tidak dipakai (rekomendasi opsional). Mekanisme QRIS masih TBD | Partially resolved | DEC-06 |
| CF-06 | Sanksi pelanggaran ujian | Rancangan: deteksi tab + log; tidak ada keputusan | Tidak ada di PDF | Catat + peringatan | Open (TBD) | DEC-07 |
| CF-07 | Struktur kompetisi | Rancangan: multiple rounds; PDF C1 | Sama dengan CF-01 | Lihat CF-01 | Resolved-provisional | DEC-01 |
| CF-08 | Makna 3.000 peserta | Rancangan: 3.000 concurrent | Tidak ada di PDF | Target desain concurrent | Open (TBD) | DEC-08 |
| CF-09 | Nilai maksimum | Brief: maks. 98; PDF C5: komposisi 8×2 + 8×3 + 8×4 + 6×5 | Angka 98 tidak terdapat di PDF; komposisi PDF menghasilkan 102 | Nilai kerja 102 | Open (CONFLICT) | DEC-04 |

---

## C. Assumption Register

| ID | Asumsi | Dasar | Cara Validasi | Dampak jika Salah | Terkait |
|---|---|---|---|---|---|
| ASM-01 | Setiap peserta memiliki alamat email aktif yang dapat menerima email verifikasi | FC-02 mewajibkan email | Konfirmasi client; pantau tingkat verifikasi pada UAT | Peserta SD tanpa email tidak dapat mendaftar; perlu alternatif (email wali) | F-004, F-005 |
| ASM-02 | Ujian dikerjakan melalui browser (mobile/desktop) tanpa aplikasi native | Brief: web-based | Konfirmasi client | Jika aplikasi native diperlukan, cakupan dan biaya berubah besar | F-021, BR-029 |
| ASM-03 | Satu akun dimiliki dan dipakai oleh satu orang | Praktik umum | Syarat & ketentuan | Akun bersama merusak integritas hasil | F-004, DEC-24 |
| ASM-04 | Jenjang dipilih sendiri oleh peserta tanpa verifikasi | PDF A6, B3 | Konfirmasi DEC-16, DEC-28 | Jika diperlukan verifikasi, perlu modul bukti identitas | F-009 |
| ASM-05 | Orderonline.id hanya menerima pengalihan tautan; tidak ada pertukaran data | FC-05; API belum diperiksa | Pemeriksaan teknis Phase 10 | Jika API tersedia, fitur status pesanan dapat ditambahkan | F-037, DEC-20 |
| ASM-06 | Pengumuman Instagram dan kontak WhatsApp dioperasikan manual oleh panitia | FC-06 | Konfirmasi client | Jika otomatis, perlu WhatsApp Business API (biaya) | F-039, F-042, DEC-17 |
| ASM-07 | Zona waktu acuan tampilan adalah WIB, dengan label zona waktu | WV-33 | Konfirmasi client | Salah baca jadwal (RSK-20) | F-003 |
| ASM-08 | Satu peserta hanya mendaftar pada satu jenjang per event | Model registrasi | Konfirmasi client | Perlu relasi pendaftaran multi-jenjang | F-012 |
| ASM-09 | Soal disediakan oleh examiner dalam bahasa sesuai mapel (B. Inggris dalam bahasa Inggris) | Daftar mapel PDF A4 | Konfirmasi DEC-14 | Kebutuhan multi-bahasa antarmuka soal | F-027 |
| ASM-10 | Paket soal yang sama dipakai seluruh peserta satu event-mapel-jenjang | PDF C5 (nomor soal tetap per tingkat) | Konfirmasi client | Jika diperlukan variasi paket, scoring dan validasi berubah | F-028 |
| ASM-11 | Branding (logo, warna, font) diserahkan client dalam format siap pakai | PDF A2 | Serah terima aset di Phase 2 | Phase UI/UX tertunda | Phase 2 |
| ASM-12 | Event berjalan berulang (mis. bulanan), bukan hanya sekali | PDF C7 "di akhir bulan"; FC-04 "Pilih Event" | Konfirmasi DEC-18 | Jika hanya sekali, beberapa fitur multi-event dapat disederhanakan | F-026 |
| ASM-13 | Pembayaran VIP dalam Rupiah dan dilakukan peserta/wali sendiri | PDF B4 | Konfirmasi client | Pembayaran kolektif sekolah memerlukan alur berbeda | F-015 |
| ASM-14 | Tidak ada pembayaran kolektif/sekolah pada rilis awal | Tidak ada di sumber | Konfirmasi client | Perlu fitur pendaftaran massal | F-013 |
| ASM-15 | Panitia memiliki kapasitas melakukan review syarat Gratis bila diperlukan | PDF B1 | Konfirmasi DEC-09 | Antrean review; perlu persetujuan otomatis | F-014 |
| ASM-16 | Peserta mengakses ujian dengan koneksi internet minimal setara 3G/4G | Brief | Panduan teknis & cek perangkat | Tingkat kegagalan sesi tinggi (RSK-19) | F-020, F-022 |

---

## D. Requirement Approval Checklist (untuk Client)

Tanda tangan pada checklist ini menyatakan keputusan telah disahkan dan nilai kerja terkait berubah menjadi DECIDED.

| No | Item Persetujuan | DEC | Nilai Kerja yang Diajukan | Disetujui (Y/N) | Keputusan Final / Catatan |
|---|---|---|---|---|---|
| 1 | Ekspor penuh flowchart Figma telah diserahkan | DEC-31 | — | ☐ | |
| 2 | Nama kompetisi dan domain | DEC-22 | Aksara Champion; aksarachampions.com | ☐ | |
| 3 | Jenjang dan mata pelajaran per jenjang (PDF A3–A4) | — (WV-03, WV-04) | Sesuai PDF | ☐ | |
| 4 | Validasi usia | DEC-28 | Tanpa validasi | ☐ | |
| 5 | Penambahan field jenjang & kelas | DEC-16 | Ditambahkan | ☐ | |
| 6 | Persetujuan wali & kebijakan privasi | DEC-27 | Ditambahkan | ☐ | |
| 7 | Harga & basis harga VIP | DEC-02 | Rp30.000 per pendaftaran | ☐ | |
| 8 | Benefit VIP | DEC-10 | — | ☐ | |
| 9 | Syarat pendaftaran Gratis & mekanisme review | DEC-09 | — | ☐ | |
| 10 | Upgrade Gratis → VIP | DEC-29 | Tidak didukung | ☐ | |
| 11 | Mekanisme QRIS by Dana | DEC-06 | QRIS dinamis + webhook (rekomendasi) | ☐ | |
| 12 | Kebijakan tanpa refund dicantumkan di S&K | — (WV-14) | Tidak ada refund | ☐ | |
| 13 | Kapan pilihan mapel terkunci | DEC-30 | Saat disetujui/PAID | ☐ | |
| 14 | Voucher | DEC-19 | Ditunda | ☐ | |
| 15 | Struktur babak | DEC-01 | 1 babak | ☐ | |
| 16 | Jumlah soal | DEC-03 | 30 | ☐ | |
| 17 | Komposisi soal & nilai maksimum | DEC-04 | 8/8/8/6; maks. 102 | ☐ | |
| 18 | Durasi | DEC-05 | 120 menit; Penalaran 90 menit | ☐ | |
| 19 | Tipe & format soal | DEC-14 | Pilihan ganda 1 jawaban | ☐ | |
| 20 | Jadwal & mode waktu ujian | DEC-11 | — | ☐ | |
| 21 | Tanggal event & anggaran | DEC-18 | Akhir bulan | ☐ | |
| 22 | Sanksi pelanggaran ujian | DEC-07 | Catat + peringatan + review panitia | ☐ | |
| 23 | Single active session | DEC-24 | Aktif | ☐ | |
| 24 | Grace period jaringan | DEC-33 | 30 detik | ☐ | |
| 25 | Perpanjangan waktu saat gangguan | DEC-34 | Hanya gangguan sistemik | ☐ | |
| 26 | Lingkup ranking & jumlah juara | DEC-12 | Per mapel per jenjang | ☐ | |
| 27 | Tie-breaker (titik mulai & lanjutan) | DEC-13 | Mulai sesi peserta | ☐ | |
| 28 | Anulir soal & rescore | DEC-23 | Super Admin, ber-audit | ☐ | |
| 29 | Visibilitas hasil | DEC-26 | Skor + rincian per tingkat | ☐ | |
| 30 | Aturan sertifikat | DEC-25 | Per mapel, wajib submit | ☐ | |
| 31 | Kanal notifikasi | DEC-17 | Email + in-app | ☐ | |
| 32 | Makna Tawaran Upgrade Merchandise | DEC-20 | Tautan ke Orderonline.id | ☐ | |
| 33 | Mekanisme loyalty point | DEC-15 | — | ☐ | |
| 34 | Makna "Pesanan Diproses" pada loyalty | DEC-21 | — | ☐ | |
| 35 | Makna angka 3.000 | DEC-08 | Target concurrent | ☐ | |
| 36 | Peran FINANCE | DEC-32 | Izin pada PANITIA | ☐ | |

| Peran | Nama | Tanda Tangan | Tanggal |
|---|---|---|---|
| Perwakilan Client | | | |
| Ketua Panitia | | | |
| Project Manager | | | |
| Lead Developer | | | |
