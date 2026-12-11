import { defineConfig } from "prisma/config";

// Prisma tidak memuat file env otomatis. .env.local memiliki prioritas atas .env.
try {
  process.loadEnvFile(".env.local");
} catch {
  // .env.local tidak ada; lanjutkan ke .env.
}
try {
  process.loadEnvFile(".env");
} catch {
  // File .env opsional; gunakan environment variable dari sistem.
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: { url: process.env.DATABASE_URL ?? "" },
});
