// Safe preview/cleanup utility for a local development/demo PostgreSQL database only.
// Dry-run is read-only. Execution requires a non-Neon target label, explicit confirmation,
// and a successful full database dump before deleting clearly named demo participant accounts.
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { execFileSync } from "node:child_process";
import pg from "pg";

for (const envFile of [".env.local", ".env"]) { try { process.loadEnvFile(envFile); } catch {} }
const execute = process.argv.includes("--execute");
const confirm = process.argv.includes("--confirm-demo-cleanup");
const backupArg = process.argv.find((arg) => arg.startsWith("--backup="))?.slice("--backup=".length);
const databaseUrl = process.env.DATABASE_URL;
const target = process.env.DATABASE_TARGET;

if (!databaseUrl) throw new Error("DATABASE_URL belum diatur.");
if (process.env.NODE_ENV === "production" || target === "production") throw new Error("Cleanup ditolak: target production tidak didukung.");
if (target !== "development" && target !== "demo") throw new Error("Atur DATABASE_TARGET=development atau demo setelah memastikan target database.");
const hostname = new URL(databaseUrl).hostname.toLowerCase();
if (!["localhost", "127.0.0.1", "::1", "db", "postgres", "host.docker.internal"].includes(hostname)) throw new Error("Cleanup ditolak untuk database remote. Gunakan database lokal development/demo yang terisolasi.");
if (execute && (!confirm || !backupArg)) throw new Error("Eksekusi perlu --confirm-demo-cleanup dan --backup=<file dump>.");

const client = new pg.Client({ connectionString: databaseUrl, application_name: "aksara-demo-cleanup-preview" });
await client.connect();
try {
  await client.query("BEGIN READ ONLY");
  const { rows: candidates } = await client.query(`
    SELECT id, name, email, role FROM users
    WHERE role = 'PARTICIPANT'
      AND lower(name) <> 'raka pratama'
      AND (
        lower(name) ~ '^(demo|test|testing|dummy|sample)([[:space:]_.-]|$)'
        OR lower(split_part(email, '@', 1)) ~ '(^|[._+-])(demo|test|testing|dummy|sample)([._+-]|$)'
        OR lower(split_part(email, '@', 2)) IN ('example.com', 'example.org', 'example.net')
      )
    ORDER BY name, email
  `);
  const { rows: retained } = await client.query(`
    SELECT id, name, email, role FROM users
    WHERE role <> 'PARTICIPANT' OR lower(name) = 'raka pratama'
    ORDER BY role, name, email
  `);
  const userIds = candidates.map((row) => row.id);
  const counts = [{ category: "Akun peserta demo yang jelas", count: candidates.length }];
  const directRefs = [
    ["Profil peserta", "participant_profiles", "user_id"], ["Session login", "user_sessions", "user_id"],
    ["Token autentikasi", "auth_tokens", "user_id"], ["Pendaftaran", "registrations", "user_id"],
    ["Transaksi loyalty", "loyalty_transactions", "user_id"], ["Notifikasi", "notifications", "user_id"],
    ["Sertifikat", "certificates", "user_id"], ["Hasil ranking", "ranking_results", "user_id"],
    ["Benefit VIP", "vip_early_benefits", "user_id"],
  ];
  for (const [label, table, column] of directRefs) {
    const exists = await client.query("SELECT to_regclass($1) AS name", [`public.${table}`]);
    if (!exists.rows[0].name || !userIds.length) { counts.push({ category: label, count: 0 }); continue; }
    const result = await client.query(`SELECT count(*)::int AS n FROM public."${table}" WHERE "${column}" = ANY($1::uuid[])`, [userIds]);
    counts.push({ category: label, count: result.rows[0].n });
  }
  const registrationIds = userIds.length ? (await client.query("SELECT id FROM registrations WHERE user_id = ANY($1::uuid[])", [userIds])).rows.map((row) => row.id) : [];
  for (const [label, table, column] of [["Mapel pendaftaran", "registration_subjects", "registration_id"], ["Bukti pendaftaran", "registration_requirement_submissions", "registration_id"], ["Tagihan/pembayaran", "payments", "registration_id"], ["Klaim kisi-kisi", "kisi_claims", "registration_id"]]) {
    const exists = await client.query("SELECT to_regclass($1) AS name", [`public.${table}`]);
    if (!exists.rows[0].name || !registrationIds.length) { counts.push({ category: label, count: 0 }); continue; }
    const result = await client.query(`SELECT count(*)::int AS n FROM public."${table}" WHERE "${column}" = ANY($1::uuid[])`, [registrationIds]);
    counts.push({ category: label, count: result.rows[0].n });
  }
  await client.query("ROLLBACK");

  console.log("DATA CLEANUP PREVIEW (read-only)");
  console.log(`Target: ${target} · database host: ${hostname}`);
  console.log("Candidate accounts:");
  for (const row of candidates) console.log(`- ${row.name} <${row.email}>`);
  console.log("Protected accounts (all staff plus Raka Pratama):");
  for (const row of retained) console.log(`- ${row.name} <${row.email}> [${row.role}]`);
  console.log("Candidate-linked record counts:");
  for (const item of counts) console.log(`- ${item.category}: ${item.count}`);
  if (!execute) { console.log("No data changed. Rerun only against a verified dev/demo database after review."); process.exitCode = 0; }
  else {
    const backupPath = resolve(backupArg);
    mkdirSync(dirname(backupPath), { recursive: true });
    execFileSync("pg_dump", ["--format=custom", `--file=${backupPath}`, `--dbname=${databaseUrl}`], { stdio: "inherit" });
    if (!userIds.length) { console.log(`Backup created: ${backupPath}. No candidate accounts found.`); process.exitCode = 0; }
    else {
      const deleteClient = new pg.Client({ connectionString: databaseUrl, application_name: "aksara-demo-cleanup" });
      await deleteClient.connect();
      try {
        await deleteClient.query("BEGIN");
        await deleteClient.query(`CREATE TEMP TABLE _demo_users ON COMMIT DROP AS SELECT id FROM users WHERE id = ANY($1::uuid[]) AND role = 'PARTICIPANT' AND lower(name) <> 'raka pratama'`, [userIds]);
        await deleteClient.query(`CREATE TEMP TABLE _demo_registrations ON COMMIT DROP AS SELECT id FROM registrations WHERE user_id IN (SELECT id FROM _demo_users)`);
        await deleteClient.query(`CREATE TEMP TABLE _demo_subjects ON COMMIT DROP AS SELECT id FROM registration_subjects WHERE registration_id IN (SELECT id FROM _demo_registrations)`);
        await deleteClient.query(`CREATE TEMP TABLE _demo_exam_sessions ON COMMIT DROP AS SELECT id FROM exam_sessions WHERE user_id IN (SELECT id FROM _demo_users) OR registration_subject_id IN (SELECT id FROM _demo_subjects)`);
        await deleteClient.query(`CREATE TEMP TABLE _demo_exam_results ON COMMIT DROP AS SELECT id FROM exam_results WHERE exam_session_id IN (SELECT id FROM _demo_exam_sessions)`);
        await deleteClient.query(`CREATE TEMP TABLE _demo_rankings ON COMMIT DROP AS SELECT id FROM ranking_results WHERE user_id IN (SELECT id FROM _demo_users) OR exam_session_id IN (SELECT id FROM _demo_exam_sessions) OR exam_result_id IN (SELECT id FROM _demo_exam_results)`);
        const blockers = await deleteClient.query(`
          SELECT
            (SELECT count(*) FROM calendar_agendas WHERE created_by IN (SELECT id FROM _demo_users) OR updated_by IN (SELECT id FROM _demo_users)) AS calendar,
            (SELECT count(*) FROM ranking_runs WHERE computed_by IN (SELECT id FROM _demo_users) OR published_by IN (SELECT id FROM _demo_users)) AS ranking_runs,
            (SELECT count(*) FROM loyalty_transactions parent JOIN loyalty_transactions child ON child.reverses_transaction_id = parent.id WHERE parent.user_id IN (SELECT id FROM _demo_users) AND child.user_id NOT IN (SELECT id FROM _demo_users)) AS external_reversals,
            (SELECT count(*) FROM competitions WHERE created_by IN (SELECT id FROM _demo_users) OR updated_by IN (SELECT id FROM _demo_users)) AS competitions,
            (SELECT count(*) FROM questions WHERE created_by IN (SELECT id FROM _demo_users) OR updated_by IN (SELECT id FROM _demo_users)) AS questions
        `);
        if (Object.values(blockers.rows[0]).some((value) => Number(value) > 0)) {
          throw new Error("Ada relasi kepemilikan/riwayat yang tidak aman untuk dihapus otomatis; transaksi dibatalkan.");
        }
        await deleteClient.query(`UPDATE audit_logs SET actor_user_id = NULL WHERE actor_user_id IN (SELECT id FROM _demo_users)`);
        await deleteClient.query(`UPDATE settings SET updated_by = NULL WHERE updated_by IN (SELECT id FROM _demo_users)`);
        await deleteClient.query(`UPDATE merchandise_products SET created_by = NULL WHERE created_by IN (SELECT id FROM _demo_users)`);
        await deleteClient.query(`UPDATE merchandise_products SET updated_by = NULL WHERE updated_by IN (SELECT id FROM _demo_users)`);
        await deleteClient.query(`UPDATE registrations SET reviewed_by = NULL WHERE reviewed_by IN (SELECT id FROM _demo_users)`);
        await deleteClient.query(`UPDATE registration_requirement_submissions SET reviewed_by = NULL WHERE reviewed_by IN (SELECT id FROM _demo_users)`);
        await deleteClient.query(`UPDATE payments SET verified_by = NULL WHERE verified_by IN (SELECT id FROM _demo_users)`);
        await deleteClient.query(`DELETE FROM certificates WHERE user_id IN (SELECT id FROM _demo_users) OR ranking_result_id IN (SELECT id FROM _demo_rankings)`);
        await deleteClient.query(`DELETE FROM ranking_results WHERE id IN (SELECT id FROM _demo_rankings)`);
        await deleteClient.query(`DELETE FROM exam_answers WHERE exam_session_id IN (SELECT id FROM _demo_exam_sessions)`);
        await deleteClient.query(`DELETE FROM exam_events WHERE exam_session_id IN (SELECT id FROM _demo_exam_sessions)`);
        await deleteClient.query(`DELETE FROM exam_results WHERE id IN (SELECT id FROM _demo_exam_results)`);
        await deleteClient.query(`DELETE FROM exam_sessions WHERE id IN (SELECT id FROM _demo_exam_sessions)`);
        await deleteClient.query(`DELETE FROM registration_subjects WHERE id IN (SELECT id FROM _demo_subjects)`);
        await deleteClient.query(`DELETE FROM registration_evidence_history WHERE submission_id IN (SELECT id FROM registration_requirement_submissions WHERE registration_id IN (SELECT id FROM _demo_registrations))`);
        await deleteClient.query(`DELETE FROM registration_requirement_submissions WHERE registration_id IN (SELECT id FROM _demo_registrations)`);
        await deleteClient.query(`DELETE FROM vip_early_benefits WHERE user_id IN (SELECT id FROM _demo_users) OR registration_id IN (SELECT id FROM _demo_registrations)`);
        await deleteClient.query(`DELETE FROM payment_webhooks WHERE payment_id IN (SELECT id FROM payments WHERE registration_id IN (SELECT id FROM _demo_registrations))`);
        await deleteClient.query(`DELETE FROM payment_status_history WHERE payment_id IN (SELECT id FROM payments WHERE registration_id IN (SELECT id FROM _demo_registrations))`);
        await deleteClient.query(`DELETE FROM payments WHERE registration_id IN (SELECT id FROM _demo_registrations)`);
        await deleteClient.query(`DELETE FROM kisi_claims WHERE registration_id IN (SELECT id FROM _demo_registrations)`);
        await deleteClient.query(`DELETE FROM registrations WHERE id IN (SELECT id FROM _demo_registrations)`);
        await deleteClient.query(`DELETE FROM loyalty_transactions WHERE user_id IN (SELECT id FROM _demo_users)`);
        await deleteClient.query(`DELETE FROM participant_profiles WHERE user_id IN (SELECT id FROM _demo_users)`);
        await deleteClient.query(`DELETE FROM users WHERE id IN (SELECT id FROM _demo_users)`);
        await deleteClient.query("COMMIT");
        console.log(`Cleanup completed. Full backup: ${backupPath}`);
      } catch (error) { await deleteClient.query("ROLLBACK"); throw error; }
      finally { await deleteClient.end(); }
    }
  }
} finally { await client.end(); }
