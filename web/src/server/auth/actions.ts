"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { db } from "@/server/db";
import { getSetting } from "@/server/lib/settings";
import { normalizeWhatsapp } from "@/server/modules/profile/service";
import { DUMMY_HASH, hashPassword, verifyPassword } from "./password";
import { createSession, destroySession, homeFor } from "./session";

export type LoginState = {
  error?: string;
  fieldErrors?: { email?: string; password?: string };
  email?: string;
};

export type RegisterState = {
  error?: string;
  fieldErrors?: Record<string, string>;
  success?: string;
};

const registerSchema = z.object({
  name: z.string().trim().min(2, "Nama minimal 2 karakter.").max(120),
  email: z.string().trim().toLowerCase().email("Format email tidak valid.").max(254),
  password: z.string().min(10, "Password minimal 10 karakter.").max(128),
  confirmPassword: z.string(),
  address: z.string().trim().min(5, "Alamat wajib diisi.").max(500),
  // Sama dengan validasi profil: disimpan dalam format +62…
  whatsappNumber: z
    .string()
    .trim()
    .max(30)
    .transform(normalizeWhatsapp)
    .refine((v) => /^\+62\d{8,13}$/.test(v), "Nomor WhatsApp tidak valid (contoh: 0812xxxxxxxx)."),
  schoolName: z.string().trim().min(2, "Nama sekolah wajib diisi.").max(180),
  educationLevelId: z.string().uuid("Pilih jenjang pendidikan."),
  agreePrivacy: z.literal("on", "Persetujuan privasi wajib disetujui."),
}).refine((data) => data.password === data.confirmPassword, {
  path: ["confirmPassword"],
  message: "Konfirmasi password tidak sama.",
});

export async function register(_prev: RegisterState, formData: FormData): Promise<RegisterState> {
  const parsed = registerSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    return {
      fieldErrors: Object.fromEntries(
        Object.entries(parsed.error.flatten().fieldErrors).flatMap(([key, errors]) => errors?.length ? [[key, errors[0]]] : []),
      ),
    };
  }
  const data = parsed.data;
  const level = await db.educationLevel.findFirst({ where: { id: data.educationLevelId, isActive: true }, select: { id: true } });
  if (!level) return { error: "Jenjang pendidikan tidak tersedia." };

  try {
    await db.user.create({
      data: {
        email: data.email,
        name: data.name,
        passwordHash: await hashPassword(data.password),
        role: "PARTICIPANT",
        profile: {
          create: {
            fullName: data.name,
            address: data.address,
            whatsappNumber: data.whatsappNumber,
            schoolName: data.schoolName,
            educationLevelId: level.id,
            privacyConsentAt: new Date(),
            privacyPolicyVersion: String(await getSetting("privacy.policy_version")),
          },
        },
      },
    });
    return { success: "Akun berhasil dibuat. Silakan masuk menggunakan email dan password." };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { error: "Email sudah terdaftar. Silakan masuk atau gunakan email lain." };
    }
    console.error("[register] account creation failed", error);
    return { error: "Pendaftaran belum berhasil. Coba lagi beberapa saat lagi." };
  }
}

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
