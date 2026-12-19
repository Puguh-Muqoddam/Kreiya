"use client";

import React, { useState } from "react";
import Link from "next/link";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { GlassBar } from "@/components/glass/GlassBar";
import { useKreiyaTheme } from "@/components/theme/ThemeProvider";
import { ThemeToggle } from "@/components/ui/ThemeToggle";

export interface GlassNavBarProps {
  savedCount: number;
  onOpenEscrowGuide: () => void;
  onFilterSavedOnly: () => void;
  showingSavedOnly: boolean;
}

export function GlassNavBar({
  savedCount,
  onOpenEscrowGuide,
  onFilterSavedOnly,
  showingSavedOnly,
}: GlassNavBarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const { reducedTransparency, setReducedTransparency } = useKreiyaTheme();

  return (
    <header className="sticky top-0 z-30 px-3 pt-3 sm:px-6">
      <GlassBar
        as="nav"
        aria-label="Navigasi utama"
        rounded="sheet"
        className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-2 sm:px-5"
      >
        {/* Kiri: Identitas Kreiya & Tautan Rute Nyata */}
        <div className="flex items-center gap-2 sm:gap-5">
          <Link
            href="/"
            className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-control px-2 text-ink no-underline hover:bg-subtle/50"
          >
            <span
              aria-hidden="true"
              className="kreiya-glossy-soga inline-flex h-7 w-7 items-center justify-center rounded-lg font-serif text-sm font-bold text-soga-ink"
            >
              K
            </span>
            <span className="font-serif text-lg font-bold tracking-tight sm:text-xl">
              Kreiya
            </span>
          </Link>

          <div className="hidden items-center gap-1 md:flex">
            <Link
              href="/explore"
              className="inline-flex min-h-11 items-center rounded-control px-3 text-sm font-semibold text-ink no-underline transition-colors hover:bg-subtle/70"
            >
              Eksplorasi
            </Link>
            <Link
              href="/showcase"
              className="inline-flex min-h-11 items-center rounded-control px-3 text-sm font-semibold text-ink no-underline transition-colors hover:bg-subtle/70"
            >
              Showcase
            </Link>
            <Link
              href="/b2b"
              className="inline-flex min-h-11 items-center rounded-control px-3 text-sm font-semibold text-ink no-underline transition-colors hover:bg-subtle/70"
            >
              B2B
            </Link>
            <Link
              href="/pro"
              className="inline-flex min-h-11 items-center rounded-control px-3 text-sm font-semibold text-ink no-underline transition-colors hover:bg-subtle/70"
            >
              Kreator Pro
            </Link>
            <Link
              href="/studio"
              className="inline-flex min-h-11 items-center rounded-control px-3 text-sm font-semibold text-ink no-underline transition-colors hover:bg-subtle/70"
            >
              Studio
            </Link>
            <Link
              href="/curator"
              className="inline-flex min-h-11 items-center rounded-control px-3 text-sm font-semibold text-ink no-underline transition-colors hover:bg-subtle/70"
            >
              Kurator
            </Link>
          </div>
        </div>

        {/* Kanan: Simpanan + Tema + Aksi Utama yang Jelas (tanpa tombol duplikat) */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            aria-pressed={showingSavedOnly}
            aria-label={
              showingSavedOnly
                ? "Menampilkan komisi tersimpan. Klik untuk tampilkan semua"
                : `Lihat komisi tersimpan (${savedCount})`
            }
            onClick={onFilterSavedOnly}
            className={[
              "inline-flex min-h-11 items-center gap-1.5 rounded-control px-3 text-xs font-semibold transition-colors",
              showingSavedOnly
                ? "kreiya-glossy-soga text-soga-ink"
                : "kreiya-glass-control text-ink hover:bg-subtle/80",
            ].join(" ")}
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 16 16"
              fill={showingSavedOnly ? "currentColor" : "none"}
              aria-hidden="true"
            >
              <path
                d="M4 2.75H12V13.5L8 10.6L4 13.5V2.75Z"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
            </svg>
            <span className="font-mono">{savedCount}</span>
          </button>

          <ThemeToggle />

          <Link
            href="/login"
            className="kreiya-glossy-soga hidden min-h-11 items-center rounded-control px-4 text-sm font-semibold text-soga-ink no-underline sm:inline-flex"
          >
            Masuk
          </Link>

          {/* Menu Sheet Mobile & Pengaturan Aksesibilitas */}
          <DialogPrimitive.Root open={menuOpen} onOpenChange={setMenuOpen}>
            <DialogPrimitive.Trigger
              aria-expanded={menuOpen}
              aria-label="Buka menu navigasi dan tampilan"
              className="kreiya-glass-control inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-control px-2.5 text-xs font-semibold text-ink hover:bg-subtle/80"
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 16 16"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M2.5 4.5H13.5M2.5 8H13.5M2.5 11.5H13.5"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
              </svg>
            </DialogPrimitive.Trigger>

            <DialogPrimitive.Portal>
              <DialogPrimitive.Overlay
                className="kreiya-modal-overlay fixed inset-0 z-40 backdrop-blur-[8px]"
                style={{ backgroundColor: "var(--glass-scrim)" }}
              />
              <DialogPrimitive.Content className="kreiya-liquid-modal kreiya-menu-sheet fixed top-4 right-4 left-4 z-50 mx-auto max-w-sm overflow-hidden rounded-glass-sheet p-5 text-ink sm:right-6 sm:left-auto sm:w-80">
                <div className="relative z-10 flex items-center justify-between gap-3 border-b border-hairline pb-3">
                  <DialogPrimitive.Title className="m-0 font-serif text-lg font-bold text-ink">
                    Navigasi Kreiya
                  </DialogPrimitive.Title>
                  <DialogPrimitive.Close
                    aria-label="Tutup menu"
                    className="kreiya-glass-control inline-flex min-h-11 min-w-11 items-center justify-center rounded-control text-ink hover:bg-subtle/80"
                  >
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 16 16"
                      fill="none"
                      aria-hidden="true"
                    >
                      <path
                        d="M3.5 3.5L12.5 12.5M12.5 3.5L3.5 12.5"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                      />
                    </svg>
                  </DialogPrimitive.Close>
                </div>
                <DialogPrimitive.Description className="sr-only">
                  Tautan halaman Kreiya dan pengaturan pengurangan transparansi.
                </DialogPrimitive.Description>

                <div className="mt-3 flex flex-col gap-1.5">
                  <Link
                    href="/explore"
                    onClick={() => setMenuOpen(false)}
                    className="flex min-h-11 items-center rounded-control px-3 text-sm font-semibold text-ink no-underline hover:bg-subtle/80"
                  >
                    Eksplorasi katalog
                  </Link>
                  <Link
                    href="/showcase"
                    onClick={() => setMenuOpen(false)}
                    className="flex min-h-11 items-center rounded-control px-3 text-sm font-semibold text-ink no-underline hover:bg-subtle/80"
                  >
                    Kreiya Showcase &amp; Challenge
                  </Link>
                  <Link
                    href="/b2b"
                    onClick={() => setMenuOpen(false)}
                    className="flex min-h-11 items-center rounded-control px-3 text-sm font-semibold text-ink no-underline hover:bg-subtle/80"
                  >
                    B2B Managed Commission (12%)
                  </Link>
                  <Link
                    href="/pro"
                    onClick={() => setMenuOpen(false)}
                    className="flex min-h-11 items-center rounded-control px-3 text-sm font-semibold text-ink no-underline hover:bg-subtle/80"
                  >
                    Paket Kreator Pro
                  </Link>
                  <Link
                    href="/studio"
                    onClick={() => setMenuOpen(false)}
                    className="flex min-h-11 items-center rounded-control px-3 text-sm font-semibold text-ink no-underline hover:bg-subtle/80"
                  >
                    Studio kreator
                  </Link>
                  <Link
                    href="/orders/KRY-2026-001"
                    onClick={() => setMenuOpen(false)}
                    className="flex min-h-11 items-center rounded-control px-3 text-sm font-semibold text-ink no-underline hover:bg-subtle/80"
                  >
                    Workspace order
                  </Link>
                  <Link
                    href="/curator"
                    onClick={() => setMenuOpen(false)}
                    className="flex min-h-11 items-center rounded-control px-3 text-sm font-semibold text-ink no-underline hover:bg-subtle/80"
                  >
                    Panel kurator
                  </Link>
                  <Link
                    href="/ketentuan"
                    onClick={() => setMenuOpen(false)}
                    className="flex min-h-11 items-center rounded-control px-3 text-sm font-semibold text-ink no-underline hover:bg-subtle/80"
                  >
                    Biaya, escrow, &amp; HKI
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenEscrowGuide();
                    }}
                    className="flex min-h-11 items-center rounded-control px-3 text-left text-sm font-semibold text-ink hover:bg-subtle/80"
                  >
                    Cara kerja escrow bertahap
                  </button>
                  <Link
                    href="/login"
                    onClick={() => setMenuOpen(false)}
                    className="kreiya-glossy-soga mt-1 flex min-h-11 items-center justify-center rounded-control px-3.5 text-sm font-semibold text-soga-ink no-underline"
                  >
                    Masuk atau daftar akun
                  </Link>

                  <div className="mt-2 border-t border-hairline pt-2.5">
                    <button
                      type="button"
                      aria-pressed={reducedTransparency}
                      onClick={() =>
                        setReducedTransparency(!reducedTransparency)
                      }
                      className="kreiya-glass-control flex min-h-11 w-full items-center justify-between rounded-control px-3.5 py-2 text-xs font-semibold text-ink hover:bg-subtle/80"
                    >
                      <span>Kurangi transparansi kaca</span>
                      <span className="font-mono text-tarum">
                        {reducedTransparency ? "Aktif" : "Mati"}
                      </span>
                    </button>
                  </div>
                </div>
              </DialogPrimitive.Content>
            </DialogPrimitive.Portal>
          </DialogPrimitive.Root>
        </div>
      </GlassBar>
    </header>
  );
}
