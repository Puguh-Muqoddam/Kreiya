"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { GlassBar } from "@/components/glass/GlassBar";
import { DataStateView } from "@/components/ui/DataStateView";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import {
  EXPLORE_CATEGORIES,
  type ExploreLicenseFilter,
  type ExploreServiceItem,
  type ExploreSlotFilter,
  type ExploreSort,
} from "@/lib/services/explore";

const PAGE_SIZE = 6;

const SWATCH_STYLES: Record<string, string> = {
  "rose-alchemist":
    "linear-gradient(150deg, #4B2C2A 0%, #7B4539 58%, #2B1C1B 100%)",
  "crimson-ink":
    "linear-gradient(150deg, #272322 0%, #4E3C37 62%, #191615 100%)",
  "twilight-ridge":
    "linear-gradient(150deg, #2D3D35 0%, #4E6A5C 58%, #1B2520 100%)",
  "soga-mandala":
    "linear-gradient(150deg, #3A2A1E 0%, #754C2E 58%, #221811 100%)",
  "vtuber-sheet":
    "linear-gradient(150deg, #1E3340 0%, #34566A 60%, #15212A 100%)",
  "emote-pack":
    "linear-gradient(150deg, #4B3529 0%, #865A3D 58%, #2A1E17 100%)",
  "chibi-duo":
    "linear-gradient(150deg, #472D36 0%, #7F4E5E 58%, #28191E 100%)",
  "sepia-lineart":
    "linear-gradient(150deg, #3D332B 0%, #6E5D4E 58%, #221C18 100%)",
};

function formatIdr(amount: number): string {
  return `Rp${Math.round(amount).toLocaleString("id-ID")}`;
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

  const hasActiveFilter =
    query.trim().length > 0 ||
    category !== "all" ||
    maxPrice > 0 ||
    slotStatus !== "ALL" ||
    license !== "all" ||
    verifiedOnly ||
    sort !== "popular";

  const resetAll = () => {
    setQuery("");
    setCategory("all");
    setMaxPrice(0);
    setSlotStatus("ALL");
    setLicense("all");
    setVerifiedOnly(false);
    setSort("popular");
    setPage(1);
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Filter Dock Frosted Glass dengan Radius Kontrol Jelas */}
      <GlassBar rounded="sheet" className="flex flex-col gap-3 p-4 sm:p-5">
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
              className="kreiya-glass-control min-h-11 w-full rounded-control px-3.5 text-sm text-ink placeholder:text-ink-muted"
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
              className="kreiya-glass-control min-h-11 w-full rounded-control px-3 text-xs font-semibold text-ink sm:text-sm"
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
              Batas harga
            </label>
            <select
              id="explore-price"
              value={maxPrice}
              onChange={(e) => {
                setMaxPrice(Number(e.target.value));
                setPage(1);
              }}
              className="kreiya-glass-control min-h-11 w-full rounded-control px-3 text-xs font-semibold text-ink"
            >
              <option value={0}>Semua harga</option>
              <option value={350_000}>Maks. Rp350.000</option>
              <option value={600_000}>Maks. Rp600.000</option>
              <option value={1_500_000}>Maks. Rp1.500.000</option>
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
              className="kreiya-glass-control min-h-11 w-full rounded-control px-3 text-xs font-semibold text-ink"
            >
              <option value="popular">Urutkan: Populer</option>
              <option value="price_asc">Harga terendah</option>
              <option value="price_desc">Harga tertinggi</option>
              <option value="fastest">Pengerjaan tercepat</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-hairline pt-3">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: "ALL", label: "Semua slot" },
                { id: "OPEN", label: "Slot buka" },
                { id: "WAITLIST", label: "Waitlist" },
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
                  "min-h-11 rounded-control px-3 text-xs font-semibold transition-colors",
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
              className="kreiya-glass-control min-h-11 rounded-control px-3 text-xs font-semibold text-ink"
            >
              <option value="all">Semua lisensi</option>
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
                "min-h-11 rounded-control px-3 text-xs font-semibold transition-colors",
                verifiedOnly
                  ? "bg-tarum text-tarum-ink"
                  : "kreiya-glass-control text-ink hover:bg-subtle/80",
              ].join(" ")}
            >
              {verifiedOnly ? "Terverifikasi saja" : "Semua kreator"}
            </button>

            {hasActiveFilter ? (
              <button
                type="button"
                onClick={resetAll}
                className="min-h-11 rounded-control px-2.5 text-xs font-semibold text-soga underline"
              >
                Reset
              </button>
            ) : null}
          </div>

          <span className="font-mono text-xs text-ink-muted">
            {isLiveDb ? "Katalog live" : "Etalase contoh"} · {filtered.length}{" "}
            layanan
          </span>
        </div>
      </GlassBar>

      {/* Hasil Katalog atau Empty State */}
      {paginated.length === 0 ? (
        <DataStateView
          state="empty"
          title="Tidak ada komisi yang cocok dengan filter ini"
          description="Coba naikkan batas harga, ubah kategori, atau reset semua filter."
          actionLabel="Reset semua filter"
          onAction={resetAll}
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {paginated.map((item) => {
              const bg =
                SWATCH_STYLES[item.artVariant] ??
                SWATCH_STYLES["rose-alchemist"];

              return (
                <SurfaceCard
                  key={item.id}
                  as="article"
                  className="flex flex-col justify-between overflow-hidden p-3.5"
                >
                  <div>
                    <div
                      className="relative mb-3 flex aspect-[16/9] flex-col justify-between overflow-hidden rounded-xl p-3.5 text-[#FAF6F0]"
                      style={{ background: bg }}
                    >
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-2 rounded-lg border border-white/15"
                      />
                      <div className="relative z-10 flex items-center justify-between gap-2">
                        <span
                          className={[
                            "rounded-md px-2 py-0.5 font-mono text-[11px] font-bold",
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
                          {item.deliveryDays} hari · {item.maxRevisions}x revisi
                        </span>
                      </div>
                      <span className="relative z-10 font-mono text-[11px] tracking-wide text-[#FAF6F0]/90">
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
                        {item.creatorVerified ? " · Terverifikasi" : ""}
                      </Link>
                      <span className="font-mono font-bold text-ink">
                        {formatIdr(item.basePrice)}
                      </span>
                    </div>

                    <p className="mt-1.5 mb-0 text-[11px] text-ink-muted">
                      Lisensi tersedia:{" "}
                      {item.exclusiveExtra > 0
                        ? "Personal, Komersial, Eksklusif"
                        : "Personal, Komersial"}
                    </p>
                  </div>

                  <div className="mt-4 flex gap-2 border-t border-hairline pt-3">
                    <Link
                      href={`/brief/${item.id}`}
                      className="kreiya-glossy-soga inline-flex min-h-11 flex-1 items-center justify-center rounded-control px-3 text-xs font-semibold text-soga-ink no-underline"
                    >
                      Ajukan brief
                    </Link>
                    <Link
                      href={`/@${item.creatorHandle}`}
                      className="kreiya-glass-control inline-flex min-h-11 items-center justify-center rounded-control px-3.5 text-xs font-semibold text-ink no-underline hover:bg-subtle/80"
                    >
                      Profil
                    </Link>
                  </div>
                </SurfaceCard>
              );
            })}
          </div>

          {/* Paginasi */}
          {totalPages > 1 ? (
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
                  className="kreiya-glass-control min-h-11 rounded-control px-3.5 text-xs font-semibold text-ink disabled:opacity-45"
                >
                  Sebelumnya
                </button>
                {Array.from({ length: totalPages }, (_, idx) => idx + 1).map(
                  (num) => (
                    <button
                      key={num}
                      type="button"
                      aria-current={num === safePage ? "page" : undefined}
                      onClick={() => setPage(num)}
                      className={[
                        "min-h-11 min-w-11 rounded-control font-mono text-xs font-bold",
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
                  className="kreiya-glass-control min-h-11 rounded-control px-3.5 text-xs font-semibold text-ink disabled:opacity-45"
                >
                  Berikutnya
                </button>
              </div>
            </nav>
          ) : null}
        </>
      )}
    </div>
  );
}
