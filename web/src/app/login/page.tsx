import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser, homeFor } from "@/server/auth/session";
import { AuthShell } from "@/components/auth/auth-shell";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Masuk" };

export default async function LoginPage() {
  const current = await getCurrentUser();
  if (current) redirect(homeFor(current.role));

  return (
    <AuthShell
      headline={["Raih Prestasi,", "Bersama."]}
      accent="Aksara Champion."
      sub="Masuk untuk melanjutkan pendaftaran, mengikuti ujian, dan melihat hasil kompetisimu."
    >
      <LoginForm />
    </AuthShell>
  );
}
