const MAX_SIZE = 4 * 1024 * 1024;

/** Checks the declared image type and the file signature before enabling submit. */
export async function isValidPaymentProofFile(file: Pick<File, "type" | "size" | "arrayBuffer">) {
  if (file.size < 1 || file.size > MAX_SIZE) return false;
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (file.type === "image/jpeg") return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (file.type === "image/png") return [137, 80, 78, 71, 13, 10, 26, 10].every((value, index) => bytes[index] === value);
  if (file.type === "image/webp") return String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP";
  return false;
}
