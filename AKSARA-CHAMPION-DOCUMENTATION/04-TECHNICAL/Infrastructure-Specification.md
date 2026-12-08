# AKSARA CHAMPION — INFRASTRUCTURE SPECIFICATION

| Atribut | Keterangan |
|---|---|
| Proyek | Aksara Champion — Online Olympiad & Competition Management Platform |
| Dokumen | Infrastructure Specification |
| Versi | 1.0-draft |
| Tanggal | 9 Desember 2026 |
| Penyusun | Tim Analis Proyek |
| Status | Draft — menunggu review tim teknis dan keputusan client |
| Acuan | [Requirement-Baseline.md](../00-AUDIT/Requirement-Baseline.md) (WV-32, §7, §10, DEC-06, DEC-08, DEC-11, DEC-18, DEC-22) |
| Dokumen terkait | [Infrastructure-RAB.md](../06-BUDGET/Infrastructure-RAB.md), [05-QA/Test-Plan.md](../05-QA/Test-Plan.md) (Performance & Load Testing) |

### Revision History

| Versi | Tanggal | Perubahan | Oleh |
|---|---|---|---|
| 1.0-draft | 09-12-2026 | Draft awal spesifikasi infrastruktur | Tim Analis Proyek |

---

## 1. Tujuan dan Ruang Lingkup

Dokumen ini menetapkan rancangan infrastruktur untuk menjalankan Aksara Champion dengan target desain **3.000 peserta ujian bersamaan** (WV-32), serta menguji headroom sampai **4.500 virtual users**. Cakupan dokumen:

1. Evaluasi 15 komponen infrastruktur.
2. Dua alternatif arsitektur: **Alternatif 1 — Cost-efficient** dan **Alternatif 2 — Production-oriented scalable**.
3. Strategi scale-up untuk hari kompetisi, environment, CI/CD, runbook hari ujian, disaster recovery, dan observability.

Di luar cakupan dokumen ini:
- Strategi dan skenario load testing. Lihat [05-QA/Test-Plan.md](../05-QA/Test-Plan.md).
- Rincian biaya. Lihat [06-BUDGET/Infrastructure-RAB.md](../06-BUDGET/Infrastructure-RAB.md).
- Kontrol keamanan aplikasi. Lihat [Security-Specification.md](Security-Specification.md).

### 1.1 Prinsip yang Mengikat

| No | Prinsip | Status |
|---|---|---|
| P-01 | **Kapasitas harus dibuktikan dengan pengujian.** Seluruh sizing di dokumen ini bersifat **hipotesis** dan divalidasi melalui load test bertahap (100 → 3.000 VU, headroom 4.500 VU) | CONFIRMED (brief) |
| P-02 | Arsitektur aplikasi **modular monolith**: satu aplikasi Next.js (UI + REST API `/api/v1`) dan satu proses worker Node.js (Baseline §7) | RECOMMENDED |
| P-03 | Tidak mengunci vendor. Setiap komponen memakai antarmuka standar (PostgreSQL, protokol Redis, S3 API, SMTP/HTTP email, container OCI) sehingga dapat dipindah antarpenyedia | RECOMMENDED |
| P-04 | Prioritas reliability examination engine: timer server, autosave idempoten, paket soal di-cache, auto-submit oleh worker (Baseline §10) | CONFIRMED (brief) |
| P-05 | Data disimpan di region **Indonesia (Jakarta)** jika memungkinkan, demi latensi peserta dan pertimbangan UU PDP | RECOMMENDED (DEC-27) |
| P-06 | Infrastruktur dapat dinaikkan kapasitasnya sementara untuk hari kompetisi, lalu diturunkan kembali | CONFIRMED (brief) |

### 1.2 Keputusan Terbuka yang Mempengaruhi Infrastruktur

| DEC | Topik | Dampak terhadap infrastruktur | Asumsi kerja di dokumen ini |
|---|---|---|---|
| DEC-08 | Makna angka 3.000 | Jika 3.000 adalah total pendaftar, concurrency riil bisa lebih rendah; jika minimum concurrent, sizing di sini berlaku | 3.000 concurrent (target desain) |
| DEC-11 | Mode jadwal ujian (serentak vs jendela fleksibel) | Mode serentak menciptakan lonjakan login dan mulai sesi dalam beberapa menit; jendela fleksibel meratakan beban | Skenario terburuk: serentak |
| DEC-18 | Tanggal event & anggaran | Menentukan alternatif yang terjangkau dan jadwal pre-warm | Event "akhir bulan" (PDF C7), frekuensi TBD |
| DEC-06 | Mekanisme QRIS by Dana | Ada/tidaknya endpoint webhook publik dan job rekonsiliasi | Disiapkan untuk webhook dan verifikasi manual |
| DEC-22 | Domain | DNS, sertifikat TLS, konfigurasi CDN | aksarachampions.com |

---

## 2. Estimasi Profil Beban (Hipotesis Kerja)

Estimasi ini dipakai untuk sizing awal dan **wajib divalidasi** melalui load test. Seluruh angka berstatus **RECOMMENDED — hipotesis**.

| Aktivitas | Asumsi | Estimasi Beban |
|---|---|---|
| Login menjelang ujian (mode serentak) | 3.000 peserta login dalam 10–15 menit sebelum window; puncak 20% dalam 1 menit | Rata-rata ±5 req/s; puncak ±50–100 req/s (login + dashboard) |
| Mulai sesi (API-EXAM-03) + ambil paket soal (API-EXAM-05) | 3.000 sesi dimulai dalam 2–5 menit pertama | Puncak ±25–50 sesi/s; paket soal disajikan dari Redis, bukan query DB per peserta |
| Autosave jawaban (API-ANS-01) | 30 soal, rata-rata 1,5 perubahan per soal, dalam 120 menit | Rata-rata ±10–20 req/s; puncak menjelang akhir waktu ±100 req/s |
| Heartbeat (API-EXAM-08) | Interval 30 detik (configurable) | ±100 req/s konstan |
| Log aktivitas (API-EXAM-07) | Batch per 30–60 detik atau saat event visibility | ±50–100 req/s, insert batch |
| Submit & auto-submit | Terkonsentrasi di menit-menit terakhir window | Puncak ±50–100 submit/s; scoring diproses asinkron oleh worker |
| Aset statis (JS, CSS, gambar soal) | Disajikan CDN | Tidak membebani origin setelah cache terisi |

**Target desain origin (hipotesis):** 300–500 req/s API berkelanjutan dengan p95 < 500 ms dan error rate < 0,1% pada 3.000 VU. Target final NFR ditetapkan di FSD bagian H dan Test Plan.

**Titik rawan yang diantisipasi:**
1. Lonjakan koneksi database. Dimitigasi dengan connection pooling (PgBouncer, transaction mode) dan batas pool per instance aplikasi.
2. Thundering herd saat mulai serentak. Dimitigasi dengan paket soal yang di-cache dan di-pre-warm sebelum window, serta jitter pada heartbeat di sisi klien.
3. Lonjakan tulis di akhir waktu. Dimitigasi dengan upsert jawaban per (sesi, nomor soal), insert batch untuk `exam_events`, dan auto-submit melalui antrean worker.

---

## 3. Evaluasi Komponen Infrastruktur

| No | Komponen | Kebutuhan Aksara Champion | Opsi yang Dievaluasi | Rekomendasi | Status |
|---|---|---|---|---|---|
| 1 | **Application server** | Menjalankan Next.js (SSR + REST API) secara stateless agar dapat diskalakan horizontal | (a) VM/VPS dengan Node.js + process manager; (b) container di layanan terkelola (AWS ECS Fargate, GCP Cloud Run); (c) platform serverless/edge | (a) untuk Alt 1, (b) untuk Alt 2. Serverless murni kurang cocok karena autosave/heartbeat bervolume tinggi dan koneksi DB yang banyak; dapat dievaluasi ulang setelah load test | RECOMMENDED |
| 2 | **Load balancer** | Membagi trafik ke ≥2 instance aplikasi, health check, TLS | (a) Cloudflare Load Balancing (add-on); (b) AWS ALB / GCP Cloud Load Balancing; (c) Nginx/HAProxy di VM sendiri | Alt 1: (a) agar tidak ada single point of failure di VM. Alt 2: (b). Opsi (c) hanya untuk development | RECOMMENDED |
| 3 | **Database server** | PostgreSQL, integritas transaksi untuk jawaban, pembayaran, ranking; PITR | (a) Managed PostgreSQL single-AZ; (b) Managed PostgreSQL Multi-AZ (standby sinkron); (c) PostgreSQL self-managed di VM | Alt 1: (a) dengan PITR. Alt 2: (b). Opsi (c) tidak direkomendasikan karena beban operasional backup/failover tanpa tim DBA | RECOMMENDED |
| 4 | **Connection pooling** | Membatasi jumlah koneksi aktual ke PostgreSQL saat lonjakan | (a) PgBouncer (transaction pooling) sebagai sidecar/VM; (b) pooler bawaan layanan terkelola (mis. RDS Proxy); (c) pool di aplikasi (Prisma) saja | (a) sebagai baseline, ditambah batas pool per instance aplikasi. (b) opsional di Alt 2. Kompatibilitas Prisma dengan transaction pooling wajib diuji (prepared statements) | RECOMMENDED |
| 5 | **Redis** | Cache paket soal, rate limiting, antrean job (BullMQ atau sejenis), cache leaderboard loyalty, sesi ujian aktif | (a) Managed Redis (AWS ElastiCache, GCP Memorystore); (b) Redis serverless/fixed (mis. Upstash); (c) Redis di VM sendiri | Alt 1: (b) atau (c). Lokasi region wajib dekat aplikasi (latensi). Alt 2: (a) dengan replika. Antrean job harus memakai Redis dengan persistensi (AOF/replica) agar job auto-submit tidak hilang | RECOMMENDED |
| 6 | **Object storage** | Buku panduan event, gambar soal, bukti syarat Gratis, PDF sertifikat, foto merchandise, file ekspor | (a) Cloudflare R2 (S3-compatible, tanpa biaya egress); (b) AWS S3 Jakarta; (c) object storage penyedia lokal | (a) sebagai baseline. Jika kebijakan data mengharuskan data pribadi (bukti syarat) tetap di Indonesia, simpan bucket privat di (b)/(c). File privat wajib diakses melalui signed URL | RECOMMENDED; lokasi data TBD (DEC-27) |
| 7 | **CDN** | Aset statis, gambar soal, halaman publik | Cloudflare CDN; CloudFront; CDN penyedia lokal | Cloudflare, karena sekaligus menyediakan DNS, WAF, DDoS protection, dan load balancing dalam satu panel | RECOMMENDED |
| 8 | **WAF** | Proteksi OWASP, rate limit di edge, blokir bot pada endpoint login/registrasi | Cloudflare WAF (Pro/Business); AWS WAF | Cloudflare WAF di kedua alternatif. AWS WAF hanya jika Cloudflare tidak dipakai | RECOMMENDED |
| 9 | **DDoS protection** | Melindungi hari ujian dari serangan volumetrik | Cloudflare (unmetered DDoS di semua paket); AWS Shield Standard | Cloudflare di depan seluruh trafik; origin hanya menerima trafik dari IP Cloudflare | RECOMMENDED |
| 10 | **Backup** | PITR database, snapshot harian, salinan offsite, backup object storage penting | Backup otomatis layanan terkelola + dump logis terjadwal ke storage terpisah | PITR aktif (retensi ≥7 hari), snapshot sebelum dan sesudah setiap event, dump logis harian terenkripsi ke bucket terpisah (akun/penyedia berbeda). Uji restore wajib terjadwal | RECOMMENDED |
| 11 | **Monitoring** | Metrik aplikasi (latensi, error rate, RPS), metrik DB (koneksi, query latency), Redis, antrean job; uptime check; alert | Grafana Cloud; CloudWatch/Cloud Monitoring; Prometheus self-hosted | Sentry (error & performance) + Grafana Cloud (metrics/logs/dashboard) + metrik bawaan cloud. Uptime check eksternal untuk halaman publik dan endpoint health | RECOMMENDED |
| 12 | **Logging** | Log terstruktur JSON dengan request ID; terpisah dari audit log bisnis (`audit_logs` di DB) | Grafana Loki (Grafana Cloud); CloudWatch Logs; ELK self-hosted | Log terstruktur dikirim ke Grafana Cloud atau CloudWatch. Retensi 30 hari (operasional); log keamanan lebih lama (TBD di Security-Specification). Data pribadi dan token tidak boleh tercatat di log | RECOMMENDED |
| 13 | **Email service** | Verifikasi akun, reset password, notifikasi pembayaran dan jadwal (F-005, F-007, F-041) | Resend; Amazon SES; layanan email transaksional lain | Resend sebagai baseline (sesuai kandidat stack), dengan SPF, DKIM, dan DMARC pada domain. SES sebagai alternatif biaya rendah. Kuota harian paket gratis tidak mencukupi untuk registrasi massal | RECOMMENDED |
| 14 | **Payment gateway** | Pembayaran VIP via QRIS by Dana (WV-12); webhook bertanda tangan; rekonsiliasi | (a) QRIS statis Dana + verifikasi manual; (b) QRIS dinamis langsung dari DANA (API merchant); (c) payment aggregator berlisensi yang menerbitkan QRIS dinamis (dapat dibayar dengan aplikasi DANA) | Belum diputuskan (DEC-06). Infrastruktur menyiapkan endpoint webhook publik (API-PAY-03) di belakang WAF dengan allowlist IP provider jika tersedia, serta job inquiry/expiry di worker. Pembayaran merchandise tetap melalui Orderonline.id dan **tidak** melalui infrastruktur ini | TBD (DEC-06) |
| 15 | **Background workers** | Auto-submit sesi lewat deadline, scoring, ranking run, generate sertifikat PDF, email, expiry pembayaran, ekspor laporan | (a) Proses worker Node.js terpisah dengan antrean Redis; (b) layanan antrean terkelola (SQS/Cloud Tasks) | (a) sebagai baseline (satu codebase). Worker berjalan di instance terpisah dari aplikasi web agar beban generate PDF/scoring tidak mengganggu ujian. Job kritis (auto-submit) diberi prioritas antrean tersendiri | RECOMMENDED |

---

## 4. Alternatif 1 — Cost-efficient Architecture

### 4.1 Deskripsi

Beberapa VM/VPS untuk aplikasi dan worker, managed PostgreSQL single-AZ dengan PITR, Redis terkelola atau di VM, serta Cloudflare di depan seluruh trafik sebagai CDN, WAF, DDoS protection, dan load balancer.

Penyedia kandidat untuk VM dan database (belum diputuskan):
- AWS region Jakarta (ap-southeast-3) — EC2 + Amazon RDS for PostgreSQL.
- GCP region Jakarta (asia-southeast2) — Compute Engine + Cloud SQL.
- Penyedia lokal (mis. Biznet Gio, IDCloudHost) — VM di data center Indonesia; ketersediaan managed PostgreSQL dengan PITR perlu diverifikasi.

### 4.2 Diagram

```mermaid
flowchart LR
    U[Peserta & Admin<br/>browser desktop/mobile] --> CF[Cloudflare<br/>DNS · CDN · WAF · DDoS · Load Balancing]
    CF --> APP1[VM App 1<br/>Next.js]
    CF --> APP2[VM App 2<br/>Next.js]
    APP1 --> PGB[PgBouncer]
    APP2 --> PGB
    WRK[VM Worker<br/>Node.js jobs + PgBouncer] --> PGB
    PGB --> DB[(Managed PostgreSQL<br/>single-AZ + PITR)]
    APP1 --> R[(Redis<br/>cache · rate limit · queue)]
    APP2 --> R
    WRK --> R
    APP1 --> OBJ[(Object Storage<br/>R2/S3)]
    WRK --> OBJ
    WRK --> MAIL[Email Service]
    PAY[Provider QRIS<br/>DEC-06] -- webhook --> CF
    APP1 -. errors .-> OBS[Sentry · Grafana Cloud]
    WRK -. errors .-> OBS
    DB -. snapshot/dump .-> BK[(Backup offsite)]
```

### 4.3 Sizing Awal (Hipotesis, divalidasi load test)

| Komponen | Normal (Skenario B) | Hari kompetisi (Skenario C) | Catatan |
|---|---|---|---|
| VM aplikasi | 2 × 4 vCPU / 8 GB | 4 × 4 vCPU / 8 GB (atau 2 × 8 vCPU / 16 GB) | Minimal 2 instance agar tidak ada single point of failure |
| VM worker | 1 × 2 vCPU / 4 GB (juga menjalankan PgBouncer) | 1–2 × 4 vCPU / 8 GB | Generate sertifikat massal dijadwalkan di luar window ujian |
| PostgreSQL | 2 vCPU / 8 GB, storage 100 GB SSD, PITR 7 hari | Naik sementara ke 4 vCPU / 16 GB | Resize database biasanya menimbulkan downtime singkat; lakukan ≥24 jam sebelum event |
| Redis | 1 GB, persistensi aktif | 1–5 GB | Lokasi region wajib sama atau berdekatan dengan aplikasi |
| Object storage | ±50 GB | Sama | Bertambah sesuai jumlah sertifikat dan bukti syarat |
| Cloudflare | Paket Pro + Load Balancing | Pro (opsi naik ke Business untuk bulan event) | Origin dikunci hanya menerima IP Cloudflare |

### 4.4 Kelebihan, Kekurangan, Risiko

| Aspek | Uraian |
|---|---|
| Kelebihan | Biaya bulanan terendah; arsitektur sederhana dan mudah dipahami tim kecil; Cloudflare menyatukan CDN/WAF/DDoS/LB; tidak memerlukan keahlian orkestrasi container |
| Kekurangan | Scale-up manual (menambah VM, resize DB); database single-AZ tanpa failover otomatis; patching OS dan hardening VM menjadi tanggung jawab tim; deployment ke beberapa VM memerlukan disiplin (rolling deploy) |
| Risiko | **RSK-INF-01**: kegagalan database atau zona saat ujian → downtime hingga restore/failover manual (RTO 30–60 menit). **RSK-INF-02**: scale-up terlambat jika pre-warm tidak dilakukan. **RSK-INF-03**: konfigurasi VM tidak seragam (configuration drift) |
| Kapan dipilih | Anggaran terbatas, jumlah event per tahun sedikit, dan client menerima risiko downtime database saat ujian dengan mitigasi SOP insiden (DEC-34) |
| Perkiraan biaya | Lihat [Infrastructure-RAB.md §5](../06-BUDGET/Infrastructure-RAB.md) |

---

## 5. Alternatif 2 — Production-oriented Scalable Architecture

### 5.1 Deskripsi

Aplikasi dan worker berjalan sebagai container pada layanan terkelola dengan autoscaling, di belakang load balancer cloud. Database memakai managed PostgreSQL **Multi-AZ** dengan standby sinkron dan read replica opsional untuk laporan/ekspor. Redis terkelola dengan replika. Cloudflare tetap di depan sebagai CDN, WAF, dan DDoS protection.

Contoh implementasi (tidak mengikat):
- AWS Jakarta: ECS Fargate + Application Load Balancer + RDS PostgreSQL Multi-AZ + ElastiCache for Redis.
- GCP Jakarta: Cloud Run + Cloud Load Balancing + Cloud SQL HA + Memorystore.

### 5.2 Diagram

```mermaid
flowchart LR
    U[Peserta & Admin] --> CF[Cloudflare<br/>DNS · CDN · WAF · DDoS]
    CF --> LB[Cloud Load Balancer<br/>TLS · health check]
    subgraph VPC[Region Jakarta · VPC]
        LB --> SVC[App Service<br/>container autoscaling<br/>min 3 · max N]
        WQ[Worker Service<br/>container autoscaling<br/>berdasarkan panjang antrean]
        SVC --> POOL[Pooler<br/>PgBouncer / managed proxy]
        WQ --> POOL
        POOL --> PRI[(PostgreSQL Primary)]
        PRI -. replikasi sinkron .-> STB[(Standby AZ lain)]
        PRI -. replikasi asinkron .-> RR[(Read Replica<br/>opsional: laporan/ekspor)]
        SVC --> RED[(Managed Redis<br/>primary + replica)]
        WQ --> RED
        NAT[NAT Gateway] 
        SVC --> NAT
        WQ --> NAT
    end
    SVC --> OBJ[(Object Storage)]
    WQ --> OBJ
    NAT --> MAIL[Email Service]
    NAT --> PAYAPI[API Provider QRIS]
    PAYAPI -- webhook --> CF
    SVC -. traces/errors .-> OBS[Sentry · Grafana Cloud · Cloud Monitoring]
    PRI -. PITR + snapshot .-> BK[(Backup lintas region/akun)]
```

### 5.3 Sizing Awal (Hipotesis, divalidasi load test)

| Komponen | Normal (Skenario B) | Hari kompetisi (Skenario C) | Catatan |
|---|---|---|---|
| App service | 3 task × 1 vCPU / 2 GB; autoscale CPU 60% | Minimum dinaikkan ke 8–12 task × 2 vCPU / 4 GB sebelum window | Minimum task dinaikkan terjadwal (scheduled scaling) karena autoscaling reaktif terlalu lambat untuk lonjakan serentak |
| Worker service | 1 task × 1 vCPU / 2 GB | 2–4 task; scale berdasarkan panjang antrean | Antrean auto-submit diprioritaskan |
| PostgreSQL | Multi-AZ, 2 vCPU / 8 GB, 100 GB | Multi-AZ, 4 vCPU / 16 GB | Pada Multi-AZ, resize dilakukan dengan failover singkat; tetap jadwalkan ≥24 jam sebelum event |
| Read replica | Tidak aktif | Opsional untuk ekspor/ranking H+1 | Ekspor besar tidak boleh membebani primary saat ujian |
| Redis | 2 node kecil (primary + replica) | Naik satu tingkat jika metrik memori/CPU > 60% saat uji | — |
| Load balancer | 1 ALB/LB terkelola | Sama (skala otomatis) | Pre-warm LB perlu dikonfirmasi ke penyedia untuk lonjakan mendadak |
| Cloudflare | Pro | Pro atau Business | — |

### 5.4 Kelebihan, Kekurangan, Risiko

| Aspek | Uraian |
|---|---|
| Kelebihan | Failover database otomatis (RPO mendekati nol untuk kegagalan AZ); autoscaling aplikasi dan worker; deployment rolling/blue-green tanpa downtime; tidak ada VM yang perlu di-patch; lebih mudah menambah kapasitas jika jumlah peserta tumbuh |
| Kekurangan | Biaya bulanan lebih tinggi (Multi-AZ, NAT gateway, load balancer); konfigurasi jaringan (VPC, subnet, security group) lebih kompleks; tim memerlukan keahlian container dan cloud; risiko biaya tak terduga dari data transfer dan logging |
| Risiko | **RSK-INF-04**: biaya membengkak tanpa budget alert. **RSK-INF-05**: autoscaling reaktif tidak cukup cepat untuk lonjakan serentak → wajib scheduled scaling. **RSK-INF-06**: keterikatan pada layanan proprietary (mis. managed proxy) → batasi pada layanan berantarmuka standar |
| Kapan dipilih | Event rutin (mis. bulanan), jumlah peserta bertumbuh, atau client mensyaratkan ketersediaan tinggi selama ujian |
| Perkiraan biaya | Lihat [Infrastructure-RAB.md §6](../06-BUDGET/Infrastructure-RAB.md) |

---

## 6. Perbandingan Alternatif

| Kriteria | Alternatif 1 — Cost-efficient | Alternatif 2 — Scalable |
|---|---|---|
| Biaya bulanan (Skenario B, estimasi RAB) | Lebih rendah | ±1,4× Alternatif 1 |
| Ketersediaan database | Single-AZ, failover/restore manual | Multi-AZ, failover otomatis |
| Scale-up hari kompetisi | Manual (tambah VM, resize DB) | Scheduled scaling + autoscaling |
| Kompleksitas operasional | Rendah–sedang (patch VM) | Sedang–tinggi (jaringan cloud, container) |
| Waktu pemulihan (RTO usulan) | 30–60 menit | 5–15 menit |
| Kesesuaian untuk 3.000 concurrent | Memadai jika lolos load test | Memadai dengan headroom lebih besar |
| Portabilitas | Tinggi | Sedang (dibatasi P-03) |

**Rekomendasi analis (RECOMMENDED, belum disetujui):**
- **Event pertama:** Alternatif 1 dengan dua penguatan. Pertama, database dinaikkan sementara dan snapshot dibuat sebelum event. Kedua, SOP insiden disetujui client.
- **Pindah ke Alternatif 2** jika salah satu kondisi berikut terpenuhi:
  1. Load test menunjukkan bottleneck yang tidak dapat diatasi dengan scale-up manual.
  2. Event berlangsung rutin (DEC-18).
  3. Client tidak menerima RTO 30–60 menit saat ujian.

Keputusan akhir ada pada client setelah melihat RAB.

---

## 7. Strategi Scale-up Hari Kompetisi

```mermaid
flowchart LR
    A[H-7<br/>Load test ulang<br/>di staging berskala produksi] --> B[H-2<br/>Freeze deploy<br/>Resize DB & Redis<br/>Snapshot DB]
    B --> C[H-1<br/>Scale app/worker ke kapasitas event<br/>Pre-warm cache paket soal<br/>Smoke test end-to-end]
    C --> D[Hari H, T-60 menit<br/>Verifikasi dashboard monitoring<br/>Tim siaga internal]
    D --> E[Window ujian<br/>Monitoring aktif<br/>Tanpa deploy]
    E --> F[Pasca-window<br/>Auto-submit selesai<br/>Antrean scoring kosong]
    F --> G[H+1<br/>Ranking run & publikasi<br/>Generate sertifikat]
    G --> H[H+2<br/>Scale-down ke ukuran normal<br/>Snapshot pasca-event]
```

| Tahap | Aktivitas | Penanggung Jawab | Kriteria Lanjut |
|---|---|---|---|
| H-7 | Load test ulang dengan paket soal dan konfigurasi event aktual (lihat Test Plan) | Tim teknis | p95 dan error rate memenuhi target NFR |
| H-2 | Deployment freeze; resize DB/Redis; snapshot DB; verifikasi PITR | Tim teknis | Resize sukses, aplikasi sehat |
| H-1 | Scale app/worker ke ukuran event; pre-warm paket soal di Redis; smoke test login → mulai sesi → autosave → submit dengan akun uji; verifikasi email dan webhook pembayaran | Tim teknis + Panitia | Smoke test lulus; paket soal terkunci (API-QST-07) |
| Hari H | Monitoring aktif; tidak ada deploy; keputusan insiden mengikuti runbook §10 | Tim teknis siaga + Panitia | — |
| Pasca-window | Pastikan semua sesi berstatus submitted (manual/auto); antrean scoring kosong | Tim teknis | 100% sesi tertutup |
| H+1 | Ranking run, review panitia, publikasi; generate sertifikat massal di luar jam sibuk | Panitia | Ranking dipublikasikan |
| H+2 | Scale-down; snapshot pasca-event; review biaya dan metrik | Tim teknis | Kembali ke sizing normal |

Jika jadwal 5 mapel tersebar pada beberapa hari (DEC-11), kapasitas event dipertahankan selama seluruh rangkaian hari ujian.

---

## 8. Environment

| Environment | Tujuan | Ukuran | Data | Akses |
|---|---|---|---|---|
| Development (lokal) | Pengembangan harian | Docker Compose: app, PostgreSQL, Redis, object storage emulator | Data sintetis | Developer |
| Staging | Integrasi, QA, UAT, simulasi kompetisi | Kecil saat normal; **dinaikkan setara produksi** selama load test dan simulasi | Data sintetis/anonim; **dilarang** memakai data pribadi produksi | Tim, panitia (UAT) |
| Production | Layanan publik | Sesuai Alternatif terpilih | Data riil | Terbatas, MFA untuk akses konsol |

Ketentuan:
- Setiap environment memiliki kredensial, bucket, database, dan kunci provider pembayaran (sandbox/production) yang terpisah.
- Secret disimpan di secret manager atau variabel terenkripsi CI, tidak di repositori.
- Konfigurasi infrastruktur didokumentasikan sebagai Infrastructure as Code pada tahap implementasi (tool TBD) untuk mencegah configuration drift.

---

## 9. CI/CD (GitHub Actions)

```mermaid
flowchart LR
    PR[Pull Request] --> CI[CI: lint · type check · unit test · integration test<br/>dependency & secret scan]
    CI --> REV[Code review]
    REV --> MAIN[Merge ke main]
    MAIN --> BUILD[Build image/artefak<br/>tag commit SHA]
    BUILD --> STG[Deploy otomatis ke Staging<br/>migrasi DB · smoke test]
    STG --> APPROVE{Persetujuan manual}
    APPROVE -- Ya --> PROD[Deploy Production<br/>rolling / blue-green]
    APPROVE -- Tidak --> FIX[Perbaikan]
    PROD --> VERIFY[Smoke test produksi<br/>pantau error rate]
    VERIFY -- Gagal --> RB[Rollback ke versi sebelumnya]
```

| Aspek | Ketentuan |
|---|---|
| Pemicu | PR → CI; merge ke `main` → staging; deploy produksi dengan persetujuan manual (GitHub Environments protection) |
| Migrasi database | Dijalankan sebagai langkah terpisah sebelum aplikasi baru aktif. Migrasi wajib backward-compatible (pola expand–contract) agar rolling deploy dan rollback aman |
| Rollback | Artefak versi sebelumnya selalu tersedia; rollback aplikasi < 10 menit (target usulan) |
| Deployment freeze | Tidak ada deploy produksi sejak H-2 sampai H+1 setiap event, kecuali hotfix kritis yang disetujui Super Admin dan penanggung jawab teknis |
| Keamanan pipeline | Secret scanning, dependency audit, branch protection, akses deploy produksi terbatas |

---

## 10. Runbook Hari Ujian (Ringkas)

Peserta **tidak mendapat bantuan teknis live** saat ujian (WV-30, PDF D5). Karena itu sistem harus memulihkan diri secara otomatis, dan tim internal tetap wajib memantau secara aktif. Ketentuan ini menyangkut operasi internal dan bukan layanan bantuan kepada peserta.

### 10.1 Peran Internal

| Peran | Tugas |
|---|---|
| Incident Commander (tim teknis) | Memutuskan tindakan teknis, berkoordinasi dengan panitia |
| Operator monitoring | Memantau dashboard dan alert, menjalankan langkah runbook |
| Perwakilan panitia | Memutuskan dampak bisnis (perpanjangan waktu, pengumuman) sesuai DEC-34 |

### 10.2 Indikator dan Tindakan

| Gejala | Ambang Alert (usulan, TBD) | Tindakan Awal |
|---|---|---|
| p95 latency API naik | > 1 detik selama 5 menit | Tambah instance aplikasi; periksa query lambat dan koneksi DB |
| Error rate 5xx | > 1% selama 3 menit | Periksa Sentry; rollback jika terkait rilis terakhir (seharusnya tidak ada karena freeze) |
| Koneksi DB mendekati batas | > 80% max_connections / pool penuh | Periksa PgBouncer; tambah ukuran pool secara terukur; hentikan job non-kritis (ekspor, sertifikat) |
| CPU DB tinggi | > 80% selama 10 menit | Hentikan job berat; scale-up vertikal dengan pertimbangan downtime (Alt 1) |
| Antrean auto-submit tertunda | Backlog > 2 menit setelah deadline | Tambah worker; prioritaskan antrean auto-submit |
| Redis tidak tersedia | Health check gagal | Aplikasi masuk mode terdegradasi: paket soal dibaca dari DB, rate limit fallback; pulihkan Redis |
| Database tidak tersedia | Health check gagal | Alt 2: tunggu failover otomatis. Alt 1: eskalasi restore/failover manual; klien tetap menyimpan jawaban di antrean lokal dan menyinkronkan setelah pulih |
| Serangan/bot | Lonjakan trafik anomali di WAF | Aktifkan aturan WAF/rate limit lebih ketat; mode "under attack" hanya untuk halaman publik (bukan API ujian) |

### 10.3 Keputusan Bisnis saat Insiden

Perpanjangan waktu (API-ADM-08) hanya dilakukan untuk gangguan sistemik, oleh Super Admin, dengan alasan yang tercatat di audit log. Kebijakan lengkap masih TBD (DEC-34). Pengumuman kepada peserta disampaikan melalui banner pengumuman (API-NTF-04) karena tidak ada kanal bantuan live.

---

## 11. Disaster Recovery

| Parameter | Alternatif 1 (usulan) | Alternatif 2 (usulan) | Status |
|---|---|---|---|
| RPO database (kegagalan instance/AZ) | ≤ 5 menit (PITR) | ≈ 0 (standby sinkron) | RECOMMENDED — perlu disepakati |
| RPO database (kesalahan logis/korupsi data) | ≤ 5 menit (PITR) | ≤ 5 menit (PITR) | RECOMMENDED |
| RTO selama window ujian | 30–60 menit | 5–15 menit | RECOMMENDED — perlu disepakati |
| RTO di luar window ujian | ≤ 4 jam | ≤ 1 jam | RECOMMENDED |
| RPO object storage | ≤ 24 jam (replikasi/backup harian file penting) | ≤ 24 jam | RECOMMENDED |
| Retensi backup | PITR 7 hari; snapshot pra/pasca-event disimpan ≥ 1 tahun; dump harian 30 hari | Sama | TBD (selaras kebijakan retensi data di Database-Specification) |
| Uji restore | Minimal sebelum setiap event besar dan setiap kuartal | Sama | RECOMMENDED |

**Perlindungan jawaban selama gangguan:** jawaban yang belum terkonfirmasi server disimpan di antrean lokal browser dan dikirim ulang via API-ANS-02 setelah koneksi pulih (Baseline §10.3). Jawaban yang diterima setelah `deadline_at` + grace period (DEC-33) ditolak. Jika gangguan bersifat sistemik, berlaku keputusan DEC-34.

**Skenario bencana dan penanganan:**

| Skenario | Penanganan |
|---|---|
| Kegagalan satu instance aplikasi | Load balancer mengalihkan trafik; instance diganti |
| Kegagalan database | Alt 2: failover otomatis. Alt 1: restore PITR ke instance baru, ubah endpoint |
| Penghapusan data tidak sengaja | Restore PITR ke instance terpisah, salin data yang diperlukan |
| Kegagalan region | Restore dari backup lintas region/penyedia (RTO jam); tidak ditargetkan aktif-aktif pada fase ini |
| Kredensial bocor | Rotasi secret, cabut sesi, tinjau audit log (lihat Security-Specification) |

---

## 12. Observability

| Pilar | Alat (kandidat) | Isi |
|---|---|---|
| Error & performance | Sentry | Exception frontend/backend, transaksi lambat, release tracking; data pribadi di-scrub |
| Metrics | Grafana Cloud + metrik bawaan cloud | RPS, p50/p95/p99 latency per endpoint kritis (API-AUTH-04, API-EXAM-03/05/06, API-ANS-01/02), error rate, CPU/memori, koneksi DB, query latency, Redis memory/ops, panjang antrean dan umur job tertua |
| Logs | Grafana Cloud Logs atau CloudWatch Logs | Log JSON terstruktur dengan `request_id`, `user_id` (ID, bukan data pribadi), endpoint, latency, status |
| Uptime | Uptime check eksternal | Halaman publik, `/api/v1/health`, endpoint webhook |
| Business metrics | Dashboard internal (Grafana) | Sesi aktif, sesi mulai/submit per menit, autosave sukses/gagal, pembayaran PENDING/PAID per jam |
| Alerting | Grafana Alerting / Sentry Alerts | Kanal internal tim (mis. email/Telegram/Slack — TBD); ambang pada §10.2 |
| Budget | Budget alert penyedia cloud | Peringatan pada 80% dan 100% anggaran bulanan |

Dashboard khusus hari ujian minimal menampilkan: jumlah sesi aktif, sesi dimulai/disubmit per menit, latency p95 autosave, error rate, koneksi DB, backlog antrean auto-submit dan scoring.

---

## 13. Asumsi dan Keputusan Terbuka

| ID | Asumsi/Keputusan | Status |
|---|---|---|
| ASM-INF-01 | Peserta tersebar di seluruh Indonesia; region Jakarta memberi latensi terbaik | RECOMMENDED |
| ASM-INF-02 | Mode ujian serentak sebagai skenario beban terburuk | Asumsi kerja (DEC-11) |
| ASM-INF-03 | Sizing di dokumen ini hipotesis sampai load test selesai | CONFIRMED (P-01) |
| ASM-INF-04 | Integrasi API Orderonline.id tidak diperlukan pada infrastruktur rilis awal | Asumsi kerja (DEC-20) |
| DEC-INF-01 | Pemilihan Alternatif 1 atau 2 | TBD — keputusan client setelah RAB |
| DEC-INF-02 | Pemilihan penyedia cloud (AWS/GCP/lokal) | TBD — perlu perbandingan penawaran resmi |
| DEC-INF-03 | Lokasi penyimpanan data pribadi (dalam negeri wajib atau tidak) | TBD (DEC-27) |
| DEC-INF-04 | Target RPO/RTO | TBD — usulan pada §11 |

---

## 14. Approval

| Peran | Nama | Tanggal | Tanda Tangan |
|---|---|---|---|
| Perwakilan Client | | | |
| Penanggung Jawab Teknis | | | |
| Project Manager | | | |
