-- AlterTable
ALTER TABLE "competitions" ADD COLUMN     "vip_extra_subject_price" BIGINT NOT NULL DEFAULT 10000,
ADD COLUMN     "vip_included_subjects" INTEGER NOT NULL DEFAULT 1;

-- Harga VIP per jumlah mapel: dasar (termasuk N mapel) + tambahan per mapel.
ALTER TABLE "competitions"
  ADD CONSTRAINT "ck_competitions_vip_extra" CHECK ("vip_included_subjects" BETWEEN 0 AND 20 AND "vip_extra_subject_price" >= 0);
