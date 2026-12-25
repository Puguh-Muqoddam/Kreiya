import { execFileSync } from "node:child_process";
import { PGlite } from "@electric-sql/pglite";
import { PrismaClient } from "@prisma/client";
import { PrismaPGlite } from "pglite-prisma-adapter";

/**
 * Postgres in-memory dari prisma/schema.prisma. Disuntikkan lewat globalThis yang
 * memang dibaca src/lib/db/prisma.ts, jadi tidak ada database sungguhan yang tersentuh.
 */
export async function setupTestDb(): Promise<PrismaClient> {
  const ddl = execFileSync(
    "npx",
    ["--no-install", "prisma", "migrate", "diff", "--from-empty", "--to-schema-datamodel", "prisma/schema.prisma", "--script"],
    { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }
  );
  const pg = new PGlite();
  await pg.exec(ddl);
  const prisma = new PrismaClient({
    // Paket adapter membawa salinan tipe driver-adapter-utils versi lain; runtime-nya kompatibel
    adapter: new PrismaPGlite(pg) as unknown as NonNullable<
      ConstructorParameters<typeof PrismaClient>[0]
    >["adapter"],
  });
  (globalThis as unknown as { prisma: PrismaClient }).prisma = prisma;
  process.env.DATABASE_URL = "postgresql://test-in-memory";
  delete process.env.RESEND_API_KEY;
  return prisma;
}

let counter = 0;

/** Order Rp700.000 (450rb + lisensi 250rb) lengkap dengan 3 milestone dan 1 slot terpakai. */
export async function createOrder(
  prisma: PrismaClient,
  status: "ACCEPTED" | "FUNDED" | "IN_PROGRESS" | "CANCELLED" = "ACCEPTED"
) {
  const n = ++counter;
  const buyer = await prisma.user.create({
    data: { email: `b${n}@test.local`, username: `buyer${n}`, fullName: `Pembeli ${n}`, role: "BUYER" },
  });
  const creator = await prisma.user.create({
    data: {
      email: `c${n}@test.local`,
      username: `creator${n}`,
      fullName: `Kreator ${n}`,
      role: "ARTIST",
      artistProfile: { create: {} },
    },
    include: { artistProfile: true },
  });
  const service = await prisma.service.create({
    data: {
      artist: { connect: { id: creator.artistProfile!.id } },
      category: { create: { slug: `cat-${n}`, name: "Kategori" } },
      slug: `svc-${n}`,
      title: "Ilustrasi",
      description: "Tes",
      basePrice: 450_000,
      activeSlots: 1,
      commercialMultipliers: {},
    },
  });
  const order = await prisma.order.create({
    data: {
      invoiceNumber: `KRY-TEST-${n}`,
      buyerId: buyer.id,
      artistId: creator.artistProfile!.id,
      serviceId: service.id,
      status,
      structuredBrief: {},
      subtotalAmount: 450_000,
      licenseFeeAmount: 250_000,
      buyerServiceFee: 21_000,
      creatorPlatformFee: 35_000,
      paymentGatewayFee: 5_047,
      license: { create: { licenseType: "COMMERCIAL_STD" } },
      milestones: {
        create: [30, 30, 40].map((releasePercentage, i) => ({
          sequenceOrder: i + 1,
          title: `Milestone ${i + 1}`,
          releasePercentage,
        })),
      },
    },
    include: { milestones: { orderBy: { sequenceOrder: "asc" } } },
  });
  return { buyer, creator, service, order };
}

export function mockFetch(
  t: { mock: { method: (o: typeof globalThis, m: "fetch", f: typeof fetch) => unknown } },
  handler: (url: string, init?: RequestInit) => Response | Promise<Response>
) {
  t.mock.method(globalThis, "fetch", (async (url: string | URL | Request, init?: RequestInit) =>
    handler(String(url), init)) as typeof fetch);
}
