import { z } from "zod";

export const registrationLevelCodeSchema = z.enum(["SD", "SMP", "SMA", "UNIVERSITAS"]);
export type RegistrationLevelCode = z.infer<typeof registrationLevelCodeSchema>;

export const registrationLevelOptions = [
  { code: "SD", label: "SD/MI", kind: "school", institutionLabel: "Asal Sekolah", institutionPlaceholder: "Ketik nama asal sekolah SD/MI", sortOrder: 1 },
  { code: "SMP", label: "SMP/MTs", kind: "school", institutionLabel: "Asal Sekolah", institutionPlaceholder: "Ketik nama asal sekolah SMP/MTs", sortOrder: 2 },
  { code: "SMA", label: "SMA/MA/SMK", kind: "school", institutionLabel: "Asal Sekolah", institutionPlaceholder: "Ketik nama asal sekolah SMA/MA/SMK", sortOrder: 3 },
  { code: "UNIVERSITAS", label: "Universitas", kind: "university", institutionLabel: "Pilih Universitas", institutionPlaceholder: "Cari atau ketik nama universitas", sortOrder: 4 },
] as const satisfies ReadonlyArray<{
  code: RegistrationLevelCode;
  label: string;
  kind: "school" | "university";
  institutionLabel: string;
  institutionPlaceholder: string;
  sortOrder: number;
}>;

export function getRegistrationLevelOption(code: string) {
  return registrationLevelOptions.find((level) => level.code === code);
}

export function getRegistrationLevelUpsertData(code: RegistrationLevelCode) {
  const level = getRegistrationLevelOption(code);
  if (!level) throw new Error("Jenjang pendaftaran tidak dikenal.");
  return {
    where: { code: level.code },
    create: { code: level.code, name: level.label, sortOrder: level.sortOrder },
    update: { name: level.label, sortOrder: level.sortOrder, isActive: true },
  };
}

export function changeRegistrationLevel(currentInstitution: string, levelCode: string) {
  const parsed = registrationLevelCodeSchema.safeParse(levelCode);
  return { levelCode: parsed.success ? parsed.data : "", institutionName: parsed.success ? "" : currentInstitution };
}
