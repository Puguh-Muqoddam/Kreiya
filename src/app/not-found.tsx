import React from "react";
import Link from "next/link";
import { GlassBar } from "@/components/glass/GlassBar";
import { LiquidGlassPanel } from "@/components/glass/LiquidGlassPanel";
import { ThemeToggle } from "@/components/ui/ThemeToggle";

export default function NotFound() {
  return (
    <div className="relative flex min-h-dvh flex-col overflow-x-clip text-ink">
      <header className="px-3 pt-4 sm:px-6">
        <GlassBar
          as="nav"
          aria-label="Navigasi utama"
          rounded="sheet"
          className="mx-auto flex max-w-5xl items-center justify-between px-4 py-2"
        >
          <Link
            href="/"
            className="inline-flex min-h-11 items-center gap-2 text-ink no-underline"
          >
            <span
              aria-hidden="true"
              className="kreiya-glossy-soga inline-flex h-7 w-7 items-center justify-center rounded-lg font-serif text-sm font-bold text-soga-ink"
            >
              K
            </span>
            <span className="font-serif text-lg font-bold tracking-tight">
              Kreiya
            </span>
          </Link>
          <ThemeToggle />
        </GlassBar>
      </header>

      <main
        id="konten-utama"
        className="mx-auto flex w-full max-w-lg flex-1 items-center px-4 py-12"
      >
        <LiquidGlassPanel
          variant="modal"
          className="w-full rounded-glass-sheet p-6 text-center sm:p-8"
        >
          <p className="m-0 font-mono text-xs font-bold text-tarum">404</p>
          <h1 className="mt-2 mb-0 font-serif text-2xl font-bold text-ink sm:text-3xl">
            Halaman tidak ditemukan
          </h1>
          <p className="mt-2 mb-0 text-sm leading-relaxed text-ink-muted">
            Tautan yang kamu buka mungkin sudah dipindahkan atau salah ketik.
            Kembali ke beranda atau telusuri katalog kreator aktif.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
            <Link
              href="/"
              className="kreiya-glossy-soga inline-flex min-h-11 items-center rounded-control px-5 text-sm font-semibold text-soga-ink no-underline"
            >
              Ke Beranda
            </Link>
            <Link
              href="/explore"
              className="kreiya-glass-control inline-flex min-h-11 items-center rounded-control px-5 text-sm font-semibold text-ink no-underline hover:bg-subtle/80"
            >
              Buka Katalog
            </Link>
          </div>
        </LiquidGlassPanel>
      </main>
    </div>
  );
}
