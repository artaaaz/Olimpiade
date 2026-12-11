ALTER TABLE "participant_profiles"
  ALTER COLUMN "privacy_consent_at" DROP NOT NULL,
  ALTER COLUMN "privacy_policy_version" DROP NOT NULL;

ALTER TABLE "policy_read_sessions"
  ADD COLUMN "user_id" UUID,
  ADD COLUMN "consented_at" TIMESTAMPTZ;

ALTER TABLE "policy_read_sessions"
  ADD CONSTRAINT "policy_read_sessions_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE INDEX "policy_read_sessions_user_id_idx" ON "policy_read_sessions"("user_id");
