/** Normalisasi nomor WhatsApp lokal Indonesia ke format E.164 (+62…). */
export function normalizeWhatsapp(input: string) {
  const digits = input.replace(/[^\d+]/g, "");
  if (digits.startsWith("+62")) return digits;
  if (digits.startsWith("62")) return `+${digits}`;
  if (digits.startsWith("0")) return `+62${digits.slice(1)}`;
  return `+62${digits}`;
}
