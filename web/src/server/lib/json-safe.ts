/** Ubah BigInt menjadi string agar aman dikirim lewat Response.json (JSON tidak mendukung BigInt). */
export function jsonSafe<T>(value: T): unknown {
  return JSON.parse(JSON.stringify(value, (_key, item) => (typeof item === "bigint" ? item.toString() : item)));
}
