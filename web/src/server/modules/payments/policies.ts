export type ReviewablePaymentStatus = "PENDING" | "PROCESSING" | "AWAITING_VERIFICATION" | "REJECTED" | "PAID" | "FAILED" | "EXPIRED" | "CANCELLED";

export function canUploadPaymentProof(status: ReviewablePaymentStatus, expiresAt: Date, now = new Date()) {
  return (status === "PENDING" || status === "PROCESSING" || status === "REJECTED") && expiresAt.getTime() > now.getTime();
}

export function canReviewUploadedProof(status: ReviewablePaymentStatus, hasProof: boolean) {
  return status === "AWAITING_VERIFICATION" && hasProof;
}

export function isAllowedPaymentTransition(from: ReviewablePaymentStatus, to: ReviewablePaymentStatus) {
  if (from === to) return true;
  const allowed: Record<ReviewablePaymentStatus, ReviewablePaymentStatus[]> = {
    PENDING: ["PROCESSING", "AWAITING_VERIFICATION", "PAID", "FAILED", "EXPIRED", "CANCELLED"],
    PROCESSING: ["AWAITING_VERIFICATION", "PAID", "FAILED", "EXPIRED", "CANCELLED"],
    AWAITING_VERIFICATION: ["PAID", "REJECTED"],
    REJECTED: ["AWAITING_VERIFICATION", "PAID"],
    PAID: [], FAILED: [], EXPIRED: ["PAID"], CANCELLED: [],
  };
  return allowed[from].includes(to);
}
