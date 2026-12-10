"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/server/db";
import { DUMMY_HASH, verifyPassword } from "./password";
import { createSession, destroySession, homeFor } from "./session";

export type LoginState = {
  error?: string;
  fieldErrors?: { email?: string; password?: string };
  email?: string;
};

const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, "Email wajib diisi.")
    .email("Format email tidak valid."),
  password: z.string().min(1, "Password wajib diisi."),
});

export async function login(
  _prev: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  const email = String(formData.get("email") ?? "");

  if (!parsed.success) {
    const f = parsed.error.flatten().fieldErrors;
    return {
      email,
      fieldErrors: { email: f.email?.[0], password: f.password?.[0] },
    };
  }

  let user;
  try {
    user = await db.user.findUnique({ where: { email: parsed.data.email } });
  } catch (err) {
    console.error("[login] database tidak dapat dihubungi", err);
    return {
      email,
      error: "Server sedang tidak dapat dihubungi. Coba lagi beberapa saat lagi.",
    };
  }

  // Tetap jalankan verifikasi walau email tidak ada, agar waktu respons sama.
  const valid = await verifyPassword(
    parsed.data.password,
    user?.passwordHash ?? DUMMY_HASH,
  );

  // Pesan sengaja umum: tidak membocorkan apakah email terdaftar.
  if (!user || !valid) {
    return { email, error: "Email atau password salah." };
  }
  if (user.status !== "ACTIVE") {
    return { email, error: "Akun ini dinonaktifkan. Hubungi panitia." };
  }

  await db.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() },
  });
  await createSession(user.id, formData.get("remember") === "on");
  // Admin dan peserta punya area terpisah.
  redirect(homeFor(user.role));
}

export async function logout() {
  await destroySession();
  redirect("/login");
}
