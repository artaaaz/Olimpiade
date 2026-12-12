import { access, readFile } from "node:fs/promises";
import path from "node:path";
import { getSetting } from "@/server/lib/settings";

/** QRIS statis panitia yang disimpan di folder public (sumber utama pembayaran manual). */
export const PUBLIC_STATIC_QRIS_FILE = "qris.jpeg";

function publicQrisPath() {
  return path.join(process.cwd(), "public", PUBLIC_STATIC_QRIS_FILE);
}

/** QRIS dianggap tersedia bila berkas di folder public ada, atau pengaturan Super Admin sudah diisi. */
export async function staticQrisConfigured() {
  if (await getSetting("payment.static_qris_file_key")) return true;
  try {
    await access(publicQrisPath());
    return true;
  } catch {
    return false;
  }
}

/** Baca berkas QRIS dari folder public; null bila tidak ditemukan. */
export async function readPublicStaticQris() {
  try {
    return await readFile(publicQrisPath());
  } catch {
    return null;
  }
}
