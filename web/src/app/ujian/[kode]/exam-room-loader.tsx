"use client";

import dynamic from "next/dynamic";
import type { ExamPackage } from "@/lib/sample/ujian";

// Ruang ujian hanya dirender di browser: state awalnya (sisa waktu, jawaban
// tersimpan di perangkat) bergantung pada jam & localStorage pengguna.
const ExamRoom = dynamic(() => import("./exam-room").then((m) => m.ExamRoom), {
  ssr: false,
  loading: () => (
    <div className="flex min-h-screen items-center justify-center p-6 text-sm font-semibold text-ink-muted" role="status">
      Menyiapkan ruang ujian…
    </div>
  ),
});

export function ExamRoomLoader({ exam }: { exam: ExamPackage }) {
  return <ExamRoom exam={exam} />;
}
