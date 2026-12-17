"use client";

import React, { useState } from "react";
import Link from "next/link";
import { GlassBar } from "@/components/glass/GlassBar";
import { LiquidGlassPanel } from "@/components/glass/LiquidGlassPanel";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import {
  createSupabaseBrowserClient,
  isSupabaseConfigured,
} from "@/lib/supabase/client";

export default function LoginPage() {
  const [loadingProvider, setLoadingProvider] = useState<
    "google" | "discord" | null
  >(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const configured = isSupabaseConfigured();

  const handleOAuthLogin = async (provider: "google" | "discord") => {
    setErrorMessage(null);
    const supabase = createSupabaseBrowserClient();

    if (!supabase) {
      setErrorMessage(
        "Kredensial Supabase belum diisi di .env.local. Lengkapi NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY terlebih dahulu."
      );
      return;
    }

    setLoadingProvider(provider);
    try {
      const origin = window.location.origin;
      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: `${origin}/auth/callback`,
        },
      });

      if (error) {
        setErrorMessage(`Gagal memulai login ${provider}: ${error.message}`);
        setLoadingProvider(null);
      }
    } catch {
      setErrorMessage("Terjadi kendala jaringan saat menghubungi Supabase Auth.");
      setLoadingProvider(null);
    }
  };

  return (
    <div className="relative flex min-h-dvh flex-col overflow-x-clip text-ink">
      {/* Ambient Orbs */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      >
        <div
          className="kreiya-ambient-orb absolute -top-24 -left-24 h-[24rem] w-[24rem] rounded-full opacity-35 blur-[110px]"
          style={{ background: "var(--accent-soga)" }}
        />
        <div
          className="kreiya-ambient-orb absolute right-0 bottom-0 h-[22rem] w-[22rem] rounded-full opacity-25 blur-[115px]"
          style={{ background: "var(--core-tarum)", animationDelay: "-6s" }}
        />
      </div>

      <header className="px-3 pt-4 sm:px-6">
        <GlassBar
          as="nav"
          aria-label="Navigasi masuk"
          rounded="pill"
          className="mx-auto flex max-w-5xl items-center justify-between px-4 py-2"
        >
          <Link
            href="/"
            className="inline-flex min-h-11 items-center gap-2 text-ink no-underline"
          >
            <span
              aria-hidden="true"
              className="kreiya-glossy-soga inline-flex h-7 w-7 items-center justify-center rounded-full font-serif text-sm font-bold text-soga-ink"
            >
              K
            </span>
            <span className="font-serif text-lg font-bold tracking-tight">
              Kreiya
            </span>
          </Link>
          <ThemeToggle className="rounded-glass-bar" />
        </GlassBar>
      </header>

      <main
        id="konten-utama"
        className="mx-auto flex w-full max-w-md flex-1 items-center px-4 py-12"
      >
        <LiquidGlassPanel
          variant="modal"
          className="w-full overflow-hidden rounded-glass-sheet p-6 sm:p-8"
        >
          <div className="relative z-10">
            <span className="kreiya-glass-control mb-3 inline-flex items-center gap-1.5 rounded-glass-bar px-3 py-1 font-mono text-[11px] font-bold tracking-wide text-tarum">
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full bg-soga"
              />
              AKSES KREIYA · HUMAN-MADE
            </span>

            <h1 className="m-0 font-serif text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              Masuk ke Kreiya
            </h1>
            <p className="mt-1.5 mb-0 text-sm text-ink-muted">
              Gunakan akun Google atau Discord untuk memesan komisi maupun
              membuka Studio Kreator terverifikasi.
            </p>

            {!configured ? (
              <div
                role="status"
                className="kreiya-glass-well mt-5 rounded-2xl p-3.5 text-xs text-ink-muted"
              >
                <strong className="block font-bold text-ink">
                  Mode Pratinjau Lokal (Supabase Belum Terhubung)
                </strong>
                Tambahkan kunci Supabase di{" "}
                <code className="font-mono">.env.local</code> untuk mengaktifkan
                login OAuth nyata, atau tinjau halaman{" "}
                <Link
                  href="/onboarding"
                  className="font-bold text-soga underline"
                >
                  Onboarding Pilih Role
                </Link>{" "}
                secara langsung.
              </div>
            ) : null}

            <div className="mt-6 flex flex-col gap-3">
              <button
                type="button"
                disabled={loadingProvider !== null}
                onClick={() => handleOAuthLogin("google")}
                className="kreiya-glossy-soga inline-flex min-h-12 w-full items-center justify-center gap-2.5 rounded-glass-bar px-5 text-sm font-bold text-soga-ink disabled:opacity-60"
              >
                <span>
                  {loadingProvider === "google"
                    ? "Mengarahkan ke Google..."
                    : "Lanjutkan dengan Google"}
                </span>
              </button>

              <button
                type="button"
                disabled={loadingProvider !== null}
                onClick={() => handleOAuthLogin("discord")}
                className="kreiya-glass-control inline-flex min-h-12 w-full items-center justify-center gap-2.5 rounded-glass-bar px-5 text-sm font-bold text-ink hover:bg-subtle/80 disabled:opacity-60"
              >
                <span>
                  {loadingProvider === "discord"
                    ? "Mengarahkan ke Discord..."
                    : "Lanjutkan dengan Discord"}
                </span>
              </button>
            </div>

            {errorMessage ? (
              <p
                role="alert"
                className="mt-4 mb-0 rounded-xl border border-error bg-error-bg p-3 text-xs font-semibold text-error"
              >
                {errorMessage}
              </p>
            ) : null}

            <div className="mt-6 flex items-center justify-between border-t border-hairline pt-4 text-xs text-ink-muted">
              <Link
                href="/"
                className="font-semibold text-ink no-underline hover:text-soga"
              >
                ← Kembali ke Beranda
              </Link>
              <Link
                href="/onboarding"
                className="font-semibold text-tarum no-underline hover:underline"
              >
                Lihat Onboarding →
              </Link>
            </div>
          </div>
        </LiquidGlassPanel>
      </main>
    </div>
  );
}
