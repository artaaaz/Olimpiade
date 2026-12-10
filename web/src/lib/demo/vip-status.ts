"use client";

import { useAddedSubjects } from "./added-subjects";
import { effectiveStatus, useDemoPayments } from "./payments";
import { baseSubjectNames } from "@/lib/sample/kompetisi";
import { openEvent } from "@/lib/sample/event";

/**
 * DEMO: status VIP peserta yang selalu ikut perubahan terbaru —
 * jumlah mapel (awal + tambahan) & total yang sudah lunas (pendaftaran + tambah mapel).
 */
export function useVipStatus() {
  const added = useAddedSubjects().filter((n) => !baseSubjectNames.includes(n));
  const payments = useDemoPayments();
  const paid = payments.filter((p) => effectiveStatus(p) === "PAID");
  const pending = payments.filter((p) => effectiveStatus(p) === "PENDING");
  return {
    subjects: baseSubjectNames.length + added.length,
    maxSubjects: openEvent.maxSubjectsVip,
    totalPaid: paid.reduce((n, p) => n + p.amount, 0),
    paidCount: paid.length,
    pendingCount: pending.length,
    pendingAmount: pending.reduce((n, p) => n + p.amount, 0),
  };
}
