"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { db } from "@/server/db";
import { DUMMY_HASH, hashPassword, verifyPassword } from "./password";
import { createSession, destroySession, homeFor } from "./session";
import { getRegistrationLevelOption, getRegistrationLevelUpsertData, registrationLevelCodeSchema } from "@/lib/registration-levels";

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
  password: z.string().min(10, "Password minimal 10 karakter.").max(128)
    .regex(/[A-Z]/, "Password harus mengandung huruf besar.")
    .regex(/[a-z]/, "Password harus mengandung huruf kecil.")
    .regex(/[0-9]/, "Password harus mengandung angka."),
  confirmPassword: z.string(),
  address: z.string().trim().min(5, "Alamat wajib diisi.").max(500),
  whatsappNumber: z.string().trim().min(8, "Nomor HP tidak valid.").max(30)
    .regex(/^\+?[\d\s().-]+$/, "Nomor HP hanya boleh berisi angka dan tanda +, spasi, kurung, atau hubung.")
    .refine((value) => value.replace(/\D/g, "").length >= 8, "Nomor HP minimal 8 angka."),
  placeOfBirth: z.string().trim().min(2, "Tempat lahir wajib diisi.").max(120),
  birthDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal lahir wajib dipilih.")
    .refine((value) => {
      const date = new Date(`${value}T00:00:00.000Z`);
      return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value && date < new Date();
    }, "Tanggal lahir tidak valid."),
  schoolName: z.string().trim().min(2, "Nama sekolah wajib diisi.").max(180),
  educationLevelCode: registrationLevelCodeSchema,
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
  const levelChoice = getRegistrationLevelOption(data.educationLevelCode);
  if (!levelChoice) return { fieldErrors: { educationLevelCode: "Pilih jenjang pendidikan yang tersedia." } };

  try {
    const level = await db.educationLevel.upsert({ ...getRegistrationLevelUpsertData(data.educationLevelCode), select: { id: true } });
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
            placeOfBirth: data.placeOfBirth,
            birthDate: new Date(`${data.birthDate}T00:00:00.000Z`),
            educationLevelId: level.id,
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
