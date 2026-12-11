ALTER TYPE "PaymentStatus" ADD VALUE IF NOT EXISTS 'AWAITING_VERIFICATION';
ALTER TYPE "PaymentStatus" ADD VALUE IF NOT EXISTS 'REJECTED';

CREATE TABLE "payment_status_history" (
  "id" UUID NOT NULL,
  "payment_id" UUID NOT NULL,
  "actor_user_id" UUID,
  "previous" "PaymentStatus",
  "status" "PaymentStatus" NOT NULL,
  "method" "PaymentVerificationMethod",
  "note" TEXT,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "payment_status_history_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "payment_status_history_payment_id_fkey" FOREIGN KEY ("payment_id") REFERENCES "payments"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "payment_status_history_actor_user_id_fkey" FOREIGN KEY ("actor_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE INDEX "payment_status_history_payment_id_created_at_idx" ON "payment_status_history"("payment_id", "created_at");
CREATE INDEX "payment_status_history_actor_user_id_created_at_idx" ON "payment_status_history"("actor_user_id", "created_at");

CREATE TYPE "CalendarAgendaCategory" AS ENUM (
  'REGISTRATION_OPENING', 'REGISTRATION_CLOSING', 'PAYMENT_PERIOD', 'SUBJECT_SELECTION',
  'PARTICIPANT_ANNOUNCEMENT', 'COMPETITION_EXAM', 'RESULT_ANNOUNCEMENT',
  'CERTIFICATE_DISTRIBUTION', 'OTHER'
);
CREATE TYPE "CalendarAgendaStatus" AS ENUM ('SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED');

CREATE TABLE "calendar_agendas" (
  "id" UUID NOT NULL,
  "title" TEXT NOT NULL,
  "category" "CalendarAgendaCategory" NOT NULL,
  "start_at" TIMESTAMPTZ NOT NULL,
  "end_at" TIMESTAMPTZ NOT NULL,
  "description" TEXT,
  "status" "CalendarAgendaStatus" NOT NULL DEFAULT 'SCHEDULED',
  "audience" TEXT NOT NULL DEFAULT 'INTERNAL',
  "note" TEXT,
  "timezone" TEXT NOT NULL DEFAULT 'Asia/Jakarta',
  "created_by" UUID NOT NULL,
  "updated_by" UUID NOT NULL,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "calendar_agendas_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "calendar_agendas_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "calendar_agendas_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "calendar_agendas_valid_range_check" CHECK ("end_at" >= "start_at"),
  CONSTRAINT "calendar_agendas_valid_audience_check" CHECK ("audience" IN ('INTERNAL', 'PARTICIPANTS'))
);
CREATE INDEX "calendar_agendas_start_at_end_at_idx" ON "calendar_agendas"("start_at", "end_at");
CREATE INDEX "calendar_agendas_category_start_at_idx" ON "calendar_agendas"("category", "start_at");
CREATE INDEX "calendar_agendas_audience_status_start_at_idx" ON "calendar_agendas"("audience", "status", "start_at");
