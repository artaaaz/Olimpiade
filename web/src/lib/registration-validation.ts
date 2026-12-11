import { z } from "zod";
import { normalizeWhatsapp } from "./phone.ts";
import { registrationLevelCodeSchema } from "./registration-levels.ts";

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Nama minimal 2 karakter.").max(120),
  email: z.string().trim().toLowerCase().email("Format email tidak valid.").max(254),
  password: z.string().min(10, "Password minimal 10 karakter.").max(128)
    .regex(/[A-Z]/, "Password harus mengandung huruf besar.")
    .regex(/[a-z]/, "Password harus mengandung huruf kecil.")
    .regex(/[0-9]/, "Password harus mengandung angka."),
  confirmPassword: z.string(),
  address: z.string().trim().min(5, "Alamat wajib diisi." ).max(500),
  whatsappNumber: z.string().trim().max(30)
    .transform(normalizeWhatsapp)
    .refine((value) => /^\+62\d{8,13}$/.test(value), "Nomor HP tidak valid. Gunakan nomor Indonesia, contoh 0812xxxxxxxx."),
  placeOfBirth: z.string().trim().min(2, "Tempat lahir wajib diisi.").max(120),
  birthDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal lahir wajib dipilih.")
    .refine((value) => {
      const date = new Date(`${value}T00:00:00.000Z`);
      return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value && date < new Date();
    }, "Tanggal lahir tidak valid."),
  schoolName: z.string().trim().min(2, "Nama institusi wajib diisi.").max(180),
  educationLevelCode: registrationLevelCodeSchema,
}).refine((data) => data.password === data.confirmPassword, {
  path: ["confirmPassword"],
  message: "Konfirmasi password tidak sama.",
});

export function isEmailAlreadyRegisteredError(error: unknown) {
  if (!error || typeof error !== "object" || !("code" in error) || error.code !== "P2002") return false;
  const meta = "meta" in error && error.meta && typeof error.meta === "object" ? error.meta : null;
  const target = meta && "target" in meta ? meta.target : undefined;
  if (Array.isArray(target)) return target.some((column) => String(column).toLowerCase().includes("email"));
  if (typeof target === "string") return target.toLowerCase().includes("email");
  return false;
}
