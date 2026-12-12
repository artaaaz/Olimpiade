// Menambahkan katalog mapel + satu event DEMO Desember 2026.
// Hanya boleh dijalankan terhadap PostgreSQL localhost; event/mapel asli tidak disentuh.
import { randomBytes } from "node:crypto";
import pg from "pg";

for (const envFile of [".env.local", ".env"]) {
  try { process.loadEnvFile(envFile); } catch { /* gunakan environment yang tersedia */ }
}
if (!process.env.DATABASE_URL) {
  console.error("Isi DATABASE_URL di .env.local, .env, atau environment sistem.");
  process.exit(1);
}
const databaseUrl = new URL(process.env.DATABASE_URL);
if (!["localhost", "127.0.0.1", "::1", "[::1]"].includes(databaseUrl.hostname)) {
  console.error("Seeder demo hanya menerima DATABASE_URL localhost. Tidak ada perubahan pada database remote.");
  process.exit(1);
}

function uuidv7() {
  const bytes = randomBytes(16);
  const timestamp = BigInt(Date.now());
  for (let i = 0; i < 6; i++) bytes[i] = Number((timestamp >> BigInt(8 * (5 - i))) & 0xffn);
  bytes[6] = (bytes[6] & 0x0f) | 0x70;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = bytes.toString("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

const levels = [
  { code: "SD", name: "SD/MI", sort: 1, subjects: ["Matematika", "Bahasa Indonesia", "Pendidikan Pancasila", "IPAS", "Bahasa Inggris", "Pendidikan Agama", "PJOK", "Seni Budaya", "Bahasa Daerah", "Literasi dan Numerasi"] },
  { code: "SMP", name: "SMP/MTs", sort: 2, subjects: ["Matematika", "Bahasa Indonesia", "IPA", "IPS", "Bahasa Inggris", "Informatika", "Pendidikan Pancasila", "Pendidikan Agama", "PJOK", "Prakarya"] },
  { code: "SMA", name: "SMA/MA/SMK", sort: 3, subjects: ["Matematika", "Bahasa Indonesia", "Bahasa Inggris", "Fisika", "Kimia", "Biologi", "Ekonomi", "Geografi", "Sejarah", "Sosiologi"] },
  { code: "UNIVERSITAS", name: "Universitas", sort: 4, subjects: ["Matematika", "Informatika", "Ilmu Hukum", "Manajemen", "Akuntansi", "Psikologi", "Kedokteran", "Teknik Sipil", "Ilmu Komunikasi", "Pendidikan"] },
];

const event = {
  slug: "aksara-champion-demo-desember-2026",
  name: "Aksara Champion Demo Desember 2026",
  description: "Event demonstrasi untuk menguji pendaftaran peserta, pemilihan mata pelajaran, paket Gratis dan VIP, pembayaran, serta verifikasi admin.",
  registrationOpenAt: "2026-12-12T00:00:00+07:00",
  registrationCloseAt: "2026-12-13T23:59:59+07:00",
  eventStartAt: "2026-12-14T00:00:00+07:00",
  eventEndAt: "2026-12-27T23:59:59+07:00",
  resultAnnounceAt: "2026-12-28T10:00:00+07:00",
  vipPrice: 30000,
  vipIncludedSubjects: 5,
  vipExtraSubjectPrice: 10000,
  maxSubjectsFree: 10,
  maxSubjectsVip: 10,
};
const requirements = [
  ["Follow Instagram", "Ikuti akun Instagram resmi penyelenggara, lalu unggah bukti follow.", 1],
  ["Upload Twibbon", "Gunakan Twibbon event dan unggah tangkapan layar.", 1],
  ["Komen dan ajak minimal tag 5 teman di komentar", "Komentari postingan resmi dan tag minimal lima teman.", 1],
  ["Share poster ke Instagram Story", "Bagikan poster ke Instagram Story dan unggah buktinya.", 1],
  ["Share poster ke 3 grup", "Bagikan poster ke tiga grup dan unggah satu bukti untuk setiap grup.", 3],
];

const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
const summary = { created: 0, existing: 0, levelsCreated: 0 };
const demoMapSubjects = [];
try {
  await client.query("BEGIN");
  for (const level of levels) {
    let result = await client.query("SELECT id FROM education_levels WHERE code = $1", [level.code]);
    let levelId = result.rows[0]?.id;
    if (!levelId) {
      result = await client.query(
        `INSERT INTO education_levels (id, code, name, sort_order, is_active, created_at, updated_at)
         VALUES ($1, $2, $3, $4, true, now(), now()) ON CONFLICT (code) DO NOTHING RETURNING id`,
        [uuidv7(), level.code, level.name, level.sort],
      );
      levelId = result.rows[0]?.id;
      if (!levelId) levelId = (await client.query("SELECT id FROM education_levels WHERE code = $1", [level.code])).rows[0]?.id;
      if (!levelId) throw new Error(`Gagal menyiapkan jenjang ${level.code}.`);
      summary.levelsCreated += result.rowCount ?? 0;
    }

    for (const [index, name] of level.subjects.entries()) {
      const code = `DM${level.code === "UNIVERSITAS" ? "PT" : level.code}${String(index + 1).padStart(2, "0")}`;
      const existing = await client.query(
        "SELECT id, name, description FROM subjects WHERE education_level_id = $1 AND code = $2",
        [levelId, code],
      );
      if (existing.rows.length) {
        const row = existing.rows[0];
        if (row.name !== name || !String(row.description ?? "").startsWith("DEMO:")) {
          throw new Error(`Kode DEMO ${code} sudah digunakan oleh data yang berbeda; tidak ada data yang diubah.`);
        }
        summary.existing++;
        continue;
      }
      await client.query(
        `INSERT INTO subjects (id, education_level_id, code, name, description, sort_order, is_active, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, true, now(), now()) ON CONFLICT (education_level_id, code) DO NOTHING`,
        [uuidv7(), levelId, code, name, "DEMO: data contoh untuk pengujian pendaftaran dan event.", 900 + index + 1],
      );
      const verify = await client.query(
        "SELECT id, name, description FROM subjects WHERE education_level_id = $1 AND code = $2",
        [levelId, code],
      );
      if (!verify.rows.length || verify.rows[0].name !== name || !String(verify.rows[0].description ?? "").startsWith("DEMO:")) {
        throw new Error(`Gagal memastikan mata pelajaran DEMO ${code}.`);
      }
      demoMapSubjects.push({ id: verify.rows[0].id, levelCode: level.code, code, index });
      summary.created++;
    }
    // Simpan ID mapel yang sudah ada juga, bukan hanya yang baru dibuat.
    for (const [index] of level.subjects.entries()) {
      const code = `DM${level.code === "UNIVERSITAS" ? "PT" : level.code}${String(index + 1).padStart(2, "0")}`;
      if (!demoMapSubjects.some((item) => item.levelCode === level.code && item.code === code)) {
        const row = await client.query("SELECT id FROM subjects WHERE education_level_id = $1 AND code = $2", [levelId, code]);
        demoMapSubjects.push({ id: row.rows[0].id, levelCode: level.code, code, index });
      }
    }
  }
  const verifiedCounts = [];
  for (const level of levels) {
    const result = await client.query(
      `SELECT COUNT(*)::int AS total, COUNT(DISTINCT s.code)::int AS unique_codes
       FROM subjects s JOIN education_levels e ON e.id = s.education_level_id
       WHERE e.code = $1 AND s.code LIKE $2 AND s.description LIKE $3`,
      [level.code, `DM${level.code === "UNIVERSITAS" ? "PT" : level.code}%`, "DEMO:%"],
    );
    const { total, unique_codes: uniqueCodes } = result.rows[0];
    if (total !== 10 || uniqueCodes !== 10) throw new Error(`Jenjang ${level.code} memiliki ${total} mapel DEMO unik; seharusnya tepat 10.`);
    verifiedCounts.push(`${level.code}=${total}`);
  }

  const existingEvent = await client.query("SELECT * FROM competitions WHERE slug = $1 FOR UPDATE", [event.slug]);
  let competitionId;
  let existingRegistrations = 0;
  if (existingEvent.rows.length) {
    const row = existingEvent.rows[0];
    if (row.name !== event.name || !String(row.description ?? "").startsWith("Event demonstrasi untuk menguji")) {
      throw new Error("Slug event demo sudah dipakai oleh event lain; tidak ada event yang diubah.");
    }
    competitionId = row.id;
    const registrations = await client.query("SELECT COUNT(*)::int AS count FROM registrations WHERE competition_id = $1", [competitionId]);
    existingRegistrations = registrations.rows[0].count;
    if (!["DRAFT", "PUBLISHED"].includes(row.status)) throw new Error(`Event demo berstatus ${row.status}; status tersebut tidak diubah otomatis.`);
    if (existingRegistrations > 0 && (
      row.status !== "PUBLISHED" ||
      new Date(row.registration_open_at).getTime() !== new Date(event.registrationOpenAt).getTime() ||
      new Date(row.registration_close_at).getTime() !== new Date(event.registrationCloseAt).getTime() ||
      new Date(row.event_start_at).getTime() !== new Date(event.eventStartAt).getTime() ||
      new Date(row.event_end_at).getTime() !== new Date(event.eventEndAt).getTime() ||
      Number(row.vip_price) !== event.vipPrice ||
      row.vip_included_subjects !== event.vipIncludedSubjects ||
      Number(row.vip_extra_subject_price) !== event.vipExtraSubjectPrice ||
      Number(row.max_subjects_free) !== event.maxSubjectsFree ||
      Number(row.max_subjects_vip) !== event.maxSubjectsVip ||
      !row.free_registration_enabled || !row.vip_registration_enabled
    )) {
      throw new Error("Event demo sudah memiliki pendaftaran dan konfigurasinya berbeda; data tidak diubah.");
    }
    if (existingRegistrations === 0) {
      await client.query(
        `UPDATE competitions SET name=$2, description=$3, status='DRAFT', registration_open_at=$4,
         registration_close_at=$5, event_start_at=$6, event_end_at=$7, result_announce_at=$8,
         vip_price=$9, vip_included_subjects=$10, vip_extra_subject_price=$11, max_subjects_free=$12,
         max_subjects_vip=$13, free_registration_mode='REVIEW', free_registration_enabled=true,
         vip_registration_enabled=true, payment_expiry_minutes=60, updated_at=now() WHERE id=$1`,
        [competitionId, event.name, event.description, event.registrationOpenAt, event.registrationCloseAt, event.eventStartAt, event.eventEndAt, event.resultAnnounceAt, event.vipPrice, event.vipIncludedSubjects, event.vipExtraSubjectPrice, event.maxSubjectsFree, event.maxSubjectsVip],
      );
    }
  } else {
    const inserted = await client.query(
      `INSERT INTO competitions (id, slug, name, description, status, registration_open_at, registration_close_at,
       event_start_at, event_end_at, result_announce_at, vip_price, vip_included_subjects, vip_extra_subject_price,
       max_subjects_free, max_subjects_vip, free_registration_mode, free_registration_enabled,
       vip_registration_enabled, payment_expiry_minutes, created_at, updated_at)
       VALUES ($1,$2,$3,$4,'DRAFT',$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,'REVIEW',true,true,60,now(),now())
       ON CONFLICT (slug) DO NOTHING RETURNING id`,
      [uuidv7(), event.slug, event.name, event.description, event.registrationOpenAt, event.registrationCloseAt, event.eventStartAt, event.eventEndAt, event.resultAnnounceAt, event.vipPrice, event.vipIncludedSubjects, event.vipExtraSubjectPrice, event.maxSubjectsFree, event.maxSubjectsVip],
    );
    competitionId = inserted.rows[0]?.id;
    if (!competitionId) throw new Error("Slug event demo baru saja digunakan oleh proses lain; jalankan ulang seeder untuk memeriksa.");
  }

  const storedRequirements = await client.query(
    "SELECT title, min_files, sort_order, is_active, is_required FROM free_requirements WHERE competition_id=$1 ORDER BY sort_order",
    [competitionId],
  );
  if (!storedRequirements.rows.length) {
    if (existingRegistrations > 0) throw new Error("Persyaratan Gratis event demo hilang setelah ada pendaftar; tidak ada perubahan yang dilakukan.");
    for (const [index, [title, description, minFiles]] of requirements.entries()) {
      await client.query(
        `INSERT INTO free_requirements (id, competition_id, title, description, input_type, min_files, is_required, sort_order, is_active, created_at, updated_at)
         VALUES ($1,$2,$3,$4,'FILE_UPLOAD',$5,true,$6,true,now(),now())`,
        [uuidv7(), competitionId, title, description, minFiles, index + 1],
      );
    }
  } else if (storedRequirements.rows.length !== requirements.length || storedRequirements.rows.some((row, index) =>
    row.title !== requirements[index][0] || row.min_files !== requirements[index][2] || row.sort_order !== index + 1 || !row.is_active || !row.is_required
  )) {
    throw new Error("Persyaratan Gratis event demo tidak cocok dengan aturan aplikasi; tidak ada persyaratan yang diubah.");
  }

  for (const item of demoMapSubjects) {
    const existing = await client.query("SELECT id, status FROM competition_subjects WHERE competition_id=$1 AND subject_id=$2", [competitionId, item.id]);
    if (existing.rows.length) {
      if (existing.rows[0].status !== "SCHEDULED") throw new Error(`Mapel DEMO ${item.code} pada event tidak berstatus SCHEDULED; jadwal tidak diubah.`);
      continue;
    }
    if (existingRegistrations > 0) throw new Error(`Mapel DEMO ${item.code} belum terhubung pada event yang sudah memiliki pendaftar; relasi tidak diubah.`);
    const start = new Date(Date.UTC(2026, 11, 14 + item.index, 1, 0, 0)); // 08.00 WIB, 14–23 Desember.
    const startClose = new Date(start.getTime() + 15 * 60_000);
    const end = new Date(startClose.getTime() + 120 * 60_000);
    await client.query(
      `INSERT INTO competition_subjects (id, competition_id, subject_id, window_start_at, start_close_at, window_end_at,
       duration_minutes, question_count, package_status, status, created_at, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,120,30,'DRAFT','SCHEDULED',now(),now()) ON CONFLICT (competition_id, subject_id) DO NOTHING`,
      [uuidv7(), competitionId, item.id, start, startClose, end],
    );
  }

  const linkedCount = await client.query("SELECT COUNT(*)::int AS count FROM competition_subjects WHERE competition_id=$1 AND status='SCHEDULED'", [competitionId]);
  if (linkedCount.rows[0].count !== 40) throw new Error(`Event demo memiliki ${linkedCount.rows[0].count} mapel terjadwal; seharusnya 40.`);
  const finalEvent = await client.query("SELECT status FROM competitions WHERE id=$1", [competitionId]);
  if (finalEvent.rows[0].status === "DRAFT") await client.query("UPDATE competitions SET status='PUBLISHED', updated_at=now() WHERE id=$1", [competitionId]);
  else if (finalEvent.rows[0].status !== "PUBLISHED") throw new Error("Status event demo bukan DRAFT/PUBLISHED; event tidak diubah.");

  await client.query("COMMIT");
  console.log(`Event ${event.name} terbit untuk 14–27 Desember 2026, pendaftaran 12–13 Desember. Mapel (${verifiedCounts.join(", ")}), 40 jadwal event. ${summary.created} mapel dibuat, ${summary.existing} sudah ada. Tidak ada pendaftaran atau pembayaran yang dibuat.`);
} catch (error) {
  await client.query("ROLLBACK");
  throw error;
} finally {
  await client.end();
}
