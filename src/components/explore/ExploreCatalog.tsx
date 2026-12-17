"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { GlassBar } from "@/components/glass/GlassBar";
import { DataStateView } from "@/components/ui/DataStateView";
import { StatusSeal } from "@/components/ui/StatusSeal";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import {
  EXPLORE_CATEGORIES,
  type ExploreLicenseFilter,
  type ExploreServiceItem,
  type ExploreSlotFilter,
  type ExploreSort,
} from "@/lib/services/explore";

const PAGE_SIZE = 6;

const ART_GRADIENTS: Record<string, [string, string, string]> = {
  "rose-alchemist": ["#6D3B47", "#C47D7F", "#2F2127"],
  "crimson-ink": ["#1E1B1C", "#423336", "#141112"],
  "twilight-ridge": ["#253647", "#6B5B6E", "#191E29"],
  "soga-mandala": ["#5E2C23", "#B56A45", "#291815"],
  "vtuber-sheet": ["#223B4D", "#5887A6", "#18242E"],
  "emote-pack": ["#6B4A2D", "#C79252", "#2C2017"],
  "chibi-duo": ["#5C3743", "#B37282", "#26181D"],
  "sepia-lineart": ["#453B34", "#8C7B6E", "#211C19"],
};

function formatIdr(amount: number): string {
  return `IDR ${Math.round(amount).toLocaleString("id-ID")}`;
}

export function ExploreCatalog({
  initialItems,
  isLiveDb,
}: {
  initialItems: ExploreServiceItem[];
  isLiveDb: boolean;
}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [maxPrice, setMaxPrice] = useState<number>(0);
  const [slotStatus, setSlotStatus] = useState<ExploreSlotFilter>("ALL");
  const [license, setLicense] = useState<ExploreLicenseFilter>("all");
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [sort, setSort] = useState<ExploreSort>("popular");
  const [page, setPage] = useState(1);
  const [viewState, setViewState] = useState<"ready" | "loading" | "error">(
    "ready"
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = initialItems.filter((item) => {
      if (category !== "all" && item.categorySlug !== category) return false;
      if (maxPrice > 0 && item.basePrice > maxPrice) return false;
      if (slotStatus !== "ALL" && item.slotStatus !== slotStatus) return false;
      if (verifiedOnly && !item.creatorVerified) return false;
      if (license === "commercial" && item.commercialExtra <= 0) return false;
      if (license === "exclusive" && item.exclusiveExtra <= 0) return false;
      if (q) {
        const hay =
          `${item.title} ${item.creatorName} ${item.creatorHandle} ${item.categoryName} ${item.tags.join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sort === "price_asc") {
      return [...list].sort((a, b) => a.basePrice - b.basePrice);
    }
    if (sort === "price_desc") {
      return [...list].sort((a, b) => b.basePrice - a.basePrice);
    }
    if (sort === "fastest") {
      return [...list].sort((a, b) => a.deliveryDays - b.deliveryDays);
    }
    return list;
  }, [
    category,
    initialItems,
    license,
    maxPrice,
    query,
    slotStatus,
    sort,
    verifiedOnly,
  ]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const resetAll = () => {
    setQuery("");
    setCategory("all");
    setMaxPrice(0);
    setSlotStatus("ALL");
    setLicense("all");
    setVerifiedOnly(false);
    setSort("popular");
    setPage(1);
    setViewState("ready");
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Floating Liquid Glass Filter Dock */}
      <GlassBar
        rounded="sheet"
        className="flex flex-col gap-3 p-4 sm:p-5"
      >
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="md:col-span-4">
            <label htmlFor="explore-search" className="sr-only">
              Cari komisi, tag, atau kreator
            </label>
            <input
              id="explore-search"
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Cari komisi, tag, atau @kreator..."
              className="kreiya-glass-control min-h-11 w-full rounded-glass-bar px-4 text-sm text-ink placeholder:text-ink-muted"
            />
          </div>

          <div className="md:col-span-3">
            <label htmlFor="explore-cat" className="sr-only">
              Kategori
            </label>
            <select
              id="explore-cat"
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setPage(1);
              }}
              className="kreiya-glass-control min-h-11 w-full rounded-glass-bar px-3.5 text-xs font-semibold text-ink sm:text-sm"
            >
              {EXPLORE_CATEGORIES.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label htmlFor="explore-price" className="sr-only">
              Batas Harga
            </label>
            <select
              id="explore-price"
              value={maxPrice}
              onChange={(e) => {
                setMaxPrice(Number(e.target.value));
                setPage(1);
              }}
              className="kreiya-glass-control min-h-11 w-full rounded-glass-bar px-3 text-xs font-semibold text-ink"
            >
              <option value={0}>Semua Harga</option>
              <option value={350_000}>≤ Rp350.000</option>
              <option value={600_000}>≤ Rp600.000</option>
              <option value={1_500_000}>≤ Rp1.500.000</option>
            </select>
          </div>

          <div className="md:col-span-3">
            <label htmlFor="explore-sort" className="sr-only">
              Urutkan
            </label>
            <select
              id="explore-sort"
              value={sort}
              onChange={(e) => {
                setSort(e.target.value as ExploreSort);
                setPage(1);
              }}
              className="kreiya-glass-control min-h-11 w-full rounded-glass-bar px-3 text-xs font-semibold text-ink"
            >
              <option value="popular">Urutkan: Populer</option>
              <option value="price_asc">Harga Terendah</option>
              <option value="price_desc">Harga Tertinggi</option>
              <option value="fastest">Pengerjaan Tercepat</option>
            </select>
          </div>
        </div>

        {/* Second Row: Slot Status, License Tier, Verified Toggle & State Tester */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-hairline pt-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: "ALL", label: "Semua Slot" },
                { id: "OPEN", label: "OPEN Saja" },
                { id: "WAITLIST", label: "WAITLIST" },
              ] as const
            ).map((s) => (
              <button
                key={s.id}
                type="button"
                aria-pressed={slotStatus === s.id}
                onClick={() => {
                  setSlotStatus(s.id);
                  setPage(1);
                }}
                className={[
                  "min-h-9 rounded-glass-bar px-3 text-xs font-bold transition-colors",
                  slotStatus === s.id
                    ? "kreiya-glossy-soga text-soga-ink"
                    : "kreiya-glass-control text-ink hover:bg-subtle/80",
                ].join(" ")}
              >
                {s.label}
              </button>
            ))}

            <select
              aria-label="Filter tipe lisensi"
              value={license}
              onChange={(e) => {
                setLicense(e.target.value as ExploreLicenseFilter);
                setPage(1);
              }}
              className="kreiya-glass-control min-h-9 rounded-glass-bar px-3 text-xs font-semibold text-ink"
            >
              <option value="all">Lisensi: Semua</option>
              <option value="personal">Personal (+Rp0)</option>
              <option value="commercial">Komersial (+Rp250rb)</option>
              <option value="exclusive">Eksklusif (+Rp1,2jt)</option>
            </select>

            <button
              type="button"
              aria-pressed={verifiedOnly}
              onClick={() => {
                setVerifiedOnly((v) => !v);
                setPage(1);
              }}
              className={[
                "min-h-9 rounded-glass-bar px-3 text-xs font-bold transition-colors",
                verifiedOnly
                  ? "bg-tarum text-tarum-ink"
                  : "kreiya-glass-control text-ink hover:bg-subtle/80",
              ].join(" ")}
            >
              {verifiedOnly ? "✓ Verified Human-Made" : "Semua Kreator"}
            </button>

            <button
              type="button"
              onClick={resetAll}
              className="min-h-9 rounded-glass-bar px-2.5 text-xs font-bold text-soga underline"
            >
              Reset
            </button>
          </div>

          <div className="flex items-center gap-1 text-xs">
            <span className="mr-1 font-mono text-[11px] text-ink-muted">
              {isLiveDb ? "DB Live" : "Contoh"} · {filtered.length} hasil
            </span>
            {(
              [
                { id: "ready", label: "Feed" },
                { id: "loading", label: "Memuat" },
                { id: "error", label: "Galat" },
              ] as const
            ).map((st) => (
              <button
                key={st.id}
                type="button"
                aria-pressed={viewState === st.id}
                onClick={() => setViewState(st.id)}
                className={[
                  "min-h-8 rounded-glass-bar px-2.5 text-[11px] font-semibold",
                  viewState === st.id
                    ? "kreiya-glass-control font-bold text-ink"
                    : "text-ink-muted hover:text-ink",
                ].join(" ")}
              >
                {st.label}
              </button>
            ))}
          </div>
        </div>
      </GlassBar>

      {/* States: Loading / Error / Empty / Ready */}
      {viewState === "loading" ? (
        <DataStateView
          state="loading"
          title="Memuat katalog komisi Kreiya..."
          description="Menyaring layanan kreator terverifikasi dan status slot terbaru."
          actionLabel="Kembali ke Feed"
          onAction={() => setViewState("ready")}
        />
      ) : null}

      {viewState === "error" ? (
        <DataStateView
          state="error"
          title="Katalog gagal dimuat"
          description="Terjadi kendala sementara saat mengambil daftar komisi. Silakan coba lagi."
          actionLabel="Muat Ulang"
          onAction={() => setViewState("ready")}
        />
      ) : null}

      {viewState === "ready" && paginated.length === 0 ? (
        <DataStateView
          state="empty"
          title="Tidak ada komisi yang cocok dengan filter ini"
          description="Coba naikkan batas harga, ubah kategori, atau reset semua filter."
          actionLabel="Reset Semua Filter"
          onAction={resetAll}
        />
      ) : null}

      {viewState === "ready" && paginated.length > 0 ? (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {paginated.map((item) => {
              const [c1, c2, c3] =
                ART_GRADIENTS[item.artVariant] ??
                ART_GRADIENTS["rose-alchemist"];
              const sealTone =
                item.slotStatus === "OPEN" ? "open" : "waitlist";

              return (
                <SurfaceCard
                  key={item.id}
                  as="article"
                  className="flex flex-col justify-between overflow-hidden p-3"
                >
                  <div>
                    <div
                      className="relative mb-3 flex aspect-[16/10] items-end justify-between overflow-hidden rounded-xl p-3"
                      style={{
                        background: `linear-gradient(135deg, ${c1} 0%, ${c2} 55%, ${c3} 100%)`,
                      }}
                    >
                      <div className="flex items-center gap-1.5">
                        <StatusSeal
                          tone={sealTone}
                          label={
                            item.slotStatus === "OPEN"
                              ? `OPEN · ${item.openSlots} slot`
                              : "WAITLIST"
                          }
                        />
                      </div>
                      <span className="kreiya-hero-glass rounded-glass-bar px-2.5 py-0.5 text-[10px] font-semibold text-[#FAF6F0]">
                        {item.categoryName}
                      </span>
                    </div>

                    <h2 className="m-0 font-serif text-base leading-snug font-bold text-ink">
                      {item.title}
                    </h2>

                    <div className="mt-2 flex items-center justify-between text-xs text-ink-muted">
                      <Link
                        href={`/@${item.creatorHandle}`}
                        className="font-semibold text-tarum no-underline hover:underline"
                      >
                        @{item.creatorHandle}
                        {item.creatorVerified ? " · Verified" : ""}
                      </Link>
                      <span className="font-mono font-bold text-ink">
                        {formatIdr(item.basePrice)}
                      </span>
                    </div>

                    <p className="mt-1.5 mb-0 text-[11px] text-ink-muted">
                      Estimasi {item.deliveryDays} hari · {item.maxRevisions}x
                      revisi · Lisensi{" "}
                      {item.exclusiveExtra > 0
                        ? "Personal / Komersial / Eksklusif"
                        : "Personal / Komersial"}
                    </p>
                  </div>

                  <div className="mt-4 flex gap-2 border-t border-hairline pt-3">
                    <Link
                      href={`/brief/${item.id}`}
                      className="kreiya-glossy-soga inline-flex min-h-10 flex-1 items-center justify-center rounded-glass-bar px-3 text-xs font-bold text-soga-ink no-underline"
                    >
                      Ajukan Brief
                    </Link>
                    <Link
                      href={`/@${item.creatorHandle}`}
                      className="kreiya-glass-control inline-flex min-h-10 items-center justify-center rounded-glass-bar px-3 text-xs font-semibold text-ink no-underline"
                    >
                      Profil
                    </Link>
                  </div>
                </SurfaceCard>
              );
            })}
          </div>

          {/* Pagination Bar */}
          <nav
            aria-label="Navigasi halaman katalog"
            className="mt-2 flex flex-wrap items-center justify-between gap-3"
          >
            <span className="text-xs text-ink-muted">
              Halaman <strong>{safePage}</strong> dari{" "}
              <strong>{totalPages}</strong> ({filtered.length} layanan komisi)
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="kreiya-glass-control min-h-10 rounded-glass-bar px-3.5 text-xs font-bold text-ink disabled:opacity-45"
              >
                ← Sebelumnya
              </button>
              {Array.from({ length: totalPages }, (_, idx) => idx + 1).map(
                (num) => (
                  <button
                    key={num}
                    type="button"
                    aria-current={num === safePage ? "page" : undefined}
                    onClick={() => setPage(num)}
                    className={[
                      "min-h-10 min-w-10 rounded-glass-bar font-mono text-xs font-bold",
                      num === safePage
                        ? "kreiya-glossy-soga text-soga-ink"
                        : "kreiya-glass-control text-ink",
                    ].join(" ")}
                  >
                    {num}
                  </button>
                )
              )}
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="kreiya-glass-control min-h-10 rounded-glass-bar px-3.5 text-xs font-bold text-ink disabled:opacity-45"
              >
                Berikutnya →
              </button>
            </div>
          </nav>
        </>
      ) : null}
    </div>
  );
}
