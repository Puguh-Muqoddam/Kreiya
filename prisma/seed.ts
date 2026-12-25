import "../prisma.config";
import { SlotStatus, UserRole, VerificationStatus } from "@prisma/client";
import { createPrismaClient } from "../src/lib/db/client";

const prisma = createPrismaClient();

const CATEGORIES = [
  {
    slug: "ilustrasi-karakter",
    name: "Ilustrasi Karakter",
    description: "Potret, half-body, dan full-body karakter orisinal buatan tangan manusia.",
    isHeritage: false,
    sortOrder: 1,
  },
  {
    slug: "avatar-2d-vtuber",
    name: "Avatar 2D & VTuber",
    description: "Model karakter Live2D ready-to-rig dengan lapisan PSD terpisah rapi.",
    isHeritage: false,
    sortOrder: 2,
  },
  {
    slug: "emote-badge",
    name: "Emote + Badge",
    description: "Paket ekspresi stream, Discord, dan lencana komunitas.",
    isHeritage: false,
    sortOrder: 3,
  },
  {
    slug: "aset-stream-chibi",
    name: "Aset Stream & Chibi",
    description: "Overlay stream, stiker komunitas, dan ilustrasi gaya chibi.",
    isHeritage: false,
    sortOrder: 4,
  },
  {
    slug: "splash-art-latar",
    name: "Splash Art & Latar",
    description: "Ilustrasi latar cerita, sampul novel, dan adegan sinematik.",
    isHeritage: false,
    sortOrder: 5,
  },
  {
    slug: "nusantara-heritage",
    name: "Motif Nusantara",
    description: "Ilustrasi dan kriya digital berakar pada ornamen, wastra, dan budaya Nusantara.",
    isHeritage: true,
    sortOrder: 6,
  },
  {
    slug: "sketsa-lineart",
    name: "Sketsa & Lineart",
    description: "Studi ekspresi, tinta monokrom, dan lineart bersih tanpa generative AI.",
    isHeritage: false,
    sortOrder: 7,
  },
];

const DEMO_CREATORS = [
  {
    email: "arasati@demo.kreiya.id",
    username: "arasati",
    fullName: "Arasati (Contoh Kreator)",
    bio: "Ilustrator karakter render hangat. 100% proses manual terverifikasi dengan bukti layer.",
    culturalSpecialty: "Pencahayaan hangat & kostum kontemporer Nusantara",
    badgeSerialNumber: "KRY-HM-2026-0001",
    service: {
      slug: "arasati-ilustrasi-karakter-render-penuh",
      categorySlug: "ilustrasi-karakter",
      title: "Ilustrasi Karakter Render Penuh & Pencahayaan Hangat",
      description:
        "Layanan ilustrasi karakter orisinal (OC) atau potret bergaya lukis hangat, lengkap dengan 2x revisi dan bukti proses manual.",
      basePrice: 450000,
      slotStatus: SlotStatus.OPEN,
      maxSlots: 3,
      activeSlots: 1,
      deliveryDaysEstimate: 8,
      maxRevisions: 2,
      tags: ["oc", "vtuber", "splash-art"],
    },
  },
  {
    email: "damar.garis@demo.kreiya.id",
    username: "damar.garis",
    fullName: "Damar Garis (Contoh Kreator)",
    bio: "Spesialis tinta monokrom, lineart tegas, dan studi ekspresi karakter manual.",
    culturalSpecialty: "Gaya cukil & tinta kontras editorial",
    badgeSerialNumber: "KRY-HM-2026-0002",
    service: {
      slug: "damar-ilustrasi-monokrom-tinta",
      categorySlug: "sketsa-lineart",
      title: "Ilustrasi Monokrom Tinta & Aksen Merah Dramatis",
      description:
        "Ilustrasi tinta hitam-putih dengan aksen warna terakota, cocok untuk novel, profil, dan koleksi pribadi.",
      basePrice: 320000,
      slotStatus: SlotStatus.OPEN,
      maxSlots: 4,
      activeSlots: 1,
      deliveryDaysEstimate: 6,
      maxRevisions: 2,
      tags: ["monokrom", "oc", "lineart"],
    },
  },
  {
    email: "maya.studio@demo.kreiya.id",
    username: "maya.studio",
    fullName: "Maya Studio (Contoh Kreator)",
    bio: "Studio ilustrasi Live2D & paket emote untuk kreator konten dan VTuber Indonesia.",
    culturalSpecialty: "Desain kostum VTuber bernuansa lokal",
    badgeSerialNumber: "KRY-HM-2026-0003",
    service: {
      slug: "maya-model-karakter-live2d-psd",
      categorySlug: "avatar-2d-vtuber",
      title: "Model Karakter Live2D Ready-to-Rig (PSD Terpisah)",
      description:
        "Model karakter 2D dengan pemisahan layer rapi siap rig Live2D, termasuk 3x revisi pada tahap sketsa dan warna dasar.",
      basePrice: 1450000,
      slotStatus: SlotStatus.OPEN,
      maxSlots: 2,
      activeSlots: 1,
      deliveryDaysEstimate: 14,
      maxRevisions: 3,
      tags: ["vtuber", "oc"],
    },
  },
  {
    email: "kala.kriya@demo.kreiya.id",
    username: "kala.kriya",
    fullName: "Kala Kriya (Contoh Kreator)",
    bio: "Perupa ilustrasi editorial yang memadukan ornamen surya, batik, dan tenun Nusantara.",
    culturalSpecialty: "Motif Batik, Wayang, & Ornamen Surya Nusantara",
    badgeSerialNumber: "KRY-HM-2026-0004",
    service: {
      slug: "kala-potret-editorial-ornamen-nusantara",
      categorySlug: "nusantara-heritage",
      title: "Potret Editorial Ornamen Surya & Batik Nusantara",
      description:
        "Karya potret berbingkai motif tradisional Nusantara yang digambar manual untuk kebutuhan personal maupun kemasan UMKM.",
      basePrice: 580000,
      slotStatus: SlotStatus.OPEN,
      maxSlots: 3,
      activeSlots: 1,
      deliveryDaysEstimate: 9,
      maxRevisions: 2,
      tags: ["nusantara", "splash-art"],
    },
  },
  {
    email: "rupa.lokal@demo.kreiya.id",
    username: "rupa.lokal",
    fullName: "Rupa Lokal (Contoh Kreator)",
    bio: "Pelukis latar senja, arsitektur vernakular, dan splash art atmosferik.",
    culturalSpecialty: "Lanskap & arsitektur Nusantara",
    badgeSerialNumber: "KRY-HM-2026-0005",
    service: {
      slug: "rupa-background-senja-splash-art",
      categorySlug: "splash-art-latar",
      title: "Background Senja & Splash Art Latar Cerita",
      description:
        "Latar cerita beresolusi tinggi dengan pencahayaan atmosferik untuk latar stream, visual novel, atau sampul musik.",
      basePrice: 650000,
      slotStatus: SlotStatus.WAITLIST,
      maxSlots: 2,
      activeSlots: 2,
      deliveryDaysEstimate: 10,
      maxRevisions: 2,
      tags: ["splash-art", "vtuber"],
    },
  },
];

async function main() {
  console.log("Menjalankan seed kategori & 5 kreator demo Kreiya...");

  const categoryMap = new Map<string, string>();
  for (const cat of CATEGORIES) {
    const saved = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: {
        name: cat.name,
        description: cat.description,
        isHeritage: cat.isHeritage,
        sortOrder: cat.sortOrder,
      },
      create: cat,
    });
    categoryMap.set(cat.slug, saved.id);
  }

  for (const creator of DEMO_CREATORS) {
    const user = await prisma.user.upsert({
      where: { email: creator.email },
      update: {
        username: creator.username,
        fullName: creator.fullName,
        role: UserRole.ARTIST,
        onboardingCompleted: true,
      },
      create: {
        email: creator.email,
        username: creator.username,
        fullName: creator.fullName,
        role: UserRole.ARTIST,
        onboardingCompleted: true,
      },
    });

    const profile = await prisma.artistProfile.upsert({
      where: { userId: user.id },
      update: {
        bio: creator.bio,
        culturalSpecialty: creator.culturalSpecialty,
        verificationStatus: VerificationStatus.KREIYA_VERIFIED,
        badgeSerialNumber: creator.badgeSerialNumber,
      },
      create: {
        userId: user.id,
        bio: creator.bio,
        culturalSpecialty: creator.culturalSpecialty,
        verificationStatus: VerificationStatus.KREIYA_VERIFIED,
        badgeSerialNumber: creator.badgeSerialNumber,
      },
    });

    const categoryId = categoryMap.get(creator.service.categorySlug);
    if (!categoryId) continue;

    await prisma.service.upsert({
      where: { slug: creator.service.slug },
      update: {
        title: creator.service.title,
        description: creator.service.description,
        basePrice: creator.service.basePrice,
        slotStatus: creator.service.slotStatus,
        maxSlots: creator.service.maxSlots,
        activeSlots: creator.service.activeSlots,
        deliveryDaysEstimate: creator.service.deliveryDaysEstimate,
        maxRevisions: creator.service.maxRevisions,
        tags: creator.service.tags,
      },
      create: {
        artistId: profile.id,
        categoryId,
        slug: creator.service.slug,
        title: creator.service.title,
        description: creator.service.description,
        basePrice: creator.service.basePrice,
        slotStatus: creator.service.slotStatus,
        maxSlots: creator.service.maxSlots,
        activeSlots: creator.service.activeSlots,
        deliveryDaysEstimate: creator.service.deliveryDaysEstimate,
        maxRevisions: creator.service.maxRevisions,
        tags: creator.service.tags,
        commercialMultipliers: {
          personal: 0,
          commercial: 250000,
          exclusive: 1200000,
        },
      },
    });
  }

  console.log("Seed selesai: 7 kategori dan 5 kreator demo terverifikasi siap.");
}

main()
  .catch((err) => {
    console.error("Gagal menjalankan seed Kreiya:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
