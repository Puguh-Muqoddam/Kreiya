import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, type Prisma } from "@prisma/client";

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]", ""]);

/**
 * Menyamakan perilaku TLS driver `pg` dengan Prisma 6: koneksi ke server jauh selalu
 * terenkripsi, dan `sslmode=require` berarti terenkripsi tanpa verifikasi CA (sertifikat
 * Supabase memakai CA sendiri). Untuk verifikasi penuh, pakai `sslmode=verify-full`
 * beserta `sslrootcert`.
 */
export function normalizeConnectionString(raw: string): string {
  if (!raw || !URL.canParse(raw)) return raw;
  const url = new URL(raw);
  const mode = url.searchParams.get("sslmode");
  const isRemote = !LOCAL_HOSTS.has(url.hostname);

  if (
    !url.searchParams.has("sslrootcert") &&
    (mode ? mode === "require" || mode === "prefer" : isRemote)
  ) {
    url.searchParams.set("sslmode", "no-verify");
  }
  return url.toString();
}

export function createPrismaClient(
  options: Pick<Prisma.PrismaClientOptions, "log"> = {}
): PrismaClient {
  return new PrismaClient({
    ...options,
    adapter: new PrismaPg({
      connectionString: normalizeConnectionString(
        process.env.DATABASE_URL?.trim() ?? ""
      ),
      // Default `pg` menunggu tanpa batas; Prisma 6 menyerah setelah 5 detik
      connectionTimeoutMillis: 5_000,
    }),
  });
}
