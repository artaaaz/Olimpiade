-- CreateEnum
CREATE TYPE "AuthTokenType" AS ENUM ('EMAIL_VERIFICATION', 'PASSWORD_RESET');

-- CreateEnum
CREATE TYPE "CompetitionStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'REGISTRATION_CLOSED', 'ONGOING', 'COMPLETED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "FreeRegistrationMode" AS ENUM ('AUTO_APPROVE', 'REVIEW');

-- CreateEnum
CREATE TYPE "PackageStatus" AS ENUM ('DRAFT', 'VALIDATED', 'LOCKED');

-- CreateEnum
CREATE TYPE "CompetitionSubjectStatus" AS ENUM ('SCHEDULED', 'ONGOING', 'CLOSED', 'SCORED', 'RANKED', 'PUBLISHED');

-- CreateEnum
CREATE TYPE "RequirementInputType" AS ENUM ('CHECKBOX', 'FILE_UPLOAD', 'URL', 'TEXT');

-- CreateEnum
CREATE TYPE "RegistrationType" AS ENUM ('FREE', 'VIP');

-- CreateEnum
CREATE TYPE "RegistrationStatus" AS ENUM ('DRAFT', 'AWAITING_PAYMENT', 'PENDING_REVIEW', 'ACTIVE', 'REJECTED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "SubmissionStatus" AS ENUM ('SUBMITTED', 'APPROVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "PaymentStatus" AS ENUM ('PENDING', 'PROCESSING', 'PAID', 'FAILED', 'EXPIRED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "PaymentVerificationMethod" AS ENUM ('WEBHOOK', 'INQUIRY', 'MANUAL');

-- CreateEnum
CREATE TYPE "WebhookProcessingStatus" AS ENUM ('RECEIVED', 'PROCESSED', 'IGNORED_DUPLICATE', 'INVALID', 'ERROR');

-- CreateEnum
CREATE TYPE "Difficulty" AS ENUM ('EASY', 'MEDIUM', 'HARD', 'VERY_HARD');

-- CreateEnum
CREATE TYPE "QuestionType" AS ENUM ('SINGLE_CHOICE');

-- CreateEnum
CREATE TYPE "QuestionStatus" AS ENUM ('DRAFT', 'REVIEW', 'APPROVED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "ExamSessionStatus" AS ENUM ('IN_PROGRESS', 'SUBMITTED', 'SCORED', 'VOID');

-- CreateEnum
CREATE TYPE "SubmitType" AS ENUM ('MANUAL', 'AUTO', 'ADMIN');

-- CreateEnum
CREATE TYPE "ExamEventType" AS ENUM ('VISIBILITY_HIDDEN', 'VISIBILITY_VISIBLE', 'WINDOW_BLUR', 'WINDOW_FOCUS', 'FULLSCREEN_EXIT', 'RECONNECT', 'OFFLINE', 'RESUME', 'MULTI_TAB_DETECTED', 'COPY_ATTEMPT', 'PASTE_ATTEMPT');

-- CreateEnum
CREATE TYPE "RankingRunStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'SUPERSEDED');

-- CreateEnum
CREATE TYPE "RankingScope" AS ENUM ('PER_SUBJECT', 'PER_LEVEL');

-- CreateEnum
CREATE TYPE "CertificateType" AS ENUM ('PARTICIPATION', 'WINNER');

-- CreateEnum
CREATE TYPE "CertificateStatus" AS ENUM ('PENDING', 'ISSUED', 'FAILED', 'REVOKED');

-- CreateEnum
CREATE TYPE "AnnouncementAudience" AS ENUM ('PUBLIC', 'PARTICIPANTS', 'REGISTERED_IN_COMPETITION');

-- CreateEnum
CREATE TYPE "AnnouncementStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "NotificationChannel" AS ENUM ('IN_APP', 'EMAIL');

-- CreateEnum
CREATE TYPE "NotificationDeliveryStatus" AS ENUM ('PENDING', 'SENT', 'FAILED', 'READ');

-- CreateEnum
CREATE TYPE "MerchandiseStatus" AS ENUM ('DRAFT', 'ACTIVE', 'INACTIVE');

-- AlterEnum
ALTER TYPE "UserRole" ADD VALUE 'EXAMINER';

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "UserStatus" ADD VALUE 'PENDING_VERIFICATION';
ALTER TYPE "UserStatus" ADD VALUE 'DEACTIVATED';

-- AlterTable
ALTER TABLE "user_sessions" ADD COLUMN     "ip_address" INET,
ADD COLUMN     "last_seen_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "mfa_verified_at" TIMESTAMPTZ;

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "anonymized_at" TIMESTAMPTZ,
ADD COLUMN     "email_verified_at" TIMESTAMPTZ,
ADD COLUMN     "failed_login_count" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "locked_until" TIMESTAMPTZ,
ADD COLUMN     "mfa_enabled" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "mfa_secret_encrypted" TEXT;

-- CreateTable
CREATE TABLE "auth_tokens" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "type" "AuthTokenType" NOT NULL,
    "token_hash" TEXT NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "expires_at" TIMESTAMPTZ NOT NULL,
    "used_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "auth_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "participant_profiles" (
    "user_id" UUID NOT NULL,
    "full_name" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "whatsapp_number" TEXT NOT NULL,
    "school_name" TEXT NOT NULL,
    "education_level_id" UUID,
    "grade" TEXT,
    "birth_date" DATE,
    "guardian_name" TEXT,
    "guardian_consent_at" TIMESTAMPTZ,
    "privacy_consent_at" TIMESTAMPTZ NOT NULL,
    "privacy_policy_version" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "participant_profiles_pkey" PRIMARY KEY ("user_id")
);

-- CreateTable
CREATE TABLE "education_levels" (
    "id" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "education_levels_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "subjects" (
    "id" UUID NOT NULL,
    "education_level_id" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "subjects_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "competitions" (
    "id" UUID NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "status" "CompetitionStatus" NOT NULL DEFAULT 'DRAFT',
    "registration_open_at" TIMESTAMPTZ,
    "registration_close_at" TIMESTAMPTZ,
    "event_start_at" TIMESTAMPTZ,
    "event_end_at" TIMESTAMPTZ,
    "result_announce_at" TIMESTAMPTZ,
    "vip_price" BIGINT NOT NULL DEFAULT 30000,
    "max_subjects_free" INTEGER NOT NULL DEFAULT 5,
    "max_subjects_vip" INTEGER NOT NULL DEFAULT 5,
    "free_registration_mode" "FreeRegistrationMode" NOT NULL DEFAULT 'REVIEW',
    "free_registration_enabled" BOOLEAN NOT NULL DEFAULT true,
    "vip_registration_enabled" BOOLEAN NOT NULL DEFAULT true,
    "guidebook_file_key" TEXT,
    "terms_text" TEXT,
    "payment_expiry_minutes" INTEGER NOT NULL DEFAULT 60,
    "created_by" UUID,
    "updated_by" UUID,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "competitions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "competition_subjects" (
    "id" UUID NOT NULL,
    "competition_id" UUID NOT NULL,
    "subject_id" UUID NOT NULL,
    "window_start_at" TIMESTAMPTZ NOT NULL,
    "start_close_at" TIMESTAMPTZ NOT NULL,
    "window_end_at" TIMESTAMPTZ NOT NULL,
    "duration_minutes" INTEGER NOT NULL DEFAULT 120,
    "question_count" INTEGER NOT NULL DEFAULT 30,
    "package_status" "PackageStatus" NOT NULL DEFAULT 'DRAFT',
    "status" "CompetitionSubjectStatus" NOT NULL DEFAULT 'SCHEDULED',
    "locked_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "competition_subjects_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "free_requirements" (
    "id" UUID NOT NULL,
    "competition_id" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "input_type" "RequirementInputType" NOT NULL,
    "is_required" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "free_requirements_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "registrations" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "competition_id" UUID NOT NULL,
    "education_level_id" UUID NOT NULL,
    "registration_type" "RegistrationType" NOT NULL,
    "status" "RegistrationStatus" NOT NULL DEFAULT 'DRAFT',
    "school_name_snapshot" TEXT NOT NULL,
    "full_name_snapshot" TEXT NOT NULL,
    "price_amount" BIGINT NOT NULL DEFAULT 0,
    "submitted_at" TIMESTAMPTZ,
    "activated_at" TIMESTAMPTZ,
    "subjects_locked_at" TIMESTAMPTZ,
    "reviewed_by" UUID,
    "review_note" TEXT,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "registrations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "registration_subjects" (
    "id" UUID NOT NULL,
    "registration_id" UUID NOT NULL,
    "competition_subject_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "registration_subjects_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "registration_requirement_submissions" (
    "id" UUID NOT NULL,
    "registration_id" UUID NOT NULL,
    "free_requirement_id" UUID NOT NULL,
    "value_text" TEXT,
    "file_key" TEXT,
    "status" "SubmissionStatus" NOT NULL DEFAULT 'SUBMITTED',
    "reviewed_by" UUID,
    "reviewed_at" TIMESTAMPTZ,
    "review_note" TEXT,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "registration_requirement_submissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payments" (
    "id" UUID NOT NULL,
    "registration_id" UUID NOT NULL,
    "reference" TEXT NOT NULL,
    "invoice_number" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "provider_transaction_id" TEXT,
    "amount" BIGINT NOT NULL,
    "fee_amount" BIGINT,
    "status" "PaymentStatus" NOT NULL DEFAULT 'PENDING',
    "qr_payload" TEXT,
    "expires_at" TIMESTAMPTZ NOT NULL,
    "paid_at" TIMESTAMPTZ,
    "verification_method" "PaymentVerificationMethod",
    "verified_by" UUID,
    "manual_proof_file_key" TEXT,
    "failure_reason" TEXT,
    "idempotency_key" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "payments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payment_webhooks" (
    "id" BIGSERIAL NOT NULL,
    "provider" TEXT NOT NULL,
    "provider_event_id" TEXT,
    "payment_id" UUID,
    "headers" JSONB NOT NULL,
    "payload" JSONB NOT NULL,
    "signature_valid" BOOLEAN NOT NULL,
    "processing_status" "WebhookProcessingStatus" NOT NULL DEFAULT 'RECEIVED',
    "error_message" TEXT,
    "received_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "processed_at" TIMESTAMPTZ,

    CONSTRAINT "payment_webhooks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "questions" (
    "id" UUID NOT NULL,
    "subject_id" UUID NOT NULL,
    "difficulty" "Difficulty" NOT NULL,
    "question_type" "QuestionType" NOT NULL DEFAULT 'SINGLE_CHOICE',
    "content" TEXT NOT NULL,
    "media_file_keys" JSONB,
    "explanation" TEXT,
    "status" "QuestionStatus" NOT NULL DEFAULT 'DRAFT',
    "version" INTEGER NOT NULL DEFAULT 1,
    "parent_question_id" UUID,
    "is_annulled" BOOLEAN NOT NULL DEFAULT false,
    "annulled_reason" TEXT,
    "created_by" UUID,
    "updated_by" UUID,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "questions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "question_options" (
    "id" UUID NOT NULL,
    "question_id" UUID NOT NULL,
    "label" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "media_file_key" TEXT,
    "is_correct" BOOLEAN NOT NULL DEFAULT false,
    "sort_order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "question_options_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "competition_subject_questions" (
    "id" UUID NOT NULL,
    "competition_subject_id" UUID NOT NULL,
    "question_number" INTEGER NOT NULL,
    "question_id" UUID NOT NULL,
    "difficulty_snapshot" "Difficulty" NOT NULL,
    "points_snapshot" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "competition_subject_questions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "scoring_rules" (
    "id" UUID NOT NULL,
    "competition_id" UUID NOT NULL,
    "difficulty" "Difficulty" NOT NULL,
    "number_from" INTEGER NOT NULL,
    "number_to" INTEGER NOT NULL,
    "question_count" INTEGER NOT NULL,
    "points" INTEGER NOT NULL,
    "wrong_points" INTEGER NOT NULL DEFAULT 0,
    "locked_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "scoring_rules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "exam_sessions" (
    "id" UUID NOT NULL,
    "registration_subject_id" UUID NOT NULL,
    "competition_subject_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "status" "ExamSessionStatus" NOT NULL DEFAULT 'IN_PROGRESS',
    "started_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deadline_at" TIMESTAMPTZ NOT NULL,
    "extended_minutes" INTEGER NOT NULL DEFAULT 0,
    "submitted_at" TIMESTAMPTZ,
    "submit_type" "SubmitType",
    "active_client_id" TEXT,
    "last_heartbeat_at" TIMESTAMPTZ,
    "violation_count" INTEGER NOT NULL DEFAULT 0,
    "client_meta" JSONB,
    "row_version" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "exam_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "exam_answers" (
    "id" BIGSERIAL NOT NULL,
    "exam_session_id" UUID NOT NULL,
    "question_number" INTEGER NOT NULL,
    "question_id" UUID NOT NULL,
    "selected_option_id" UUID,
    "client_seq" BIGINT NOT NULL,
    "answered_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "is_flagged" BOOLEAN NOT NULL DEFAULT false,
    "updated_count" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "exam_answers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "exam_events" (
    "id" BIGSERIAL NOT NULL,
    "exam_session_id" UUID NOT NULL,
    "event_type" "ExamEventType" NOT NULL,
    "client_occurred_at" TIMESTAMPTZ,
    "server_received_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "payload" JSONB,

    CONSTRAINT "exam_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "exam_results" (
    "id" UUID NOT NULL,
    "exam_session_id" UUID NOT NULL,
    "scoring_version" INTEGER NOT NULL DEFAULT 1,
    "is_current" BOOLEAN NOT NULL DEFAULT true,
    "total_points" INTEGER NOT NULL,
    "max_points" INTEGER NOT NULL,
    "correct_count" INTEGER NOT NULL,
    "wrong_count" INTEGER NOT NULL,
    "blank_count" INTEGER NOT NULL,
    "breakdown" JSONB NOT NULL,
    "duration_ms" BIGINT NOT NULL,
    "scored_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "scored_by_job" TEXT,

    CONSTRAINT "exam_results_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ranking_runs" (
    "id" UUID NOT NULL,
    "competition_subject_id" UUID NOT NULL,
    "scope" "RankingScope" NOT NULL DEFAULT 'PER_SUBJECT',
    "version" INTEGER NOT NULL,
    "status" "RankingRunStatus" NOT NULL DEFAULT 'DRAFT',
    "parameters" JSONB NOT NULL,
    "participant_count" INTEGER NOT NULL,
    "computed_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "computed_by" UUID NOT NULL,
    "published_at" TIMESTAMPTZ,
    "published_by" UUID,
    "checksum" TEXT NOT NULL,

    CONSTRAINT "ranking_runs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ranking_results" (
    "id" BIGSERIAL NOT NULL,
    "ranking_run_id" UUID NOT NULL,
    "exam_session_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "exam_result_id" UUID NOT NULL,
    "rank" INTEGER NOT NULL,
    "total_points" INTEGER NOT NULL,
    "duration_ms" BIGINT NOT NULL,
    "is_tied" BOOLEAN NOT NULL DEFAULT false,
    "award_category" TEXT,

    CONSTRAINT "ranking_results_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "certificate_templates" (
    "id" UUID NOT NULL,
    "competition_id" UUID NOT NULL,
    "type" "CertificateType" NOT NULL,
    "name" TEXT NOT NULL,
    "background_file_key" TEXT NOT NULL,
    "layout" JSONB NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "certificate_templates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "certificates" (
    "id" UUID NOT NULL,
    "certificate_number" TEXT NOT NULL,
    "verification_code" TEXT NOT NULL,
    "user_id" UUID NOT NULL,
    "competition_id" UUID NOT NULL,
    "competition_subject_id" UUID,
    "certificate_template_id" UUID NOT NULL,
    "type" "CertificateType" NOT NULL,
    "ranking_result_id" BIGINT,
    "recipient_name" TEXT NOT NULL,
    "school_name" TEXT NOT NULL,
    "file_key" TEXT,
    "status" "CertificateStatus" NOT NULL DEFAULT 'PENDING',
    "issued_at" TIMESTAMPTZ,
    "revoked_at" TIMESTAMPTZ,
    "revoked_reason" TEXT,
    "download_count" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "certificates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "announcements" (
    "id" UUID NOT NULL,
    "competition_id" UUID,
    "education_level_id" UUID,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "audience" "AnnouncementAudience" NOT NULL DEFAULT 'PUBLIC',
    "status" "AnnouncementStatus" NOT NULL DEFAULT 'DRAFT',
    "published_at" TIMESTAMPTZ,
    "pinned" BOOLEAN NOT NULL DEFAULT false,
    "created_by" UUID NOT NULL,
    "deleted_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "announcements_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notifications" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "channel" "NotificationChannel" NOT NULL,
    "template_code" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "link_url" TEXT,
    "delivery_status" "NotificationDeliveryStatus" NOT NULL DEFAULT 'PENDING',
    "provider_message_id" TEXT,
    "sent_at" TIMESTAMPTZ,
    "read_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "merchandise_products" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "display_price" BIGINT NOT NULL,
    "image_file_keys" JSONB NOT NULL DEFAULT '[]',
    "checkout_url" TEXT NOT NULL,
    "is_featured_upsell" BOOLEAN NOT NULL DEFAULT false,
    "status" "MerchandiseStatus" NOT NULL DEFAULT 'DRAFT',
    "click_count" BIGINT NOT NULL DEFAULT 0,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_by" UUID,
    "updated_by" UUID,
    "deleted_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "merchandise_products_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "loyalty_transactions" (
    "id" BIGSERIAL NOT NULL,
    "user_id" UUID NOT NULL,
    "delta" INTEGER NOT NULL,
    "source_type" TEXT NOT NULL,
    "source_ref" TEXT,
    "reason" TEXT NOT NULL,
    "reverses_transaction_id" BIGINT,
    "idempotency_key" TEXT NOT NULL,
    "created_by" UUID,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "loyalty_transactions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" BIGSERIAL NOT NULL,
    "actor_user_id" UUID,
    "actor_role" TEXT,
    "action" TEXT NOT NULL,
    "entity_type" TEXT NOT NULL,
    "entity_id" TEXT NOT NULL,
    "before_data" JSONB,
    "after_data" JSONB,
    "reason" TEXT,
    "ip_address" INET,
    "user_agent" TEXT,
    "request_id" TEXT,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "settings" (
    "key" TEXT NOT NULL,
    "value" JSONB NOT NULL,
    "description" TEXT,
    "updated_by" UUID,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "settings_pkey" PRIMARY KEY ("key")
);

-- CreateIndex
CREATE UNIQUE INDEX "auth_tokens_token_hash_key" ON "auth_tokens"("token_hash");

-- CreateIndex
CREATE INDEX "auth_tokens_user_id_type_idx" ON "auth_tokens"("user_id", "type");

-- CreateIndex
CREATE UNIQUE INDEX "education_levels_code_key" ON "education_levels"("code");

-- CreateIndex
CREATE UNIQUE INDEX "subjects_education_level_id_code_key" ON "subjects"("education_level_id", "code");

-- CreateIndex
CREATE UNIQUE INDEX "competitions_slug_key" ON "competitions"("slug");

-- CreateIndex
CREATE INDEX "competitions_status_idx" ON "competitions"("status");

-- CreateIndex
CREATE UNIQUE INDEX "competition_subjects_competition_id_subject_id_key" ON "competition_subjects"("competition_id", "subject_id");

-- CreateIndex
CREATE INDEX "registrations_competition_id_status_registration_type_idx" ON "registrations"("competition_id", "status", "registration_type");

-- CreateIndex
CREATE UNIQUE INDEX "registrations_user_id_competition_id_key" ON "registrations"("user_id", "competition_id");

-- CreateIndex
CREATE INDEX "registration_subjects_registration_id_idx" ON "registration_subjects"("registration_id");

-- CreateIndex
CREATE UNIQUE INDEX "registration_subjects_registration_id_competition_subject_i_key" ON "registration_subjects"("registration_id", "competition_subject_id");

-- CreateIndex
CREATE UNIQUE INDEX "registration_requirement_submissions_registration_id_free_r_key" ON "registration_requirement_submissions"("registration_id", "free_requirement_id");

-- CreateIndex
CREATE UNIQUE INDEX "payments_reference_key" ON "payments"("reference");

-- CreateIndex
CREATE UNIQUE INDEX "payments_invoice_number_key" ON "payments"("invoice_number");

-- CreateIndex
CREATE UNIQUE INDEX "payments_idempotency_key_key" ON "payments"("idempotency_key");

-- CreateIndex
CREATE INDEX "payments_registration_id_idx" ON "payments"("registration_id");

-- CreateIndex
CREATE INDEX "payments_created_at_idx" ON "payments"("created_at");

-- CreateIndex
CREATE INDEX "payment_webhooks_payment_id_idx" ON "payment_webhooks"("payment_id");

-- CreateIndex
CREATE INDEX "questions_subject_id_difficulty_status_idx" ON "questions"("subject_id", "difficulty", "status");

-- CreateIndex
CREATE UNIQUE INDEX "question_options_question_id_label_key" ON "question_options"("question_id", "label");

-- CreateIndex
CREATE UNIQUE INDEX "uq_csq_number" ON "competition_subject_questions"("competition_subject_id", "question_number");

-- CreateIndex
CREATE UNIQUE INDEX "uq_csq_question" ON "competition_subject_questions"("competition_subject_id", "question_id");

-- CreateIndex
CREATE UNIQUE INDEX "scoring_rules_competition_id_difficulty_key" ON "scoring_rules"("competition_id", "difficulty");

-- CreateIndex
CREATE UNIQUE INDEX "exam_sessions_registration_subject_id_key" ON "exam_sessions"("registration_subject_id");

-- CreateIndex
CREATE INDEX "exam_sessions_user_id_status_idx" ON "exam_sessions"("user_id", "status");

-- CreateIndex
CREATE INDEX "exam_sessions_competition_subject_id_status_idx" ON "exam_sessions"("competition_subject_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "exam_answers_exam_session_id_question_number_key" ON "exam_answers"("exam_session_id", "question_number");

-- CreateIndex
CREATE INDEX "exam_events_exam_session_id_server_received_at_idx" ON "exam_events"("exam_session_id", "server_received_at");

-- CreateIndex
CREATE UNIQUE INDEX "exam_results_exam_session_id_scoring_version_key" ON "exam_results"("exam_session_id", "scoring_version");

-- CreateIndex
CREATE INDEX "ranking_runs_competition_subject_id_status_idx" ON "ranking_runs"("competition_subject_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "ranking_runs_competition_subject_id_version_key" ON "ranking_runs"("competition_subject_id", "version");

-- CreateIndex
CREATE INDEX "ranking_results_ranking_run_id_rank_idx" ON "ranking_results"("ranking_run_id", "rank");

-- CreateIndex
CREATE INDEX "ranking_results_user_id_idx" ON "ranking_results"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "ranking_results_ranking_run_id_exam_session_id_key" ON "ranking_results"("ranking_run_id", "exam_session_id");

-- CreateIndex
CREATE UNIQUE INDEX "certificates_certificate_number_key" ON "certificates"("certificate_number");

-- CreateIndex
CREATE UNIQUE INDEX "certificates_verification_code_key" ON "certificates"("verification_code");

-- CreateIndex
CREATE INDEX "certificates_user_id_idx" ON "certificates"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "announcements_slug_key" ON "announcements"("slug");

-- CreateIndex
CREATE INDEX "announcements_status_published_at_idx" ON "announcements"("status", "published_at" DESC);

-- CreateIndex
CREATE INDEX "notifications_user_id_created_at_idx" ON "notifications"("user_id", "created_at" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "merchandise_products_slug_key" ON "merchandise_products"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "loyalty_transactions_idempotency_key_key" ON "loyalty_transactions"("idempotency_key");

-- CreateIndex
CREATE INDEX "loyalty_transactions_user_id_created_at_idx" ON "loyalty_transactions"("user_id", "created_at");

-- CreateIndex
CREATE INDEX "audit_logs_entity_type_entity_id_created_at_idx" ON "audit_logs"("entity_type", "entity_id", "created_at");

-- CreateIndex
CREATE INDEX "audit_logs_actor_user_id_created_at_idx" ON "audit_logs"("actor_user_id", "created_at");

-- CreateIndex
CREATE INDEX "users_role_status_idx" ON "users"("role", "status");

-- AddForeignKey
ALTER TABLE "auth_tokens" ADD CONSTRAINT "auth_tokens_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "participant_profiles" ADD CONSTRAINT "participant_profiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "participant_profiles" ADD CONSTRAINT "participant_profiles_education_level_id_fkey" FOREIGN KEY ("education_level_id") REFERENCES "education_levels"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subjects" ADD CONSTRAINT "subjects_education_level_id_fkey" FOREIGN KEY ("education_level_id") REFERENCES "education_levels"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "competitions" ADD CONSTRAINT "competitions_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "competitions" ADD CONSTRAINT "competitions_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "competition_subjects" ADD CONSTRAINT "competition_subjects_competition_id_fkey" FOREIGN KEY ("competition_id") REFERENCES "competitions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "competition_subjects" ADD CONSTRAINT "competition_subjects_subject_id_fkey" FOREIGN KEY ("subject_id") REFERENCES "subjects"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "free_requirements" ADD CONSTRAINT "free_requirements_competition_id_fkey" FOREIGN KEY ("competition_id") REFERENCES "competitions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "registrations" ADD CONSTRAINT "registrations_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "registrations" ADD CONSTRAINT "registrations_competition_id_fkey" FOREIGN KEY ("competition_id") REFERENCES "competitions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "registrations" ADD CONSTRAINT "registrations_education_level_id_fkey" FOREIGN KEY ("education_level_id") REFERENCES "education_levels"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "registrations" ADD CONSTRAINT "registrations_reviewed_by_fkey" FOREIGN KEY ("reviewed_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "registration_subjects" ADD CONSTRAINT "registration_subjects_registration_id_fkey" FOREIGN KEY ("registration_id") REFERENCES "registrations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "registration_subjects" ADD CONSTRAINT "registration_subjects_competition_subject_id_fkey" FOREIGN KEY ("competition_subject_id") REFERENCES "competition_subjects"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "registration_requirement_submissions" ADD CONSTRAINT "registration_requirement_submissions_registration_id_fkey" FOREIGN KEY ("registration_id") REFERENCES "registrations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "registration_requirement_submissions" ADD CONSTRAINT "registration_requirement_submissions_free_requirement_id_fkey" FOREIGN KEY ("free_requirement_id") REFERENCES "free_requirements"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "registration_requirement_submissions" ADD CONSTRAINT "registration_requirement_submissions_reviewed_by_fkey" FOREIGN KEY ("reviewed_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payments" ADD CONSTRAINT "payments_registration_id_fkey" FOREIGN KEY ("registration_id") REFERENCES "registrations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payments" ADD CONSTRAINT "payments_verified_by_fkey" FOREIGN KEY ("verified_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payment_webhooks" ADD CONSTRAINT "payment_webhooks_payment_id_fkey" FOREIGN KEY ("payment_id") REFERENCES "payments"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "questions" ADD CONSTRAINT "questions_subject_id_fkey" FOREIGN KEY ("subject_id") REFERENCES "subjects"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "questions" ADD CONSTRAINT "questions_parent_question_id_fkey" FOREIGN KEY ("parent_question_id") REFERENCES "questions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "questions" ADD CONSTRAINT "questions_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "questions" ADD CONSTRAINT "questions_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "question_options" ADD CONSTRAINT "question_options_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "questions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "competition_subject_questions" ADD CONSTRAINT "competition_subject_questions_competition_subject_id_fkey" FOREIGN KEY ("competition_subject_id") REFERENCES "competition_subjects"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "competition_subject_questions" ADD CONSTRAINT "competition_subject_questions_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "questions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "scoring_rules" ADD CONSTRAINT "scoring_rules_competition_id_fkey" FOREIGN KEY ("competition_id") REFERENCES "competitions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "exam_sessions" ADD CONSTRAINT "exam_sessions_registration_subject_id_fkey" FOREIGN KEY ("registration_subject_id") REFERENCES "registration_subjects"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "exam_sessions" ADD CONSTRAINT "exam_sessions_competition_subject_id_fkey" FOREIGN KEY ("competition_subject_id") REFERENCES "competition_subjects"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "exam_sessions" ADD CONSTRAINT "exam_sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "exam_answers" ADD CONSTRAINT "exam_answers_exam_session_id_fkey" FOREIGN KEY ("exam_session_id") REFERENCES "exam_sessions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "exam_answers" ADD CONSTRAINT "exam_answers_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "questions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "exam_answers" ADD CONSTRAINT "exam_answers_selected_option_id_fkey" FOREIGN KEY ("selected_option_id") REFERENCES "question_options"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "exam_events" ADD CONSTRAINT "exam_events_exam_session_id_fkey" FOREIGN KEY ("exam_session_id") REFERENCES "exam_sessions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "exam_results" ADD CONSTRAINT "exam_results_exam_session_id_fkey" FOREIGN KEY ("exam_session_id") REFERENCES "exam_sessions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ranking_runs" ADD CONSTRAINT "ranking_runs_competition_subject_id_fkey" FOREIGN KEY ("competition_subject_id") REFERENCES "competition_subjects"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ranking_runs" ADD CONSTRAINT "ranking_runs_computed_by_fkey" FOREIGN KEY ("computed_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ranking_runs" ADD CONSTRAINT "ranking_runs_published_by_fkey" FOREIGN KEY ("published_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ranking_results" ADD CONSTRAINT "ranking_results_ranking_run_id_fkey" FOREIGN KEY ("ranking_run_id") REFERENCES "ranking_runs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ranking_results" ADD CONSTRAINT "ranking_results_exam_session_id_fkey" FOREIGN KEY ("exam_session_id") REFERENCES "exam_sessions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ranking_results" ADD CONSTRAINT "ranking_results_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ranking_results" ADD CONSTRAINT "ranking_results_exam_result_id_fkey" FOREIGN KEY ("exam_result_id") REFERENCES "exam_results"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "certificate_templates" ADD CONSTRAINT "certificate_templates_competition_id_fkey" FOREIGN KEY ("competition_id") REFERENCES "competitions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "certificates" ADD CONSTRAINT "certificates_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "certificates" ADD CONSTRAINT "certificates_competition_id_fkey" FOREIGN KEY ("competition_id") REFERENCES "competitions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "certificates" ADD CONSTRAINT "certificates_competition_subject_id_fkey" FOREIGN KEY ("competition_subject_id") REFERENCES "competition_subjects"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "certificates" ADD CONSTRAINT "certificates_certificate_template_id_fkey" FOREIGN KEY ("certificate_template_id") REFERENCES "certificate_templates"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "certificates" ADD CONSTRAINT "certificates_ranking_result_id_fkey" FOREIGN KEY ("ranking_result_id") REFERENCES "ranking_results"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "announcements" ADD CONSTRAINT "announcements_competition_id_fkey" FOREIGN KEY ("competition_id") REFERENCES "competitions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "announcements" ADD CONSTRAINT "announcements_education_level_id_fkey" FOREIGN KEY ("education_level_id") REFERENCES "education_levels"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "announcements" ADD CONSTRAINT "announcements_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "merchandise_products" ADD CONSTRAINT "merchandise_products_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "merchandise_products" ADD CONSTRAINT "merchandise_products_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "loyalty_transactions" ADD CONSTRAINT "loyalty_transactions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "loyalty_transactions" ADD CONSTRAINT "loyalty_transactions_reverses_transaction_id_fkey" FOREIGN KEY ("reverses_transaction_id") REFERENCES "loyalty_transactions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "loyalty_transactions" ADD CONSTRAINT "loyalty_transactions_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_actor_user_id_fkey" FOREIGN KEY ("actor_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "settings" ADD CONSTRAINT "settings_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- =============================================================================
-- Tambahan manual: partial unique index & CHECK constraint (Database-Specification §7, §10)
-- Prisma tidak bisa menuliskan ini di schema.prisma.
-- =============================================================================

-- UQ-14: satu transaksi provider tidak boleh tercatat dua kali
CREATE UNIQUE INDEX "uq_payments_provider_trx" ON "payments"("provider", "provider_transaction_id") WHERE "provider_transaction_id" IS NOT NULL;
-- UQ-15: maksimal satu pembayaran PAID per pendaftaran
CREATE UNIQUE INDEX "uq_payments_one_paid" ON "payments"("registration_id") WHERE "status" = 'PAID';
-- UQ-16: idempotensi webhook
CREATE UNIQUE INDEX "uq_webhooks_provider_event" ON "payment_webhooks"("provider", "provider_event_id") WHERE "provider_event_id" IS NOT NULL;
-- UQ-18: tepat satu kunci jawaban per soal
CREATE UNIQUE INDEX "uq_options_one_correct" ON "question_options"("question_id") WHERE "is_correct";
-- UQ-25: satu hasil aktif per sesi
CREATE UNIQUE INDEX "uq_results_current" ON "exam_results"("exam_session_id") WHERE "is_current";
-- UQ-27: satu ranking terpublikasi per mapel
CREATE UNIQUE INDEX "uq_ranking_one_published" ON "ranking_runs"("competition_subject_id") WHERE "status" = 'PUBLISHED';
-- UQ-31: tidak ada sertifikat ganda (NULLS NOT DISTINCT untuk sertifikat per event)
CREATE UNIQUE INDEX "uq_certificates_no_dup" ON "certificates"("user_id", "competition_id", "competition_subject_id", "type") NULLS NOT DISTINCT WHERE "status" <> 'REVOKED';

-- IX-03: pemindai auto-submit
CREATE INDEX "ix_sessions_inprogress_deadline" ON "exam_sessions"("deadline_at") WHERE "status" = 'IN_PROGRESS';
-- IX-21: sesi login aktif
CREATE INDEX "ix_user_sessions_active" ON "user_sessions"("user_id") WHERE "revoked_at" IS NULL;
-- IX-23: job kedaluwarsa tagihan
CREATE INDEX "ix_payments_open" ON "payments"("status", "expires_at") WHERE "status" IN ('PENDING', 'PROCESSING');
-- IX-27: notifikasi belum dibaca
CREATE INDEX "ix_notifications_unread" ON "notifications"("user_id", "created_at" DESC) WHERE "read_at" IS NULL;
-- IX-30: pencarian nama peserta
CREATE INDEX "ix_profiles_name" ON "participant_profiles"(lower("full_name"));

-- DV-06 / DV-07: aturan angka & urutan waktu
ALTER TABLE "competitions"
  ADD CONSTRAINT "ck_competitions_price" CHECK ("vip_price" >= 0),
  ADD CONSTRAINT "ck_competitions_max_subjects" CHECK ("max_subjects_free" BETWEEN 1 AND 20 AND "max_subjects_vip" BETWEEN 1 AND 20),
  ADD CONSTRAINT "ck_competitions_expiry" CHECK ("payment_expiry_minutes" > 0),
  ADD CONSTRAINT "ck_competitions_reg_window" CHECK ("registration_close_at" IS NULL OR "registration_open_at" IS NULL OR "registration_close_at" > "registration_open_at");
ALTER TABLE "competition_subjects"
  ADD CONSTRAINT "ck_cs_window" CHECK ("window_start_at" <= "start_close_at" AND "start_close_at" < "window_end_at"),
  ADD CONSTRAINT "ck_cs_duration" CHECK ("duration_minutes" BETWEEN 1 AND 600),
  ADD CONSTRAINT "ck_cs_question_count" CHECK ("question_count" BETWEEN 1 AND 200);
ALTER TABLE "payments"
  ADD CONSTRAINT "ck_payments_amount" CHECK ("amount" > 0);
ALTER TABLE "scoring_rules"
  ADD CONSTRAINT "ck_scoring_range" CHECK ("number_to" >= "number_from" AND "question_count" = "number_to" - "number_from" + 1),
  ADD CONSTRAINT "ck_scoring_points" CHECK ("points" BETWEEN 0 AND 100 AND "wrong_points" = 0);
ALTER TABLE "competition_subject_questions"
  ADD CONSTRAINT "ck_csq_number" CHECK ("question_number" >= 1);
ALTER TABLE "exam_sessions"
  ADD CONSTRAINT "ck_sessions_deadline" CHECK ("deadline_at" > "started_at"),
  ADD CONSTRAINT "ck_sessions_submitted" CHECK ("submitted_at" IS NULL OR "submitted_at" >= "started_at"),
  ADD CONSTRAINT "ck_sessions_submitted_status" CHECK ("status" NOT IN ('SUBMITTED', 'SCORED') OR "submitted_at" IS NOT NULL);
ALTER TABLE "exam_answers"
  ADD CONSTRAINT "ck_answers_number" CHECK ("question_number" >= 1);
ALTER TABLE "exam_results"
  ADD CONSTRAINT "ck_results_points" CHECK ("total_points" >= 0);
ALTER TABLE "ranking_results"
  ADD CONSTRAINT "ck_ranking_rank" CHECK ("rank" >= 1);
ALTER TABLE "loyalty_transactions"
  ADD CONSTRAINT "ck_loyalty_delta" CHECK ("delta" <> 0);
ALTER TABLE "questions"
  ADD CONSTRAINT "ck_questions_annul_reason" CHECK (NOT "is_annulled" OR "annulled_reason" IS NOT NULL);

-- Hot path ujian: ruang kosong per halaman agar UPDATE jawaban bisa HOT update (§11.1)
ALTER TABLE "exam_answers" SET (fillfactor = 85);
