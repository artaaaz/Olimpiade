export type ReviewablePaymentStatus = "PENDING" | "PROCESSING" | "PENDING_VERIFICATION" | "REJECTED" | "PAID" | "FAILED" | "EXPIRED" | "CANCELLED";

export function canUploadPaymentProof(status: ReviewablePaymentStatus, expiresAt: Date, now = new Date()) {
  // Penolakan admin membuka kesempatan unggah ulang pada transaksi yang sama, walau
  // batas waktu QRIS awal terlewati. Status PENDING/PROCESSING tetap menghormati expiry.
  return status === "REJECTED" || ((status === "PENDING" || status === "PROCESSING") && expiresAt.getTime() > now.getTime());
}

/** A file upload is staging only; only an explicit submit advances payment status. */
export function paymentStatusAfterProofUpload(status: ReviewablePaymentStatus) {
  return status;
}

export function canReviewUploadedProof(status: ReviewablePaymentStatus, hasProof: boolean) {
  return status === "PENDING_VERIFICATION" && hasProof;
}

export function canSubmitPaymentProof(status: ReviewablePaymentStatus, expiresAt: Date, hasUploadedProof: boolean, now = new Date()) {
  return canUploadPaymentProof(status, expiresAt, now) && hasUploadedProof;
}

export function paymentStatusAfterProofSubmit(status: ReviewablePaymentStatus, expiresAt: Date, hasUploadedProof: boolean, now = new Date()) {
  return canSubmitPaymentProof(status, expiresAt, hasUploadedProof, now) ? "PENDING_VERIFICATION" as const : null;
}

export function isAllowedPaymentTransition(from: ReviewablePaymentStatus, to: ReviewablePaymentStatus) {
  if (from === to) return true;
  const allowed: Record<ReviewablePaymentStatus, ReviewablePaymentStatus[]> = {
    PENDING: ["PROCESSING", "PENDING_VERIFICATION", "PAID", "FAILED", "EXPIRED", "CANCELLED"],
    PROCESSING: ["PENDING_VERIFICATION", "PAID", "FAILED", "EXPIRED", "CANCELLED"],
    PENDING_VERIFICATION: ["PAID", "REJECTED"],
    REJECTED: ["PENDING_VERIFICATION", "PAID"],
    PAID: [], FAILED: [], EXPIRED: ["PAID"], CANCELLED: [],
  };
  return allowed[from].includes(to);
}
