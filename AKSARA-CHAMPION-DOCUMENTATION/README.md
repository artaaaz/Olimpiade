# AKSARA CHAMPION — Dokumentasi Perencanaan Sistem

Platform olimpiade online berbasis web untuk peserta SD/MI, SMP/MTs, SMA/SMK, dan Perguruan Tinggi di seluruh Indonesia, dengan target desain 3.000 peserta ujian bersamaan. Target ini harus dibuktikan melalui load testing.

| Atribut | Keterangan |
|---|---|
| Versi paket dokumen | 1.0-draft |
| Tanggal | 9 Desember 2026 |
| Status | Draft — menunggu review dan keputusan client |
| Sumber | *Daftar Keputusan Olimpiade.pdf* (8 Des 2026), Flowchart Website (Figma, 2 tangkapan layar), keputusan perencanaan proyek |

## Status Requirement Saat Ini

- *Daftar Keputusan Olimpiade.pdf* menyatakan bahwa **seluruh 25 butir keputusan belum final**. Karena itu, catatan client dipakai sebagai **nilai kerja (PROVISIONAL)** yang dapat dikonfigurasi, bukan sebagai keputusan final.
- Flowchart client dipakai sebagai **baseline proses (CONFIRMED)**. Setiap penambahan terhadap alur dicatat beserta alasan dan dampaknya.
- Hal yang belum jelas ditandai **TBD** dan dicatat di [Decision-Register.md](07-PROJECT-PLANNING/Decision-Register.md).
- Pengembangan (coding) **belum boleh dimulai** sebelum Requirement Approval Checklist disetujui.

## Struktur Dokumen

| Folder / File | Isi | Pembaca Utama |
|---|---|---|
| [00-AUDIT/Requirement-Baseline.md](00-AUDIT/Requirement-Baseline.md) | **Single source of truth**: nilai kerja, registry ID, BR, fitur, modul, tabel, API, keputusan | Semua |
| [00-AUDIT/Stage-1-Requirement-Audit.md](00-AUDIT/Stage-1-Requirement-Audit.md) | Audit requirement, konflik, gap, risiko, pertanyaan klarifikasi | PM, client |
| [01-BRD/Business-Requirements-Document.md](01-BRD/Business-Requirements-Document.md) | Kebutuhan bisnis & business rules | Client, PM |
| [02-PRD/Product-Requirements-Document.md](02-PRD/Product-Requirements-Document.md) | Fitur produk, user story, acceptance criteria, prioritas | PM, desainer, developer |
| [03-FSD/Functional-Specification-Document.md](03-FSD/Functional-Specification-Document.md) | Arsitektur fungsional, 25 alur, spesifikasi modul, halaman UI, NFR | Developer, QA |
| [04-TECHNICAL/System-Architecture.md](04-TECHNICAL/System-Architecture.md) | Arsitektur, evaluasi tech stack, analisis kapasitas | Developer, DevOps |
| [04-TECHNICAL/Database-Specification.md](04-TECHNICAL/Database-Specification.md) | ERD, spesifikasi tabel PostgreSQL | Developer |
| [04-TECHNICAL/API-Specification.md](04-TECHNICAL/API-Specification.md) | Katalog REST API | Developer |
| [04-TECHNICAL/Security-Specification.md](04-TECHNICAL/Security-Specification.md) | Kontrol keamanan, keamanan ujian, matriks izin peran | Developer, Security |
| [04-TECHNICAL/Infrastructure-Specification.md](04-TECHNICAL/Infrastructure-Specification.md) | Alternatif infrastruktur, runbook hari ujian | DevOps |
| [05-QA/Test-Plan.md](05-QA/Test-Plan.md) | Strategi pengujian termasuk load & stress test | QA |
| [05-QA/Test-Cases.md](05-QA/Test-Cases.md) | Test case per modul | QA |
| [06-BUDGET/Infrastructure-RAB.md](06-BUDGET/Infrastructure-RAB.md) | Estimasi biaya infrastruktur (3 skenario) | Client, PM |
| [07-PROJECT-PLANNING/Roadmap.md](07-PROJECT-PLANNING/Roadmap.md) | Phase 0–15 berbasis dependency | PM |
| [07-PROJECT-PLANNING/Risk-Register.md](07-PROJECT-PLANNING/Risk-Register.md) | Register risiko | PM |
| [07-PROJECT-PLANNING/Decision-Register.md](07-PROJECT-PLANNING/Decision-Register.md) | Keputusan terbuka, konflik, asumsi, checklist persetujuan | Client, PM |
| [07-PROJECT-PLANNING/Traceability-Matrix.md](07-PROJECT-PLANNING/Traceability-Matrix.md) | BR → F → FR → tabel → API → test case, coverage & gap | PM, QA |
| [08-BRAND/Brand-Guideline.md](08-BRAND/Brand-Guideline.md) | Usulan brand guideline: logo brief, warna, tipografi, komponen, gaya bahasa (menunggu persetujuan, DEC-41) | Client, desainer, developer |

## Klasifikasi Status

| Status | Arti |
|---|---|
| CONFIRMED | Berasal dari flowchart client tanpa sumber yang bertentangan, atau telah disetujui eksplisit |
| PROVISIONAL | Catatan client yang belum disahkan; dipakai sebagai nilai kerja |
| CONFLICT | Sumber berbeda atau data tidak konsisten |
| TBD | Belum ditentukan |
| RECOMMENDED | Usulan analis; berlaku setelah disetujui client |

## Skema ID

| Jenis | Format |
|---|---|
| Business Requirement | BR-nnn |
| Business Rule | BRL-<AREA>-nn |
| Fitur produk | F-nnn |
| Modul | M-nn |
| Functional Requirement | FR-<modul>-nn |
| Alur | FLW-nn |
| Halaman | UI-PUB/PAR/ADM-nn |
| Non-functional | NFR-<KATEGORI>-nn |
| Kontrol keamanan | SEC-<KATEGORI>-nn |
| API | API-<GRUP>-nn |
| Test case | TC-<MODUL>-nnn |
| Risiko / Keputusan / Asumsi | RSK-nn / DEC-nn / ASM-nn |

## Aturan Perubahan

1. Perubahan nilai atau requirement diubah terlebih dahulu di **Requirement-Baseline.md**, lalu diturunkan ke dokumen lain.
2. Setiap keputusan client dicatat di Decision-Register dengan tanggal dan PIC, dan statusnya diubah menjadi CONFIRMED.
3. Revision history setiap dokumen wajib diperbarui.
