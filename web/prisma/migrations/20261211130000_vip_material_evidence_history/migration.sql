CREATE TYPE "VipBenefitAccessStatus" AS ENUM (
  'NOT_ELIGIBLE',
  'WAITING_MATERIAL',
  'GRANTED',
  'REVOKED'
);

ALTER TABLE "competitions"
  ADD COLUMN "vip_material_file_key" TEXT;

ALTER TABLE "vip_early_benefits"
  ADD COLUMN "access_status" "VipBenefitAccessStatus" NOT NULL DEFAULT 'NOT_ELIGIBLE',
  ADD COLUMN "material_ref" TEXT;

UPDATE "vip_early_benefits" AS benefit
SET
  "material_ref" = competition."vip_material_file_key",
  "access_status" = CASE
    WHEN benefit."eligible" AND competition."vip_material_file_key" IS NOT NULL THEN 'GRANTED'::"VipBenefitAccessStatus"
    WHEN benefit."eligible" THEN 'WAITING_MATERIAL'::"VipBenefitAccessStatus"
    ELSE 'NOT_ELIGIBLE'::"VipBenefitAccessStatus"
  END
FROM "registrations" AS registration
JOIN "competitions" AS competition ON competition."id" = registration."competition_id"
WHERE registration."id" = benefit."registration_id";

CREATE TABLE "registration_evidence_history" (
  "id" UUID NOT NULL,
  "submission_id" UUID NOT NULL,
  "actor_user_id" UUID,
  "action" TEXT NOT NULL,
  "previous_status" "SubmissionStatus",
  "status" "SubmissionStatus",
  "file_keys" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "note" TEXT,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "registration_evidence_history_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "registration_evidence_history_submission_id_fkey"
    FOREIGN KEY ("submission_id") REFERENCES "registration_requirement_submissions"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "registration_evidence_history_actor_user_id_fkey"
    FOREIGN KEY ("actor_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX "registration_evidence_history_submission_id_created_at_idx"
  ON "registration_evidence_history"("submission_id", "created_at");
CREATE INDEX "registration_evidence_history_actor_user_id_created_at_idx"
  ON "registration_evidence_history"("actor_user_id", "created_at");
