"use client";

import React, { useMemo, useState } from "react";
import { GlassBar } from "@/components/glass/GlassBar";
import { GlassNavBar } from "@/components/glass/GlassNavBar";
import { Button } from "@/components/ui/Button";
import { DataStateView } from "@/components/ui/DataStateView";
import { InputField } from "@/components/ui/InputField";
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
  | "stream"
  | "splash"
  | "nusantara"
  | "sketsa";

type SortMode = "popular" | "latest" | "random";
type ViewState = "ready" | "loading" | "error";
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
  tags: string[];
  price: number;
  slotStatus: "OPEN" | "WAITLIST";
  openSlots: number;
  deliveryDays: number;
  revisions: number;
  featuredRow?: boolean;
  orderIndex: number;
  artVariant:
    | "rose-alchemist"
    | "crimson-ink"
    | "twilight-ridge"
    | "soga-mandala"
    | "vtuber-sheet"
    | "emote-pack"
    | "chibi-duo"
    | "sepia-lineart";
}

const CREATORS: Record<string, CreatorInfo> = {
  arasati: {
    id: "arasati",
    name: "Arasati",
    handle: "@arasati",
    initials: "AR",
    badgeColor: "bg-[#9B3E34] text-[#FAF6F0]",
    verified: true,
  },
  damar: {
    id: "damar",
    name: "Damar Garis",
    handle: "@damar.garis",
    initials: "DG",
    badgeColor: "bg-[#283845] text-[#FAF6F0]",
    verified: true,
  },
  maya: {
    id: "maya",
    name: "Maya Studio",
    handle: "@maya.studio",
    initials: "MS",
    badgeColor: "bg-[#7A4E3D] text-[#FAF6F0]",
    verified: true,
  },
  kala: {
    id: "kala",
    name: "Kala Kriya",
    handle: "@kala.kriya",
    initials: "KK",
    badgeColor: "bg-[#35524A] text-[#FAF6F0]",
    verified: true,
  },
  senja: {
    id: "senja",
    name: "Tinta Senja",
    handle: "@tinta.senja",
    initials: "TS",
    badgeColor: "bg-[#6E4552] text-[#FAF6F0]",
    verified: false,
  },
  rupa: {
    id: "rupa",
    name: "Rupa Lokal",
    handle: "@rupa.lokal",
    initials: "RL",
    badgeColor: "bg-[#5C4A38] text-[#FAF6F0]",
    verified: true,
  },
};

const COMMISSIONS: CommissionItem[] = [
  {
    id: "k-01",
    creatorId: "arasati",
    title: "Ilustrasi Karakter Render Penuh & Pencahayaan Hangat",
    category: "ilustrasi",
    tags: ["oc", "vtuber", "splash-art"],
    price: 450_000,
    slotStatus: "OPEN",
    openSlots: 2,
    deliveryDays: 8,
    revisions: 2,
    featuredRow: true,
    orderIndex: 1,
    artVariant: "rose-alchemist",
  },
  {
    id: "k-02",
    creatorId: "damar",
    title: "Ilustrasi Monokrom Tinta & Aksen Merah Dramatis",
    category: "sketsa",
    tags: ["monokrom", "oc", "lineart"],
    price: 320_000,
    slotStatus: "OPEN",
    openSlots: 3,
    deliveryDays: 6,
    revisions: 2,
    featuredRow: true,
    orderIndex: 2,
    artVariant: "crimson-ink",
  },
  {
    id: "k-03",
    creatorId: "maya",
    title: "Model Karakter Live2D Ready-to-Rig (PSD Terpisah)",
    category: "avatar2d",
    tags: ["vtuber", "oc"],
    price: 1_450_000,
    slotStatus: "OPEN",
    openSlots: 1,
    deliveryDays: 14,
    revisions: 3,
    featuredRow: true,
    orderIndex: 3,
    artVariant: "vtuber-sheet",
  },
  {
    id: "k-04",
    creatorId: "kala",
    title: "Potret Editorial Ornamen Surya & Batik Nusantara",
    category: "nusantara",
    tags: ["nusantara", "splash-art"],
    price: 580_000,
    slotStatus: "OPEN",
    openSlots: 2,
    deliveryDays: 9,
    revisions: 2,
    featuredRow: true,
    orderIndex: 4,
    artVariant: "soga-mandala",
  },
  {
    id: "k-05",
    creatorId: "rupa",
    title: "Background Senja & Splash Art Latar Cerita",
    category: "splash",
    tags: ["splash-art", "vtuber"],
    price: 650_000,
    slotStatus: "WAITLIST",
    openSlots: 0,
    deliveryDays: 10,
    revisions: 2,
    orderIndex: 5,
    artVariant: "twilight-ridge",
  },
  {
    id: "k-06",
    creatorId: "maya",
    title: "Paket 6 Emote Ekspresi Stream & Discord",
    category: "emote",
    tags: ["emote", "vtuber", "chibi"],
    price: 380_000,
    slotStatus: "OPEN",
    openSlots: 4,
    deliveryDays: 7,
    revisions: 2,
    orderIndex: 6,
    artVariant: "emote-pack",
  },
  {
    id: "k-07",
    creatorId: "senja",
    title: "Chibi Couple Akrilik & Stiker Komunitas",
    category: "stream",
    tags: ["chibi", "oc"],
    price: 220_000,
    slotStatus: "OPEN",
    openSlots: 3,
    deliveryDays: 5,
    revisions: 2,
    orderIndex: 7,
    artVariant: "chibi-duo",
  },
  {
    id: "k-08",
    creatorId: "damar",
    title: "Sketsa Bust-Up Sepia & Studi Ekspresi Karakter",
    category: "sketsa",
    tags: ["lineart", "oc", "monokrom"],
    price: 150_000,
    slotStatus: "OPEN",
    openSlots: 3,
    deliveryDays: 4,
    revisions: 2,
    orderIndex: 8,
    artVariant: "sepia-lineart",
  },
];

const CATEGORIES: {
  id: CategoryId;
  label: string;
  dotGradient: string;
}[] = [
  {
    id: "all",
    label: "Semua Kategori",
    dotGradient: "from-[#C87D64] to-[#8F352C]",
  },
  {
    id: "ilustrasi",
    label: "Ilustrasi Karakter",
    dotGradient: "from-[#D99B78] to-[#9E4738]",
  },
  {
    id: "avatar2d",
    label: "Avatar 2D & VTuber",
    dotGradient: "from-[#7BA7C2] to-[#2B4C63]",
  },
  {
    id: "emote",
    label: "Emote + Badge",
    dotGradient: "from-[#D4A76A] to-[#8C5E32]",
  },
  {
    id: "stream",
    label: "Aset Stream & Chibi",
    dotGradient: "from-[#C98E88] to-[#7D4346]",
  },
  {
    id: "splash",
    label: "Splash Art & Latar",
    dotGradient: "from-[#88A894] to-[#3B5949]",
  },
  {
    id: "nusantara",
    label: "Motif Nusantara",
    dotGradient: "from-[#C9965B] to-[#734822]",
  },
  {
    id: "sketsa",
    label: "Sketsa & Lineart",
    dotGradient: "from-[#B5A89A] to-[#594E45]",
  },
];

const TAG_PILLS = [
  "semua",
  "oc",
  "vtuber",
  "monokrom",
  "chibi",
  "nusantara",
  "splash-art",
  "emote",
  "lineart",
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
    label: "Komersial",
    extra: 250_000,
    note: "Stream monetisasi, VTuber, & produk UMKM",
  },
  exclusive: {
    label: "Eksklusif",
    extra: 1_200_000,
    note: "Hak pakai komersial eksklusif (UU HC No. 28/2014)",
  },
};

function formatIdr(amount: number): string {
  return `IDR ${Math.round(amount).toLocaleString("id-ID")}`;
}

function VerifiedShield({ className = "" }: { className?: string }) {
  return (
    <span
      title="Kreator Terverifikasi Human-Made"
      aria-label="Terverifikasi Human-Made"
      className={[
        "inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-white/30 bg-[#2B6E44] text-[#FAF6F0] shadow-sm",
        className,
      ].join(" ")}
    >
      <svg
        width="12"
        height="12"
        viewBox="0 0 16 16"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M8 1.8L13 3.8V7.8C13 11 10.8 13.4 8 14.4C5.2 13.4 3 11 3 7.8V3.8L8 1.8Z"
          stroke="currentColor"
          strokeWidth="1.6"
        />
        <path
          d="M5.6 8.1L7.3 9.8L10.6 6.4"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

function ArtworkCanvas({
  variant,
  title,
  aspect = "portrait",
}: {
  variant: CommissionItem["artVariant"];
  title: string;
  aspect?: "portrait" | "landscape";
}) {
  const isPortrait = aspect === "portrait";
  const w = isPortrait ? 360 : 420;
  const h = isPortrait ? 460 : 280;

  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      width={w}
      height={h}
      role="img"
      aria-label={`Pratinjau contoh kanvas: ${title}`}
      className={[
        "block h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]",
        isPortrait ? "aspect-[3/4]" : "aspect-[15/10]",
      ].join(" ")}
    >
      {variant === "rose-alchemist" ? (
        <g>
          <defs>
            <linearGradient id={`ra-${aspect}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#6D3B47" />
              <stop offset="52%" stopColor="#C47D7F" />
              <stop offset="100%" stopColor="#2F2127" />
            </linearGradient>
          </defs>
          <rect width={w} height={h} fill={`url(#ra-${aspect})`} />
          <circle
            cx={w * 0.68}
            cy={h * 0.28}
            r={w * 0.34}
            fill="#F7D6C4"
            fillOpacity="0.28"
          />
          {/* Stylized character silhouette & warm lighting */}
          <path
            d={`M${w * 0.16} ${h} C${w * 0.2} ${h * 0.66}, ${w * 0.36} ${
              h * 0.54
            }, ${w * 0.52} ${h * 0.54} C${w * 0.7} ${h * 0.54}, ${w * 0.84} ${
              h * 0.68
            }, ${w * 0.88} ${h} Z`}
            fill="#332026"
          />
          <circle cx={w * 0.52} cy={h * 0.38} r={w * 0.19} fill="#F2D7C9" />
          <path
            d={`M${w * 0.3} ${h * 0.42} C${w * 0.28} ${h * 0.18}, ${w * 0.74} ${
              h * 0.16
            }, ${w * 0.76} ${h * 0.45} C${w * 0.68} ${h * 0.31}, ${w * 0.38} ${
              h * 0.3
            }, ${w * 0.3} ${h * 0.42} Z`}
            fill="#9E4856"
          />
          <rect
            x={w * 0.64}
            y={h * 0.54}
            width={w * 0.14}
            height={h * 0.24}
            rx="14"
            transform={`rotate(-16 ${w * 0.7} ${h * 0.65})`}
            fill="#F7C5B8"
            fillOpacity="0.82"
            stroke="#FFF4EC"
            strokeWidth="2"
          />
        </g>
      ) : null}

      {variant === "crimson-ink" ? (
        <g>
          <rect width={w} height={h} fill="#ECE7E1" />
          {/* Dynamic diagonal crimson ink slash */}
          <path
            d={`M0 ${h * 0.3} L${w} ${h * 0.04} L${w} ${h * 0.22} L0 ${
              h * 0.48
            } Z`}
            fill="#9E2A2B"
          />
          <path
            d={`M0 ${h * 0.76} L${w} ${h * 0.54} L${w} ${h} L0 ${h} Z`}
            fill="#1D1B1E"
          />
          <circle
            cx={w * 0.52}
            cy={h * 0.42}
            r={w * 0.22}
            fill="#272428"
          />
          <circle
            cx={w * 0.52}
            cy={h * 0.42}
            r={w * 0.16}
            fill="#DFD8CF"
          />
          <path
            d={`M${w * 0.22} ${h} L${w * 0.38} ${h * 0.58} L${w * 0.68} ${
              h * 0.58
            } L${w * 0.82} ${h} Z`}
            fill="#161517"
            stroke="#9E2A2B"
            strokeWidth="3"
          />
        </g>
      ) : null}

      {variant === "vtuber-sheet" ? (
        <g>
          <defs>
            <linearGradient id={`vt-${aspect}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#2A3E4C" />
              <stop offset="100%" stopColor="#1B252E" />
            </linearGradient>
          </defs>
          <rect width={w} height={h} fill={`url(#vt-${aspect})`} />
          <rect
            x={w * 0.08}
            y={h * 0.08}
            width={w * 0.84}
            height={h * 0.84}
            rx="16"
            fill="none"
            stroke="#84BCE0"
            strokeOpacity="0.35"
            strokeDasharray="6 6"
          />
          <circle cx={w * 0.42} cy={h * 0.36} r={w * 0.17} fill="#EBD8C8" />
          <path
            d={`M${w * 0.22} ${h * 0.88} C${w * 0.25} ${h * 0.58}, ${
              w * 0.59
            } ${h * 0.58}, ${w * 0.62} ${h * 0.88} Z`}
            fill="#567C94"
          />
          {/* Expression reference circles on right */}
          <circle cx={w * 0.76} cy={h * 0.28} r={w * 0.08} fill="#D98B72" />
          <circle cx={w * 0.76} cy={h * 0.48} r={w * 0.08} fill="#84BCE0" />
          <circle cx={w * 0.76} cy={h * 0.68} r={w * 0.08} fill="#C9B28B" />
        </g>
      ) : null}

      {variant === "soga-mandala" ? (
        <g>
          <defs>
            <linearGradient id={`sm-${aspect}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#3B2722" />
              <stop offset="100%" stopColor="#1E1716" />
            </linearGradient>
          </defs>
          <rect width={w} height={h} fill={`url(#sm-${aspect})`} />
          <circle
            cx={w * 0.5}
            cy={h * 0.44}
            r={w * 0.34}
            fill="none"
            stroke="#D99B6C"
            strokeOpacity="0.55"
            strokeWidth="2"
          />
          <circle
            cx={w * 0.5}
            cy={h * 0.44}
            r={w * 0.25}
            fill="none"
            stroke="#D99B6C"
            strokeOpacity="0.4"
            strokeDasharray="5 5"
            strokeWidth="1.5"
          />
          <path
            d={`M${w * 0.5} ${h * 0.14} L${w * 0.6} ${h * 0.36} L${w * 0.84} ${
              h * 0.44
            } L${w * 0.6} ${h * 0.52} L${w * 0.5} ${h * 0.74} L${w * 0.4} ${
              h * 0.52
            } L${w * 0.16} ${h * 0.44} L${w * 0.4} ${h * 0.36} Z`}
            fill="#B5543F"
            fillOpacity="0.55"
            stroke="#F0C9A6"
            strokeWidth="1.8"
          />
        </g>
      ) : null}

      {variant === "twilight-ridge" ? (
        <g>
          <defs>
            <linearGradient id={`tr-${aspect}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#4A3839" />
              <stop offset="55%" stopColor="#B87A5E" />
              <stop offset="100%" stopColor="#261E1D" />
            </linearGradient>
          </defs>
          <rect width={w} height={h} fill={`url(#tr-${aspect})`} />
          <circle cx={w * 0.66} cy={h * 0.34} r={w * 0.14} fill="#FAD9B8" fillOpacity="0.82" />
          <path
            d={`M0 ${h * 0.64} L${w * 0.3} ${h * 0.46} L${w * 0.58} ${
              h * 0.58
            } L${w * 0.82} ${h * 0.42} L${w} ${h * 0.54} V${h} H0 Z`}
            fill="#3B2B28"
          />
          <path
            d={`M0 ${h * 0.76} L${w * 0.42} ${h * 0.62} L${w * 0.76} ${
              h * 0.72
            } L${w} ${h * 0.64} V${h} H0 Z`}
            fill="#211817"
          />
        </g>
      ) : null}

      {variant === "emote-pack" ? (
        <g>
          <rect width={w} height={h} fill="#362D2A" />
          {[0, 1, 2, 3].map((i) => {
            const col = i % 2;
            const row = Math.floor(i / 2);
            const boxW = w * 0.34;
            const x = w * 0.12 + col * (boxW + w * 0.08);
            const y = h * 0.16 + row * (boxW + h * 0.07);
            return (
              <g key={i}>
                <rect
                  x={x}
                  y={y}
                  width={boxW}
                  height={boxW}
                  rx="20"
                  fill="#FAF4EC"
                  fillOpacity="0.14"
                  stroke="#FAF4EC"
                  strokeOpacity="0.3"
                />
                <circle
                  cx={x + boxW / 2}
                  cy={y + boxW / 2}
                  r={boxW * 0.31}
                  fill={i % 2 === 0 ? "#D68269" : "#7CB3D6"}
                />
              </g>
            );
          })}
        </g>
      ) : null}

      {variant === "chibi-duo" ? (
        <g>
          <defs>
            <linearGradient id={`cd-${aspect}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#DEC8B4" />
              <stop offset="100%" stopColor="#B88E76" />
            </linearGradient>
          </defs>
          <rect width={w} height={h} fill={`url(#cd-${aspect})`} />
          <circle cx={w * 0.37} cy={h * 0.42} r={w * 0.15} fill="#5C3B33" />
          <rect
            x={w * 0.26}
            y={h * 0.56}
            width={w * 0.22}
            height={h * 0.24}
            rx="22"
            fill="#9B3E34"
          />
          <circle cx={w * 0.65} cy={h * 0.45} r={w * 0.14} fill="#2F4654" />
          <rect
            x={w * 0.55}
            y={h * 0.58}
            width={w * 0.2}
            height={h * 0.22}
            rx="20"
            fill="#436375"
          />
        </g>
      ) : null}

      {variant === "sepia-lineart" ? (
        <g>
          <rect width={w} height={h} fill="#EAE1D3" />
          <g stroke="#3F342C" fill="none" strokeLinecap="round">
            <circle
              cx={w * 0.5}
              cy={h * 0.42}
              r={w * 0.28}
              strokeWidth="1.5"
              strokeDasharray="6 5"
            />
            <circle cx={w * 0.5} cy={h * 0.38} r={w * 0.17} strokeWidth="2.5" />
            <path
              d={`M${w * 0.24} ${h * 0.84} C${w * 0.3} ${h * 0.6}, ${w * 0.7} ${
                h * 0.6
              }, ${w * 0.76} ${h * 0.84}`}
              strokeWidth="2.5"
            />
          </g>
        </g>
      ) : null}
    </svg>
  );
}

export function KreiyaMarketplaceHome() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<CategoryId>("all");
  const [selectedTag, setSelectedTag] = useState<string>("semua");
  const [sortMode, setSortMode] = useState<SortMode>("popular");
  const [openOnly, setOpenOnly] = useState(false);
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [savedOnly, setSavedOnly] = useState(false);
  const [viewState, setViewState] = useState<ViewState>("ready");
  const [savedIds, setSavedIds] = useState<Record<string, boolean>>({});

  // Modals
  const [activeListing, setActiveListing] = useState<CommissionItem | null>(
    null
  );
  const [licenseChoice, setLicenseChoice] = useState<LicenseChoice>("personal");
  const [briefNotice, setBriefNotice] = useState<string | null>(null);

  const [escrowGuideOpen, setEscrowGuideOpen] = useState(false);
  const [creatorModalOpen, setCreatorModalOpen] = useState(false);
  const [creatorHandleInput, setCreatorHandleInput] = useState("");
  const [creatorFormState, setCreatorFormState] = useState<{
    error?: string;
    ok?: string;
  }>({});

  const savedCount = Object.values(savedIds).filter(Boolean).length;

  const toggleBookmark = (id: string) => {
    setSavedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const featuredServices = useMemo(
    () => COMMISSIONS.filter((c) => c.featuredRow),
    []
  );

  const filteredDiscovery = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const base = COMMISSIONS.filter((item) => {
      const creator = CREATORS[item.creatorId];
      if (selectedCategory !== "all" && item.category !== selectedCategory) {
        return false;
      }
      if (selectedTag !== "semua" && !item.tags.includes(selectedTag)) {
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
          `${item.title} ${creator.name} ${creator.handle} ${item.tags.join(" ")}`.toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });

    if (sortMode === "latest") {
      return [...base].sort((a, b) => b.orderIndex - a.orderIndex);
    }
    if (sortMode === "random") {
      return [...base].sort((a, b) => a.price - b.price);
    }
    return base;
  }, [
    searchQuery,
    selectedCategory,
    selectedTag,
    openOnly,
    verifiedOnly,
    savedOnly,
    savedIds,
    sortMode,
  ]);

  const resetFilters = () => {
    setSearchQuery("");
    setSelectedCategory("all");
    setSelectedTag("semua");
    setOpenOnly(false);
    setVerifiedOnly(false);
    setSavedOnly(false);
    setViewState("ready");
  };

  const handleCreatorSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = creatorHandleInput.trim();
    if (!/^@[a-z0-9._]{3,20}$/.test(cleaned)) {
      setCreatorFormState({
        error:
          "Awali dengan @ diikuti 3 sampai 20 huruf kecil atau angka (contoh: @arasati).",
      });
      return;
    }
    setCreatorFormState({
      ok: `Handle ${cleaned} tersedia untuk pendaftaran Studio Kreator.`,
    });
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
      {/* Ambient Luminous Orbs for Liquid Glass Optical Refraction */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      >
        <div
          className="kreiya-ambient-orb absolute -top-28 -left-24 h-[26rem] w-[26rem] rounded-full opacity-35 blur-[110px]"
          style={{ background: "var(--accent-soga)" }}
        />
        <div
          className="kreiya-ambient-orb absolute top-1/4 -right-28 h-[24rem] w-[24rem] rounded-full opacity-25 blur-[120px]"
          style={{
            background: "var(--core-tarum)",
            animationDelay: "-6s",
          }}
        />
        <div
          className="kreiya-ambient-orb absolute -bottom-32 left-1/3 h-[22rem] w-[22rem] rounded-full opacity-20 blur-[110px]"
          style={{
            background: "var(--accent-soga)",
            animationDelay: "-11s",
          }}
        />
      </div>

      {/* VGen-inspired Floating Frosted Glass Navbar */}
      <GlassNavBar
        savedCount={savedCount}
        showingSavedOnly={savedOnly}
        onFilterSavedOnly={() => {
          setSavedOnly((prev) => !prev);
          document
            .getElementById("eksplorasi-karya")
            ?.scrollIntoView({ behavior: "smooth" });
        }}
        onOpenBecomeCreator={() => {
          setCreatorFormState({});
          setCreatorModalOpen(true);
        }}
        onOpenEscrowGuide={() => setEscrowGuideOpen(true)}
      />

      <main
        id="konten-utama"
        className="mx-auto max-w-7xl px-3 pt-6 pb-16 sm:px-6 sm:pt-8"
      >
        {/* 1. VGEN HERO: Split Heading + Search Bar, followed by 3 Horizontal Showcase Glass Cards */}
        <section aria-labelledby="judul-hero">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
            <h1
              id="judul-hero"
              className="m-0 font-serif text-[clamp(1.75rem,3.6vw,2.65rem)] leading-[1.15] font-bold tracking-tight text-ink"
            >
              Demi karya asli tangan manusia
            </h1>

            <search className="relative w-full md:max-w-md">
              <label htmlFor="cari-utama" className="sr-only">
                Cari layanan komisi, tag, atau kreator
              </label>
              <svg
                width="17"
                height="17"
                viewBox="0 0 16 16"
                fill="none"
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-ink-muted"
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
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (viewState !== "ready") setViewState("ready");
                }}
                placeholder="Cari layanan komisi, tag, atau kreator..."
                className="kreiya-liquid-glass min-h-12 w-full rounded-glass-bar pr-10 pl-11 text-sm text-ink placeholder:text-ink-muted"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Bersihkan pencarian"
                  className="absolute top-1/2 right-2.5 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-ink-muted hover:bg-subtle/80 hover:text-ink"
                >
                  ×
                </button>
              ) : null}
            </search>
          </div>

          {/* VGen 3-Up Rounded Artwork Value-Prop Showcase Cards with Liquid Glass Overlays */}
          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
            {/* Showcase Card 1 */}
            <article className="group relative min-h-[14.5rem] overflow-hidden rounded-3xl border border-white/20 shadow-[0_16px_38px_-12px_rgba(24,16,12,0.26)]">
              <div className="absolute inset-0">
                <ArtworkCanvas
                  variant="rose-alchemist"
                  title="Dibuat untuk kreator"
                  aspect="landscape"
                />
              </div>
              <span className="kreiya-hero-glass absolute top-3 right-3 rounded-glass-bar px-3 py-1 text-xs font-semibold text-[#FAF6F0]">
                @arasati · Contoh
              </span>
              <div className="kreiya-hero-glass absolute right-3 bottom-3 left-3 rounded-2xl p-4">
                <h2 className="m-0 font-serif text-lg font-bold text-[#FAF6F0]">
                  Dibuat untuk kreator
                </h2>
                <p className="mt-1 mb-0 text-xs leading-relaxed text-[#EAE0D5]">
                  Kelola slot komisi, persetujuan sketsa, dan pencairan Midtrans
                  dalam satu ruang kerja.
                </p>
              </div>
            </article>

            {/* Showcase Card 2 */}
            <article className="group relative min-h-[14.5rem] overflow-hidden rounded-3xl border border-white/20 shadow-[0_16px_38px_-12px_rgba(24,16,12,0.26)]">
              <div className="absolute inset-0">
                <ArtworkCanvas
                  variant="crimson-ink"
                  title="Tanpa Generative AI"
                  aspect="landscape"
                />
              </div>
              <span className="kreiya-hero-glass absolute top-3 right-3 rounded-glass-bar px-3 py-1 text-xs font-semibold text-[#FAF6F0]">
                @damar.garis · Contoh
              </span>
              <div className="kreiya-hero-glass absolute right-3 bottom-3 left-3 rounded-2xl p-4">
                <h2 className="m-0 font-serif text-lg font-bold text-[#FAF6F0]">
                  100% Tanpa Generative AI
                </h2>
                <p className="mt-1 mb-0 text-xs leading-relaxed text-[#EAE0D5]">
                  Kreator ber-badge melewati verifikasi bukti proses asli dan
                  perlindungan anti-scraping AI.
                </p>
              </div>
            </article>

            {/* Showcase Card 3 */}
            <article className="group relative min-h-[14.5rem] overflow-hidden rounded-3xl border border-white/20 shadow-[0_16px_38px_-12px_rgba(24,16,12,0.26)]">
              <div className="absolute inset-0">
                <ArtworkCanvas
                  variant="twilight-ridge"
                  title="Escrow & Privasi Terjaga"
                  aspect="landscape"
                />
              </div>
              <span className="kreiya-hero-glass absolute top-3 right-3 rounded-glass-bar px-3 py-1 text-xs font-semibold text-[#FAF6F0]">
                @rupa.lokal · Contoh
              </span>
              <div className="kreiya-hero-glass absolute right-3 bottom-3 left-3 flex items-end justify-between gap-2 rounded-2xl p-4">
                <div>
                  <h2 className="m-0 font-serif text-lg font-bold text-[#FAF6F0]">
                    Escrow & Lisensi HKI
                  </h2>
                  <p className="mt-1 mb-0 text-xs leading-relaxed text-[#EAE0D5]">
                    Dana aman bertahap dengan sertifikat hak pakai resmi.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setEscrowGuideOpen(true)}
                  className="shrink-0 rounded-glass-bar border border-[#FAF6F0]/40 bg-[#FAF6F0]/16 px-3 py-2 text-xs font-bold text-[#FAF6F0] hover:bg-[#FAF6F0]/25"
                >
                  Pelajari
                </button>
              </div>
            </article>
          </div>
        </section>

        {/* 2. VGEN CATEGORY ICON-PILLS ROW */}
        <section aria-label="Kategori layanan komisi" className="mt-8">
          <div className="flex items-center gap-2.5 overflow-x-auto pb-2">
            {CATEGORIES.map((cat) => {
              const active = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setSelectedCategory(cat.id);
                    setViewState("ready");
                  }}
                  className={[
                    "inline-flex min-h-12 shrink-0 items-center gap-2.5 rounded-glass-bar pr-4 pl-2 text-xs font-bold whitespace-nowrap transition-all duration-150 sm:text-sm",
                    active
                      ? "kreiya-glossy-soga text-soga-ink"
                      : "kreiya-liquid-glass text-ink hover:-translate-y-0.5",
                  ].join(" ")}
                >
                  <span
                    aria-hidden="true"
                    className={[
                      "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br shadow-inner",
                      cat.dotGradient,
                    ].join(" ")}
                  >
                    <span className="h-2.5 w-2.5 rounded-full bg-[#FAF6F0]/85" />
                  </span>
                  <span>{cat.label}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* 3. VGEN CURATED HORIZONTAL COMMISSION SERVICES ROW */}
        <section
          id="layanan-pilihan"
          aria-labelledby="judul-pilihan"
          className="mt-9"
        >
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <h2
                id="judul-pilihan"
                className="m-0 font-serif text-xl font-bold text-ink sm:text-2xl"
              >
                Layanan komisi pilihan
              </h2>
              <span className="kreiya-glass-control rounded-glass-bar px-2.5 py-0.5 text-[11px] font-semibold text-ink-muted">
                Contoh etalase
              </span>
            </div>
            <a
              href="#eksplorasi-karya"
              className="kreiya-glass-control inline-flex min-h-11 items-center rounded-glass-bar px-4 text-xs font-bold text-ink no-underline hover:bg-subtle/80"
            >
              Lihat semua di feed
            </a>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {featuredServices.map((item) => {
              const creator = CREATORS[item.creatorId];
              const isSaved = Boolean(savedIds[item.id]);

              return (
                <SurfaceCard
                  key={item.id}
                  as="article"
                  className="group flex flex-col overflow-hidden p-2 transition-transform duration-150 hover:-translate-y-0.5"
                >
                  <div className="relative overflow-hidden rounded-xl">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveListing(item);
                        setLicenseChoice("personal");
                        setBriefNotice(null);
                      }}
                      aria-label={`Lihat rincian ${item.title}`}
                      className="block w-full border-0 bg-transparent p-0 text-left"
                    >
                      <ArtworkCanvas
                        variant={item.artVariant}
                        title={item.title}
                        aspect="landscape"
                      />
                    </button>

                    {/* Top-Left VGen OPEN Pill + Verified Shield */}
                    <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                      <span className="rounded-glass-bar border border-white/30 bg-[#2B6E44] px-2.5 py-0.5 font-mono text-[11px] font-bold tracking-wide text-[#FAF6F0] shadow-sm">
                        {item.slotStatus}
                      </span>
                      {creator.verified ? <VerifiedShield /> : null}
                    </div>

                    {/* Top-Right Frosted Bookmark Button */}
                    <button
                      type="button"
                      aria-pressed={isSaved}
                      aria-label={
                        isSaved
                          ? `Hapus ${item.title} dari simpanan`
                          : `Simpan ${item.title}`
                      }
                      onClick={() => toggleBookmark(item.id)}
                      className="kreiya-liquid-glass absolute top-2 right-2 inline-flex min-h-10 min-w-10 items-center justify-center rounded-xl text-ink hover:bg-surface"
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
                            isSaved ? "var(--accent-soga)" : "currentColor"
                          }
                          strokeWidth="1.6"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </button>
                  </div>

                  <div className="flex flex-1 flex-col justify-between px-1.5 pt-2.5 pb-1">
                    <h3 className="m-0 text-sm leading-snug font-bold text-ink">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveListing(item);
                          setLicenseChoice("personal");
                          setBriefNotice(null);
                        }}
                        className="line-clamp-2 min-h-11 w-full text-left font-bold text-ink hover:text-soga"
                      >
                        {item.title}
                      </button>
                    </h3>

                    <div className="mt-2 flex items-center justify-between gap-2 border-t border-hairline pt-2">
                      <div className="flex min-w-0 items-center gap-1.5">
                        <span
                          aria-hidden="true"
                          className={[
                            "inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-bold",
                            creator.badgeColor,
                          ].join(" ")}
                        >
                          {creator.initials}
                        </span>
                        <span className="truncate text-xs font-semibold text-ink-muted">
                          {creator.handle}
                        </span>
                      </div>
                      <span className="shrink-0 font-mono text-xs font-bold text-ink">
                        {formatIdr(item.price)}+
                      </span>
                    </div>
                  </div>
                </SurfaceCard>
              );
            })}
          </div>
        </section>

        {/* 4. VGEN SUPPORT HUMAN ARTISTS FROSTED CALLOUT STRIP */}
        <section aria-label="Komitmen kreator manusia" className="mt-10">
          <GlassBar
            rounded="sheet"
            className="flex flex-col items-start justify-between gap-4 px-5 py-4 sm:flex-row sm:items-center sm:px-7"
          >
            <div>
              <p className="m-0 font-serif text-base font-bold text-ink sm:text-lg">
                Terima kasih sudah mendukung seniman manusia Indonesia
              </p>
              <p className="mt-0.5 mb-0 text-xs text-ink-muted sm:text-sm">
                Buka etalase berbasis slot, terima pembayaran QRIS & Virtual
                Account via escrow, dan lindungi hak cipta karyamu.
              </p>
            </div>
            <Button
              variant="primary"
              onClick={() => {
                setCreatorFormState({});
                setCreatorModalOpen(true);
              }}
              className="shrink-0 rounded-glass-bar"
            >
              Jadi Kreator+
            </Button>
          </GlassBar>
        </section>

        {/* 5. VGEN DISCOVERY FEED: Sort Tabs + Availability/Verified Toggles + Tag Strip + Tall Portrait Cards */}
        <section
          id="eksplorasi-karya"
          aria-labelledby="judul-eksplorasi"
          className="mt-11"
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2
              id="judul-eksplorasi"
              className="m-0 font-serif text-xl font-bold text-ink sm:text-2xl"
            >
              Eksplorasi komisi ({filteredDiscovery.length})
            </h2>

            {/* Quiet state tester for R-27 resilience */}
            <div
              role="group"
              aria-label="Kondisi pemuatan katalog"
              className="flex items-center gap-1"
            >
              {(
                [
                  { id: "ready", label: "Feed" },
                  { id: "loading", label: "Memuat" },
                  { id: "error", label: "Galat" },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  aria-pressed={viewState === m.id}
                  onClick={() => setViewState(m.id)}
                  className={[
                    "min-h-10 rounded-glass-bar px-3 text-xs font-semibold",
                    viewState === m.id
                      ? "kreiya-glass-control font-bold text-ink"
                      : "text-ink-muted hover:text-ink",
                  ].join(" ")}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {/* VGen Discovery Control Bar: Sort Tabs + Segmented Filter Pills */}
          <GlassBar
            rounded="sheet"
            className="flex flex-col justify-between gap-3 p-2.5 sm:rounded-glass-bar lg:flex-row lg:items-center lg:px-4"
          >
            <div
              role="group"
              aria-label="Urutan eksplorasi"
              className="flex flex-wrap items-center gap-1"
            >
              {(
                [
                  { id: "popular", label: "Populer" },
                  { id: "latest", label: "Terbaru" },
                  { id: "random", label: "Harga Terendah" },
                ] as const
              ).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  aria-pressed={sortMode === s.id}
                  onClick={() => setSortMode(s.id)}
                  className={[
                    "min-h-11 rounded-glass-bar px-4 text-xs font-bold transition-colors sm:text-sm",
                    sortMode === s.id
                      ? "kreiya-glossy-soga text-soga-ink"
                      : "text-ink hover:bg-subtle/70",
                  ].join(" ")}
                >
                  {s.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                aria-pressed={openOnly}
                onClick={() => setOpenOnly(!openOnly)}
                className={[
                  "min-h-11 rounded-glass-bar px-3.5 text-xs font-bold transition-colors",
                  openOnly
                    ? "bg-[#2B6E44] text-[#FAF6F0]"
                    : "kreiya-glass-control text-ink hover:bg-subtle/80",
                ].join(" ")}
              >
                {openOnly ? "Status: OPEN Saja" : "Semua Status Slot"}
              </button>

              <button
                type="button"
                aria-pressed={verifiedOnly}
                onClick={() => setVerifiedOnly(!verifiedOnly)}
                className={[
                  "min-h-11 rounded-glass-bar px-3.5 text-xs font-bold transition-colors",
                  verifiedOnly
                    ? "bg-tarum text-tarum-ink"
                    : "kreiya-glass-control text-ink hover:bg-subtle/80",
                ].join(" ")}
              >
                {verifiedOnly ? "Kreator Verified" : "Semua Kreator"}
              </button>

              {(selectedCategory !== "all" ||
                selectedTag !== "semua" ||
                openOnly ||
                verifiedOnly ||
                savedOnly ||
                searchQuery) ? (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="min-h-11 rounded-glass-bar px-3 text-xs font-bold text-soga underline"
                >
                  Reset
                </button>
              ) : null}
            </div>
          </GlassBar>

          {/* VGen Scrollable Dense Tag Strip */}
          <div
            role="toolbar"
            aria-label="Filter tag populer"
            className="mt-3 flex items-center gap-2 overflow-x-auto pb-1.5"
          >
            {TAG_PILLS.map((tag) => {
              const active = selectedTag === tag;
              return (
                <button
                  key={tag}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setSelectedTag(tag);
                    setViewState("ready");
                  }}
                  className={[
                    "min-h-10 shrink-0 rounded-glass-bar px-3.5 text-xs font-semibold whitespace-nowrap transition-colors",
                    active
                      ? "bg-tarum font-bold text-tarum-ink"
                      : "kreiya-glass-control text-ink-muted hover:text-ink",
                  ].join(" ")}
                >
                  {tag === "semua" ? "Semua tag" : `#${tag}`}
                </button>
              );
            })}
          </div>

          {/* Discovery Feed Grid (Tall Portrait Cards like VGen Feed) */}
          <div className="mt-5">
            {viewState === "loading" ? (
              <DataStateView
                state="loading"
                title="Memuat feed karya dan slot komisi..."
                description="Mengambil daftar kreator dan ketersediaan slot terbaru."
                actionLabel="Tampilkan Feed Sekarang"
                onAction={() => setViewState("ready")}
              />
            ) : null}

            {viewState === "error" ? (
              <DataStateView
                state="error"
                title="Feed komisi gagal dimuat"
                description="Terjadi kendala saat mengambil daftar karya. Silakan coba muat ulang."
                actionLabel="Muat Ulang Feed"
                onAction={() => setViewState("ready")}
              />
            ) : null}

            {viewState === "ready" && filteredDiscovery.length === 0 ? (
              <DataStateView
                state="empty"
                title="Belum ada komisi yang cocok dengan filter ini"
                description="Coba longgarkan filter tag, status OPEN, atau kata pencarianmu."
                actionLabel="Reset Semua Filter"
                onAction={resetFilters}
              />
            ) : null}

            {viewState === "ready" && filteredDiscovery.length > 0 ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                {filteredDiscovery.map((item) => {
                  const creator = CREATORS[item.creatorId];
                  const isSaved = Boolean(savedIds[item.id]);

                  return (
                    <article
                      key={item.id}
                      className="kreiya-glass-panel group relative flex flex-col overflow-hidden rounded-2xl p-2 transition-transform duration-150 hover:-translate-y-0.5 hover:border-[var(--glass-rim)]"
                    >
                      {/* High Art-to-Chrome Tall Portrait Artwork (~80% card height) */}
                      <div className="relative overflow-hidden rounded-xl">
                        <button
                          type="button"
                          onClick={() => {
                            setActiveListing(item);
                            setLicenseChoice("personal");
                            setBriefNotice(null);
                          }}
                          aria-label={`Buka detail komisi ${item.title}`}
                          className="block w-full border-0 bg-transparent p-0 text-left"
                        >
                          <ArtworkCanvas
                            variant={item.artVariant}
                            title={item.title}
                            aspect="portrait"
                          />
                        </button>

                        {/* VGen Top-Left OPEN / WAITLIST Pill + Inline Verified Shield */}
                        <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                          <span
                            className={[
                              "rounded-glass-bar border px-2.5 py-0.5 font-mono text-[11px] font-bold tracking-wide shadow-sm",
                              item.slotStatus === "OPEN"
                                ? "border-white/30 bg-[#2B6E44] text-[#FAF6F0]"
                                : "border-white/30 bg-[#5C4428]/90 text-[#FAF6F0]",
                            ].join(" ")}
                          >
                            {item.slotStatus}
                          </span>
                          {creator.verified ? <VerifiedShield /> : null}
                        </div>

                        {/* Top-Right Frosted Bookmark Button */}
                        <button
                          type="button"
                          aria-pressed={isSaved}
                          aria-label={
                            isSaved
                              ? `Hapus ${item.title} dari simpanan`
                              : `Simpan ${item.title}`
                          }
                          onClick={() => toggleBookmark(item.id)}
                          className="kreiya-liquid-glass absolute top-2 right-2 inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl text-ink hover:bg-surface"
                        >
                          <svg
                            width="16"
                            height="16"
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

                        {/* Bottom-Left Subtle Prototype Tag */}
                        <span className="kreiya-hero-glass pointer-events-none absolute bottom-2.5 left-2.5 rounded-glass-bar px-2.5 py-0.5 text-[10px] font-semibold text-[#FAF6F0]">
                          Contoh
                        </span>
                      </div>

                      {/* Compact VGen Card Footer */}
                      <div className="flex flex-1 flex-col justify-between px-1.5 pt-2.5 pb-1">
                        <h3 className="m-0 text-sm leading-snug font-bold text-ink">
                          <button
                            type="button"
                            onClick={() => {
                              setActiveListing(item);
                              setLicenseChoice("personal");
                              setBriefNotice(null);
                            }}
                            className="line-clamp-2 min-h-11 w-full text-left font-bold text-ink hover:text-soga"
                          >
                            {item.title}
                          </button>
                        </h3>

                        <div className="mt-2 flex items-center justify-between gap-2 pt-1">
                          <div className="flex min-w-0 items-center gap-1.5">
                            <span
                              aria-hidden="true"
                              className={[
                                "inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-bold",
                                creator.badgeColor,
                              ].join(" ")}
                            >
                              {creator.initials}
                            </span>
                            <span className="truncate text-xs font-semibold text-ink-muted">
                              {creator.name}
                            </span>
                          </div>

                          <span className="shrink-0 font-mono text-xs font-bold text-ink">
                            {formatIdr(item.price)}
                          </span>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : null}
          </div>
        </section>
      </main>

      {/* Minimal Frosted Footer */}
      <footer className="mt-8 border-t border-hairline px-3 pb-6 sm:px-6">
        <div className="kreiya-glass-panel mx-auto mt-6 flex max-w-7xl flex-col items-start justify-between gap-3 rounded-2xl px-5 py-4 text-xs text-ink-muted sm:flex-row sm:items-center">
          <span>
            <strong className="font-serif text-sm text-ink">Kreiya</strong> ·
            Marketplace komisi seni human-made Indonesia
          </span>

          <nav
            aria-label="Tautan bawah"
            className="flex flex-wrap items-center gap-2"
          >
            <a
              href="#layanan-pilihan"
              className="inline-flex min-h-11 items-center rounded-control px-2.5 font-semibold text-ink no-underline hover:text-soga"
            >
              Komisi Pilihan
            </a>
            <a
              href="#eksplorasi-karya"
              className="inline-flex min-h-11 items-center rounded-control px-2.5 font-semibold text-ink no-underline hover:text-soga"
            >
              Eksplorasi
            </a>
            <button
              type="button"
              onClick={() => setEscrowGuideOpen(true)}
              className="inline-flex min-h-11 items-center rounded-control px-2.5 font-semibold text-ink hover:text-soga"
            >
              Escrow & HKI
            </button>
            <button
              type="button"
              onClick={() => {
                setCreatorFormState({});
                setCreatorModalOpen(true);
              }}
              className="inline-flex min-h-11 items-center rounded-control px-2.5 font-semibold text-ink hover:text-soga"
            >
              Jadi Kreator+
            </button>
          </nav>
        </div>
      </footer>

      {/* DIALOG 1: Liquid Glass Commission Service Modal Window */}
      <StudioDialog
        open={Boolean(activeListing)}
        onOpenChange={(open) => {
          if (!open) setActiveListing(null);
        }}
      >
        {activeListing ? (
          <StudioDialogContent
            badge="KOMISI HUMAN-MADE · ESCROW MIDTRANS"
            size="lg"
            title={activeListing.title}
            description={`${CREATORS[activeListing.creatorId].name} (${
              CREATORS[activeListing.creatorId].handle
            }) · Estimasi ${activeListing.deliveryDays} hari · ${
              activeListing.revisions
            }x revisi`}
          >
            <div className="flex flex-col gap-4 text-sm">
              {/* Frosted Artwork Preview Header with Floating Liquid Glass Pills */}
              <div className="relative h-40 overflow-hidden rounded-2xl border border-white/20 shadow-inner sm:h-44">
                <ArtworkCanvas
                  variant={activeListing.artVariant}
                  title={activeListing.title}
                  aspect="landscape"
                />
                <div className="absolute inset-x-3 bottom-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={[
                        "rounded-glass-bar border px-2.5 py-0.5 font-mono text-[11px] font-bold tracking-wide shadow-sm",
                        activeListing.slotStatus === "OPEN"
                          ? "border-white/30 bg-[#2B6E44] text-[#FAF6F0]"
                          : "border-white/30 bg-[#5C4428]/90 text-[#FAF6F0]",
                      ].join(" ")}
                    >
                      {activeListing.slotStatus === "OPEN"
                        ? `OPEN · ${activeListing.openSlots} SLOT`
                        : "WAITLIST"}
                    </span>
                    {CREATORS[activeListing.creatorId].verified ? (
                      <VerifiedShield />
                    ) : null}
                  </div>
                  <span className="kreiya-hero-glass rounded-glass-bar px-3 py-1 font-mono text-xs font-bold text-[#FAF6F0]">
                    Mulai {formatIdr(activeListing.price)}
                  </span>
                </div>
              </div>

              {/* Layered Inner Glass Well: License Picker */}
              <fieldset className="kreiya-glass-well m-0 rounded-2xl p-3.5">
                <legend className="sr-only">
                  Pilih cakupan lisensi (UU Hak Cipta No. 28/2014)
                </legend>
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-ink">
                    Cakupan Lisensi (UU HC No. 28/2014)
                  </span>
                  <StatusSeal tone="escrow" label="Kontrak Digital" />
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
                            "kreiya-glass-control flex min-h-12 items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-xs",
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

              {/* Transparent Midtrans Escrow Breakdown Well */}
              <div className="kreiya-glass-well flex flex-col gap-1.5 rounded-2xl px-4 py-3.5 text-xs">
                <div className="flex items-center justify-between text-ink-muted">
                  <span>Nilai komisi + lisensi</span>
                  <span className="font-mono font-semibold text-ink">
                    {formatIdr(activeSubtotal)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-ink-muted">
                  <span>Biaya layanan escrow pembeli (3%, min. Rp3.000)</span>
                  <span className="font-mono font-semibold text-ink">
                    {formatIdr(buyerServiceFee)}
                  </span>
                </div>
                <div className="mt-1 flex items-center justify-between border-t border-hairline pt-2">
                  <span className="font-bold text-ink">
                    Total ditahan di Escrow Midtrans
                  </span>
                  <span className="font-mono text-base font-bold text-soga">
                    {formatIdr(activeTotalEscrow)}
                  </span>
                </div>
              </div>

              {briefNotice ? (
                <p
                  role="status"
                  className="m-0 rounded-xl border border-verified bg-verified-bg p-3 text-xs font-semibold text-verified"
                >
                  {briefNotice}
                </p>
              ) : null}

              <div className="flex flex-wrap justify-end gap-2.5 pt-1">
                <StudioDialogClose asChild>
                  <Button variant="secondary" className="rounded-glass-bar px-5">
                    Tutup
                  </Button>
                </StudioDialogClose>
                <Button
                  variant="primary"
                  className="rounded-glass-bar px-5"
                  onClick={() =>
                    setBriefNotice(
                      `Pilihan slot (${activeListing.title}, Lisensi ${LICENSE_OPTIONS[licenseChoice].label}, total ${formatIdr(activeTotalEscrow)}) tercatat sebagai simulasi.`
                    )
                  }
                >
                  Ajukan Brief Komisi
                </Button>
              </div>
            </div>
          </StudioDialogContent>
        ) : null}
      </StudioDialog>

      {/* DIALOG 2: Liquid Glass Escrow & HKI Guide Modal Window */}
      <StudioDialog open={escrowGuideOpen} onOpenChange={setEscrowGuideOpen}>
        <StudioDialogContent
          badge="KEAMANAN TRANSAKSI & HKI"
          size="lg"
          title="Escrow Bertahap & Proteksi Human-Made"
          description="Standar keamanan transaksi antara pemesan dan kreator di Kreiya."
        >
          <ol className="m-0 flex list-none flex-col gap-2.5 p-0 text-sm text-ink">
            <li className="kreiya-glass-well flex items-start gap-3.5 rounded-2xl p-3.5">
              <span
                aria-hidden="true"
                className="kreiya-glossy-soga inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-mono text-xs font-bold text-soga-ink"
              >
                01
              </span>
              <div>
                <strong className="block font-bold text-ink">
                  Slot & Lisensi Jelas di Awal
                </strong>
                <p className="mt-0.5 mb-0 text-xs leading-relaxed text-ink-muted">
                  Pilih slot bertanda OPEN dan tentukan lisensi Personal,
                  Komersial, atau Eksklusif sesuai UU Hak Cipta No. 28/2014.
                </p>
              </div>
            </li>
            <li className="kreiya-glass-well flex items-start gap-3.5 rounded-2xl p-3.5">
              <span
                aria-hidden="true"
                className="kreiya-glossy-soga inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-mono text-xs font-bold text-soga-ink"
              >
                02
              </span>
              <div>
                <strong className="block font-bold text-ink">
                  Milestone Escrow Midtrans
                </strong>
                <p className="mt-0.5 mb-0 text-xs leading-relaxed text-ink-muted">
                  Pembayaran QRIS, Virtual Account, atau e-wallet ditahan aman
                  dan cair mengikuti persetujuan sketsa hingga karya final.
                </p>
              </div>
            </li>
            <li className="kreiya-glass-well flex items-start gap-3.5 rounded-2xl p-3.5">
              <span
                aria-hidden="true"
                className="kreiya-glossy-soga inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-mono text-xs font-bold text-soga-ink"
              >
                03
              </span>
              <div>
                <strong className="block font-bold text-ink">
                  Verifikasi Bukti Proses (100% Human-Made)
                </strong>
                <p className="mt-0.5 mb-0 text-xs leading-relaxed text-ink-muted">
                  Kreator ber-badge terverifikasi berkarya tanpa AI generatif,
                  dengan penyimpanan file bukti privat berbatas 30 hari sesuai UU
                  PDP.
                </p>
              </div>
            </li>
          </ol>
          <div className="mt-5 flex justify-end">
            <StudioDialogClose asChild>
              <Button variant="primary" className="rounded-glass-bar px-6">
                Mengerti
              </Button>
            </StudioDialogClose>
          </div>
        </StudioDialogContent>
      </StudioDialog>

      {/* DIALOG 3: Liquid Glass Jadi Kreator+ Modal Window */}
      <StudioDialog open={creatorModalOpen} onOpenChange={setCreatorModalOpen}>
        <StudioDialogContent
          badge="STUDIO KREATOR KREIYA"
          size="md"
          title="Jadi Kreator+ di Kreiya"
          description="Amankan handle studiomu untuk membuka slot komisi terverifikasi."
        >
          <form
            onSubmit={handleCreatorSubmit}
            className="flex flex-col gap-4"
            noValidate
          >
            {/* Live Glass Handle Identity Preview */}
            <div className="kreiya-glass-well flex items-center justify-between gap-3 rounded-2xl px-4 py-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <span
                  aria-hidden="true"
                  className="kreiya-glossy-soga inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-serif text-sm font-bold text-soga-ink"
                >
                  {(creatorHandleInput.replace(/^@/, "").slice(0, 2) || "KR").toUpperCase()}
                </span>
                <div className="min-w-0">
                  <span className="block truncate font-mono text-xs font-bold text-ink">
                    {creatorHandleInput.trim() || "@namastudio"}
                  </span>
                  <span className="block text-[11px] text-ink-muted">
                    Pratinjau kartu kreator terverifikasi
                  </span>
                </div>
              </div>
              <VerifiedShield />
            </div>

            <InputField
              id="input-handle-kreator"
              label="Handle kreator pilihanmu"
              placeholder="@arasati"
              hint="3 sampai 20 karakter huruf kecil, angka, titik, atau garis bawah."
              value={creatorHandleInput}
              onChange={(e) => setCreatorHandleInput(e.target.value)}
              error={creatorFormState.error}
            />
            {creatorFormState.ok ? (
              <p
                role="status"
                className="m-0 rounded-xl border border-verified bg-verified-bg p-3 text-xs font-semibold text-verified"
              >
                {creatorFormState.ok}
              </p>
            ) : null}
            <div className="flex flex-wrap justify-end gap-2.5 pt-1">
              <StudioDialogClose asChild>
                <Button variant="secondary" className="rounded-glass-bar px-5">
                  Tutup
                </Button>
              </StudioDialogClose>
              <Button type="submit" variant="primary" className="rounded-glass-bar px-5">
                Cek Handle
              </Button>
            </div>
          </form>
        </StudioDialogContent>
      </StudioDialog>
    </div>
  );
}
