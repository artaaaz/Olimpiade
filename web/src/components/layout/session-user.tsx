"use client";

import { createContext, useContext, type ReactNode } from "react";

// Data akun yang aman dikirim ke browser (tanpa hash password / token).
export type SessionUser = {
  name: string;
  email: string;
  role: "SUPER_ADMIN" | "ADMIN" | "EXAMINER" | "PARTICIPANT";
  initials: string;
};

const SessionUserContext = createContext<SessionUser | null>(null);

export function SessionUserProvider({
  user,
  children,
}: {
  user: SessionUser;
  children: ReactNode;
}) {
  return (
    <SessionUserContext value={user}>{children}</SessionUserContext>
  );
}

export function useSessionUser() {
  const user = useContext(SessionUserContext);
  if (!user) throw new Error("useSessionUser harus dipakai di dalam SessionUserProvider");
  return user;
}

export const roleLabel: Record<SessionUser["role"], string> = {
  SUPER_ADMIN: "Super Admin",
  ADMIN: "Panitia",
  EXAMINER: "Penyusun Soal",
  PARTICIPANT: "Peserta",
};
