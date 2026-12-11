import "server-only";
import { z } from "zod";
import { db } from "@/server/db";
import { getSetting } from "@/server/lib/settings";
import { normalizeWhatsapp } from "@/lib/phone";

/** FC-02 Lengkapi profil peserta. */

export const profileSchema = z.object({
  fullName: z.string().trim().min(3, "Nama minimal 3 karakter").max(150),
  address: z.string().trim().min(5, "Alamat terlalu pendek").max(500),
  whatsappNumber: z
    .string()
    .trim()
    .transform(normalizeWhatsapp)
    .refine((v) => /^\+62\d{8,13}$/.test(v), "Nomor WhatsApp tidak valid"),
  schoolName: z.string().trim().min(3, "Nama sekolah wajib diisi").max(200),
  educationLevelId: z.string().uuid("Pilih jenjang"),
  grade: z.string().trim().max(20).optional(),
  birthDate: z.coerce.date().optional(),
  guardianName: z.string().trim().max(150).optional(),
  guardianConsent: z.boolean().optional(),
  privacyConsent: z.literal(true, { error: "Persetujuan kebijakan privasi wajib dicentang" }),
});

export function getProfile(userId: string) {
  return db.participantProfile.findUnique({ where: { userId }, include: { educationLevel: true } });
}

export async function saveProfile(userId: string, raw: unknown) {
  // privacyConsent hanya divalidasi (wajib true); waktunya dicatat di privacyConsentAt.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { privacyConsent, guardianConsent, ...data } = profileSchema.parse(raw);
  const policyVersion = await getSetting("privacy.policy_version");
  const now = new Date();
  return db.participantProfile.upsert({
    where: { userId },
    create: {
      ...data,
      userId,
      guardianConsentAt: guardianConsent ? now : null,
      privacyConsentAt: now,
      privacyPolicyVersion: policyVersion,
    },
    update: {
      ...data,
      ...(guardianConsent ? { guardianConsentAt: now } : {}),
    },
  });
}

/** Profil dianggap lengkap bila semua field wajib FC-02 terisi. */
export function isProfileComplete(p: Awaited<ReturnType<typeof getProfile>>) {
  return !!p && !!p.fullName && !!p.address && !!p.whatsappNumber && !!p.schoolName && !!p.educationLevelId;
}
