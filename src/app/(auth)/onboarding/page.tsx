"use client";

import React, { useActionState, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { GlassBar } from "@/components/glass/GlassBar";
import { LiquidGlassPanel } from "@/components/glass/LiquidGlassPanel";
import { InputField } from "@/components/ui/InputField";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import {
  submitOnboardingAction,
  type OnboardingActionState,
} from "@/app/(auth)/onboarding/actions";

const initialState: OnboardingActionState = { status: "idle" };

export default function OnboardingPage() {
  const router = useRouter();
  const [role, setRole] = useState<"BUYER" | "ARTIST">("ARTIST");
  const [username, setUsername] = useState("");
  const [state, formAction, isPending] = useActionState(
    submitOnboardingAction,
    initialState
  );

  useEffect(() => {
    if (state.status === "success" && state.redirectTo) {
      const timer = setTimeout(() => {
        router.push(state.redirectTo!);
      }, 900);
      return () => clearTimeout(timer);
    }
  }, [router, state.redirectTo, state.status]);

  const previewHandle = username.trim().replace(/^@/, "") || "namastudio";

  return (
    <div className="relative flex min-h-dvh flex-col overflow-x-clip text-ink">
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
          aria-label="Navigasi onboarding"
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
        className="mx-auto flex w-full max-w-xl flex-1 items-center px-4 py-10"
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
              ONBOARDING · PILIH PERAN
            </span>

            <h1 className="m-0 font-serif text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              Lengkapi Profil Kreiyamu
            </h1>
            <p className="mt-1.5 mb-0 text-sm text-ink-muted">
              Pilih peran utama untuk menyesuaikan ruang kerjamu di Kreiya.
            </p>

            <form action={formAction} className="mt-6 flex flex-col gap-4" noValidate>
              {/* Role Selector */}
              <fieldset className="kreiya-glass-well m-0 rounded-2xl p-3.5">
                <legend className="sr-only">Pilih peran di Kreiya</legend>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <label
                    className={[
                      "kreiya-glass-control flex cursor-pointer flex-col rounded-xl p-3.5 text-left",
                      role === "ARTIST"
                        ? "border-soga ring-1 ring-soga/40"
                        : "hover:border-strong/50",
                    ].join(" ")}
                  >
                    <input
                      type="radio"
                      name="role"
                      value="ARTIST"
                      checked={role === "ARTIST"}
                      onChange={() => setRole("ARTIST")}
                      className="sr-only"
                    />
                    <span className="text-sm font-bold text-ink">
                      Kreator / Seniman
                    </span>
                    <span className="mt-1 text-xs text-ink-muted">
                      Buka slot komisi, verifikasi Human-Made, &amp; kelola
                      Studio.
                    </span>
                  </label>

                  <label
                    className={[
                      "kreiya-glass-control flex cursor-pointer flex-col rounded-xl p-3.5 text-left",
                      role === "BUYER"
                        ? "border-soga ring-1 ring-soga/40"
                        : "hover:border-strong/50",
                    ].join(" ")}
                  >
                    <input
                      type="radio"
                      name="role"
                      value="BUYER"
                      checked={role === "BUYER"}
                      onChange={() => setRole("BUYER")}
                      className="sr-only"
                    />
                    <span className="text-sm font-bold text-ink">
                      Pembeli / Pemesan
                    </span>
                    <span className="mt-1 text-xs text-ink-muted">
                      Cari kreator terverifikasi, ajukan brief, &amp; bayar
                      aman via Escrow.
                    </span>
                  </label>
                </div>
              </fieldset>

              {/* Live Handle Identity Preview */}
              <div className="kreiya-glass-well flex items-center justify-between gap-3 rounded-2xl px-4 py-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    aria-hidden="true"
                    className="kreiya-glossy-soga inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-serif text-sm font-bold text-soga-ink"
                  >
                    {previewHandle.slice(0, 2).toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <span className="block truncate font-mono text-xs font-bold text-ink">
                      @{previewHandle}
                    </span>
                    <span className="block text-[11px] text-ink-muted">
                      Peran: {role === "ARTIST" ? "Studio Kreator" : "Pembeli"}
                    </span>
                  </div>
                </div>
              </div>

              <InputField
                id="onboarding-fullname"
                name="fullName"
                label="Nama lengkap atau nama studio"
                placeholder="Arasati Studio"
                error={state.fieldErrors?.fullName}
              />

              <InputField
                id="onboarding-username"
                name="username"
                label="Handle unik (@username)"
                placeholder="arasati"
                hint="3–20 karakter huruf kecil, angka, titik, atau garis bawah."
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                error={state.fieldErrors?.username}
              />

              {role === "ARTIST" ? (
                <>
                  <InputField
                    id="onboarding-specialty"
                    name="culturalSpecialty"
                    label="Spesialisasi gaya / kriya (opsional)"
                    placeholder="Contoh: Ilustrasi Karakter & Ornamen Nusantara"
                    error={state.fieldErrors?.culturalSpecialty}
                  />
                  <InputField
                    id="onboarding-bio"
                    name="bio"
                    label="Bio singkat studio (opsional)"
                    placeholder="Ilustrator 100% manual tanpa generative AI."
                    error={state.fieldErrors?.bio}
                  />
                </>
              ) : null}

              {state.status === "error" && state.message ? (
                <p
                  role="alert"
                  className="m-0 rounded-xl border border-error bg-error-bg p-3 text-xs font-semibold text-error"
                >
                  {state.message}
                </p>
              ) : null}

              {state.status === "success" && state.message ? (
                <p
                  role="status"
                  className="m-0 rounded-xl border border-verified bg-verified-bg p-3 text-xs font-semibold text-verified"
                >
                  {state.message}
                </p>
              ) : null}

              <div className="mt-1 flex flex-wrap items-center justify-between gap-2.5">
                <Link
                  href="/login"
                  className="kreiya-glass-control inline-flex min-h-11 items-center rounded-glass-bar px-4 text-xs font-semibold text-ink no-underline"
                >
                  ← Kembali ke Login
                </Link>
                <button
                  type="submit"
                  disabled={isPending}
                  className="kreiya-glossy-soga inline-flex min-h-11 items-center justify-center rounded-glass-bar px-6 text-sm font-bold text-soga-ink disabled:opacity-60"
                >
                  {isPending ? "Menyimpan..." : "Simpan & Lanjutkan"}
                </button>
              </div>
            </form>
          </div>
        </LiquidGlassPanel>
      </main>
    </div>
  );
}
