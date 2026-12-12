import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/server/auth/session";
import { AuthShell } from "@/components/auth/auth-shell";
import { RegisterForm } from "./register-form";

export const metadata: Metadata = { title: "Daftar Peserta" };

export default async function RegisterPage() {
  if (await getCurrentUser()) redirect("/beranda");
  return (
    <AuthShell
      headline={["Siapkan langkahmu", "menjadi juara."]}
      accent="Aksara Champion."
      sub="Buat akun untuk mendaftar event, mengikuti ujian, dan melihat hasilmu."
    >
      <RegisterForm />
      <p className="mt-5 text-center text-sm text-[#5b6075] dark:text-[#A8B2CC]">Sudah punya akun? <Link href="/login" className="font-bold text-[#2f4bf0] hover:underline dark:text-[#D8FF35] dark:hover:text-[#50DDBB]">Masuk</Link></p>
    </AuthShell>
  );
}
