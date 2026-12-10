# Registration and evidence API

Routes use the existing `ac_session` httpOnly cookie. `PARTICIPANT` can create and read their own registrations. Only `ADMIN` and `SUPER_ADMIN` can review evidence or inspect all early VIP recipients. Error responses follow `{ "error": { "code", "message", "fields?" } }`.

| Method and path | Access | Purpose |
|---|---|---|
| `GET /api/auth/me` | Signed-in user | Returns the current user id and role from the database-backed session. Existing login/logout remain server actions. |
| `GET /api/user/profile` | Participant | Reads the authenticated participant's profile. |
| `PUT /api/user/profile` | Participant | Saves a profile after backend validation and consent checks. |
| `GET /api/user/loyalty-points?take=50` | Participant | Returns ledger-derived balance and recent transactions; `take` is limited to 1–100. |
| `POST /api/evidence-uploads` | Participant | Multipart fields `competitionId`, `freeRequirementId`, `file`; uploads a JPEG, PNG, or WebP image (maximum 4 MiB) to a private Vercel Blob store and returns `fileKey`. |
| `POST /api/registrations` | Participant | Creates a registration using the existing registration service. Body: `{ "competitionId": "uuid", "registrationType": "FREE" | "VIP", "competitionSubjectIds": ["uuid"], "agreeTerms": true, "requirements": [{ "freeRequirementId": "uuid", "fileKeys": ["registration-evidence/..."] }] }`. FREE requires every configured evidence item and each file key is checked against private storage and participant ownership. VIP enters `AWAITING_PAYMENT`. |
| `GET /api/registrations` | Signed-in user | Participants receive their own registrations; admin roles receive the filtered registration list. BigInt values are serialized as strings. |
| `GET /api/registrations/{id}` | Owner or admin | Registration detail, evidence status, safe file-view URLs, payment status, and VIP early-benefit status. |
| `PUT /api/registrations/{id}/evidences` | Owner | Resubmits rejected FREE evidence. Body is an array of requirement objects with newly uploaded `fileKeys`. |
| `GET /api/evidences/{submissionId}/file?index=0` | Owner or admin | Streams one image from private storage after checking the submission owner. |
| `GET /api/admin/evidences?status=SUBMITTED&page=1&pageSize=25` | Admin | Lists evidence submissions and participant context. |
| `POST /api/admin/evidences/{submissionId}/review` | Admin | Reviews one evidence item. Body: `{ "decision": "APPROVE" }` or `{ "decision": "REJECT", "note": "..." }`. Registration activates only after all required evidence is complete and approved. |
| `POST /api/admin/registrations/{id}/review` | Admin | Explicit bulk review of all complete FREE evidence. |
| `GET /api/vip/eligibility` | Participant | Returns active VIP count, remaining early quota, and the participant's VIP benefit records. |
| `GET /api/admin/vip/early-registrants` | Admin | Lists the first 300 eligible VIP registrations and current quota counts. |

Successful VIP activation awards two loyalty points idempotently and allocates an ordinal under a PostgreSQL transaction advisory lock. The early-benefit allocation and loyalty ledger writes share the activation transaction. Failed or duplicate activation cannot award twice.

## Required Vercel setup

Connect a **private** Vercel Blob store to the Vercel project so `BLOB_READ_WRITE_TOKEN` is available to production functions. Local evidence upload also requires that token. Uploaded evidence is not served from public Blob URLs; the authenticated file route streams it with `private, no-store` caching.

The project already has a broader schema and migration history. `20261210070000_registration_core` is retained as an intentionally empty migration because the full schema migration already creates registrations, submissions, loyalty, and audit tables. `20261211100000_vip_early_benefits` adds only the distinct early-benefit allocation table. Do not run `prisma migrate reset`.
