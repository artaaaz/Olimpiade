-- AlterTable
ALTER TABLE "competition_subjects" ADD COLUMN     "kisi_file_key" TEXT;

-- AlterTable
ALTER TABLE "competitions" ADD COLUMN     "kisi_free_count" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN     "kisi_quota" INTEGER NOT NULL DEFAULT 300,
ADD COLUMN     "kisi_vip_count" INTEGER NOT NULL DEFAULT 2;

-- AlterTable
ALTER TABLE "free_requirements" ADD COLUMN     "action_label" TEXT,
ADD COLUMN     "action_url" TEXT;

-- AlterTable
ALTER TABLE "registrations" ADD COLUMN     "kisi_granted_at" TIMESTAMPTZ;

-- CreateTable
CREATE TABLE "kisi_claims" (
    "id" UUID NOT NULL,
    "registration_id" UUID NOT NULL,
    "competition_subject_id" UUID NOT NULL,
    "download_count" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "kisi_claims_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "kisi_claims_competition_subject_id_idx" ON "kisi_claims"("competition_subject_id");

-- CreateIndex
CREATE UNIQUE INDEX "kisi_claims_registration_id_competition_subject_id_key" ON "kisi_claims"("registration_id", "competition_subject_id");

-- AddForeignKey
ALTER TABLE "kisi_claims" ADD CONSTRAINT "kisi_claims_registration_id_fkey" FOREIGN KEY ("registration_id") REFERENCES "registrations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kisi_claims" ADD CONSTRAINT "kisi_claims_competition_subject_id_fkey" FOREIGN KEY ("competition_subject_id") REFERENCES "competition_subjects"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "competitions"
  ADD CONSTRAINT "ck_competitions_kisi" CHECK ("kisi_quota" >= 0 AND "kisi_vip_count" BETWEEN 0 AND 20 AND "kisi_free_count" BETWEEN 0 AND 20);

-- Pencarian cepat "sudah berapa penerima kisi-kisi" per event.
CREATE INDEX "ix_registrations_kisi" ON "registrations"("competition_id") WHERE "kisi_granted_at" IS NOT NULL;
