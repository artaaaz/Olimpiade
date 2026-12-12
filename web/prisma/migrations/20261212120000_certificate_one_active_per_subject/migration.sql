-- Satu sertifikat aktif (tidak REVOKED) per peserta per mata pelajaran.
-- Dibuat manual karena Prisma tidak mendukung unique index parsial.
-- Jika sudah ada duplikat aktif, migrasi ini gagal dan tidak mengubah data;
-- selesaikan duplikat lewat revoke resmi (dengan alasan dan audit) lalu jalankan ulang.
CREATE UNIQUE INDEX "certificates_one_active_per_subject_key"
  ON "certificates" ("user_id", "competition_subject_id")
  WHERE "status" <> 'REVOKED' AND "competition_subject_id" IS NOT NULL;
