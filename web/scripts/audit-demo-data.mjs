// Read-only demo-account inventory. Unlike the cleanup command, this may inspect a
// remote database, but requires an explicit acknowledgement and enforces READ ONLY.
import pg from "pg";

for (const envFile of [".env.local", ".env"]) { try { process.loadEnvFile(envFile); } catch {} }
if (!process.argv.includes("--confirm-read-only-audit")) throw new Error("Tambahkan --confirm-read-only-audit untuk menjalankan query inventaris read-only.");
const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error("DATABASE_URL belum diatur.");
const host = new URL(databaseUrl).hostname.toLowerCase();

const client = new pg.Client({ connectionString: databaseUrl, application_name: "aksara-demo-data-readonly-audit" });
await client.connect();
try {
  await client.query("BEGIN READ ONLY");
  const state = await client.query("SELECT current_database() AS database_name, current_setting('transaction_read_only') AS read_only");
  if (state.rows[0].read_only !== "on") throw new Error("Database tidak menjamin transaksi read-only; audit dihentikan.");

  const candidatesResult = await client.query(`
    SELECT id, name, email, role FROM users
    WHERE role = 'PARTICIPANT'
      AND lower(trim(name)) <> 'raka pratama'
      AND (
        lower(name) ~ '(^|[^[:alnum:]])(demo|test|testing|dummy|sample)([^[:alnum:]]|$)'
        OR lower(split_part(email, '@', 1)) ~ '(^|[._+-])(demo|test|testing|dummy|sample)([._+-]|$)'
        OR lower(split_part(email, '@', 2)) IN ('example.com', 'example.org', 'example.net')
      ) ORDER BY name, email
  `);
  const participantInventory = await client.query(`
    SELECT u.id, u.name, u.email, u.status, u.created_at,
      count(DISTINCT r.id)::int AS registration_count,
      count(DISTINCT p.id)::int AS payment_count,
      count(DISTINCT s.id)::int AS evidence_count
    FROM users u
    LEFT JOIN registrations r ON r.user_id = u.id
    LEFT JOIN payments p ON p.registration_id = r.id
    LEFT JOIN registration_requirement_submissions s ON s.registration_id = r.id
    WHERE u.role = 'PARTICIPANT'
    GROUP BY u.id ORDER BY u.created_at, u.name
  `);
  const demoNamedRecords = await client.query(`
    SELECT 'competitions' AS table_name, id::text AS id, name AS label FROM competitions
      WHERE lower(name) ~ '(^|[^[:alnum:]])(demo|test|testing|dummy|sample)([^[:alnum:]]|$)'
    UNION ALL
    SELECT 'merchandise_products', id::text, name FROM merchandise_products
      WHERE lower(name) ~ '(^|[^[:alnum:]])(demo|test|testing|dummy|sample)([^[:alnum:]]|$)'
    ORDER BY table_name, label
  `);
  const protectedResult = await client.query(`SELECT id, name, email, role FROM users WHERE role <> 'PARTICIPANT' OR lower(trim(name)) = 'raka pratama' ORDER BY role, name, email`);
  const userIds = candidatesResult.rows.map((row) => row.id);
  const registrations = userIds.length ? (await client.query("SELECT id FROM registrations WHERE user_id = ANY($1::uuid[])", [userIds])).rows : [];
  const registrationIds = registrations.map((row) => row.id);
  const subjects = registrationIds.length ? (await client.query("SELECT id FROM registration_subjects WHERE registration_id = ANY($1::uuid[])", [registrationIds])).rows : [];
  const subjectIds = subjects.map((row) => row.id);
  const submissionIds = registrationIds.length ? (await client.query("SELECT id FROM registration_requirement_submissions WHERE registration_id = ANY($1::uuid[])", [registrationIds])).rows.map((row) => row.id) : [];
  const paymentIds = registrationIds.length ? (await client.query("SELECT id FROM payments WHERE registration_id = ANY($1::uuid[])", [registrationIds])).rows.map((row) => row.id) : [];
  const sessionIds = userIds.length ? (await client.query("SELECT id FROM exam_sessions WHERE user_id = ANY($1::uuid[]) OR registration_id = ANY($2::uuid[]) OR registration_subject_id = ANY($3::uuid[])", [userIds, registrationIds, subjectIds])).rows.map((row) => row.id) : [];
  const resultIds = sessionIds.length ? (await client.query("SELECT id FROM exam_results WHERE exam_session_id = ANY($1::uuid[])", [sessionIds])).rows.map((row) => row.id) : [];
  const rankingIds = userIds.length || sessionIds.length || resultIds.length ? (await client.query("SELECT id FROM ranking_results WHERE user_id = ANY($1::uuid[]) OR exam_session_id = ANY($2::uuid[]) OR exam_result_id = ANY($3::uuid[])", [userIds, sessionIds, resultIds])).rows.map((row) => row.id) : [];

  const counts = [];
  const count = async (label, table, column, values) => {
    if (!values.length) { counts.push({ label, count: 0 }); return; }
    const exists = await client.query("SELECT to_regclass($1) AS table_name", [`public.${table}`]);
    if (!exists.rows[0].table_name) { counts.push({ label, count: "table unavailable" }); return; }
    const result = await client.query(`SELECT count(*)::int AS n FROM public."${table}" WHERE "${column}" = ANY($1)`, [values]);
    counts.push({ label, count: result.rows[0].n });
  };
  counts.push({ label: "Demo/test participant accounts", count: userIds.length });
  await count("Participant profiles", "participant_profiles", "user_id", userIds);
  await count("Login sessions", "user_sessions", "user_id", userIds);
  await count("Auth tokens", "auth_tokens", "user_id", userIds);
  await count("Registrations", "registrations", "user_id", userIds);
  await count("Loyalty transactions", "loyalty_transactions", "user_id", userIds);
  await count("Notifications", "notifications", "user_id", userIds);
  await count("Certificates", "certificates", "user_id", userIds);
  await count("Ranking results", "ranking_results", "user_id", userIds);
  await count("VIP benefits", "vip_early_benefits", "user_id", userIds);
  await count("Exam sessions", "exam_sessions", "user_id", userIds);
  await count("Registration subjects", "registration_subjects", "registration_id", registrationIds);
  await count("Registration evidence submissions", "registration_requirement_submissions", "registration_id", registrationIds);
  await count("Registration evidence history", "registration_evidence_history", "submission_id", submissionIds);
  await count("Payments", "payments", "registration_id", registrationIds);
  await count("Payment status history", "payment_status_history", "payment_id", paymentIds);
  await count("Payment webhooks", "payment_webhooks", "payment_id", paymentIds);
  await count("Exam sessions through registrations", "exam_sessions", "registration_id", registrationIds);
  await count("Exam sessions through subjects", "exam_sessions", "registration_subject_id", subjectIds);
  await count("Exam answers", "exam_answers", "exam_session_id", sessionIds);
  await count("Exam events", "exam_events", "exam_session_id", sessionIds);
  await count("Exam results", "exam_results", "exam_session_id", sessionIds);
  await count("Ranking results through exam sessions", "ranking_results", "exam_session_id", sessionIds);
  await count("Ranking results through exam results", "ranking_results", "exam_result_id", resultIds);
  await count("Certificates through ranking results", "certificates", "ranking_result_id", rankingIds);

  const fks = await client.query(`
    SELECT tc.table_name, kcu.column_name, ccu.table_name AS referenced_table_name, ccu.column_name AS referenced_column_name, rc.delete_rule
    FROM information_schema.table_constraints tc
    JOIN information_schema.key_column_usage kcu ON tc.constraint_name = kcu.constraint_name AND tc.constraint_schema = kcu.constraint_schema
    JOIN information_schema.constraint_column_usage ccu ON ccu.constraint_name = tc.constraint_name AND ccu.constraint_schema = tc.constraint_schema
    JOIN information_schema.referential_constraints rc ON rc.constraint_name = tc.constraint_name AND rc.constraint_schema = tc.constraint_schema
    WHERE tc.constraint_type = 'FOREIGN KEY'
      AND (ccu.table_name = ANY($1::text[]) OR tc.table_name = ANY($1::text[]))
    ORDER BY tc.table_name, kcu.column_name
  `, [["users", "registrations", "registration_subjects", "registration_requirement_submissions", "payments", "exam_sessions", "exam_results", "ranking_results"]]);
  const globalRecordCounts = [];
  for (const table of ["users", "competitions", "competition_subjects", "education_levels", "free_requirements", "questions", "registrations", "registration_subjects", "registration_requirement_submissions", "payments", "payment_status_history", "payment_webhooks", "exam_sessions", "exam_answers", "exam_events", "exam_results", "ranking_runs", "ranking_results", "certificates", "merchandise_products", "announcements", "calendar_agendas"]) {
    const exists = await client.query("SELECT to_regclass($1) AS table_name", [`public.${table}`]);
    if (!exists.rows[0].table_name) { globalRecordCounts.push({ table, count: "table unavailable" }); continue; }
    const result = await client.query(`SELECT count(*)::int AS n FROM public."${table}"`);
    globalRecordCounts.push({ table, count: result.rows[0].n });
  }
  await client.query("ROLLBACK");

  console.log(JSON.stringify({ audit: "read-only", database: state.rows[0].database_name, host, candidateAccounts: candidatesResult.rows.map(({ name, email, role }) => ({ name, email, role })), participantInventory: participantInventory.rows, protectedAccounts: protectedResult.rows.map(({ name, email, role }) => ({ name, email, role })), clearlyDemoNamedOperationalRecords: demoNamedRecords.rows, globalRecordCounts, relatedRecordCounts: counts, relevantForeignKeys: fks.rows }, null, 2));
} finally { await client.end(); }
