export const VIP_EARLY_BENEFIT_LIMIT = 300;
export const VIP_INITIAL_LOYALTY_POINTS = 2;
export const VIP_MAX_SUBJECTS = 1;

export function isVipSubjectSelectionValid(subjectIds: readonly string[]) {
  return subjectIds.length === VIP_MAX_SUBJECTS && new Set(subjectIds).size === subjectIds.length;
}

/** Ordinals are based on all prior allocations, not the current active count. */
export function nextVipOrdinal(maxAllocatedOrdinal: number | null | undefined) {
  return (maxAllocatedOrdinal ?? 0) + 1;
}

export function isVipEarlyEligible(ordinal: number, limit = VIP_EARLY_BENEFIT_LIMIT) {
  return Number.isInteger(ordinal) && ordinal >= 1 && ordinal <= limit;
}

export function hasRequiredEvidence(fileCount: number, minimumFiles: number) {
  return Number.isInteger(fileCount) && fileCount >= minimumFiles && minimumFiles > 0;
}
