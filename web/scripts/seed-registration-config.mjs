// Idempotent configuration seeder for VIP rewards and required FREE evidence.
// It changes configuration only; it never creates users, registrations, or payments.
// Usage: npm run db:seed:registration -- --competition=aksara-champion-2026
import { randomBytes } from "node:crypto";
import pg from "pg";

for (const envFile of [".env.local", ".env"]) {
  try { process.loadEnvFile(envFile); } catch {}
}

const competitionSlug = process.argv.find((arg) => arg.startsWith("--competition="))?.split("=")[1]
  || process.env.OLYMPIAD_COMPETITION_SLUG;
if (!process.env.DATABASE_URL || !competitionSlug) {
  console.error("Atur DATABASE_URL dan OLYMPIAD_COMPETITION_SLUG, atau teruskan --competition=<slug>.");
  process.exit(1);
}

function uuidv7() {
  const bytes = randomBytes(16);
  const timestamp = BigInt(Date.now());
  for (let index = 0; index < 6; index++) bytes[index] = Number((timestamp >> BigInt(8 * (5 - index))) & 0xffn);
  bytes[6] = (bytes[6] & 0x0f) | 0x70;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = bytes.toString("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

const specs = [
  {
    key: "follow",
    aliases: ["Follow Instagram"],
    title: "Follow Instagram",
    description: "Ikuti akun Instagram resmi @aksarachampion. Unggah tangkapan layar yang menunjukkan akun sudah diikuti.",
    minFiles: 1,
  },
  {
    key: "twibbon",
    aliases: ["Upload Twibbon"],
    title: "Upload Twibbon",
    description: "Pasang twibbon resmi pada akun Instagram Anda, lalu unggah tangkapan layar postingannya.",
    minFiles: 1,
  },
  {
    key: "tag",
    aliases: ["Komen dan ajak minimal tag 5 teman di komentar"],
    title: "Komen dan ajak minimal tag 5 teman di komentar",
    description: "Tulis komentar pada postingan resmi dan tag minimal 5 teman. Unggah tangkapan layar komentar yang terlihat.",
    minFiles: 1,
  },
  {
    key: "story",
    aliases: ["Share poster ke Instagram Story"],
    title: "Share poster ke Instagram Story",
    description: "Bagikan poster resmi ke Instagram Story, lalu unggah tangkapan layar story yang sudah tayang.",
    minFiles: 1,
  },
  {
    key: "groups",
    aliases: ["Share poster ke 3 grup"],
    title: "Share poster ke 3 grup",
    description: "Bagikan poster/informasi lomba ke 3 grup WhatsApp, Telegram, atau lainnya. Unggah satu tangkapan layar untuk setiap grup.",
    minFiles: 3,
  },
];

const config = [
  ["vip.initial_loyalty_points", JSON.stringify(2), "Bonus loyalti awal VIP; diberikan satu kali per akun."],
  ["vip.early_benefit_limit", JSON.stringify(300), "Jumlah akun VIP pertama yang memperoleh benefit materi."],
  ["vip.max_subjects", JSON.stringify(10), "Jumlah maksimal mata pelajaran pada pendaftaran VIP (5 termasuk harga, +Rp10.000/mapel)."],
];

const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
try {
  await client.query("BEGIN");
  const { rows: [competition] } = await client.query(
    "SELECT id FROM competitions WHERE slug = $1 LIMIT 1 FOR UPDATE",
    [competitionSlug],
  );
  if (!competition) throw new Error("competition-not-found");

  const { rows: existing } = await client.query(
    "SELECT id, title FROM free_requirements WHERE competition_id = $1 ORDER BY sort_order, created_at",
    [competition.id],
  );
  const usedIds = new Set();
  for (const [index, spec] of specs.entries()) {
    const requirement = existing.find((row) => !usedIds.has(row.id) && spec.aliases.includes(row.title));
    if (requirement) {
      usedIds.add(requirement.id);
      await client.query(
        `UPDATE free_requirements
         SET title = $2, description = $3, input_type = 'FILE_UPLOAD', min_files = $4,
             is_required = true, sort_order = $5, is_active = true, updated_at = now()
         WHERE id = $1`,
        [requirement.id, spec.title, spec.description, spec.minFiles, index + 1],
      );
    } else {
      const { rows: [inserted] } = await client.query(
        `INSERT INTO free_requirements
           (id, competition_id, title, description, input_type, min_files, is_required, sort_order, is_active, created_at, updated_at)
         VALUES ($1, $2, $3, $4, 'FILE_UPLOAD', $5, true, $6, true, now(), now())
         RETURNING id`,
        [uuidv7(), competition.id, spec.title, spec.description, spec.minFiles, index + 1],
      );
      usedIds.add(inserted.id);
    }
  }

  // Preserve old evidence rows/files and deactivate only superseded FREE requirements.
  const obsoleteTitles = new Set([
    "Twibbon Instagram Story", "Bagikan ke Instagram Story", "Pasang twibbon Aksara Champion",
    "Tag akun penyelenggara pada postingan", "Tag minimal 5 teman di kolom komentar",
    "Bagikan ke 5 grup", "Share ke minimal 5 grup",
  ]);
  for (const row of existing) {
    if (!usedIds.has(row.id) && obsoleteTitles.has(row.title)) {
      await client.query("UPDATE free_requirements SET is_required = false, is_active = false, updated_at = now() WHERE id = $1", [row.id]);
    }
  }

  for (const [key, value, description] of config) {
    await client.query(
      `INSERT INTO settings (key, value, description, updated_at)
       VALUES ($1, $2::jsonb, $3, now())
       ON CONFLICT (key) DO NOTHING`,
      [key, value, description],
    );
  }

  await client.query("COMMIT");
  console.log("Konfigurasi benefit VIP dan lima kategori bukti Gratis siap.");
} catch (error) {
  await client.query("ROLLBACK");
  console.error(error.message === "competition-not-found" ? "Event tidak ditemukan; tidak ada konfigurasi yang diubah." : "Seeder gagal; transaksi dibatalkan.");
  process.exitCode = 1;
} finally {
  await client.end();
}
