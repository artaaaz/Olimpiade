import "server-only";
import { z } from "zod";

// Validasi environment variable saat server start; gagal cepat jika ada yang kurang.
const schema = z.object({
  DATABASE_URL: z.string().url(),
  REDIS_URL: z.string().url(),
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
});

export const env = schema.parse(process.env);
