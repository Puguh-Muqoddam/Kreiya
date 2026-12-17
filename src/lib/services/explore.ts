import { prisma } from "@/lib/db/prisma";

export type ExploreSort = "popular" | "price_asc" | "price_desc" | "fastest";
export type ExploreLicenseFilter = "all" | "personal" | "commercial" | "exclusive";
export type ExploreSlotFilter = "ALL" | "OPEN" | "WAITLIST";

export interface ExploreServiceItem {
  id: string;
  slug: string;
  title: string;
  creatorHandle: string;
  creatorName: string;
  creatorInitials: string;
  creatorVerified: boolean;
  categorySlug: string;
  categoryName: string;
  basePrice: number;
  commercialExtra: number;
  exclusiveExtra: number;
  slotStatus: "OPEN" | "WAITLIST" | "FULL";
  openSlots: number;
  deliveryDays: number;
  maxRevisions: number;
  tags: string[];
  artVariant: string;
}

export interface ExploreQueryParams {
  q?: string;
  category?: string;
  maxPrice?: number;
  slotStatus?: ExploreSlotFilter;
  license?: ExploreLicenseFilter;
  verifiedOnly?: boolean;
  sort?: ExploreSort;
  page?: number;
  pageSize?: number;
}

export interface ExploreQueryResult {
  items: ExploreServiceItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  isLiveDb: boolean;
}

export const EXPLORE_CATEGORIES = [
  { slug: "all", name: "Semua Kategori" },
  { slug: "ilustrasi-karakter", name: "Ilustrasi Karakter" },
  { slug: "avatar-2d-vtuber", name: "Avatar 2D & VTuber" },
  { slug: "emote-badge", name: "Emote + Badge" },
  { slug: "aset-stream-chibi", name: "Aset Stream & Chibi" },
  { slug: "splash-art-latar", name: "Splash Art & Latar" },
  { slug: "nusantara-heritage", name: "Motif Nusantara" },
  { slug: "sketsa-lineart", name: "Sketsa & Lineart" },
];

const DEMO_EXPLORE_ITEMS: ExploreServiceItem[] = [
  {
    id: "k-01",
    slug: "arasati-ilustrasi-karakter-render-penuh",
    title: "Ilustrasi Karakter Render Penuh & Pencahayaan Hangat",
    creatorHandle: "arasati",
    creatorName: "Arasati",
    creatorInitials: "AR",
    creatorVerified: true,
    categorySlug: "ilustrasi-karakter",
    categoryName: "Ilustrasi Karakter",
    basePrice: 450_000,
    commercialExtra: 250_000,
    exclusiveExtra: 1_200_000,
    slotStatus: "OPEN",
    openSlots: 2,
    deliveryDays: 8,
    maxRevisions: 2,
    tags: ["oc", "vtuber", "splash-art"],
    artVariant: "rose-alchemist",
  },
  {
    id: "k-02",
    slug: "damar-ilustrasi-monokrom-tinta",
    title: "Ilustrasi Monokrom Tinta & Aksen Merah Dramatis",
    creatorHandle: "damar.garis",
    creatorName: "Damar Garis",
    creatorInitials: "DG",
    creatorVerified: true,
    categorySlug: "sketsa-lineart",
    categoryName: "Sketsa & Lineart",
    basePrice: 320_000,
    commercialExtra: 250_000,
    exclusiveExtra: 1_200_000,
    slotStatus: "OPEN",
    openSlots: 3,
    deliveryDays: 6,
    maxRevisions: 2,
    tags: ["monokrom", "oc", "lineart"],
    artVariant: "crimson-ink",
  },
  {
    id: "k-03",
    slug: "maya-model-karakter-live2d-psd",
    title: "Model Karakter Live2D Ready-to-Rig (PSD Terpisah)",
    creatorHandle: "maya.studio",
    creatorName: "Maya Studio",
    creatorInitials: "MS",
    creatorVerified: true,
    categorySlug: "avatar-2d-vtuber",
    categoryName: "Avatar 2D & VTuber",
    basePrice: 1_450_000,
    commercialExtra: 250_000,
    exclusiveExtra: 1_200_000,
    slotStatus: "OPEN",
    openSlots: 1,
    deliveryDays: 14,
    maxRevisions: 3,
    tags: ["vtuber", "oc"],
    artVariant: "vtuber-sheet",
  },
  {
    id: "k-04",
    slug: "kala-potret-editorial-ornamen-nusantara",
    title: "Potret Editorial Ornamen Surya & Batik Nusantara",
    creatorHandle: "kala.kriya",
    creatorName: "Kala Kriya",
    creatorInitials: "KK",
    creatorVerified: true,
    categorySlug: "nusantara-heritage",
    categoryName: "Motif Nusantara",
    basePrice: 580_000,
    commercialExtra: 250_000,
    exclusiveExtra: 1_200_000,
    slotStatus: "OPEN",
    openSlots: 2,
    deliveryDays: 9,
    maxRevisions: 2,
    tags: ["nusantara", "splash-art"],
    artVariant: "soga-mandala",
  },
  {
    id: "k-05",
    slug: "rupa-background-senja-splash-art",
    title: "Background Senja & Splash Art Latar Cerita",
    creatorHandle: "rupa.lokal",
    creatorName: "Rupa Lokal",
    creatorInitials: "RL",
    creatorVerified: true,
    categorySlug: "splash-art-latar",
    categoryName: "Splash Art & Latar",
    basePrice: 650_000,
    commercialExtra: 250_000,
    exclusiveExtra: 1_200_000,
    slotStatus: "WAITLIST",
    openSlots: 0,
    deliveryDays: 10,
    maxRevisions: 2,
    tags: ["splash-art", "vtuber"],
    artVariant: "twilight-ridge",
  },
  {
    id: "k-06",
    slug: "maya-paket-6-emote-ekspresi",
    title: "Paket 6 Emote Ekspresi Stream & Discord",
    creatorHandle: "maya.studio",
    creatorName: "Maya Studio",
    creatorInitials: "MS",
    creatorVerified: true,
    categorySlug: "emote-badge",
    categoryName: "Emote + Badge",
    basePrice: 380_000,
    commercialExtra: 250_000,
    exclusiveExtra: 1_200_000,
    slotStatus: "OPEN",
    openSlots: 4,
    deliveryDays: 7,
    maxRevisions: 2,
    tags: ["emote", "vtuber", "chibi"],
    artVariant: "emote-pack",
  },
  {
    id: "k-07",
    slug: "senja-chibi-couple-akrilik",
    title: "Chibi Couple Akrilik & Stiker Komunitas",
    creatorHandle: "tinta.senja",
    creatorName: "Tinta Senja",
    creatorInitials: "TS",
    creatorVerified: false,
    categorySlug: "aset-stream-chibi",
    categoryName: "Aset Stream & Chibi",
    basePrice: 220_000,
    commercialExtra: 250_000,
    exclusiveExtra: 0,
    slotStatus: "OPEN",
    openSlots: 3,
    deliveryDays: 5,
    maxRevisions: 2,
    tags: ["chibi", "oc"],
    artVariant: "chibi-duo",
  },
  {
    id: "k-08",
    slug: "damar-sketsa-bust-up-sepia",
    title: "Sketsa Bust-Up Sepia & Studi Ekspresi Karakter",
    creatorHandle: "damar.garis",
    creatorName: "Damar Garis",
    creatorInitials: "DG",
    creatorVerified: true,
    categorySlug: "sketsa-lineart",
    categoryName: "Sketsa & Lineart",
    basePrice: 150_000,
    commercialExtra: 250_000,
    exclusiveExtra: 0,
    slotStatus: "OPEN",
    openSlots: 3,
    deliveryDays: 4,
    maxRevisions: 2,
    tags: ["lineart", "oc", "monokrom"],
    artVariant: "sepia-lineart",
  },
  {
    id: "k-09",
    slug: "kala-ilustrasi-kemasan-umkm-wastra",
    title: "Ilustrasi Kemasan UMKM & Ornamen Wastra Manual",
    creatorHandle: "kala.kriya",
    creatorName: "Kala Kriya",
    creatorInitials: "KK",
    creatorVerified: true,
    categorySlug: "nusantara-heritage",
    categoryName: "Motif Nusantara",
    basePrice: 750_000,
    commercialExtra: 250_000,
    exclusiveExtra: 1_200_000,
    slotStatus: "OPEN",
    openSlots: 2,
    deliveryDays: 11,
    maxRevisions: 3,
    tags: ["nusantara", "umkm", "editorial"],
    artVariant: "soga-mandala",
  },
  {
    id: "k-10",
    slug: "arasati-half-body-cat-air-digital",
    title: "Half-Body Gaya Cat Air Digital & Tekstur Lontar",
    creatorHandle: "arasati",
    creatorName: "Arasati",
    creatorInitials: "AR",
    creatorVerified: true,
    categorySlug: "ilustrasi-karakter",
    categoryName: "Ilustrasi Karakter",
    basePrice: 350_000,
    commercialExtra: 250_000,
    exclusiveExtra: 1_200_000,
    slotStatus: "OPEN",
    openSlots: 2,
    deliveryDays: 7,
    maxRevisions: 2,
    tags: ["oc", "cat-air"],
    artVariant: "rose-alchemist",
  },
];

export async function getInitialExploreServices(): Promise<{
  items: ExploreServiceItem[];
  isLiveDb: boolean;
}> {
  if (process.env.DATABASE_URL) {
    try {
      const rows = await prisma.service.findMany({
        where: { isPublished: true },
        include: {
          category: true,
          artist: { include: { user: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 48,
      });

      if (rows.length > 0) {
        return {
          isLiveDb: true,
          items: rows.map((r) => {
            const mult =
              (r.commercialMultipliers as Record<string, number> | null) ?? {};
            return {
              id: r.id,
              slug: r.slug,
              title: r.title,
              creatorHandle: r.artist.user.username,
              creatorName: r.artist.user.fullName,
              creatorInitials: r.artist.user.username.slice(0, 2).toUpperCase(),
              creatorVerified:
                r.artist.verificationStatus === "KREIYA_VERIFIED",
              categorySlug: r.category.slug,
              categoryName: r.category.name,
              basePrice: Number(r.basePrice),
              commercialExtra: Number(mult.commercial ?? 250_000),
              exclusiveExtra: Number(mult.exclusive ?? 1_200_000),
              slotStatus: r.slotStatus,
              openSlots: Math.max(0, r.maxSlots - r.activeSlots),
              deliveryDays: r.deliveryDaysEstimate,
              maxRevisions: r.maxRevisions,
              tags: r.tags,
              artVariant: "rose-alchemist",
            };
          }),
        };
      }
    } catch {
      // Graceful fallback saat DB belum dimigrasi
    }
  }

  return {
    isLiveDb: false,
    items: DEMO_EXPLORE_ITEMS,
  };
}
