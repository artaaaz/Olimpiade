import { defineConfig } from "prisma/config";

// Prisma tidak memuat .env otomatis; muat .env.local bila ada (Node ≥ 20.12).
try {
  process.loadEnvFile(".env.local");
} catch {
  // .env.local tidak ada: pakai environment variable dari sistem.
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: { url: process.env.DATABASE_URL ?? "" },
});
