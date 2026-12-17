import { SlotStatus } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import type { ServiceFormInput } from "@/lib/validators/service";

export interface PublicCreatorProfileDTO {
  handle: string;
  fullName: string;
  bio: string;
  culturalSpecialty: string;
  verified: boolean;
  badgeSerialNumber: string | null;
  isLiveDb: boolean;
  services: PublicServiceDTO[];
  portfolio: PublicPortfolioDTO[];
}

export interface PublicServiceDTO {
  id: string;
  slug: string;
  title: string;
  description: string;
  categorySlug: string;
  categoryName: string;
  basePrice: number;
  slotStatus: "OPEN" | "WAITLIST" | "FULL";
  maxSlots: number;
  activeSlots: number;
  deliveryDaysEstimate: number;
  maxRevisions: number;
  tags: string[];
  commercialExtra: number;
  exclusiveExtra: number;
}

export interface PublicPortfolioDTO {
  id: string;
  title: string;
  category: string;
  artVariant: string;
  publicUrl?: string | null;
}

const FALLBACK_CREATORS: Record<string, PublicCreatorProfileDTO> = {
  arasati: {
    handle: "arasati",
    fullName: "Arasati (Contoh Kreator)",
    bio: "Ilustrator karakter render hangat. 100% proses manual terverifikasi dengan bukti layer.",
    culturalSpecialty: "Pencahayaan hangat & kostum kontemporer Nusantara",
    verified: true,
    badgeSerialNumber: "KRY-HM-2026-0001",
    isLiveDb: false,
    services: [
      {
        id: "k-01",
        slug: "arasati-ilustrasi-karakter-render-penuh",
        title: "Ilustrasi Karakter Render Penuh & Pencahayaan Hangat",
        description:
          "Layanan ilustrasi karakter orisinal (OC) atau potret bergaya lukis hangat, lengkap dengan 2x revisi dan bukti proses manual.",
        categorySlug: "ilustrasi-karakter",
        categoryName: "Ilustrasi Karakter",
        basePrice: 450_000,
        slotStatus: "OPEN",
        maxSlots: 3,
        activeSlots: 1,
        deliveryDaysEstimate: 8,
        maxRevisions: 2,
        tags: ["oc", "vtuber", "splash-art"],
        commercialExtra: 250_000,
        exclusiveExtra: 1_200_000,
      },
      {
        id: "k-02",
        slug: "arasati-bust-up-ekspresi",
        title: "Bust-Up Potret Hangat & Studi Ekspresi",
        description:
          "Potret dada-ke-atas dengan pewarnaan lembut untuk foto profil, avatar komunitas, atau hadiah personal.",
        categorySlug: "sketsa-lineart",
        categoryName: "Sketsa & Lineart",
        basePrice: 250_000,
        slotStatus: "OPEN",
        maxSlots: 4,
        activeSlots: 1,
        deliveryDaysEstimate: 5,
        maxRevisions: 2,
        tags: ["oc", "lineart"],
        commercialExtra: 250_000,
        exclusiveExtra: 1_200_000,
      },
    ],
    portfolio: [
      { id: "p-1", title: "Senja di Taman Lontar", category: "Ilustrasi Karakter", artVariant: "rose-alchemist" },
      { id: "p-2", title: "Studi Tinta Soga", category: "Sketsa & Lineart", artVariant: "crimson-ink" },
      { id: "p-3", title: "Ornamen Surya & Kebaya", category: "Motif Nusantara", artVariant: "soga-mandala" },
      { id: "p-4", title: "Latar Pesisir Senja", category: "Splash Art & Latar", artVariant: "twilight-ridge" },
    ],
  },
  "damar.garis": {
    handle: "damar.garis",
    fullName: "Damar Garis (Contoh Kreator)",
    bio: "Spesialis tinta monokrom, lineart tegas, dan studi ekspresi karakter manual.",
    culturalSpecialty: "Gaya cukil & tinta kontras editorial",
    verified: true,
    badgeSerialNumber: "KRY-HM-2026-0002",
    isLiveDb: false,
    services: [
      {
        id: "k-02",
        slug: "damar-ilustrasi-monokrom-tinta",
        title: "Ilustrasi Monokrom Tinta & Aksen Merah Dramatis",
        description:
          "Ilustrasi tinta hitam-putih dengan aksen warna terakota, cocok untuk novel, profil, dan koleksi pribadi.",
        categorySlug: "sketsa-lineart",
        categoryName: "Sketsa & Lineart",
        basePrice: 320_000,
        slotStatus: "OPEN",
        maxSlots: 4,
        activeSlots: 1,
        deliveryDaysEstimate: 6,
        maxRevisions: 2,
        tags: ["monokrom", "oc", "lineart"],
        commercialExtra: 250_000,
        exclusiveExtra: 1_200_000,
      },
    ],
    portfolio: [
      { id: "p-5", title: "Tinta Merah & Arang", category: "Sketsa & Lineart", artVariant: "crimson-ink" },
      { id: "p-6", title: "Studi Bust-Up Sepia", category: "Sketsa & Lineart", artVariant: "sepia-lineart" },
    ],
  },
  "maya.studio": {
    handle: "maya.studio",
    fullName: "Maya Studio (Contoh Kreator)",
    bio: "Studio ilustrasi Live2D & paket emote untuk kreator konten dan VTuber Indonesia.",
    culturalSpecialty: "Desain kostum VTuber bernuansa lokal",
    verified: true,
    badgeSerialNumber: "KRY-HM-2026-0003",
    isLiveDb: false,
    services: [
      {
        id: "k-03",
        slug: "maya-model-karakter-live2d-psd",
        title: "Model Karakter Live2D Ready-to-Rig (PSD Terpisah)",
        description:
          "Model karakter 2D dengan pemisahan layer rapi siap rig Live2D, termasuk 3x revisi pada tahap sketsa dan warna dasar.",
        categorySlug: "avatar-2d-vtuber",
        categoryName: "Avatar 2D & VTuber",
        basePrice: 1_450_000,
        slotStatus: "OPEN",
        maxSlots: 2,
        activeSlots: 1,
        deliveryDaysEstimate: 14,
        maxRevisions: 3,
        tags: ["vtuber", "oc"],
        commercialExtra: 250_000,
        exclusiveExtra: 1_200_000,
      },
    ],
    portfolio: [
      { id: "p-7", title: "Character Sheet Live2D", category: "Avatar 2D & VTuber", artVariant: "vtuber-sheet" },
      { id: "p-8", title: "Paket 6 Emote Ekspresi", category: "Emote + Badge", artVariant: "emote-pack" },
    ],
  },
  "kala.kriya": {
    handle: "kala.kriya",
    fullName: "Kala Kriya (Contoh Kreator)",
    bio: "Perupa ilustrasi editorial yang memadukan ornamen surya, batik, dan tenun Nusantara.",
    culturalSpecialty: "Motif Batik, Wayang, & Ornamen Surya Nusantara",
    verified: true,
    badgeSerialNumber: "KRY-HM-2026-0004",
    isLiveDb: false,
    services: [
      {
        id: "k-04",
        slug: "kala-potret-editorial-ornamen-nusantara",
        title: "Potret Editorial Ornamen Surya & Batik Nusantara",
        description:
          "Karya potret berbingkai motif tradisional Nusantara yang digambar manual untuk kebutuhan personal maupun kemasan UMKM.",
        categorySlug: "nusantara-heritage",
        categoryName: "Motif Nusantara",
        basePrice: 580_000,
        slotStatus: "OPEN",
        maxSlots: 3,
        activeSlots: 1,
        deliveryDaysEstimate: 9,
        maxRevisions: 2,
        tags: ["nusantara", "splash-art"],
        commercialExtra: 250_000,
        exclusiveExtra: 1_200_000,
      },
    ],
    portfolio: [
      { id: "p-9", title: "Surya Majapahit Editorial", category: "Motif Nusantara", artVariant: "soga-mandala" },
      { id: "p-10", title: "Lanskap Candi Senja", category: "Splash Art & Latar", artVariant: "twilight-ridge" },
    ],
  },
};

function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL);
}

export async function getPublicCreatorProfile(
  rawHandle: string
): Promise<PublicCreatorProfileDTO> {
  const normalized = decodeURIComponent(rawHandle).replace(/^@/, "").toLowerCase();

  if (isDatabaseConfigured()) {
    try {
      const user = await prisma.user.findUnique({
        where: { username: normalized },
        include: {
          artistProfile: {
            include: {
              services: {
                where: { isPublished: true },
                include: { category: true },
                orderBy: { createdAt: "desc" },
              },
            },
          },
        },
      });

      if (user?.artistProfile) {
        return {
          handle: user.username,
          fullName: user.fullName,
          bio:
            user.artistProfile.bio ??
            "Kreator independen di Kreiya — 100% karya tangan manusia.",
          culturalSpecialty:
            user.artistProfile.culturalSpecialty ?? "Ilustrasi & Kriya Digital",
          verified:
            user.artistProfile.verificationStatus === "KREIYA_VERIFIED",
          badgeSerialNumber: user.artistProfile.badgeSerialNumber,
          isLiveDb: true,
          services: user.artistProfile.services.map((s) => {
            const mult =
              (s.commercialMultipliers as Record<string, number> | null) ?? {};
            return {
              id: s.id,
              slug: s.slug,
              title: s.title,
              description: s.description,
              categorySlug: s.category.slug,
              categoryName: s.category.name,
              basePrice: Number(s.basePrice),
              slotStatus: s.slotStatus,
              maxSlots: s.maxSlots,
              activeSlots: s.activeSlots,
              deliveryDaysEstimate: s.deliveryDaysEstimate,
              maxRevisions: s.maxRevisions,
              tags: s.tags,
              commercialExtra: Number(mult.commercial ?? 250_000),
              exclusiveExtra: Number(mult.exclusive ?? 1_200_000),
            };
          }),
          portfolio: FALLBACK_CREATORS.arasati.portfolio,
        };
      }
    } catch {
      // Graceful fallback ke data contoh saat DB belum dimigrasi atau belum terhubung
    }
  }

  return (
    FALLBACK_CREATORS[normalized] ?? {
      ...FALLBACK_CREATORS.arasati,
      handle: normalized,
      fullName: `@${normalized} (Contoh Profil)`,
    }
  );
}

export async function getStudioInitialServices(
  artistUserId?: string
): Promise<{ services: PublicServiceDTO[]; isLiveDb: boolean }> {
  if (isDatabaseConfigured() && artistUserId) {
    try {
      const profile = await prisma.artistProfile.findUnique({
        where: { userId: artistUserId },
        include: {
          services: {
            include: { category: true },
            orderBy: { createdAt: "desc" },
          },
        },
      });
      if (profile) {
        return {
          isLiveDb: true,
          services: profile.services.map((s) => {
            const mult =
              (s.commercialMultipliers as Record<string, number> | null) ?? {};
            return {
              id: s.id,
              slug: s.slug,
              title: s.title,
              description: s.description,
              categorySlug: s.category.slug,
              categoryName: s.category.name,
              basePrice: Number(s.basePrice),
              slotStatus: s.slotStatus,
              maxSlots: s.maxSlots,
              activeSlots: s.activeSlots,
              deliveryDaysEstimate: s.deliveryDaysEstimate,
              maxRevisions: s.maxRevisions,
              tags: s.tags,
              commercialExtra: Number(mult.commercial ?? 250_000),
              exclusiveExtra: Number(mult.exclusive ?? 1_200_000),
            };
          }),
        };
      }
    } catch {
      // Fallback ke data contoh Studio
    }
  }

  return {
    isLiveDb: false,
    services: FALLBACK_CREATORS.arasati.services,
  };
}

export async function upsertArtistService(
  artistId: string,
  input: ServiceFormInput
) {
  const category = await prisma.category.findUnique({
    where: { slug: input.categorySlug },
  });

  if (!category) {
    return {
      ok: false as const,
      error: "Kategori layanan tidak ditemukan di database.",
    };
  }

  const slugBase = input.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 48);

  const multipliers = {
    personal: 0,
    commercial: input.commercialExtra,
    exclusive: input.exclusiveExtra,
  };

  if (input.id) {
    const updated = await prisma.service.update({
      where: { id: input.id, artistId },
      data: {
        categoryId: category.id,
        title: input.title,
        description: input.description,
        basePrice: input.basePrice,
        slotStatus: input.slotStatus as SlotStatus,
        maxSlots: input.maxSlots,
        deliveryDaysEstimate: input.deliveryDaysEstimate,
        maxRevisions: input.maxRevisions,
        tags: input.tags,
        commercialMultipliers: multipliers,
      },
    });
    return { ok: true as const, service: updated };
  }

  const created = await prisma.service.create({
    data: {
      artistId,
      categoryId: category.id,
      slug: `${slugBase}-${Date.now().toString(36)}`,
      title: input.title,
      description: input.description,
      basePrice: input.basePrice,
      slotStatus: input.slotStatus as SlotStatus,
      maxSlots: input.maxSlots,
      deliveryDaysEstimate: input.deliveryDaysEstimate,
      maxRevisions: input.maxRevisions,
      tags: input.tags,
      commercialMultipliers: multipliers,
    },
  });

  return { ok: true as const, service: created };
}
