// Membuat akun Super Admin jika belum tersedia, tanpa mengubah akun yang ada.
// Opsional: SEED_PESERTA_EMAIL + SEED_PESERTA_PASSWORD membuat akun demo peserta
// (area peserta dan panel admin terpisah, jadi butuh akun berbeda).
// Pemakaian: npm run db:seed
// Butuh SEED_SUPERADMIN_EMAIL dan SEED_SUPERADMIN_PASSWORD di .env.local.
import { randomBytes, randomUUID, scrypt } from "node:crypto";
import { promisify } from "node:util";
import pg from "pg";

for (const envFile of [".env.local", ".env"]) {
  try {
    process.loadEnvFile(envFile);
  } catch {
    // Gunakan environment yang tersedia bila file lokal tidak ada.
  }
}

const { DATABASE_URL, SEED_SUPERADMIN_EMAIL, SEED_SUPERADMIN_PASSWORD } = process.env;
const name = process.env.SEED_SUPERADMIN_NAME || "Super Admin";

if (!DATABASE_URL || !SEED_SUPERADMIN_EMAIL || !SEED_SUPERADMIN_PASSWORD) {
  console.error(
    "Isi DATABASE_URL, SEED_SUPERADMIN_EMAIL, dan SEED_SUPERADMIN_PASSWORD di .env.local",
  );
  process.exit(1);
}
if (SEED_SUPERADMIN_PASSWORD.length < 12) {
  console.error("SEED_SUPERADMIN_PASSWORD harus memiliki minimal 12 karakter.");
  process.exit(1);
}

// Format harus sama dengan src/server/auth/password.ts
async function hashPassword(plain) {
  const salt = randomBytes(16);
  const hash = await promisify(scrypt)(plain, salt, 64);
  return "scrypt$" + salt.toString("base64") + "$" + hash.toString("base64");
}

async function ensureAccount(client, email, displayName, plain, role) {
  const normalizedEmail = email.trim().toLowerCase();
  await client.query("BEGIN");
  try {
    // Serialisasi bootstrap untuk email yang sama, termasuk saat dua deploy
    // atau operator menjalankan perintah ini secara bersamaan.
    await client.query("SELECT pg_advisory_xact_lock(hashtextextended($1, 0))", [normalizedEmail]);
    const existing = await client.query(
      "SELECT role, status FROM users WHERE lower(email) = $1 LIMIT 1 FOR UPDATE",
      [normalizedEmail],
    );
    if (existing.rowCount) {
      const row = existing.rows[0];
      if (row.role !== role || row.status !== "ACTIVE") {
        throw new Error("Akun untuk email bootstrap sudah ada, tetapi role/status tidak sesuai. Tidak ada perubahan dilakukan.");
      }
      await client.query("COMMIT");
      return "already-present";
    }

    await client.query(
      `INSERT INTO users (id, email, name, password_hash, role, status, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, 'ACTIVE', now(), now())`,
      [randomUUID(), normalizedEmail, displayName, await hashPassword(plain), role],
    );
    await client.query("COMMIT");
    return "created";
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  }
}

const client = new pg.Client({ connectionString: DATABASE_URL });
await client.connect();
try {
  const adminResult = await ensureAccount(
    client,
    SEED_SUPERADMIN_EMAIL,
    name,
    SEED_SUPERADMIN_PASSWORD,
    "SUPER_ADMIN",
  );
  console.log(adminResult === "created" ? "Akun Super Admin berhasil dibuat." : "Akun Super Admin sudah tersedia; tidak ada data/password yang diubah.");

  const { SEED_PESERTA_EMAIL, SEED_PESERTA_PASSWORD } = process.env;
  if (process.argv.includes("--admin-only")) {
    // Mode bootstrap produksi: jangan membuat akun lain.
  } else if (SEED_PESERTA_EMAIL && SEED_PESERTA_PASSWORD) {
    if (SEED_PESERTA_PASSWORD.length < 12) {
      throw new Error("SEED_PESERTA_PASSWORD harus memiliki minimal 12 karakter.");
    }
    const pesertaName = process.env.SEED_PESERTA_NAME || "Peserta Demo";
    const pesertaResult = await ensureAccount(client, SEED_PESERTA_EMAIL, pesertaName, SEED_PESERTA_PASSWORD, "PARTICIPANT");
    console.log(pesertaResult === "created" ? "Akun peserta demo berhasil dibuat." : "Akun peserta demo sudah tersedia; tidak ada data/password yang diubah.");
  }
} finally {
  await client.end();
}
