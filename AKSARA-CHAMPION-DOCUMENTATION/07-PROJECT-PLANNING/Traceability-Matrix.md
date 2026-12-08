# AKSARA CHAMPION — TRACEABILITY MATRIX & CROSS-DOCUMENT VALIDATION

| Atribut | Keterangan |
|---|---|
| Versi | 1.0-draft |
| Tanggal | 9 Desember 2026 |
| Penyusun | Tim Analis Proyek |
| Status | Draft — menunggu review client |
| Acuan | [Requirement-Baseline.md](../00-AUDIT/Requirement-Baseline.md) |

### Revision History

| Versi | Tanggal | Perubahan | Oleh |
|---|---|---|---|
| 1.0-draft | 09-12-2026 | Matriks awal hasil pemeriksaan silang seluruh dokumen Stage 2 | Tim Analis Proyek |

---

## 1. Tujuan & Metode

Dokumen ini menghubungkan setiap kebutuhan bisnis hingga pengujiannya:

**Business Requirement (BR) → Product Feature (F) → Functional Requirement (FR) → Database Entity → API Endpoint → Test Case (TC)**

Metode penyusunan:
1. Kolom BR, F, prioritas, dan status diambil dari Requirement-Baseline §5–§6.
2. Kolom FR diambil dari tabel FR pada FSD bagian C. Sebuah FR dihubungkan ke fitur jika baris FR tersebut mencantumkan F-ID terkait.
3. Kolom tabel dan API mengikuti Baseline §8–§9 serta API-Specification.
4. Kolom TC diambil dari Test-Cases §23 (Cakupan F-ID → TC-ID).
5. FSD tidak merujuk BR secara langsung. Penelusuran dari FSD ke BR dilakukan melalui F-ID, sesuai rantai BR → F → FR.

---

## 2. Requirement Traceability Matrix (RTM)

| BR | Fitur (F) | Prioritas | Functional Requirement (FSD) | Tabel Database | API Endpoint | Test Case | Status |
|---|---|---|---|---|---|---|---|
| BR-001 | F-001 Landing page & informasi kompetisi | Must | FR-01-01, FR-01-02, FR-01-07 | competitions, announcements | API-COMP-01, API-COMP-02, API-NTF-03 | TC-PUB-001, TC-RESP-001, TC-UAT-001 | CONFIRMED |
| BR-001, BR-004 | F-002 Informasi jenjang & mapel publik | Must | FR-01-03 | education_levels, subjects | API-SUBJ-01, API-SUBJ-02 | TC-PUB-002 | PROVISIONAL |
| BR-001, BR-031 | F-003 Jadwal, aturan, FAQ, kontak | Must | FR-01-04, FR-01-05, FR-01-06 | competitions, settings | API-COMP-02 | TC-PUB-003, TC-PUB-004 | PROVISIONAL |
| BR-002 | F-004 Registrasi akun | Must | FR-02-01, FR-02-02, FR-02-03, FR-02-04 | users, participant_profiles, auth_tokens | API-AUTH-01 | TC-AUTH-001, 002, 003, TC-SEC-001, TC-RESP-002, TC-UAT-001 | CONFIRMED |
| BR-003 | F-005 Verifikasi email | Must | FR-02-05, FR-02-06 | users, auth_tokens | API-AUTH-02, API-AUTH-03 | TC-AUTH-004, 005 | RECOMMENDED |
| BR-003 | F-006 Login, logout, manajemen sesi | Must | FR-02-07, FR-02-08, FR-02-13 | users, user_sessions | API-AUTH-04, API-AUTH-05, API-AUTH-08 | TC-AUTH-006–009, TC-SEC-002, TC-SEC-008, TC-PERF-007 | CONFIRMED |
| BR-003 | F-007 Lupa & reset password | Must | FR-02-06, FR-02-09, FR-02-10 | auth_tokens, user_sessions | API-AUTH-06, API-AUTH-07 | TC-AUTH-010, TC-SEC-008 | RECOMMENDED |
| BR-024, BR-027 | F-008 MFA untuk akun staf | Should | FR-02-11 | users | API-AUTH-09, API-AUTH-10 | TC-AUTH-011 | RECOMMENDED |
| BR-002, BR-006 | F-009 Profil peserta (termasuk jenjang/kelas) | Must | FR-03-04, FR-03-05 | participant_profiles | API-PART-01, API-PART-02, API-PART-03 | TC-PART-001, 002, 005, TC-SEC-004 | PROVISIONAL (field jenjang: DEC-16) |
| BR-011, BR-021, BR-023 | F-010 Dashboard peserta (3 cabang FC-03) | Must | FR-03-01, FR-03-02, FR-03-03, FR-03-06 | registrations, notifications, loyalty_transactions | API-PART-04 | TC-PART-003, 004 | CONFIRMED |
| BR-005 | F-011 Pilih event & baca buku panduan | Must | FR-05-05, FR-05-06 | competitions | API-COMP-01, API-COMP-02, API-COMP-03 | TC-COMP-005, TC-UAT-002 | CONFIRMED |
| BR-006 | F-012 Pilih mata pelajaran | Must | FR-06-01, FR-06-02, FR-06-03, FR-06-09 | registrations, registration_subjects, competition_subjects | API-REG-01, API-REG-04 | TC-REG-001–004, 011, TC-RESP-002 | CONFIRMED |
| BR-007, BR-008 | F-013 Pilih jenis pendaftaran | Must | FR-06-03, FR-06-04, FR-06-07, FR-06-08, FR-06-10, FR-06-11 | registrations | API-REG-01, API-REG-06 | TC-REG-005 | CONFIRMED |
| BR-007 | F-014 Lengkapi syarat Gratis + review panitia | Must | FR-06-05, FR-06-06 | free_requirements, registration_requirement_submissions | API-REG-05, API-REG-08, API-REG-09, API-PART-05 | TC-REG-006–010, TC-SEC-012 | PROVISIONAL (syarat TBD) |
| BR-009 | F-015 Pembayaran VIP via QRIS | Must | FR-06-07, FR-07-01, FR-07-02, FR-07-03, FR-07-04, FR-07-05, FR-07-06, FR-07-07, FR-07-08, FR-07-09, FR-07-13 | payments, payment_webhooks | API-PAY-01, API-PAY-02, API-PAY-03 | TC-PAY-001–009, 014, TC-SEC-009 | PROVISIONAL |
| BR-009 | F-016 Status, invoice, riwayat pembayaran | Should | FR-07-11, FR-07-12 | payments | API-PAY-02, API-PAY-07 | TC-PAY-012, 013 | RECOMMENDED |
| BR-009 | F-017 Verifikasi pembayaran manual (fallback) | Must | FR-07-10, FR-07-14 | payments, audit_logs | API-PAY-04, API-PAY-05, API-PAY-06 | TC-PAY-010, 011 | RECOMMENDED |
| BR-010 | F-018 Kode voucher | Could | — | — (vouchers ditunda) | — | — (TBD, DEC-19) | TBD |
| BR-011 | F-019 My Competition | Must | FR-06-12, FR-09-01 | registrations, registration_subjects, exam_sessions | API-EXAM-01, API-EXAM-02 | TC-EXAM-001, 002 | CONFIRMED |
| BR-013, BR-031 | F-020 Persiapan ujian (aturan, cek perangkat) | Must | FR-09-02 | competition_subjects | API-EXAM-02 | TC-EXAM-003 | RECOMMENDED |
| BR-013 | F-021 Exam room | Must | FR-09-03, FR-09-04, FR-09-05, FR-09-06, FR-09-07, FR-09-14, FR-09-15 | exam_sessions, competition_subject_questions, questions, question_options | API-EXAM-03, API-EXAM-05, API-EXAM-08 | TC-EXAM-004–010, TC-SEC-010, TC-RESP-003, 004, TC-PERF-005, 008 | CONFIRMED |
| BR-013, BR-031 | F-022 Autosave & recovery sesi | Must | FR-09-04, FR-09-08, FR-09-09, FR-09-10, FR-09-11, FR-09-20 | exam_sessions, exam_answers | API-EXAM-04, API-ANS-01, API-ANS-02 | TC-EXAM-011–019, TC-SEC-011, TC-REC-001–005 | CONFIRMED |
| BR-013 | F-023 Submit manual & auto-submit | Must | FR-09-12, FR-09-13 | exam_sessions | API-EXAM-06 | TC-EXAM-020–022, TC-REC-004 | CONFIRMED |
| BR-014 | F-024 Log aktivitas & deteksi pindah tab | Must | FR-09-16, FR-09-17 | exam_events | API-EXAM-07 | TC-EXAM-023, 024 | PROVISIONAL (sanksi TBD) |
| BR-004 | F-025 Master jenjang & mapel | Must | FR-04-01, FR-04-02, FR-04-03, FR-04-04, FR-04-05 | education_levels, subjects | API-SUBJ-03, API-SUBJ-04, API-SUBJ-05 | TC-MST-001–005 | CONFIRMED |
| BR-005 | F-026 Manajemen event | Must | FR-05-01, FR-05-02, FR-05-03, FR-05-04, FR-05-07 | competitions, competition_subjects | API-COMP-04 … API-COMP-08 | TC-COMP-001–004, 006 | PROVISIONAL |
| BR-012 | F-027 Bank soal & impor soal | Must | FR-08-01, FR-08-02, FR-08-03 | questions, question_options | API-QST-01 … API-QST-04 | TC-QST-001–004, 010 | PROVISIONAL (format DEC-14) |
| BR-012, BR-015 | F-028 Paket soal 30 nomor + validasi komposisi | Must | FR-08-04, FR-08-05, FR-08-06, FR-08-07, FR-08-09, FR-10-09 | competition_subject_questions, scoring_rules | API-QST-05, API-QST-06, API-QST-07 | TC-QST-005–009 | PROVISIONAL |
| BR-015 | F-029 Penilaian otomatis | Must | FR-10-01, FR-10-02, FR-10-03, FR-10-04, FR-10-05, FR-10-06 | exam_results, scoring_rules, exam_answers | API-SCR-01 | TC-SCR-001–005, 008, TC-PERF-009 | PROVISIONAL |
| BR-016 | F-030 Ranking & tie-breaker | Must | FR-11-01, FR-11-02, FR-11-03, FR-11-04, FR-11-05 | ranking_runs, ranking_results | API-RNK-01, API-RNK-02 | TC-RNK-001–005, 010 | PROVISIONAL |
| BR-017 | F-031 Publikasi hasil & leaderboard nilai | Must | FR-11-06, FR-11-08 | ranking_runs, ranking_results | API-RNK-03, API-RNK-05 | TC-RNK-006, 007, 009 | CONFIRMED |
| BR-017, BR-026 | F-032 Ekspor hasil/spreadsheet | Must | FR-11-07 | ranking_results | API-RNK-04, API-ADM-07 | TC-RNK-008 | CONFIRMED |
| BR-017 | F-033 Halaman hasil peserta | Must | FR-10-08 | exam_results | API-SCR-03 | TC-SCR-006 | PROVISIONAL (visibilitas DEC-26) |
| BR-018, BR-019 | F-034 Template sertifikat | Must | FR-12-01 | certificate_templates | API-CERT-04 | TC-CERT-001 | CONFIRMED |
| BR-018, BR-019 | F-035 Generate & unduh sertifikat/piagam | Must | FR-12-02, FR-12-03, FR-12-05, FR-12-07 | certificates | API-CERT-01, API-CERT-02, API-CERT-05, API-CERT-06 | TC-CERT-002–006 | CONFIRMED |
| BR-020 | F-036 Verifikasi sertifikat publik (QR) | Should | FR-12-04, FR-12-06 | certificates | API-CERT-03 | TC-CERT-007, 008 | RECOMMENDED |
| BR-021 | F-037 Katalog merchandise & pengalihan ke Orderonline.id | Should | FR-14-01, FR-14-02, FR-14-03, FR-14-04, FR-14-07, FR-14-08 | merchandise_products | API-MERCH-01 … API-MERCH-04 | TC-MERCH-001–004 | CONFIRMED |
| BR-022 | F-038 Tawaran upgrade merchandise pasca-sertifikat | Should | FR-12-08, FR-14-05, FR-14-06 | merchandise_products | API-MERCH-01, API-MERCH-03 | TC-MERCH-005 | CONFIRMED (alur) / TBD (isi) |
| BR-023 | F-039 Leaderboard & ledger loyalty point | Should | FR-15-01, FR-15-02, FR-15-03, FR-15-04, FR-15-05, FR-15-06, FR-15-07 | loyalty_transactions | API-LOY-01 … API-LOY-04 | TC-LOY-001–006 | CONFIRMED (alur) / TBD (mekanisme, DEC-15) |
| BR-025 | F-040 Manajemen pengumuman | Must | FR-13-01 | announcements | API-NTF-03, API-NTF-04 | TC-NTF-001, 002 | RECOMMENDED |
| BR-025 | F-041 Notifikasi email & in-app | Must | FR-13-02, FR-13-03, FR-13-04 | notifications | API-NTF-01, API-NTF-02, API-NTF-05 | TC-NTF-003, 004, 005 | RECOMMENDED |
| BR-025 | F-042 Notifikasi WhatsApp otomatis | Won't (for now) | FR-13-05 | — | — | — (out of scope) | TBD (DEC-17) |
| BR-024 | F-043 Manajemen peserta & pendaftaran | Must | FR-16-01, FR-16-02 | users, participant_profiles, registrations | API-ADM-02, API-ADM-03, API-REG-07 | TC-REG-012, TC-ADM-004, 009, TC-RESP-006 | CONFIRMED |
| BR-024 | F-044 Manajemen user staf & RBAC | Must | FR-08-08, FR-16-03, FR-16-04, FR-16-09 | users | API-ADM-04 | TC-ADM-001–003, 010, TC-SEC-007 | CONFIRMED |
| BR-013, BR-031 | F-045 Monitoring ujian live & perpanjangan waktu | Should | FR-09-18, FR-09-19 | exam_sessions, exam_events, audit_logs | API-ADM-08, API-ADM-09 | TC-EXAM-025 | RECOMMENDED |
| BR-026 | F-046 Laporan & ekspor | Must | FR-16-05 | (lintas tabel, read-only) | API-ADM-07, API-PAY-06 | TC-ADM-005, 006 | CONFIRMED |
| BR-027 | F-047 Audit log | Must | FR-05-08, FR-11-09, FR-16-06, FR-16-07 | audit_logs | API-ADM-05 | TC-ADM-007, TC-SEC-014 | CONFIRMED |
| BR-024 | F-048 Pengaturan sistem | Must | FR-16-08 | settings | API-ADM-06 | TC-ADM-008 | CONFIRMED |
| BR-030 | F-049 Persetujuan data & kebijakan privasi | Should | FR-02-12 | participant_profiles | API-AUTH-01, API-PART-02 | TC-AUTH-012 | RECOMMENDED (DEC-27) |
| BR-032 | F-050 Banding/sanggahan nilai | Won't | — | — | — | — (ditolak, PDF D2) | Ditolak oleh PDF D2 |
| BR-015, BR-027 | F-051 Anulir soal bermasalah & rescore (Super Admin) | Should | FR-10-07 | questions, exam_results | API-SCR-02 | TC-SCR-007 | RECOMMENDED (DEC-23) |

---

## 3. Requirement Coverage Matrix — Business Requirement

Kolom BRD/PRD/FSD menunjukkan apakah BR tersebut dirujuk (langsung, atau melalui F-ID untuk FSD).

| BR | Nama | Status | Diturunkan ke | BRD | PRD | FSD |
|---|---|---|---|---|---|---|
| BR-001 | Publikasi informasi | CONFIRMED (FC-01) / konten PROVISIONAL | F-001, F-002, F-003 | ✓ | ✓ | ✓ |
| BR-002 | Registrasi akun | CONFIRMED | F-004, F-009 | ✓ | ✓ | ✓ |
| BR-003 | Keamanan akses akun | CONFIRMED (login) / RECOMMENDED (verifikasi, reset) | F-005, F-006, F-007 | ✓ | ✓ | ✓ |
| BR-004 | Jenjang & mapel dinamis | PROVISIONAL (isi) / CONFIRMED (dinamis) | F-002, F-025 | ✓ | ✓ | ✓ |
| BR-005 | Manajemen event | PROVISIONAL | F-011, F-026 | ✓ | ✓ | ✓ |
| BR-006 | Pemilihan mapel | PROVISIONAL | F-009, F-012 | ✓ | ✓ | ✓ |
| BR-007 | Pendaftaran Gratis bersyarat | PROVISIONAL; isi syarat TBD | F-013, F-014 | ✓ | ✓ | ✓ |
| BR-008 | Pendaftaran VIP berbayar | PROVISIONAL | F-013 | ✓ | ✓ | ✓ |
| BR-009 | Pembayaran VIP | PROVISIONAL | F-015, F-016, F-017 | ✓ | ✓ | ✓ |
| BR-010 | Voucher | TBD | F-018 | ✓ | ✓ | ✓ |
| BR-011 | My Competition | CONFIRMED | F-010, F-019 | ✓ | ✓ | ✓ |
| BR-012 | Bank & paket soal | PROVISIONAL | F-027, F-028 | ✓ | ✓ | ✓ |
| BR-013 | Pelaksanaan ujian | CONFIRMED (FC-07) / PROVISIONAL (durasi) | F-020, F-021, F-022, F-023, F-045 | ✓ | ✓ | ✓ |
| BR-014 | Integritas ujian | PROVISIONAL / TBD | F-024 | ✓ | ✓ | ✓ |
| BR-015 | Penilaian otomatis | PROVISIONAL | F-028, F-029, F-051 | ✓ | ✓ | ✓ |
| BR-016 | Ranking & tie-breaker | PROVISIONAL | F-030 | ✓ | ✓ | ✓ |
| BR-017 | Pengumuman hasil | CONFIRMED (FC-08) / PROVISIONAL (waktu) | F-031, F-032, F-033 | ✓ | ✓ | ✓ |
| BR-018 | Sertifikat partisipasi | CONFIRMED (FC-08) / PROVISIONAL | F-034, F-035 | ✓ | ✓ | ✓ |
| BR-019 | Sertifikat/piagam juara | CONFIRMED (FC-08) / PROVISIONAL | F-034, F-035 | ✓ | ✓ | ✓ |
| BR-020 | Verifikasi keaslian sertifikat | RECOMMENDED | F-036 | ✓ | ✓ | ✓ |
| BR-021 | Katalog merchandise | CONFIRMED | F-010, F-037 | ✓ | ✓ | ✓ |
| BR-022 | Tawaran upgrade merchandise | CONFIRMED (alur) / makna "upgrade" TBD | F-038 | ✓ | ✓ | ✓ |
| BR-023 | Loyalty point | CONFIRMED (alur) / mekanisme TBD | F-010, F-039 | ✓ | ✓ | ✓ |
| BR-024 | Administrasi berbasis peran | CONFIRMED (pemisahan) / PROVISIONAL (rincian) | F-008, F-043, F-044, F-048 | ✓ | ✓ | ✓ |
| BR-025 | Pengumuman & notifikasi | RECOMMENDED (kanal) | F-040, F-041, F-042 | ✓ | ✓ | ✓ |
| BR-026 | Laporan & ekspor | CONFIRMED (spreadsheet fallback) | F-032, F-046 | ✓ | ✓ | ✓ |
| BR-027 | Audit trail | CONFIRMED | F-008, F-047, F-051 | ✓ | ✓ | ✓ |
| BR-028 | Kapasitas | TBD (makna) / target desain | NFR-SCAL-01..05, NFR-PERF-01..09 | ✓ | ✓ | ✓ |
| BR-029 | Multi-perangkat | CONFIRMED | NFR-CMP-01..04, NFR-USA, F-021 (responsif) | ✓ | ✓ | ✓ |
| BR-030 | Perlindungan data pribadi | RECOMMENDED | F-049 | ✓ | ✓ | ✓ |
| BR-031 | Ujian self-service | PROVISIONAL | F-003, F-020, F-022, F-045 | ✓ | ✓ | ✓ |
| BR-032 | Finalitas keputusan | PROVISIONAL | F-050 | ✓ | ✓ | ✗ |

### 3.1 Ringkasan Cakupan

| Metrik | Nilai |
|---|---|
| Jumlah BR | 32 |
| Jumlah fitur (F) | 51 |
| Jumlah FR di FSD | 149 |
| FR tanpa F-ID induk | 0 |
| Fitur Must tanpa test case | 0 |
| Fitur Must tanpa FR | 0 |
| Jumlah test case | 190 |
| Jumlah API endpoint (API-ID) | 97 |
| Jumlah tabel database | 32 |

---

## 4. Non-Functional Requirement → Verifikasi

NFR didefinisikan pada FSD bagian H. Test-Cases belum mencantumkan NFR-ID pada setiap baris; pemetaan berikut menjadi acuan sampai Test-Cases diperbarui (lihat GAP-TR-03).

| Kategori NFR | NFR-ID | Diverifikasi oleh |
|---|---|---|
| Performance | NFR-PERF-01..09 | TC-PERF-001..010; ambang Test-Plan §8.6 |
| Scalability | NFR-SCAL-01..05 | TC-PERF-005 (3.000 VU), TC-PERF-006 (4.500 VU), TC-PERF-010 (soak & stress) |
| Availability | NFR-AVL-01..04 | TC-PERF-005, TC-REC-001..003, monitoring sintetis saat UAT-008 |
| Reliability | NFR-REL-01..07 | TC-EXAM-011..022, TC-REC-001..005, TC-PERF-005 (verifikasi 0 jawaban hilang) |
| Security | NFR-SEC-01..07 | TC-SEC-001..015 |
| Usability | NFR-USA-01..04 | TC-UAT-001..008, TC-EXAM-003 (persiapan ujian) |
| Maintainability | NFR-MNT-01..05 | Review kode & pipeline CI (bukan test case fungsional) |
| Compatibility | NFR-CMP-01..04 | TC-RESP-001..006 |
| Accessibility | NFR-ACC-01..03 | Audit aksesibilitas (Test-Plan), TC-RESP-001..006 |
| Data Integrity | NFR-DI-01..06 | TC-SCR-001..008, TC-RNK-001..010, TC-PAY-001..014 |
| Disaster Recovery | NFR-DR-01..04 | TC-REC-003, TC-REC-006 |
| Observability | NFR-OBS-01..05 | Pemeriksaan dashboard & alert pada TC-PERF-005 dan TC-UAT-008 |

---

## 5. Matriks Pendukung

Matriks berikut sudah tersedia di dokumen lain dan tidak diduplikasi di sini.

| Matriks | Lokasi | Catatan |
|---|---|---|
| Role Permission Matrix | [Security-Specification.md](../04-TECHNICAL/Security-Specification.md) | 5 peran: GUEST, PESERTA, EXAMINER, PANITIA, SUPER_ADMIN |
| Module Dependency Matrix | [System-Architecture.md](../04-TECHNICAL/System-Architecture.md) | M-01..M-16 |
| Business Rules Matrix | [Business-Requirements-Document.md](../01-BRD/Business-Requirements-Document.md) §13–18 (BRL-*) dan FSD C.0.1 (FRL-*) | BRL milik BRD; FRL milik FSD dengan penomoran sendiri (Baseline BL-04) |
| Risk Register | [Risk-Register.md](Risk-Register.md) | RSK-01..RSK-20 |
| Open Decision Register | [Decision-Register.md](Decision-Register.md) | DEC-01..DEC-40 |
| Assumption Register | [Decision-Register.md](Decision-Register.md) bagian C | ASM-01..ASM-16. BRD memakai ID lokal A-01..A-11 (lihat GAP-TR-04) |

---

## 6. Gap Analysis Antardokumen

### 6.1 Gap Hasil Pemeriksaan Otomatis

| Item | Gap | Tindak Lanjut |
|---|---|---|
| F-018 | Tidak ada FR di FSD bagian C yang merujuk fitur ini | Tambahkan FR atau rujukan F-ID pada FR yang relevan |
| BR-032 | Tidak dirujuk di FSD | Tambahkan rujukan |

Kedua gap di atas **wajar**: F-018 (voucher) berstatus Could dan masih TBD (DEC-19), sedangkan BR-032 (tanpa banding) diturunkan ke F-050 yang berstatus Won't, sehingga tidak memiliki spesifikasi fungsional.

### 6.2 Gap & Ketidakkonsistenan yang Ditemukan Saat Pemeriksaan Silang

| ID | Temuan | Dokumen | Status |
|---|---|---|---|
| GAP-TR-01 | Nama status pendaftaran, event, sesi ujian, dan sertifikat berbeda antardokumen (mis. PENDING_PAYMENT vs AWAITING_PAYMENT; APPROVED/CONFIRMED vs ACTIVE; FINISHED vs COMPLETED; QUEUED/GENERATED vs PENDING/ISSUED) | FSD, API, DB, PRD | **Diselesaikan** — daftar status resmi ditetapkan di Baseline §12.1; FSD, API, DB, dan PRD diselaraskan |
| GAP-TR-02 | Nama kolom mode pendaftaran Gratis berbeda (`free_review_mode` AUTO/MANUAL vs `free_registration_mode` AUTO_APPROVE/REVIEW) | API, FSD, DB | **Diselesaikan** — dibakukan `free_registration_mode` (Baseline BL-01) |
| GAP-TR-03 | Test-Cases belum mencantumkan NFR-ID per baris karena ditulis sebelum NFR final | Test-Cases | Terbuka — sementara memakai pemetaan §4 |
| GAP-TR-04 | BRD memakai ID asumsi lokal A-01..A-11, berbeda dengan ASM-01..ASM-16 di Decision-Register | BRD, Decision-Register | Terbuka — dikonsolidasikan saat revisi BRD berikutnya |
| GAP-TR-05 | ID business rule BRD (BRL-*) bentrok dengan aturan di FSD bagian C yang semula juga memakai BRL-* | BRD, FSD | **Diselesaikan** — aturan FSD diganti menjadi FRL-* (Baseline BL-04) |
| GAP-TR-06 | Ambang load test di Test-Plan §8.6 berbeda dengan target NFR FSD (P99 autosave, start ujian, dashboard, rujukan scoring & timer) | Test-Plan, FSD | **Diselesaikan** — Test-Plan mengikuti FSD bagian H |
| GAP-TR-07 | Keputusan baru muncul dari dokumen Stage 2: biaya MDR, masa berlaku tagihan, perlakuan anulir soal, sesi login peserta, four-eyes, retensi data | BRD, FSD, API, Security, DB | **Diselesaikan** — dicatat sebagai DEC-35..DEC-40 di Baseline dan Decision-Register |
| GAP-TR-08 | Aturan `submitted_at = deadline_at` untuk auto-submit diusulkan oleh FSD dan DB secara terpisah | FSD, DB | **Diselesaikan** — dibakukan sebagai Baseline BL-02 (disahkan bersama DEC-13) |
| GAP-TR-09 | PRD tidak merujuk BR-029 (multi-perangkat) | PRD | **Diselesaikan** — rujukan ditambahkan pada PRD §27 |
| GAP-TR-10 | Target angka bisnis di BRD (SM-*, OPR-*, mis. review Gratis 2×24 jam, sertifikat ≤ 24 jam) belum seluruhnya tercermin di PRD/NFR | BRD, PRD, FSD | Terbuka — disepakati bersama client pada Phase 1 |
| GAP-TR-11 | Sejumlah usulan endpoint, kolom, dan fitur tambahan dari PRD, FSD, API, dan DB belum masuk baseline | Semua dokumen teknis | Terbuka — terdaftar di Baseline §12.3 untuk ditinjau |
| GAP-TR-12 | Security-Specification SEC-AUTH-10 menyatakan "banyak sesi login diizinkan" sebelum diputuskan | Security | Terbuka — menjadi DEC-38 |

### 6.3 Additional Recommendations (Fitur Teknis Tanpa Dasar Bisnis Eksplisit)

Fitur berikut tidak berasal dari flowchart atau catatan client. Fitur ini direkomendasikan analis dan **tetap memerlukan persetujuan client**.

| Item | Alasan | Dokumen |
|---|---|---|
| Verifikasi email (F-005) & reset password (F-007) | Keamanan akun dan pemulihan akses | PRD, FSD M-02 |
| MFA staf (F-008) | Melindungi akses admin, soal, dan pembayaran | Security |
| Verifikasi sertifikat publik/QR (F-036) | Mencegah pemalsuan sertifikat | FSD M-12 |
| Verifikasi pembayaran manual (F-017) | Fallback jika QRIS statis atau webhook gagal | FSD M-07 |
| Monitoring ujian & perpanjangan waktu (F-045) | Pengganti bantuan teknis live yang tidak tersedia (PDF D5) | FSD M-09 |
| Anulir soal & rescore (F-051) | Penanganan soal bermasalah tanpa koreksi nilai manual | FSD M-10 |
| Persetujuan data & kebijakan privasi (F-049) | Kepatuhan UU 27/2022 untuk peserta anak | Security, PRD |
| Field jenjang & kelas pada profil (DEC-16) | Menentukan mapel yang dapat dipilih | PRD, FSD M-03 |
| Log aktivitas ujian (F-024) | Bukti untuk review panitia; bukan pencegah kecurangan | Security |

---

## 7. Kesimpulan Validasi

1. Seluruh 32 BR telah diturunkan ke fitur atau NFR. Seluruh fitur Must memiliki FR di FSD dan minimal satu test case.
2. Ketidakkonsistenan nama status, nama kolom, ID aturan, dan ambang uji telah diselaraskan ke Requirement-Baseline §12.
3. Gap yang masih terbuka (GAP-TR-03, 04, 10, 11, 12) tidak menghalangi review client. Gap tersebut ditutup pada revisi dokumen setelah keputusan Phase 1.
4. Dokumentasi ini **belum** dapat dianggap final sebelum keputusan BLOCKER pada Decision-Register disahkan client.
