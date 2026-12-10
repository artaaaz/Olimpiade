import "server-only";
import { createHash, randomBytes, randomInt } from "node:crypto";

/** Alfabet tanpa karakter yang mudah tertukar (0/O, 1/I/L). */
const ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

export function randomCode(length: number) {
  let out = "";
  for (let i = 0; i < length; i++) out += ALPHABET[randomInt(ALPHABET.length)];
  return out;
}

const ym = (d = new Date()) =>
  `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, "0")}`;

/** Referensi merchant yang dikirim ke provider pembayaran. */
export const paymentReference = () => `AC-${ym()}-${randomCode(10)}`;

/** Nomor invoice (format PROVISIONAL: AC/INV/YYYYMM/XXXXXX). */
export const invoiceNumber = () => `AC/INV/${ym()}/${randomCode(6)}`;

/** Nomor sertifikat (format PROVISIONAL). */
export const certificateNumber = (prefix: string) => `AC/${prefix}/${ym()}/${randomCode(6)}`;

/** Kode verifikasi QR: acak & tidak dapat ditebak (F-036). */
export const verificationCode = () => randomBytes(12).toString("base64url");

/** OTP 6 digit untuk lupa password. */
export const otp6 = () => String(randomInt(0, 1_000_000)).padStart(6, "0");

export const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");

/** Slug URL dari judul. */
export function slugify(text: string) {
  return (
    text
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 80) || "item"
  );
}
