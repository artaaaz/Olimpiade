export function canConsentAfterPdfClose(input: { pdfOpened: boolean; pdfClosed: boolean }) {
  return input.pdfOpened && input.pdfClosed;
}

export function registrationHandoffUrl(eventId: string, registrationType: "FREE" | "VIP" | null) {
  const params = new URLSearchParams({ eventId });
  if (registrationType) params.set("jenis", registrationType === "FREE" ? "gratis" : "vip");
  return `/event/daftar?${params.toString()}`;
}
