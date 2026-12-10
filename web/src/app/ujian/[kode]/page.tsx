import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getSampleExam } from "@/lib/sample/ujian";
import { ExamRoomLoader } from "./exam-room-loader";

export const metadata: Metadata = { title: "Ruang Ujian" };

export default async function UjianPage({
  params,
}: {
  params: Promise<{ kode: string }>;
}) {
  const { kode } = await params;
  const exam = getSampleExam(kode);
  if (!exam) notFound();

  return <ExamRoomLoader exam={exam} />;
}
