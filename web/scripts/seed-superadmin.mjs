// Membuat / memperbarui akun Super Admin dari environment variable.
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

// Format harus sama dengan src/server/auth/password.ts
async function hashPassword(plain) {
  const salt = randomBytes(16);
  const hash = await promisify(scrypt)(plain, salt, 64);
  return "scrypt$" + salt.toString("base64") + "$" + hash.toString("base64");
}

async function upsert(client, email, displayName, plain, role) {
  await client.query(
    `INSERT INTO users (id, email, name, password_hash, role, status, created_at, updated_at)
     VALUES ($1, $2, $3, $4, $5, 'ACTIVE', now(), now())
     ON CONFLICT (email) DO UPDATE
       SET password_hash = EXCLUDED.password_hash,
           role = EXCLUDED.role,
           status = 'ACTIVE',
           updated_at = now()`,
    [randomUUID(), email.trim().toLowerCase(), displayName, await hashPassword(plain), role],
  );
}

const client = new pg.Client({ connectionString: DATABASE_URL });
await client.connect();
try {
  await upsert(client, SEED_SUPERADMIN_EMAIL, name, SEED_SUPERADMIN_PASSWORD, "SUPER_ADMIN");
  console.log(`Akun Super Admin siap: ${SEED_SUPERADMIN_EMAIL}`);

  const { SEED_PESERTA_EMAIL, SEED_PESERTA_PASSWORD } = process.env;
  if (SEED_PESERTA_EMAIL && SEED_PESERTA_PASSWORD) {
    const pesertaName = process.env.SEED_PESERTA_NAME || "Peserta Demo";
    await upsert(client, SEED_PESERTA_EMAIL, pesertaName, SEED_PESERTA_PASSWORD, "PARTICIPANT");
    console.log(`Akun peserta demo siap: ${SEED_PESERTA_EMAIL}`);
  }
} finally {
  await client.end();
}
