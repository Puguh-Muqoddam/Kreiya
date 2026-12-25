import { existsSync } from "node:fs";
import { loadEnvFile } from "node:process";
import { defineConfig } from "prisma/config";

// Prisma 7 tidak lagi memuat file env sendiri. Nilai yang sudah ada di shell tetap menang.
for (const file of [".env.local", ".env"]) {
  if (existsSync(file)) loadEnvFile(file);
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations", seed: "tsx prisma/seed.ts" },
  // Migrasi memakai koneksi langsung; aplikasi memakai DATABASE_URL (pooler).
  // Boleh kosong agar `prisma generate` tetap jalan tanpa kredensial.
  datasource: { url: process.env.DIRECT_URL || process.env.DATABASE_URL || "" },
});
