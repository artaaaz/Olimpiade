# AKSARA CHAMPION — RENCANA ANGGARAN BIAYA (RAB) INFRASTRUKTUR

| Atribut | Keterangan |
|---|---|
| Proyek | Aksara Champion — Online Olympiad & Competition Management Platform |
| Dokumen | Infrastructure RAB |
| Versi | 1.0-draft |
| Tanggal | 9 Desember 2026 |
| Penyusun | Tim Analis Proyek |
| Status | Draft — **estimasi anggaran**, bukan penawaran harga resmi vendor |
| Acuan | [Infrastructure-Specification.md](../04-TECHNICAL/Infrastructure-Specification.md), [Requirement-Baseline.md](../00-AUDIT/Requirement-Baseline.md) |

### Revision History

| Versi | Tanggal | Perubahan | Oleh |
|---|---|---|---|
| 1.0-draft | 09-12-2026 | Draft awal RAB infrastruktur | Tim Analis Proyek |

---

## 1. Ruang Lingkup dan Prinsip

1. RAB ini hanya mencakup **biaya infrastruktur dan operasional sistem**. Biaya developer, desainer, panitia, hadiah, dan pemasaran **tidak** termasuk.
2. Harga dibedakan menjadi dua:
   - **Harga resmi vendor**: angka dari halaman harga vendor, dengan sumber dan tanggal akses.
   - **Estimasi anggaran**: angka yang dipakai untuk perencanaan, sudah memperhitungkan asumsi pemakaian dan cadangan.
3. Harga yang tidak dapat diverifikasi dari sumber resmi ditandai **"estimasi — belum diverifikasi"**. Angka tersebut wajib diganti dengan penawaran resmi atau hasil AWS/GCP Pricing Calculator sebelum anggaran disahkan.
4. Penyedia cloud belum diputuskan (DEC-INF-02). AWS region Jakarta dipakai sebagai **acuan harga** karena tarifnya dapat dibandingkan. Ini bukan keputusan vendor.
5. Sizing mengikuti hipotesis di Infrastructure-Specification §4.3 dan §5.3, dan dapat berubah setelah load test.

---

## 2. Asumsi Perhitungan

| ID | Asumsi | Nilai | Status |
|---|---|---|---|
| ASM-RAB-01 | Kurs anggaran USD → IDR | **Rp18.700 / USD**. Acuan: JISDOR BI 4 Des 2026 Rp18.417; proyeksi pasar Rp18.200–18.700 hingga akhir Desember 2026. Dipakai batas atas sebagai cadangan kurs | Asumsi, per 9 Des 2026 |
| ASM-RAB-02 | 1 bulan | 730 jam | Standar penagihan cloud |
| ASM-RAB-03 | Durasi kapasitas hari kompetisi | 72 jam per event (H-1 pre-warm, Hari H, H+1 ranking/sertifikat) | Asumsi; dikalikan jumlah hari ujian jika 5 mapel tersebar (DEC-11) |
| ASM-RAB-04 | Jumlah event per tahun | Ditampilkan sebagai skenario 1, 4, dan 12 event | TBD (DEC-18; PDF C7 "akhir bulan") |
| ASM-RAB-05 | Jumlah transaksi VIP | Contoh 1.000 dan 3.000 transaksi per event | TBD (DEC-08) |
| ASM-RAB-06 | Harga VIP | Rp30.000 per transaksi | PROVISIONAL (WV-08) |
| ASM-RAB-07 | Cadangan biaya (contingency) | 15% dari subtotal infrastruktur | Asumsi |
| ASM-RAB-08 | PPN | Layanan digital luar negeri (PMSE) dan sebagian penyedia lokal mengenakan PPN; dihitung terpisah sebagai **asumsi 11%** | Perlu konfirmasi bagian keuangan |
| ASM-RAB-09 | Volume email | ±8 email per peserta per event (verifikasi, pembayaran, jadwal, hasil, sertifikat) → ±24.000 email untuk 3.000 peserta | Asumsi |
| ASM-RAB-10 | Penyimpanan objek | ±50 GB (sertifikat PDF, bukti syarat, gambar soal, aset) | Asumsi |
| ASM-RAB-11 | Notifikasi WhatsApp otomatis | Tidak dianggarkan (F-042 Won't Have untuk saat ini) | Sesuai Baseline |
| ASM-RAB-12 | Merchandise | Checkout dan pembayaran merchandise terjadi di Orderonline.id. Biaya akun dan transaksi Orderonline **di luar RAB ini** dan TBD | CONFIRMED (alur) / TBD (biaya) |

---

## 3. Daftar Harga Referensi Vendor

Tanggal akses seluruh sumber: **9 Desember 2026**.

| No | Item | Harga resmi vendor | Sumber | Status verifikasi |
|---|---|---|---|---|
| H-01 | Cloudflare Free | USD 0/bulan | [cloudflare.com/plans](https://www.cloudflare.com/plans/) | Terverifikasi (halaman resmi) |
| H-02 | Cloudflare Pro | USD 25/bulan (bulanan) atau USD 20/bulan (tahunan) | [cloudflare.com/plans](https://www.cloudflare.com/plans/) | Terverifikasi (halaman resmi) |
| H-03 | Cloudflare Business | USD 250/bulan (bulanan) atau USD 2.400/tahun | [Blog Cloudflare](https://blog.cloudflare.com/adjusting-pricing-introducing-annual-plans-and-accelerating-innovation/) | Sumber resmi tetapi tahun 2022; cuplikan halaman harga terbaru tidak konsisten → **perlu verifikasi** |
| H-04 | Cloudflare Load Balancing (add-on) | — | Tidak ditemukan pada pencarian | **Estimasi — belum diverifikasi** |
| H-05 | Cloudflare R2 | USD 0,015/GB-bulan (Standard); egress gratis; free tier 10 GB-bulan, 1 juta operasi Class A, 10 juta Class B | [developers.cloudflare.com/r2/pricing](https://developers.cloudflare.com/r2/pricing/) | Terverifikasi (dokumentasi resmi) |
| H-06 | Resend Free / Pro | Free: 3.000 email/bulan (maks. 100/hari). Pro: USD 20/bulan untuk 50.000 email; kelebihan USD 0,90/1.000 | [resend.com/pricing](https://resend.com/pricing), [Resend docs](https://resend.com/docs/knowledge-base/what-is-resend-pricing) | Terverifikasi sebagian (tier Pro USD 35/100.000 hanya dari pihak ketiga) |
| H-07 | Sentry Developer / Team | Developer: gratis. Team: ±USD 26/bulan (tahunan) atau ±USD 29/bulan (bulanan), 50.000 error | [sentry.io/pricing](https://sentry.io/pricing/) (angka dari sumber pihak ketiga) | **Belum diverifikasi** di halaman resmi |
| H-08 | Grafana Cloud Free / Pro | Free: USD 0 (retensi 14 hari, log 50 GB/bulan). Pro: mulai USD 19/bulan + pemakaian | [grafana.com/pricing](https://grafana.com/pricing/) | Terverifikasi (halaman resmi) |
| H-09 | Grafana Cloud k6 | USD 0,15 per VUH (Pro); VUH = VU maksimum × menit ÷ 60; platform fee USD 19 termasuk 500 VUH | [Grafana docs — performance testing pricing](https://grafana.com/docs/grafana-cloud/platform/pricing-and-usage/performance-testing/) | Terverifikasi (dokumentasi resmi) |
| H-10 | Upstash Redis Fixed | 250 MB USD 10; 1 GB USD 20; 5 GB USD 100 per bulan | [upstash.com/pricing/redis](https://upstash.com/pricing/redis) | Terverifikasi (halaman resmi); ketersediaan region dekat Jakarta perlu dicek |
| H-11 | AWS EC2 c7g.xlarge (4 vCPU / 8 GB), Jakarta | ±USD 0,1666/jam (±USD 121,6/bulan) | [aws-pricing.com](https://aws-pricing.com/c7g.xlarge.html) (agregator) | **Belum diverifikasi** di AWS Pricing Calculator |
| H-12 | AWS EC2 c7g.large (2 vCPU / 4 GB), Jakarta | ±USD 0,0833/jam (diturunkan: ½ dari c7g.xlarge) | Inferensi dari H-11 | **Estimasi — belum diverifikasi** |
| H-13 | Amazon RDS PostgreSQL db.m7g.large, Jakarta, single-AZ | ±USD 0,235/jam (±USD 172/bulan) | [sparecores.com](https://sparecores.com/database/aws/db.m7g.large), [bytebase.com](https://www.bytebase.com/dbcost/rds/instance/db.m7g.large/) (agregator) | **Belum diverifikasi** |
| H-14 | Amazon RDS Multi-AZ / ukuran xlarge | ±2× tarif single-AZ / ±2× ukuran large (inferensi) | Inferensi dari H-13 | **Estimasi — belum diverifikasi** |
| H-15 | AWS Fargate, Jakarta | Tarif Jakarta tidak ditemukan. Dipakai tarif referensi US East (±USD 0,04048/vCPU-jam, ±USD 0,004445/GB-jam) + premi 15% | [aws.amazon.com/fargate/pricing](https://aws.amazon.com/fargate/pricing/) | **Estimasi — belum diverifikasi** |
| H-16 | AWS ALB, ElastiCache, NAT Gateway, storage RDS, data transfer (Jakarta) | — | Tidak diverifikasi | **Estimasi — belum diverifikasi** |
| H-17 | DigitalOcean Managed PostgreSQL | Mulai USD 15/bulan (tanpa region Jakarta) | [digitalocean.com/pricing](https://www.digitalocean.com/pricing) | Terverifikasi (pembanding saja) |
| H-18 | Biznet Gio NEO Lite (lokal) | Cuplikan halaman berbeda: Rp245.000–Rp900.000/bulan untuk 8–16 core; belum termasuk PPN 11% | [biznetgio.com/pricelist](https://biznetgio.com/pricelist) | **Belum diverifikasi** (harga tidak konsisten antarhalaman) |
| H-19 | Domain .com | Dynadot ±USD 10,88/tahun (Juli 2026); Hostinger Rp109.900 tahun pertama, perpanjangan Rp209.900 | [dynadot.com](https://www.dynadot.com/id/domain/prices), [hostinger.com/id/tld/domain-com](https://www.hostinger.com/id/tld/domain-com) | Terverifikasi (halaman registrar) |
| H-20 | MDR QRIS (regulasi BI) | Usaha Mikro (UMI): 0% s.d. Rp500.000 (sejak 15 Mar 2025). Per 1 Okt 2026: UKE/UME/UBE 0,7%. MDR ditanggung merchant dan **tidak boleh dibebankan ke konsumen** | [bi.go.id — MDR QRIS](https://www.bi.go.id/id/publikasi/ruang-media/cerita-bi/Pages/mdr-qris.aspx), [BCA — penyesuaian MDR QRIS](https://www.bca.co.id/id/informasi/news-and-features/2026/09/01/18/50/informasi-penyesuaian-merchant-discount-rate-mdr-transaksi-qris) | Terverifikasi (sumber resmi BI/bank); kategori merchant penyelenggara TBD |
| H-21 | Midtrans QRIS | 0,7% per transaksi sukses (merchant reguler) | [docs.midtrans.com](https://docs.midtrans.com/docs/what-is-the-applicable-transaction-fee-for-qris) | Terverifikasi (dokumentasi resmi); perlakuan PPN tidak konsisten antar sumber |
| H-22 | Xendit QRIS | 0,7% (disebut sudah termasuk PPN). Klaim biaya proses Rp4.000/transaksi tidak konsisten antar sumber | [xendit.co/en-id/pricing](https://xendit.co/en-id/pricing/) (via pihak ketiga) | **Belum diverifikasi** |
| H-23 | QRIS langsung dari DANA (merchant) | — | Tidak ditemukan | **TBD** (DEC-06) |

---

## 4. Ringkasan Total

Seluruh angka adalah **estimasi anggaran**, termasuk cadangan 15%, **sebelum PPN**. Kurs Rp18.700/USD. Pembulatan ke ribuan rupiah terdekat.

| Skenario | Alternatif 1 — Cost-efficient | Alternatif 2 — Scalable |
|---|---|---|
| A — Development/Staging (per bulan) | ±USD 118 ≈ **Rp2,21 juta** | ±USD 148 ≈ **Rp2,77 juta** |
| B — Production normal (per bulan) | ±USD 722 ≈ **Rp13,50 juta** | ±USD 1.005 ≈ **Rp18,79 juta** |
| C — Competition Day (tambahan per event, 72 jam) | ±USD 98 ≈ **Rp1,83 juta** | ±USD 167 ≈ **Rp3,12 juta** |
| C + opsi Cloudflare Business untuk bulan event | ±USD 356 ≈ Rp6,66 juta | ±USD 425 ≈ Rp7,96 juta |
| Kampanye load test awal (sekali, k6 self-hosted) | ±USD 166 ≈ Rp3,10 juta | ±USD 221 ≈ Rp4,13 juta |

Dengan asumsi PPN 11% (ASM-RAB-08): Skenario B ≈ Rp14,99 juta (Alt 1) dan ≈ Rp20,86 juta (Alt 2) per bulan.

**Catatan penting:** biaya tambahan hari kompetisi relatif kecil karena kapasitas besar hanya dipakai ±72 jam. Komponen biaya terbesar adalah biaya bulanan tetap, terutama database. Pilihan antara Alternatif 1 dan 2 lebih ditentukan oleh **toleransi risiko downtime** daripada oleh biaya hari kompetisi.

---

## 5. Rincian Alternatif 1 — Cost-efficient

### 5.1 Skenario A — Development/Staging (per bulan)

| No | Pos Biaya | Spesifikasi | Harga resmi vendor (ref.) | Estimasi anggaran (USD) | Keterangan |
|---|---|---|---|---:|---|
| 1 | Domain | — | H-19 | 0,0 | Dicatat pada Skenario B (satu domain untuk semua environment) |
| 2 | Application hosting | 1 VM 2 vCPU/4 GB (app + worker + Redis) | H-12 | 60,8 | Estimasi — belum diverifikasi |
| 3 | Database | Managed PostgreSQL kecil (2 vCPU/2–4 GB) | — | 35,0 | Estimasi — belum diverifikasi |
| 4 | Redis | Di VM yang sama | — | 0,0 | — |
| 5 | Load balancer | Tidak dipakai | — | 0,0 | — |
| 6 | Storage | R2 free tier | H-05 | 0,0 | — |
| 7 | CDN | Cloudflare Free | H-01 | 0,0 | — |
| 8 | Security | Cloudflare Free (WAF dasar) | H-01 | 0,0 | — |
| 9 | Email service | Resend Free | H-06 | 0,0 | Cukup untuk pengujian (≤100/hari) |
| 10 | Monitoring | Sentry Developer + Grafana Free | H-07, H-08 | 0,0 | — |
| 11 | Backup | Snapshot DB | — | 2,0 | Estimasi |
| 12 | Payment gateway | Sandbox | H-21/H-22 | 0,0 | — |
| 13 | Load testing | — | — | 0,0 | Lihat §7 |
| 14 | Maintenance | — | — | 0,0 | — |
| 15 | Additional usage | Data transfer, lain-lain | — | 5,0 | Estimasi |
| | **Subtotal** | | | **102,8** | |
| | Cadangan 15% | | | 15,4 | |
| | **Total per bulan** | | | **±118** | **≈ Rp2,21 juta** |

### 5.2 Skenario B — Production Normal (per bulan)

| No | Pos Biaya | Spesifikasi | Harga resmi vendor (ref.) | Estimasi anggaran (USD) | Keterangan |
|---|---|---|---|---:|---|
| 1 | Domain | aksarachampions.com (DEC-22) | H-19 | 1,1 | Anggaran Rp250.000/tahun (cadangan harga perpanjangan) |
| 2 | Application hosting | 2 VM app 4 vCPU/8 GB + 1 VM worker 2 vCPU/4 GB | H-11, H-12 | 304,0 | 2 × 121,6 + 60,8; belum diverifikasi |
| 3 | Database | PostgreSQL 2 vCPU/8 GB single-AZ + 100 GB + PITR | H-13 | 186,6 | 171,6 instance + ±15 storage; belum diverifikasi |
| 4 | Redis | Upstash Fixed 1 GB (atau Redis di VM) | H-10 | 20,0 | — |
| 5 | Load balancer | Cloudflare Load Balancing | H-04 | 10,0 | Estimasi — belum diverifikasi |
| 6 | Storage | R2 ±50 GB | H-05 | 1,0 | (50 − 10 GB gratis) × 0,015 + operasi |
| 7 | CDN | Cloudflare Pro (bulanan) | H-02 | 25,0 | USD 20 jika tahunan |
| 8 | Security | WAF & DDoS termasuk Cloudflare Pro | H-02 | 0,0 | Opsi Business lihat Skenario C |
| 9 | Email service | Resend Pro (50.000 email) | H-06 | 20,0 | — |
| 10 | Monitoring | Sentry Team + Grafana Cloud Free | H-07, H-08 | 29,0 | Sentry belum diverifikasi resmi |
| 11 | Backup | Snapshot + dump harian offsite | H-05 | 10,0 | Estimasi |
| 12 | Payment gateway | Tanpa biaya bulanan (biaya per transaksi, §8) | H-20–H-23 | 0,0 | TBD (DEC-06) |
| 13 | Load testing | — | — | 0,0 | Dianggarkan per event (Skenario C) |
| 14 | Maintenance | Uptime check, tooling operasional | — | 5,0 | Estimasi; tidak termasuk biaya personel |
| 15 | Additional usage | Data transfer keluar cloud, kelebihan log/email | — | 15,0 | Estimasi |
| | **Subtotal** | | | **627,7** | |
| | Cadangan 15% | | | 94,2 | |
| | **Total per bulan** | | | **±722** | **≈ Rp13,50 juta** |

Opsi hemat di luar periode event (RECOMMENDED, perlu disetujui): turunkan ke 1 VM aplikasi saat tidak ada pendaftaran atau ujian aktif, menghemat ±USD 140/bulan setelah cadangan. Risikonya, aplikasi tidak memiliki redundansi selama periode tersebut.

### 5.3 Skenario C — Competition Day (tambahan per event, 72 jam)

| No | Pos Biaya | Aktivitas | Estimasi anggaran (USD) | Keterangan |
|---|---|---|---:|---|
| 2 | Application hosting | +2 VM app 4 vCPU/8 GB × 72 jam | 24,0 | 2 × 0,1666 × 72 |
| 2 | Application hosting | Worker naik ke 4 vCPU/8 GB × 72 jam | 6,0 | Selisih tarif × 72 |
| 3 | Database | Naik ke 4 vCPU/16 GB × 72 jam | 16,9 | Selisih ±0,235/jam × 72; belum diverifikasi |
| 4 | Redis | Naik ke Upstash 5 GB (prorata ±3 hari) | 8,0 | Opsional, bergantung hasil load test |
| 8 | Security | (Opsional) Cloudflare Business untuk bulan event | (225,0) | Tidak dimasukkan ke total dasar |
| 9 | Email service | Lonjakan email | 0,0 | ±24.000 email masih dalam kuota Pro |
| 11 | Backup | Snapshot pra/pasca-event | 2,0 | — |
| 13 | Load testing | Uji ulang H-7: 4 VM generator × 6 jam + staging setara produksi 1 hari | 28,0 | k6 self-hosted |
| | **Subtotal** | | **84,9** | |
| | Cadangan 15% | | 12,7 | |
| | **Total tambahan per event** | | **±98** | **≈ Rp1,83 juta** |
| | Dengan opsi Cloudflare Business | | ±356 | ≈ Rp6,66 juta |

Jika ujian 5 mapel tersebar pada beberapa hari (DEC-11), kalikan baris hosting, database, dan Redis dengan jumlah hari kapasitas tambahan.

---

## 6. Rincian Alternatif 2 — Production-oriented Scalable (acuan AWS Jakarta)

### 6.1 Skenario A — Development/Staging (per bulan)

| No | Pos Biaya | Spesifikasi | Estimasi anggaran (USD) | Keterangan |
|---|---|---|---:|---|
| 1 | Domain | — | 0,0 | Dicatat di Skenario B |
| 2 | Application hosting | 2 task container 0,5 vCPU/1 GB | 41,4 | H-15; belum diverifikasi |
| 3 | Database | PostgreSQL kecil single-AZ | 35,0 | Estimasi — belum diverifikasi |
| 4 | Redis | Node kecil | 15,0 | Estimasi |
| 5 | Load balancer | 1 load balancer | 25,0 | H-16; belum diverifikasi |
| 6–10 | Storage, CDN, security, email, monitoring | Paket gratis (R2, Cloudflare Free, Resend Free, Sentry Developer, Grafana Free) | 0,0 | — |
| 11 | Backup | Snapshot | 2,0 | — |
| 12–14 | Payment, load testing, maintenance | Sandbox / — / — | 0,0 | Staging memakai subnet publik untuk menghindari NAT gateway |
| 15 | Additional usage | Data transfer | 10,0 | Estimasi |
| | **Subtotal** | | **128,4** | |
| | Cadangan 15% | | 19,3 | |
| | **Total per bulan** | | **±148** | **≈ Rp2,77 juta** |

### 6.2 Skenario B — Production Normal (per bulan)

| No | Pos Biaya | Spesifikasi | Estimasi anggaran (USD) | Keterangan |
|---|---|---|---:|---|
| 1 | Domain | aksarachampions.com | 1,1 | H-19 |
| 2 | Application hosting | App 3 task × 1 vCPU/2 GB + worker 1 task × 1 vCPU/2 GB | 165,7 | 4 × ±41,4; H-15 belum diverifikasi |
| 3 | Database | PostgreSQL Multi-AZ 2 vCPU/8 GB + 100 GB | 373,1 | ±343,1 instance (H-14) + ±30 storage; belum diverifikasi |
| 4 | Redis | Managed Redis primary + replica (node kecil) | 100,0 | H-16; belum diverifikasi |
| 5 | Load balancer | Application Load Balancer | 30,0 | H-16; belum diverifikasi |
| 6 | Storage | R2 ±50 GB | 1,0 | H-05 |
| 7 | CDN | Cloudflare Pro | 25,0 | H-02 |
| 8 | Security | WAF & DDoS via Cloudflare Pro | 0,0 | — |
| 9 | Email service | Resend Pro | 20,0 | H-06 |
| 10 | Monitoring | Sentry Team (29) + Grafana Pro (19) + metrik/log cloud (±20) | 68,0 | Sebagian belum diverifikasi |
| 11 | Backup | Salinan snapshot lintas region/akun | 15,0 | Estimasi |
| 12 | Payment gateway | Tanpa biaya bulanan | 0,0 | §8 |
| 13 | Load testing | — | 0,0 | Skenario C |
| 14 | Maintenance | Tooling operasional | 5,0 | Estimasi |
| 15 | Additional usage | NAT gateway (±45) + data transfer (±25) | 70,0 | Estimasi — belum diverifikasi |
| | **Subtotal** | | **873,9** | |
| | Cadangan 15% | | 131,1 | |
| | **Total per bulan** | | **±1.005** | **≈ Rp18,79 juta** |

### 6.3 Skenario C — Competition Day (tambahan per event, 72 jam)

| No | Pos Biaya | Aktivitas | Estimasi anggaran (USD) | Keterangan |
|---|---|---|---:|---|
| 2 | Application hosting | 10 task × 2 vCPU/4 GB selama 12 jam window + 6 task selama 60 jam, dikurangi baseline | 42,2 | Tarif ±0,1136/task-jam; belum diverifikasi |
| 2 | Application hosting | +2 task worker × 72 jam | 8,2 | — |
| 3 | Database | Multi-AZ naik ke 4 vCPU/16 GB × 72 jam | 33,8 | Selisih ±0,47/jam × 72 |
| 3 | Database | Read replica untuk ekspor/ranking (48 jam) | 11,3 | Opsional |
| 4 | Redis | Naik satu tingkat | 10,0 | Estimasi |
| 8 | Security | (Opsional) Cloudflare Business | (225,0) | Tidak dimasukkan ke total dasar |
| 11 | Backup | Snapshot pra/pasca-event | 2,0 | — |
| 13 | Load testing | Uji ulang H-7: generator + staging setara produksi 1 hari | 37,5 | k6 self-hosted |
| | **Subtotal** | | **145,0** | |
| | Cadangan 15% | | 21,8 | |
| | **Total tambahan per event** | | **±167** | **≈ Rp3,12 juta** |
| | Dengan opsi Cloudflare Business | | ±425 | ≈ Rp7,96 juta |

---

## 7. Biaya Load Testing (Kampanye Awal Sebelum Event Pertama)

Skenario uji mengikuti Test Plan: 100, 500, 1.000, 2.000, 3.000, dan 4.500 VU, masing-masing ±30 menit, dua putaran (sebelum dan sesudah optimasi).

| Opsi | Perhitungan | Estimasi (USD) | Estimasi (IDR) | Catatan |
|---|---|---:|---:|---|
| **k6 OSS self-hosted (RECOMMENDED)** | 6 VM generator 4 vCPU × 24 jam total (±USD 24) + staging dinaikkan setara produksi ±5 hari (Alt 1 ±USD 120 / Alt 2 ±USD 168) + cadangan 15% | Alt 1 ±166 / Alt 2 ±221 | Rp3,10 juta / Rp4,13 juta | Generator ditempatkan di region Jakarta, di luar jaringan aplikasi |
| Grafana Cloud k6 | VUH per putaran = (100+500+1.000+2.000+3.000+4.500) × 30 ÷ 60 = **5.550 VUH** × USD 0,15 = USD 832,5; dua putaran ±USD 1.665 (belum termasuk staging) | ±1.665 | ±Rp31,1 juta | Harga terverifikasi (H-09); lebih praktis tetapi jauh lebih mahal |

Angka 4.500 VU adalah **target uji headroom**, bukan kapasitas yang sudah terbukti.

---

## 8. Biaya Transaksi Pembayaran VIP

**Rumus:**

> Biaya transaksi per event = N_trx × (Rp30.000 × MDR + biaya tetap per transaksi, jika ada)

Keterangan:
- N_trx = jumlah pembayaran VIP berstatus PAID (TBD, DEC-08).
- MDR bergantung pada kategori merchant penyelenggara dan provider yang dipilih (DEC-06).
- Menurut Bank Indonesia, MDR QRIS **ditanggung merchant dan tidak boleh dibebankan kepada pembayar** (H-20). Ketentuan ini menjawab sebagian REQ-PAY-008: biaya MDR tidak dapat ditambahkan ke harga yang dibayar peserta sebagai biaya QRIS.

| Skema MDR | Biaya per transaksi | 1.000 transaksi | 3.000 transaksi | Sumber / Status |
|---|---:|---:|---:|---|
| 0% — merchant Usaha Mikro (UMI), transaksi ≤ Rp500.000 | Rp0 | Rp0 | Rp0 | H-20; kelayakan kategori UMI bagi penyelenggara TBD |
| 0,7% — merchant reguler (UKE/UME/UBE, berlaku 1 Okt 2026) atau aggregator (Midtrans/Xendit) | Rp210 | Rp210.000 | Rp630.000 | H-20, H-21, H-22 |
| 0,7% + biaya tetap Rp4.000 (jika klaim biaya proses aggregator benar) | Rp4.210 | Rp4.210.000 | Rp12.630.000 | H-22 — **belum diverifikasi**; setara ±14% dari harga VIP |
| QRIS langsung DANA | TBD | TBD | TBD | H-23 |

Pembanding pendapatan kotor VIP: 1.000 transaksi = Rp30.000.000; 3.000 transaksi = Rp90.000.000.

Biaya lain yang perlu dikonfirmasi ke provider: biaya penarikan/settlement, PPN atas fee, dan biaya minimum bulanan jika ada (TBD, DEC-06).

---

## 9. Proyeksi Tahunan

Komponen: Skenario B × 12 + Skenario A (staging berjalan) × 12 + Skenario C × jumlah event + kampanye load test awal. Sebelum PPN; tidak termasuk biaya transaksi pembayaran (§8).

| Jumlah event/tahun | Alternatif 1 (USD) | Alternatif 1 (IDR) | Alternatif 2 (USD) | Alternatif 2 (IDR) |
|---|---:|---:|---:|---:|
| 1 event | ±10.344 | ≈ Rp193,4 juta | ±14.224 | ≈ Rp266,0 juta |
| 4 event | ±10.638 | ≈ Rp198,9 juta | ±14.725 | ≈ Rp275,4 juta |
| 12 event (bulanan, sesuai PDF C7 jika rutin) | ±11.422 | ≈ Rp213,6 juta | ±16.061 | ≈ Rp300,3 juta |

Rincian dasar tahunan:
- Alternatif 1 = 722 × 12 + 118 × 12 + 98 × N + 166.
- Alternatif 2 = 1.005 × 12 + 148 × 12 + 167 × N + 221.

**Biaya per event** jika infrastruktur produksi hanya dihidupkan sekitar event (mis. 1 bulan per event, lalu dimatikan):

| Komponen | Alternatif 1 | Alternatif 2 |
|---|---:|---:|
| 1 bulan Skenario B + Skenario C | ±USD 820 ≈ Rp15,3 juta | ±USD 1.172 ≈ Rp21,9 juta |

Model "hidupkan per event" hanya layak jika registrasi, pengumuman, dan unduh sertifikat tidak perlu tersedia sepanjang tahun. Ini keputusan bisnis (TBD).

---

## 10. Biaya Tambahan yang Mungkin Timbul

| Item | Pemicu | Perkiraan | Status |
|---|---|---|---|
| Kelebihan email | Lebih dari 50.000 email/bulan | USD 0,90 per 1.000 email | H-06 |
| Kelebihan log/metrics | Log ujian (`exam_events`) dikirim ke layanan logging | Grafana Pro: mulai USD 0,40/GB tulis + 0,10/GB retensi | H-08 |
| Data transfer keluar cloud | Ekspor besar, gambar soal tanpa cache CDN | Bergantung pemakaian | Estimasi |
| Cloudflare Business | Butuh WAF/SLA lebih tinggi pada bulan event | USD 250/bulan | H-03 (perlu verifikasi) |
| Upgrade database permanen | Load test menunjukkan DB menjadi bottleneck | ±2× biaya pos database | Estimasi |
| Pemindaian keamanan / pentest eksternal | Rekomendasi Security-Specification | TBD (penawaran vendor) | TBD |
| WhatsApp Business API | Jika F-042 diaktifkan kelak | TBD | DEC-17 |
| Orderonline.id | Akun dan biaya transaksi merchandise | TBD | DEC-20 |
| Selisih kurs | Rupiah melemah di atas Rp18.700 | Setiap +Rp500/USD ≈ +2,7% biaya berbasis USD | ASM-RAB-01 |
| PPN | Penagihan layanan digital | ±11% dari tagihan | ASM-RAB-08 |

---

## 11. Rekomendasi Anggaran (RECOMMENDED — Belum Disetujui)

1. Untuk event pertama, anggarkan **Alternatif 1 Skenario B + C** ditambah kampanye load test awal. Totalnya ±Rp15,3 juta untuk bulan event pertama, ±Rp3,1 juta untuk load test, ditambah PPN.
2. Siapkan cadangan peningkatan ke Alternatif 2 (selisih ±Rp5,3 juta/bulan) jika hasil load test atau keputusan RTO (Infrastructure-Specification §11) mengharuskannya.
3. Sebelum anggaran disahkan:
   - Minta penawaran resmi atau hasil Pricing Calculator untuk seluruh pos bertanda "belum diverifikasi".
   - Konfirmasi tarif MDR QRIS dari DANA atau provider terpilih (DEC-06).

---

## 12. Sumber

Seluruh sumber diakses pada 9 Desember 2026.

- Cloudflare Plans — https://www.cloudflare.com/plans/
- Cloudflare blog (penyesuaian harga) — https://blog.cloudflare.com/adjusting-pricing-introducing-annual-plans-and-accelerating-innovation/
- Cloudflare R2 Pricing — https://developers.cloudflare.com/r2/pricing/
- Resend Pricing — https://resend.com/pricing ; https://resend.com/docs/knowledge-base/what-is-resend-pricing
- Sentry Pricing — https://sentry.io/pricing/
- Grafana Cloud Pricing — https://grafana.com/pricing/
- Grafana Cloud k6 pricing — https://grafana.com/docs/grafana-cloud/platform/pricing-and-usage/performance-testing/
- Upstash Redis Pricing — https://upstash.com/pricing/redis
- AWS c7g.xlarge (agregator) — https://aws-pricing.com/c7g.xlarge.html
- Amazon RDS db.m7g.large (agregator) — https://sparecores.com/database/aws/db.m7g.large ; https://www.bytebase.com/dbcost/rds/instance/db.m7g.large/
- AWS Fargate Pricing — https://aws.amazon.com/fargate/pricing/
- AWS Elastic Load Balancing Pricing — https://aws.amazon.com/elasticloadbalancing/pricing/
- DigitalOcean Pricing — https://www.digitalocean.com/pricing
- Biznet Gio Pricelist — https://biznetgio.com/pricelist
- Dynadot Domain Prices — https://www.dynadot.com/id/domain/prices
- Hostinger Domain .com — https://www.hostinger.com/id/tld/domain-com
- Bank Indonesia — MDR QRIS — https://www.bi.go.id/id/publikasi/ruang-media/cerita-bi/Pages/mdr-qris.aspx
- BCA — Penyesuaian MDR QRIS — https://www.bca.co.id/id/informasi/news-and-features/2026/09/01/18/50/informasi-penyesuaian-merchant-discount-rate-mdr-transaksi-qris
- Midtrans — Biaya QRIS — https://docs.midtrans.com/docs/what-is-the-applicable-transaction-fee-for-qris
- Xendit Pricing — https://xendit.co/en-id/pricing/
- Kurs: Kontan — https://pusatdata.kontan.co.id/news/dolar-as-makin-perkasa-kurs-rupiah-melemah-049-sepekan-hingga-jumat-412 ; proyeksi — https://investasi.kontan.co.id/news/ruang-pelemahan-masih-terbuka-rupiah-berisiko-tembus-rp-19000-jika-the-fed-agresif

---

## 13. Approval

| Peran | Nama | Tanggal | Tanda Tangan |
|---|---|---|---|
| Perwakilan Client | | | |
| Bagian Keuangan | | | |
| Project Manager | | | |
