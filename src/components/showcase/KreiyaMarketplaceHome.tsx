"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { GlassBar } from "@/components/glass/GlassBar";
import { GlassNavBar } from "@/components/glass/GlassNavBar";
import { LiquidGlassPanel } from "@/components/glass/LiquidGlassPanel";
import { Button } from "@/components/ui/Button";
import { DataStateView } from "@/components/ui/DataStateView";
import { StatusSeal } from "@/components/ui/StatusSeal";
import {
  StudioDialog,
  StudioDialogClose,
  StudioDialogContent,
} from "@/components/ui/StudioDialog";
import { SurfaceCard } from "@/components/ui/SurfaceCard";

type CategoryId =
  | "all"
  | "ilustrasi"
  | "avatar2d"
  | "emote"
  | "nusantara"
  | "sketsa";

type SortMode = "popular" | "latest" | "price_asc";
type LicenseChoice = "personal" | "commercial" | "exclusive";

interface CreatorInfo {
  id: string;
  name: string;
  handle: string;
  initials: string;
  badgeColor: string;
  verified: boolean;
}

interface CommissionItem {
  id: string;
  creatorId: string;
  title: string;
  category: Exclude<CategoryId, "all">;
  categoryLabel: string;
  formatSpec: string;
  canvasSpec: string;
  tags: string[];
  price: number;
  slotStatus: "OPEN" | "WAITLIST";
  openSlots: number;
  deliveryDays: number;
  revisions: number;
  orderIndex: number;
  swatchBg: string;
  swatchAccent: string;
}

const CREATORS: Record<string, CreatorInfo> = {
  arasati: {
    id: "arasati",
    name: "Arasati",
    handle: "@arasati",
    initials: "AR",
    badgeColor: "bg-[#9B352D] text-[#FAF6F0]",
    verified: true,
  },
  damar: {
    id: "damar",
    name: "Damar Garis",
    handle: "@damar.garis",
    initials: "DG",
    badgeColor: "bg-[#1F3D4D] text-[#FAF6F0]",
    verified: true,
  },
  maya: {
    id: "maya",
    name: "Maya Studio",
    handle: "@maya.studio",
    initials: "MS",
    badgeColor: "bg-[#6E4536] text-[#FAF6F0]",
    verified: true,
  },
  kala: {
    id: "kala",
    name: "Kala Kriya",
    handle: "@kala.kriya",
    initials: "KK",
    badgeColor: "bg-[#2C4E41] text-[#FAF6F0]",
    verified: true,
  },
  senja: {
    id: "senja",
    name: "Tinta Senja",
    handle: "@tinta.senja",
    initials: "TS",
    badgeColor: "bg-[#5D3F49] text-[#FAF6F0]",
    verified: false,
  },
  rupa: {
    id: "rupa",
    name: "Rupa Lokal",
    handle: "@rupa.lokal",
    initials: "RL",
    badgeColor: "bg-[#5A4634] text-[#FAF6F0]",
    verified: true,
  },
};

const COMMISSIONS: CommissionItem[] = [
  {
    id: "k-01",
    creatorId: "arasati",
    title: "Ilustrasi Karakter Render Penuh & Pencahayaan Hangat",
    category: "ilustrasi",
    categoryLabel: "Ilustrasi Karakter",
    formatSpec: "PNG 300 DPI + Preview WebP",
    canvasSpec: "3000 × 4000 px",
    tags: ["oc", "vtuber", "full-render"],
    price: 450_000,
    slotStatus: "OPEN",
    openSlots: 2,
    deliveryDays: 8,
    revisions: 2,
    orderIndex: 1,
    swatchBg: "linear-gradient(150deg, #4B2C2A 0%, #7B4539 58%, #2B1C1B 100%)",
    swatchAccent: "#F2D3BF",
  },
  {
    id: "k-02",
    creatorId: "damar",
    title: "Ilustrasi Monokrom Tinta & Aksen Soga Dramatis",
    category: "sketsa",
    categoryLabel: "Sketsa & Lineart",
    formatSpec: "PNG Transparan + Lineart Bersih",
    canvasSpec: "2400 × 3200 px",
    tags: ["monokrom", "oc", "lineart"],
    price: 320_000,
    slotStatus: "OPEN",
    openSlots: 3,
    deliveryDays: 6,
    revisions: 2,
    orderIndex: 2,
    swatchBg: "linear-gradient(150deg, #272322 0%, #4E3C37 62%, #191615 100%)",
    swatchAccent: "#E9C7B6",
  },
  {
    id: "k-03",
    creatorId: "maya",
    title: "Model Karakter Live2D Ready-to-Rig (PSD Terpisah)",
    category: "avatar2d",
    categoryLabel: "Avatar 2D & VTuber",
    formatSpec: "PSD Layer Terpisah + 3 Ekspresi",
    canvasSpec: "4000 × 6000 px",
    tags: ["vtuber", "live2d", "oc"],
    price: 1_450_000,
    slotStatus: "OPEN",
    openSlots: 1,
    deliveryDays: 14,
    revisions: 3,
    orderIndex: 3,
    swatchBg: "linear-gradient(150deg, #1E3340 0%, #34566A 60%, #15212A 100%)",
    swatchAccent: "#C7E0F0",
  },
  {
    id: "k-04",
    creatorId: "kala",
    title: "Potret Editorial Ornamen Surya & Batik Nusantara",
    category: "nusantara",
    categoryLabel: "Motif Nusantara",
    formatSpec: "PNG 300 DPI + Versi Cetak CMYK",
    canvasSpec: "3500 × 4500 px",
    tags: ["nusantara", "editorial", "batik"],
    price: 580_000,
    slotStatus: "OPEN",
    openSlots: 2,
    deliveryDays: 9,
    revisions: 2,
    orderIndex: 4,
    swatchBg: "linear-gradient(150deg, #3A2A1E 0%, #754C2E 58%, #221811 100%)",
    swatchAccent: "#F1D4A7",
  },
  {
    id: "k-05",
    creatorId: "rupa",
    title: "Latar Senja & Splash Art Sampul Cerita",
    category: "ilustrasi",
    categoryLabel: "Ilustrasi Karakter",
    formatSpec: "PNG 4K + File Latar Terpisah",
    canvasSpec: "3840 × 2160 px",
    tags: ["splash-art", "latar", "vtuber"],
    price: 650_000,
    slotStatus: "WAITLIST",
    openSlots: 0,
    deliveryDays: 10,
    revisions: 2,
    orderIndex: 5,
    swatchBg: "linear-gradient(150deg, #2D3D35 0%, #4E6A5C 58%, #1B2520 100%)",
    swatchAccent: "#D4E8DC",
  },
  {
    id: "k-06",
    creatorId: "maya",
    title: "Paket 6 Emote Ekspresi Stream & Discord",
    category: "emote",
    categoryLabel: "Emote & Stream",
    formatSpec: "6x PNG 500/112/56/28 px",
    canvasSpec: "500 × 500 px",
    tags: ["emote", "vtuber", "chibi"],
    price: 380_000,
    slotStatus: "OPEN",
    openSlots: 4,
    deliveryDays: 7,
    revisions: 2,
    orderIndex: 6,
    swatchBg: "linear-gradient(150deg, #4B3529 0%, #865A3D 58%, #2A1E17 100%)",
    swatchAccent: "#F3D9BC",
  },
  {
    id: "k-07",
    creatorId: "senja",
    title: "Chibi Couple Akrilik & Stiker Komunitas",
    category: "emote",
    categoryLabel: "Emote & Stream",
    formatSpec: "PNG Siap Potong + Garis Die-Cut",
    canvasSpec: "2000 × 2000 px",
    tags: ["chibi", "stiker", "oc"],
    price: 220_000,
    slotStatus: "OPEN",
    openSlots: 3,
    deliveryDays: 5,
    revisions: 2,
    orderIndex: 7,
    swatchBg: "linear-gradient(150deg, #472D36 0%, #7F4E5E 58%, #28191E 100%)",
    swatchAccent: "#F1CFD9",
  },
  {
    id: "k-08",
    creatorId: "damar",
    title: "Sketsa Bust-Up Sepia & Studi Ekspresi Karakter",
    category: "sketsa",
    categoryLabel: "Sketsa & Lineart",
    formatSpec: "PNG Tekstur Kertas + Transparan",
    canvasSpec: "2000 × 2400 px",
    tags: ["lineart", "oc", "sketsa"],
    price: 150_000,
    slotStatus: "OPEN",
    openSlots: 3,
    deliveryDays: 4,
    revisions: 2,
    orderIndex: 8,
    swatchBg: "linear-gradient(150deg, #3D332B 0%, #6E5D4E 58%, #221C18 100%)",
    swatchAccent: "#EAE0D2",
  },
];

const CATEGORIES: { id: CategoryId; label: string }[] = [
  { id: "all", label: "Semua kategori" },
  { id: "ilustrasi", label: "Ilustrasi karakter" },
  { id: "avatar2d", label: "Avatar 2D & VTuber" },
  { id: "emote", label: "Emote & stream" },
  { id: "nusantara", label: "Motif Nusantara" },
  { id: "sketsa", label: "Sketsa & lineart" },
];

const LICENSE_OPTIONS: Record<
  LicenseChoice,
  { label: string; extra: number; note: string }
> = {
  personal: {
    label: "Personal",
    extra: 0,
    note: "Penggunaan pribadi non-komersial",
  },
  commercial: {
    label: "Komersial Standar",
    extra: 250_000,
    note: "Monetisasi kanal, atribut VTuber, dan kemasan UMKM",
  },
  exclusive: {
    label: "Eksklusif / Buyout",
    extra: 1_200_000,
    note: "Hak pakai komersial eksklusif (hak moral tetap milik pencipta, UU HC No. 28/2014)",
  },
};

function formatIdr(amount: number): string {
  return `Rp${Math.round(amount).toLocaleString("id-ID")}`;
}

/**
 * Bingkai pratinjau spesimen layanan bergaya kartu studio kertas Nusantara.
 * Sengaja menampilkan spesifikasi kanvas & format nyata (tanpa gambar AI atau vektor karakter palsu).
 */
function CommissionSpecFrame({ item }: { item: CommissionItem }) {
  return (
    <div
      className="relative flex aspect-[16/10] flex-col justify-between overflow-hidden rounded-xl p-3.5 text-[#FAF6F0]"
      style={{ background: item.swatchBg }}
    >
      {/* Bingkai garis tipis editorial studio */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-2 rounded-lg border border-white/15"
      />

      <div className="relative z-10 flex items-center justify-between gap-2">
        <span
          className={[
            "rounded-md px-2 py-0.5 font-mono text-[11px] font-bold tracking-wide",
            item.slotStatus === "OPEN"
              ? "bg-[#215C38] text-[#FAF6F0]"
              : "bg-[#5C4428] text-[#FAF6F0]",
          ].join(" ")}
        >
          {item.slotStatus === "OPEN"
            ? `BUKA · ${item.openSlots} slot`
            : "WAITLIST"}
        </span>
        <span className="font-mono text-[11px] text-[#FAF6F0]/80">
          {item.canvasSpec}
        </span>
      </div>

      <div className="relative z-10 mt-auto">
        <span
          className="block font-mono text-[10px] tracking-wider uppercase"
          style={{ color: item.swatchAccent }}
        >
          {item.categoryLabel}
        </span>
        <span className="mt-0.5 block text-xs font-medium text-[#FAF6F0]/90">
          {item.formatSpec}
        </span>
      </div>
    </div>
  );
}

export function KreiyaMarketplaceHome() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<CategoryId>("all");
  const [sortMode, setSortMode] = useState<SortMode>("popular");
  const [openOnly, setOpenOnly] = useState(false);
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [savedOnly, setSavedOnly] = useState(false);
  const [savedIds, setSavedIds] = useState<Record<string, boolean>>({});

  const [activeListing, setActiveListing] = useState<CommissionItem | null>(
    null
  );
  const [licenseChoice, setLicenseChoice] = useState<LicenseChoice>("personal");
  const [escrowGuideOpen, setEscrowGuideOpen] = useState(false);

  const savedCount = Object.values(savedIds).filter(Boolean).length;

  const toggleBookmark = (id: string) => {
    setSavedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const filteredCatalog = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const base = COMMISSIONS.filter((item) => {
      const creator = CREATORS[item.creatorId];
      if (selectedCategory !== "all" && item.category !== selectedCategory) {
        return false;
      }
      if (openOnly && item.slotStatus !== "OPEN") {
        return false;
      }
      if (verifiedOnly && !creator.verified) {
        return false;
      }
      if (savedOnly && !savedIds[item.id]) {
        return false;
      }
      if (q) {
        const text =
          `${item.title} ${creator.name} ${creator.handle} ${item.categoryLabel} ${item.tags.join(" ")}`.toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });

    if (sortMode === "latest") {
      return [...base].sort((a, b) => b.orderIndex - a.orderIndex);
    }
    if (sortMode === "price_asc") {
      return [...base].sort((a, b) => a.price - b.price);
    }
    return base;
  }, [
    searchQuery,
    selectedCategory,
    openOnly,
    verifiedOnly,
    savedOnly,
    savedIds,
    sortMode,
  ]);

  const hasActiveFilters =
    selectedCategory !== "all" ||
    openOnly ||
    verifiedOnly ||
    savedOnly ||
    searchQuery.trim().length > 0;

  const resetFilters = () => {
    setSearchQuery("");
    setSelectedCategory("all");
    setOpenOnly(false);
    setVerifiedOnly(false);
    setSavedOnly(false);
  };

  const activeSubtotal = activeListing
    ? activeListing.price + LICENSE_OPTIONS[licenseChoice].extra
    : 0;
  const buyerServiceFee = activeListing
    ? Math.max(3_000, Math.round(activeSubtotal * 0.03))
    : 0;
  const activeTotalEscrow = activeSubtotal + buyerServiceFee;

  return (
    <div className="relative min-h-dvh overflow-x-clip text-ink">
      <GlassNavBar
        savedCount={savedCount}
        showingSavedOnly={savedOnly}
        onFilterSavedOnly={() => {
          setSavedOnly((prev) => !prev);
          document
            .getElementById("katalog-komisi")
            ?.scrollIntoView({ behavior: "smooth" });
        }}
        onOpenEscrowGuide={() => setEscrowGuideOpen(true)}
      />

      <main
        id="konten-utama"
        className="mx-auto max-w-7xl px-3 pt-8 pb-16 sm:px-6 sm:pt-10"
      >
        {/* 1. Editorial Split Hero + Real Order-Flow Liquid Glass Card */}
        <section
          aria-labelledby="judul-hero"
          className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12"
        >
          <div className="lg:col-span-7">
            <h1
              id="judul-hero"
              className="m-0 font-serif text-[clamp(2rem,4vw,3.15rem)] leading-[1.12] font-bold tracking-tight text-ink"
            >
              Komisi seni karya tangan manusia Indonesia
            </h1>
            <p className="mt-4 mb-0 max-w-xl text-sm leading-relaxed text-ink-muted sm:text-base">
              Pesan ilustrasi, aset VTuber, dan karya bertema Nusantara langsung
              ke kreator terverifikasi. Pembayaran ditahan di escrow Midtrans
              secara bertahap dengan kontrak lisensi sesuai UU Hak Cipta No.
              28/2014.
            </p>

            {/* Pencarian Katalog Utama */}
            <search className="relative mt-6 max-w-xl">
              <label htmlFor="cari-utama" className="sr-only">
                Cari layanan komisi, kategori, atau kreator
              </label>
              <svg
                width="17"
                height="17"
                viewBox="0 0 16 16"
                fill="none"
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-ink-muted"
              >
                <circle
                  cx="7"
                  cy="7"
                  r="4.7"
                  stroke="currentColor"
                  strokeWidth="1.6"
                />
                <path
                  d="M10.7 10.7L14 14"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
              </svg>
              <input
                id="cari-utama"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari ilustrasi, Live2D, emote, atau @kreator..."
                className="kreiya-liquid-glass min-h-12 w-full rounded-control pr-10 pl-10 text-sm text-ink placeholder:text-ink-muted"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Bersihkan pencarian"
                  className="absolute top-1/2 right-2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-ink-muted hover:bg-subtle/80 hover:text-ink"
                >
                  ×
                </button>
              ) : null}
            </search>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <Link
                href="/explore"
                className="kreiya-glossy-soga inline-flex min-h-11 items-center rounded-control px-5 text-sm font-semibold text-soga-ink no-underline"
              >
                Buka katalog lengkap
              </Link>
              <button
                type="button"
                onClick={() => setEscrowGuideOpen(true)}
                className="kreiya-glass-control inline-flex min-h-11 items-center rounded-control px-4 text-sm font-semibold text-ink hover:bg-subtle/80"
              >
                Cara kerja escrow bertahap
              </button>
            </div>
          </div>

          {/* Kartu Pratinjau Transaksi Nyata (Liquid Glass Centerpiece) */}
          <LiquidGlassPanel
            as="aside"
            variant="panel"
            aria-label="Ringkasan mekanisme transaksi Kreiya"
            className="rounded-card p-5 lg:col-span-5"
          >
            <div className="flex items-center justify-between gap-2 border-b border-hairline pb-3">
              <div>
                <p className="m-0 font-serif text-base font-bold text-ink">
                  Contoh Alur Escrow Kreiya
                </p>
                <p className="mt-0.5 mb-0 text-xs text-ink-muted">
                  Layanan @arasati · Lisensi Komersial Standar
                </p>
              </div>
              <StatusSeal tone="open" label="2 slot buka" />
            </div>

            <dl className="m-0 mt-4 flex flex-col gap-2.5 text-xs">
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-ink-muted">Milestone 1 (Sketsa)</dt>
                <dd className="m-0 font-mono font-semibold text-ink">
                  30% cair · kunci anti-ghosting
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-ink-muted">Milestone 2 (Lineart &amp; Warna)</dt>
                <dd className="m-0 font-mono font-semibold text-ink">
                  30% cair · maks. 2x revisi
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-ink-muted">Milestone 3 (Final + Bukti Proses)</dt>
                <dd className="m-0 font-mono font-semibold text-ink">
                  40% cair · PDF Lisensi SHA-256
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-3 border-t border-hairline pt-2.5">
                <dt className="text-ink-muted">Biaya layanan pembeli</dt>
                <dd className="m-0 font-mono font-semibold text-tarum">
                  3% (min. Rp3.000) + MDR aktual
                </dd>
              </div>
            </dl>

            <div className="mt-4 flex flex-wrap gap-2 border-t border-hairline pt-4">
              <Link
                href="/brief/k-01"
                className="kreiya-glossy-soga inline-flex min-h-11 flex-1 items-center justify-center rounded-control px-3.5 text-xs font-semibold text-soga-ink no-underline"
              >
                Coba form brief
              </Link>
              <Link
                href="/orders/KRY-2026-001"
                className="kreiya-glass-control inline-flex min-h-11 flex-1 items-center justify-center rounded-control px-3.5 text-xs font-semibold text-ink no-underline hover:bg-subtle/80"
              >
                Lihat workspace order
              </Link>
            </div>
          </LiquidGlassPanel>
        </section>

        {/* 2. Katalog Komisi Tunggal yang Ringkas & Fokus (tanpa duplikasi grid) */}
        <section
          id="katalog-komisi"
          aria-labelledby="judul-katalog"
          className="mt-12"
        >
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2
                id="judul-katalog"
                className="m-0 font-serif text-xl font-bold text-ink sm:text-2xl"
              >
                Katalog komisi aktif
              </h2>
              <p className="mt-1 mb-0 text-xs text-ink-muted">
                Etalase contoh untuk pratinjau alur pemesanan ({filteredCatalog.length} layanan tampil).
              </p>
            </div>

            <Link
              href="/explore"
              className="inline-flex min-h-11 items-center rounded-control px-3 text-xs font-semibold text-soga no-underline hover:underline"
            >
              Filter harga &amp; lisensi lengkap
            </Link>
          </div>

          {/* Bilah Filter Frosted Glass yang Rapi (Radius Berhierarki) */}
          <GlassBar
            rounded="sheet"
            className="flex flex-col gap-3 p-3 sm:p-4"
          >
            <div
              role="group"
              aria-label="Filter kategori komisi"
              className="flex flex-wrap items-center gap-1.5"
            >
              {CATEGORIES.map((cat) => {
                const active = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSelectedCategory(cat.id)}
                    className={[
                      "min-h-11 rounded-control px-3.5 text-xs font-semibold transition-colors",
                      active
                        ? "kreiya-glossy-soga text-soga-ink"
                        : "text-ink-muted hover:bg-subtle/70 hover:text-ink",
                    ].join(" ")}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-hairline pt-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  aria-pressed={openOnly}
                  onClick={() => setOpenOnly((v) => !v)}
                  className={[
                    "min-h-11 rounded-control px-3.5 text-xs font-semibold transition-colors",
                    openOnly
                      ? "bg-[#215C38] text-[#FAF6F0]"
                      : "kreiya-glass-control text-ink hover:bg-subtle/80",
                  ].join(" ")}
                >
                  {openOnly ? "Hanya slot buka" : "Semua status slot"}
                </button>

                <button
                  type="button"
                  aria-pressed={verifiedOnly}
                  onClick={() => setVerifiedOnly((v) => !v)}
                  className={[
                    "min-h-11 rounded-control px-3.5 text-xs font-semibold transition-colors",
                    verifiedOnly
                      ? "bg-tarum text-tarum-ink"
                      : "kreiya-glass-control text-ink hover:bg-subtle/80",
                  ].join(" ")}
                >
                  {verifiedOnly ? "Kreator terverifikasi" : "Semua kreator"}
                </button>

                {hasActiveFilters ? (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="min-h-11 rounded-control px-3 text-xs font-semibold text-soga underline"
                  >
                    Reset filter
                  </button>
                ) : null}
              </div>

              <div className="flex items-center gap-2">
                <label
                  htmlFor="urutan-katalog"
                  className="text-xs text-ink-muted"
                >
                  Urutkan:
                </label>
                <select
                  id="urutan-katalog"
                  value={sortMode}
                  onChange={(e) => setSortMode(e.target.value as SortMode)}
                  className="kreiya-glass-control min-h-11 rounded-control px-3 text-xs font-semibold text-ink"
                >
                  <option value="popular">Populer</option>
                  <option value="latest">Terbaru</option>
                  <option value="price_asc">Harga terendah</option>
                </select>
              </div>
            </div>
          </GlassBar>

          {/* Grid Katalog */}
          <div className="mt-5">
            {filteredCatalog.length === 0 ? (
              <DataStateView
                state="empty"
                title="Belum ada layanan yang cocok dengan filter ini"
                description="Coba ubah kata pencarian, pilih semua kategori, atau matikan filter status slot."
                actionLabel="Reset semua filter"
                onAction={resetFilters}
              />
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {filteredCatalog.map((item) => {
                  const creator = CREATORS[item.creatorId];
                  const isSaved = Boolean(savedIds[item.id]);

                  return (
                    <SurfaceCard
                      key={item.id}
                      as="article"
                      className="group flex flex-col justify-between overflow-hidden p-3"
                    >
                      <div>
                        <div className="relative">
                          <button
                            type="button"
                            onClick={() => {
                              setActiveListing(item);
                              setLicenseChoice("personal");
                            }}
                            aria-label={`Lihat rincian ${item.title}`}
                            className="block w-full border-0 bg-transparent p-0 text-left"
                          >
                            <CommissionSpecFrame item={item} />
                          </button>

                          <button
                            type="button"
                            aria-pressed={isSaved}
                            aria-label={
                              isSaved
                                ? `Hapus ${item.title} dari simpanan`
                                : `Simpan ${item.title}`
                            }
                            onClick={() => toggleBookmark(item.id)}
                            className="kreiya-glass-control absolute right-2 bottom-2 inline-flex min-h-11 min-w-11 items-center justify-center rounded-control text-ink hover:bg-surface"
                          >
                            <svg
                              width="15"
                              height="15"
                              viewBox="0 0 16 16"
                              fill={isSaved ? "var(--accent-soga)" : "none"}
                              aria-hidden="true"
                            >
                              <path
                                d="M4 2.75H12V13.5L8 10.6L4 13.5V2.75Z"
                                stroke={
                                  isSaved
                                    ? "var(--accent-soga)"
                                    : "currentColor"
                                }
                                strokeWidth="1.6"
                                strokeLinejoin="round"
                              />
                            </svg>
                          </button>
                        </div>

                        <h3 className="mt-3 mb-0 text-sm leading-snug font-bold text-ink">
                          <button
                            type="button"
                            onClick={() => {
                              setActiveListing(item);
                              setLicenseChoice("personal");
                            }}
                            className="line-clamp-2 min-h-11 w-full text-left font-bold text-ink hover:text-soga"
                          >
                            {item.title}
                          </button>
                        </h3>

                        <p className="mt-1 mb-0 text-[11px] text-ink-muted">
                          Estimasi {item.deliveryDays} hari · {item.revisions}x
                          revisi
                        </p>
                      </div>

                      <div className="mt-3 flex items-center justify-between gap-2 border-t border-hairline pt-2.5">
                        <Link
                          href={`/kreator/${creator.id}`}
                          className="flex min-w-0 items-center gap-1.5 text-xs font-semibold text-ink-muted no-underline hover:text-ink"
                        >
                          <span
                            aria-hidden="true"
                            className={[
                              "inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[10px] font-bold",
                              creator.badgeColor,
                            ].join(" ")}
                          >
                            {creator.initials}
                          </span>
                          <span className="truncate">{creator.handle}</span>
                        </Link>
                        <span className="shrink-0 font-mono text-xs font-bold text-ink">
                          {formatIdr(item.price)}
                        </span>
                      </div>
                    </SurfaceCard>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* 3. Ajakan Pembukaan Studio Kreator (Copy Asli Kreiya, Tanpa Tiruan VGen) */}
        <section aria-labelledby="judul-studio-cta" className="mt-12">
          <GlassBar
            rounded="sheet"
            className="flex flex-col items-start justify-between gap-4 px-5 py-5 sm:flex-row sm:items-center sm:px-7"
          >
            <div>
              <h2
                id="judul-studio-cta"
                className="m-0 font-serif text-lg font-bold text-ink sm:text-xl"
              >
                Buka etalase komisi dengan kontrak dan kuota slot yang jelas
              </h2>
              <p className="mt-1 mb-0 max-w-2xl text-xs leading-relaxed text-ink-muted sm:text-sm">
                Atur jumlah slot terbuka sendiri, terima pencairan bertahap dari
                escrow Midtrans, dan unggah bukti proses privat dengan batas
                simpan otomatis 30 hari sesuai UU PDP.
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              <Link
                href="/studio"
                className="kreiya-glossy-soga inline-flex min-h-11 items-center rounded-control px-5 text-sm font-semibold text-soga-ink no-underline"
              >
                Buka Studio Kreator
              </Link>
              <Link
                href="/ketentuan"
                className="kreiya-glass-control inline-flex min-h-11 items-center rounded-control px-4 text-sm font-semibold text-ink no-underline hover:bg-subtle/80"
              >
                Skema biaya
              </Link>
            </div>
          </GlassBar>
        </section>
      </main>

      {/* Footer Ringkas dengan Tautan Nyata */}
      <footer className="mt-8 border-t border-hairline px-3 pb-8 sm:px-6">
        <div className="mx-auto mt-6 flex max-w-7xl flex-col items-start justify-between gap-3 text-xs text-ink-muted sm:flex-row sm:items-center">
          <span>
            <strong className="font-serif text-sm text-ink">Kreiya</strong> ·
            Marketplace komisi seni karya manusia Indonesia
          </span>

          <nav
            aria-label="Tautan bawah"
            className="flex flex-wrap items-center gap-1"
          >
            <Link
              href="/explore"
              className="inline-flex min-h-11 items-center rounded-control px-2.5 font-semibold text-ink no-underline hover:text-soga"
            >
              Eksplorasi
            </Link>
            <Link
              href="/showcase"
              className="inline-flex min-h-11 items-center rounded-control px-2.5 font-semibold text-ink no-underline hover:text-soga"
            >
              Showcase
            </Link>
            <Link
              href="/b2b"
              className="inline-flex min-h-11 items-center rounded-control px-2.5 font-semibold text-ink no-underline hover:text-soga"
            >
              B2B 12%
            </Link>
            <Link
              href="/pro"
              className="inline-flex min-h-11 items-center rounded-control px-2.5 font-semibold text-ink no-underline hover:text-soga"
            >
              Kreator Pro
            </Link>
            <Link
              href="/studio"
              className="inline-flex min-h-11 items-center rounded-control px-2.5 font-semibold text-ink no-underline hover:text-soga"
            >
              Studio
            </Link>
            <Link
              href="/orders/KRY-2026-001"
              className="inline-flex min-h-11 items-center rounded-control px-2.5 font-semibold text-ink no-underline hover:text-soga"
            >
              Workspace Order
            </Link>
            <Link
              href="/curator"
              className="inline-flex min-h-11 items-center rounded-control px-2.5 font-semibold text-ink no-underline hover:text-soga"
            >
              Kurator
            </Link>
            <Link
              href="/ketentuan"
              className="inline-flex min-h-11 items-center rounded-control px-2.5 font-semibold text-ink no-underline hover:text-soga"
            >
              Ketentuan &amp; HKI
            </Link>
          </nav>
        </div>
      </footer>

      {/* MODAL 1: Rincian Layanan & Simulasi Lisensi -> Mengarah ke Form Brief Nyata */}
      <StudioDialog
        open={Boolean(activeListing)}
        onOpenChange={(open) => {
          if (!open) setActiveListing(null);
        }}
      >
        {activeListing ? (
          <StudioDialogContent
            size="lg"
            title={activeListing.title}
            description={`${CREATORS[activeListing.creatorId].name} (${
              CREATORS[activeListing.creatorId].handle
            }) · Estimasi ${activeListing.deliveryDays} hari · ${
              activeListing.revisions
            }x revisi`}
          >
            <div className="flex flex-col gap-4 text-sm">
              <CommissionSpecFrame item={activeListing} />

              <fieldset className="kreiya-glass-well m-0 rounded-2xl p-3.5">
                <legend className="sr-only">
                  Pilih cakupan lisensi (UU Hak Cipta No. 28/2014)
                </legend>
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-ink">
                    Cakupan lisensi (UU Hak Cipta No. 28/2014)
                  </span>
                  <span className="font-mono text-[11px] text-tarum">
                    Sertifikat PDF + SHA-256
                  </span>
                </div>
                <div className="flex flex-col gap-2">
                  {(Object.keys(LICENSE_OPTIONS) as LicenseChoice[]).map(
                    (key) => {
                      const opt = LICENSE_OPTIONS[key];
                      const isSelected = licenseChoice === key;
                      return (
                        <label
                          key={key}
                          className={[
                            "kreiya-glass-control flex min-h-12 items-center justify-between gap-3 rounded-control px-3.5 py-2.5 text-xs",
                            isSelected
                              ? "border-soga ring-1 ring-soga/40"
                              : "hover:border-strong/50",
                          ].join(" ")}
                        >
                          <span className="flex items-start gap-2.5">
                            <input
                              type="radio"
                              name="pilihan-lisensi"
                              value={key}
                              checked={isSelected}
                              onChange={() => setLicenseChoice(key)}
                              className="mt-0.5 h-4 w-4 accent-soga"
                            />
                            <span>
                              <span className="block font-bold text-ink">
                                {opt.label}
                              </span>
                              <span className="text-ink-muted">{opt.note}</span>
                            </span>
                          </span>
                          <span className="shrink-0 font-mono font-bold text-ink">
                            +{formatIdr(opt.extra)}
                          </span>
                        </label>
                      );
                    }
                  )}
                </div>
              </fieldset>

              <div className="kreiya-glass-well flex flex-col gap-1.5 rounded-2xl px-4 py-3.5 text-xs">
                <div className="flex items-center justify-between text-ink-muted">
                  <span>Nilai komisi dan lisensi</span>
                  <span className="font-mono font-semibold text-ink">
                    {formatIdr(activeSubtotal)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-ink-muted">
                  <span>Biaya layanan pembeli (3%, min. Rp3.000)</span>
                  <span className="font-mono font-semibold text-ink">
                    {formatIdr(buyerServiceFee)}
                  </span>
                </div>
                <div className="mt-1 flex items-center justify-between border-t border-hairline pt-2">
                  <span className="font-bold text-ink">
                    Estimasi total sebelum MDR kanal bayar
                  </span>
                  <span className="font-mono text-base font-bold text-soga">
                    {formatIdr(activeTotalEscrow)}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
                <Link
                  href={`/kreator/${activeListing.creatorId}`}
                  className="inline-flex min-h-11 items-center rounded-control px-3 text-xs font-semibold text-tarum no-underline hover:underline"
                >
                  Lihat profil {CREATORS[activeListing.creatorId].handle}
                </Link>
                <div className="flex flex-wrap gap-2">
                  <StudioDialogClose asChild>
                    <Button variant="secondary">Tutup</Button>
                  </StudioDialogClose>
                  <Button variant="primary" asChild>
                    <Link
                      href={`/brief/${activeListing.id}`}
                      className="no-underline"
                    >
                      Lanjut isi brief komisi
                    </Link>
                  </Button>
                </div>
              </div>
            </div>
          </StudioDialogContent>
        ) : null}
      </StudioDialog>

      {/* MODAL 2: Panduan Alur Escrow & HKI */}
      <StudioDialog open={escrowGuideOpen} onOpenChange={setEscrowGuideOpen}>
        <StudioDialogContent
          size="lg"
          title="Alur escrow bertahap dan proteksi HKI"
          description="Bagaimana Kreiya mengamankan pembayaran pembeli dan hasil kerja kreator."
        >
          <ol className="m-0 flex list-none flex-col gap-2.5 p-0 text-sm text-ink">
            <li className="kreiya-glass-well rounded-control p-3.5">
              <strong className="block text-xs font-bold text-ink">
                1. Pilih slot terbuka dan cakupan lisensi di awal
              </strong>
              <p className="mt-1 mb-0 text-xs leading-relaxed text-ink-muted">
                Slot layanan dikunci saat kreator menerima brief. Pembeli
                memilih lisensi Personal, Komersial Standar, atau Eksklusif
                sesuai UU Hak Cipta No. 28/2014.
              </p>
            </li>
            <li className="kreiya-glass-well rounded-control p-3.5">
              <strong className="block text-xs font-bold text-ink">
                2. Dana ditahan Midtrans dan cair per milestone (30% · 30% · 40%)
              </strong>
              <p className="mt-1 mb-0 text-xs leading-relaxed text-ink-muted">
                Persetujuan Sketsa (Milestone 1) mengunci pembatalan sepihak
                agar waktu kerja kreator terlindungi, lalu sisa dana cair saat
                Lineart dan Final disetujui.
              </p>
            </li>
            <li className="kreiya-glass-well rounded-control p-3.5">
              <strong className="block text-xs font-bold text-ink">
                3. Verifikasi bukti proses dan sertifikat SHA-256
              </strong>
              <p className="mt-1 mb-0 text-xs leading-relaxed text-ink-muted">
                Milestone final menyertakan bukti proses privat berbatas simpan
                30 hari (UU PDP) dan menerbitkan sertifikat lisensi PDF dengan
                sidik jari SHA-256.
              </p>
            </li>
          </ol>
          <div className="mt-5 flex flex-wrap justify-between gap-2">
            <Link
              href="/ketentuan"
              className="inline-flex min-h-11 items-center rounded-control px-3 text-xs font-semibold text-tarum no-underline hover:underline"
            >
              Baca ketentuan lengkap
            </Link>
            <StudioDialogClose asChild>
              <Button variant="primary">Mengerti</Button>
            </StudioDialogClose>
          </div>
        </StudioDialogContent>
      </StudioDialog>
    </div>
  );
}
