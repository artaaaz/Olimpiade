-- Keep existing verification rows intact while adopting the explicit workflow status.
ALTER TYPE "PaymentStatus" RENAME VALUE 'AWAITING_VERIFICATION' TO 'PENDING_VERIFICATION';

-- Separates a privately uploaded image from one the participant has submitted for review.
ALTER TABLE "payments" ADD COLUMN "manual_proof_uploaded_at" TIMESTAMPTZ;
ALTER TABLE "payments" ADD COLUMN "manual_proof_upload_key" TEXT;
