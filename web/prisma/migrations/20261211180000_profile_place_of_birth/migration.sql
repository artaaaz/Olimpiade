ALTER TABLE "participant_profiles" ADD COLUMN "place_of_birth" TEXT;

CREATE TABLE "policy_read_sessions" (
  "id" UUID NOT NULL,
  "document_version" TEXT NOT NULL,
  "opened_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "completed_at" TIMESTAMPTZ,
  "consumed_at" TIMESTAMPTZ,
  "expires_at" TIMESTAMPTZ NOT NULL,
  CONSTRAINT "policy_read_sessions_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "policy_read_sessions_expires_at_idx" ON "policy_read_sessions"("expires_at");
