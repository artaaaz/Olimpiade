-- Batas benefit VIP awal bisa diubah admin (setting vip.early_benefit_limit), jadi kelayakan
-- tidak boleh dipaku ke "ordinal <= 300" di database: aktivasi VIP bisa gagal karenanya.
ALTER TABLE "vip_early_benefits" DROP CONSTRAINT IF EXISTS "vip_early_benefits_eligibility_check";

-- Samakan dengan schema.prisma (String[] wajib): tidak boleh NULL.
UPDATE "registration_requirement_submissions" SET "file_keys" = ARRAY[]::TEXT[] WHERE "file_keys" IS NULL;
ALTER TABLE "registration_requirement_submissions" ALTER COLUMN "file_keys" SET DEFAULT ARRAY[]::TEXT[];
ALTER TABLE "registration_requirement_submissions" ALTER COLUMN "file_keys" SET NOT NULL;
