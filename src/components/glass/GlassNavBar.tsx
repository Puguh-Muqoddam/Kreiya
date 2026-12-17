"use client";

import React, { useState } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { GlassBar } from "@/components/glass/GlassBar";
import { useKreiyaTheme } from "@/components/theme/ThemeProvider";
import { Button } from "@/components/ui/Button";
import { ThemeToggle } from "@/components/ui/ThemeToggle";

export interface GlassNavBarProps {
  savedCount: number;
  onOpenBecomeCreator: () => void;
  onOpenEscrowGuide: () => void;
  onFilterSavedOnly: () => void;
  showingSavedOnly: boolean;
}

export function GlassNavBar({
  savedCount,
  onOpenBecomeCreator,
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
        rounded="pill"
        className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-2 sm:px-5"
      >
        {/* Left: VGen-style Brand + Primary Nav Tabs */}
        <div className="flex items-center gap-2 sm:gap-5">
          <a
            href="#konten-utama"
            className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-glass-bar px-2 text-ink no-underline hover:bg-subtle/50"
          >
            <span
              aria-hidden="true"
              className="kreiya-glossy-soga inline-flex h-7 w-7 items-center justify-center rounded-full font-serif text-sm font-bold text-soga-ink"
            >
              K
            </span>
            <span className="font-serif text-lg font-bold tracking-tight sm:text-xl">
              Kreiya
            </span>
          </a>

          <div className="hidden items-center gap-1 md:flex">
            <a
              href="/explore"
              className="inline-flex min-h-11 items-center rounded-glass-bar px-3.5 text-sm font-semibold text-ink no-underline transition-colors hover:bg-subtle/70"
            >
              Eksplorasi
            </a>
            <a
              href="/studio"
              className="inline-flex min-h-11 items-center rounded-glass-bar px-3.5 text-sm font-semibold text-ink no-underline transition-colors hover:bg-subtle/70"
            >
              Studio
            </a>
            <button
              type="button"
              onClick={onOpenEscrowGuide}
              className="inline-flex min-h-11 items-center rounded-glass-bar px-3.5 text-sm font-semibold text-ink transition-colors hover:bg-subtle/70"
            >
              Escrow &amp; HKI
            </button>
            <a
              href="/ketentuan"
              className="inline-flex min-h-11 items-center rounded-glass-bar px-3.5 text-sm font-semibold text-ink no-underline transition-colors hover:bg-subtle/70"
            >
              Biaya &amp; Lisensi
            </a>
          </div>
        </div>

        {/* Right: VGen-style IDR Pill + Saved Bag + "Jadi Kreator+" Pill + CTA + Profile/Menu Capsule */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <span
            title="Mata uang transaksi Rupiah"
            className="kreiya-glass-control hidden min-h-11 items-center rounded-glass-bar px-3 font-mono text-xs font-bold text-ink-muted lg:inline-flex"
          >
            IDR
          </span>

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
              "inline-flex min-h-11 items-center gap-1.5 rounded-glass-bar px-3 text-xs font-semibold transition-colors",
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

          <button
            type="button"
            onClick={onOpenBecomeCreator}
            className="kreiya-glass-control hidden min-h-11 items-center rounded-glass-bar px-4 text-xs font-bold whitespace-nowrap text-ink transition-colors hover:bg-subtle/85 sm:inline-flex sm:text-sm"
          >
            Jadi Kreator+
          </button>

          <Button
            variant="primary"
            onClick={onOpenBecomeCreator}
            className="hidden rounded-glass-bar px-4 md:inline-flex"
          >
            Daftar
          </Button>

          <ThemeToggle className="rounded-glass-bar" />

          {/* VGen-style [User + Bars] Capsule Menu Pill */}
          <DialogPrimitive.Root open={menuOpen} onOpenChange={setMenuOpen}>
            <DialogPrimitive.Trigger
              aria-expanded={menuOpen}
              aria-label="Buka menu navigasi dan pengaturan"
              className="kreiya-glass-control inline-flex min-h-11 shrink-0 items-center gap-2 rounded-glass-bar px-3 py-2 text-xs font-semibold text-ink hover:bg-subtle/80"
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 16 16"
                fill="none"
                aria-hidden="true"
              >
                <circle
                  cx="8"
                  cy="5.5"
                  r="2.6"
                  stroke="currentColor"
                  strokeWidth="1.5"
                />
                <path
                  d="M3.2 13.2C3.8 10.9 5.6 9.8 8 9.8C10.4 9.8 12.2 10.9 12.8 13.2"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              </svg>
              <svg
                width="15"
                height="15"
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
              <span className="sr-only sm:not-sr-only lg:sr-only">Menu</span>
            </DialogPrimitive.Trigger>

            <DialogPrimitive.Portal>
              <DialogPrimitive.Overlay
                className="kreiya-modal-overlay fixed inset-0 z-40 backdrop-blur-[8px]"
                style={{ backgroundColor: "var(--glass-scrim)" }}
              />
              <DialogPrimitive.Content className="kreiya-liquid-modal kreiya-menu-sheet fixed top-4 right-4 left-4 z-50 mx-auto max-w-sm overflow-hidden rounded-glass-sheet p-5 text-ink sm:right-6 sm:left-auto sm:w-80">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-5 top-0 h-px bg-gradient-to-r from-transparent via-white/75 to-transparent opacity-80"
                />
                <div className="relative z-10 flex items-center justify-between gap-3 border-b border-hairline pb-3">
                  <DialogPrimitive.Title className="m-0 font-serif text-lg font-bold text-ink">
                    Menu Kreiya
                  </DialogPrimitive.Title>
                  <DialogPrimitive.Close
                    aria-label="Tutup menu"
                    className="kreiya-glass-control inline-flex min-h-11 min-w-11 items-center justify-center rounded-full text-ink hover:scale-[1.04] hover:bg-subtle/80 active:scale-95"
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
                  Pintasan halaman marketplace Kreiya dan pengaturan tampilan.
                </DialogPrimitive.Description>

                <div className="mt-3 flex flex-col gap-2">
                  <a
                    href="#layanan-pilihan"
                    onClick={() => setMenuOpen(false)}
                    className="kreiya-glass-control flex min-h-11 items-center rounded-control px-3.5 py-2 text-sm font-semibold text-ink no-underline hover:bg-subtle/80"
                  >
                    Layanan komisi pilihan
                  </a>
                  <a
                    href="#eksplorasi-karya"
                    onClick={() => setMenuOpen(false)}
                    className="kreiya-glass-control flex min-h-11 items-center rounded-control px-3.5 py-2 text-sm font-semibold text-ink no-underline hover:bg-subtle/80"
                  >
                    Feed eksplorasi karya
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenEscrowGuide();
                    }}
                    className="kreiya-glass-control flex min-h-11 items-center rounded-control px-3.5 py-2 text-left text-sm font-semibold text-ink hover:bg-subtle/80"
                  >
                    Cara kerja escrow & HKI
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenBecomeCreator();
                    }}
                    className="kreiya-glossy-soga flex min-h-11 items-center justify-center rounded-control px-3.5 py-2 text-sm font-semibold text-soga-ink"
                  >
                    Jadi Kreator+ / Daftar
                  </button>

                  <div className="mt-1 border-t border-hairline pt-2.5">
                    <button
                      type="button"
                      aria-pressed={reducedTransparency}
                      onClick={() =>
                        setReducedTransparency(!reducedTransparency)
                      }
                      className="kreiya-glass-control flex min-h-11 w-full items-center justify-between rounded-control px-3.5 py-2 text-xs font-semibold text-ink hover:bg-subtle/80"
                    >
                      <span>Kurangi efek transparansi</span>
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
