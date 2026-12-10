import type { Metadata } from "next";
import { BankSoalClient } from "./bank-soal-client";

export const metadata: Metadata = { title: "Bank Soal" };

/** UI-ADM-09 — Question Bank (EXAMINER, SUPER_ADMIN). Layout (admin) sudah memeriksa login admin. */
export default function BankSoalPage() {
  return <BankSoalClient />;
}
