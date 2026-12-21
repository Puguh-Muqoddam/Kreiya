"use client";

import React from "react";
import Link from "next/link";
import { LiquidGlassPanel } from "@/components/glass/LiquidGlassPanel";
import { Button } from "@/components/ui/Button";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main
      id="konten-utama"
      className="mx-auto flex min-h-dvh w-full max-w-lg items-center px-4 py-12 text-ink"
    >
      <LiquidGlassPanel
        variant="modal"
        className="w-full rounded-glass-sheet p-6 text-center sm:p-8"
      >
        <h1 className="m-0 font-serif text-2xl font-bold text-ink">
          Terjadi kendala saat memuat halaman
        </h1>
        <p className="mt-2 mb-0 text-sm leading-relaxed text-ink-muted">
          Coba muat ulang halaman ini. Jika kendala berlanjut, kembali ke
          beranda terlebih dahulu.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
          <Button type="button" variant="primary" size="md" onClick={reset}>
            Coba Muat Ulang
          </Button>
          <Link
            href="/"
            className="kreiya-glass-control inline-flex min-h-11 items-center rounded-control px-5 text-sm font-semibold text-ink no-underline hover:bg-subtle/80"
          >
            Kembali ke Beranda
          </Link>
        </div>
      </LiquidGlassPanel>
    </main>
  );
}
