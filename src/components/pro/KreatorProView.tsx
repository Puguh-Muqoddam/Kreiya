"use client";

import React, { useState } from "react";
import Link from "next/link";
import { LiquidGlassPanel } from "@/components/glass/LiquidGlassPanel";
import { Button } from "@/components/ui/Button";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import { PRO_FEATURE_LABELS, PRO_PRICING } from "@/lib/services/showcase-data";
import type {
  ProBillingCycle,
  ProFeatureKey,
} from "@/lib/validators/commercial";

const FREE_ITEMS = [
  "Profil publik /@handle lengkap dengan tab Komisi dan Portofolio ber-watermark WebP",
  "Manajemen kuota slot komisi otomatis (OPEN, WAITLIST, FULL) dengan kunci transaksi",
  "Escrow Midtrans 3 milestone (30% · 30% · 40%) dan kunci anti-ghosting setelah Sketsa disetujui",
  "Sertifikat lisensi PDF + sidik jari SHA-256 sesuai UU Hak Cipta No. 28 Tahun 2014",
  "Potongan platform transparan 5% saat dana cair, tanpa biaya bulanan",
];

const PRO_ITEMS = [
  "Semua fitur Studio Gratis tetap aktif dengan potongan komisi 5% yang sama dan transparan",
  "Hingga 2 slot sorotan di bagian atas katalog Eksplorasi dan Kreiya Showcase",
  "Antrean prioritas pemeriksaan badge Kreiya-Verified dan mediasi kurator",
  "Dukungan tautan domain khusus untuk halaman portofolio studiomu",
  "Ringkasan performa kunjungan katalog dan konversi brief bulanan",
];

export function KreatorProView() {
  const [billingCycle, setBillingCycle] = useState<ProBillingCycle>("MONTHLY");
  const [creatorHandle, setCreatorHandle] = useState("");
  const [email, setEmail] = useState("");
  const [volume, setVolume] = useState<"1_3" | "4_8" | "9_PLUS">("4_8");
  const [selectedFeatures, setSelectedFeatures] = useState<ProFeatureKey[]>([
    "FEATURED_SLOT",
    "PRIORITY_CURATOR",
  ]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    tone: "success" | "error";
    text: string;
    requestId?: string;
  } | null>(null);

  const activePlan = PRO_PRICING[billingCycle];

  const toggleFeature = (key: ProFeatureKey) => {
    setSelectedFeatures((prev) =>
      prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/pro/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          creatorHandle,
          email,
          billingCycle,
          monthlyCommissionVolume: volume,
          desiredFeatures: selectedFeatures,
        }),
      });
      const data = await res.json();

      if (!res.ok || !data.ok) {
        setFeedback({
          tone: "error",
          text: data.error || "Gagal mencatat permintaan Kreator Pro.",
        });
        return;
      }

      setFeedback({
        tone: "success",
        text: data.message,
        requestId: data.requestId,
      });
      setCreatorHandle("");
      setEmail("");
    } catch {
      setFeedback({
        tone: "error",
        text: "Terjadi gangguan jaringan saat mengirim permintaan.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col gap-10">
      {/* 1. Perbandingan 2 Paket Jujur (Gratis vs Kreator Pro, Tanpa 3 Kolom Palsu) */}
      <section aria-labelledby="judul-paket">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2
              id="judul-paket"
              className="m-0 font-serif text-xl font-bold text-ink sm:text-2xl"
            >
              Dua pilihan studio sesuai kebutuhanmu
            </h2>
            <p className="mt-1 mb-0 text-xs text-ink-muted">
              Mulai gratis tanpa biaya langganan, atau aktifkan Kreator Pro saat
              volume komisi studiomu mulai rutin.
            </p>
          </div>

          <div
            role="group"
            aria-label="Pilih periode tagihan Kreator Pro"
            className="flex items-center gap-1.5 rounded-control border border-hairline bg-surface p-1"
          >
            <button
              type="button"
              aria-pressed={billingCycle === "MONTHLY"}
              onClick={() => setBillingCycle("MONTHLY")}
              className={[
                "min-h-10 rounded-lg px-3.5 text-xs font-semibold transition-colors",
                billingCycle === "MONTHLY"
                  ? "kreiya-glossy-soga text-soga-ink"
                  : "text-ink-muted hover:text-ink",
              ].join(" ")}
            >
              Bulanan
            </button>
            <button
              type="button"
              aria-pressed={billingCycle === "ANNUAL"}
              onClick={() => setBillingCycle("ANNUAL")}
              className={[
                "min-h-10 rounded-lg px-3.5 text-xs font-semibold transition-colors",
                billingCycle === "ANNUAL"
                  ? "kreiya-glossy-soga text-soga-ink"
                  : "text-ink-muted hover:text-ink",
              ].join(" ")}
            >
              Tahunan (hemat 2 bulan)
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {/* Paket 1: Studio Gratis */}
          <SurfaceCard className="flex flex-col justify-between p-6">
            <div>
              <div className="flex items-baseline justify-between gap-2 border-b border-hairline pb-4">
                <div>
                  <h3 className="m-0 font-serif text-xl font-bold text-ink">
                    Studio Gratis
                  </h3>
                  <p className="mt-1 mb-0 text-xs text-ink-muted">
                    Seluruh fitur transaksi aman dan sertifikat HKI sudah
                    tersedia sejak hari pertama.
                  </p>
                </div>
                <span className="shrink-0 font-mono text-lg font-bold text-ink">
                  Rp0
                </span>
              </div>

              <ul className="m-0 mt-4 flex list-none flex-col gap-2.5 p-0 text-xs leading-relaxed text-ink">
                {FREE_ITEMS.map((item) => (
                  <li
                    key={item}
                    className="rounded-control border border-hairline bg-canvas px-3.5 py-2.5"
                  >
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-6">
              <Link
                href="/studio"
                className="kreiya-glass-control inline-flex min-h-11 w-full items-center justify-center rounded-control px-4 text-sm font-semibold text-ink no-underline hover:bg-subtle/80"
              >
                Kelola Studio Gratis
              </Link>
            </div>
          </SurfaceCard>

          {/* Paket 2: Kreator Pro */}
          <LiquidGlassPanel
            as="article"
            variant="panel"
            className="flex flex-col justify-between rounded-card p-6"
          >
            <div>
              <div className="flex items-baseline justify-between gap-2 border-b border-hairline pb-4">
                <div>
                  <h3 className="m-0 font-serif text-xl font-bold text-ink">
                    Kreator Pro
                  </h3>
                  <p className="mt-1 mb-0 text-xs text-ink-muted">
                    {activePlan.savingNote}
                  </p>
                </div>
                <div className="text-right">
                  <span className="block font-mono text-lg font-bold text-soga">
                    {activePlan.billingLabel}
                  </span>
                  {billingCycle === "ANNUAL" ? (
                    <span className="font-mono text-[11px] text-ink-muted">
                      setara Rp
                      {activePlan.effectiveMonthlyIdr.toLocaleString("id-ID")}
                      /bln
                    </span>
                  ) : null}
                </div>
              </div>

              <ul className="m-0 mt-4 flex list-none flex-col gap-2.5 p-0 text-xs leading-relaxed text-ink">
                {PRO_ITEMS.map((item) => (
                  <li
                    key={item}
                    className="kreiya-glass-well rounded-control px-3.5 py-2.5"
                  >
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-6 flex flex-col gap-2">
              <a
                href="#form-aktivasi-pro"
                className="kreiya-glossy-soga inline-flex min-h-11 w-full items-center justify-center rounded-control px-4 text-sm font-semibold text-soga-ink no-underline"
              >
                Ajukan akses awal Kreator Pro
              </a>
              <p className="m-0 text-center font-mono text-[11px] text-ink-muted">
                Akun ledger: PRO_SUBSCRIPTION (pendapatan platform, terpisah dari
                dana escrow)
              </p>
            </div>
          </LiquidGlassPanel>
        </div>
      </section>

      {/* 2. Form Pengajuan Akses Awal Kreator Pro */}
      <section
        id="form-aktivasi-pro"
        aria-labelledby="judul-form-pro"
        className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12"
      >
        <div className="lg:col-span-5">
          <h2
            id="judul-form-pro"
            className="m-0 font-serif text-xl font-bold text-ink"
          >
            Daftar akses awal Kreator Pro
          </h2>
          <p className="mt-2 mb-0 text-sm leading-relaxed text-ink-muted">
            Pembayaran langganan Kreator Pro aktif bersamaan dengan peluncuran
            Midtrans produksi. Daftarkan handle studiomu sekarang agar menjadi
            gelombang pertama yang mendapat slot sorotan.
          </p>

          <SurfaceCard className="mt-4 p-4 text-xs text-ink-muted">
            <strong className="block text-ink">
              Transparansi Pembukuan ADR-001
            </strong>
            Biaya langganan <code className="font-mono text-ink">PRO_SUBSCRIPTION</code>{" "}
            dicatat sebagai pendapatan platform Kreiya dan sama sekali tidak
            bercampur dengan dana titipan komisi kreator di escrow.
          </SurfaceCard>
        </div>

        <SurfaceCard className="p-5 sm:p-6 lg:col-span-7">
          <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="pro-handle"
                  className="block text-xs font-semibold text-ink"
                >
                  Handle studio Kreiya
                </label>
                <input
                  id="pro-handle"
                  type="text"
                  required
                  value={creatorHandle}
                  onChange={(e) => setCreatorHandle(e.target.value)}
                  placeholder="@namastudio"
                  className="mt-1 min-h-11 w-full rounded-control border border-strong bg-surface px-3 font-mono text-sm text-ink placeholder:text-ink-muted focus:border-soga focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="pro-email"
                  className="block text-xs font-semibold text-ink"
                >
                  Email aktif
                </label>
                <input
                  id="pro-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="email@contoh.id"
                  className="mt-1 min-h-11 w-full rounded-control border border-strong bg-surface px-3 text-sm text-ink placeholder:text-ink-muted focus:border-soga focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="pro-volume"
                className="block text-xs font-semibold text-ink"
              >
                Rata-rata komisi per bulan saat ini
              </label>
              <select
                id="pro-volume"
                value={volume}
                onChange={(e) =>
                  setVolume(e.target.value as "1_3" | "4_8" | "9_PLUS")
                }
                className="mt-1 min-h-11 w-full rounded-control border border-strong bg-surface px-3 text-sm text-ink focus:border-soga focus:outline-none"
              >
                <option value="1_3">1 sampai 3 komisi per bulan</option>
                <option value="4_8">4 sampai 8 komisi per bulan</option>
                <option value="9_PLUS">Lebih dari 8 komisi per bulan</option>
              </select>
            </div>

            <fieldset className="m-0 border-0 p-0">
              <legend className="mb-2 text-xs font-semibold text-ink">
                Fitur Pro yang paling dibutuhkan studiomu
              </legend>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {(Object.keys(PRO_FEATURE_LABELS) as ProFeatureKey[]).map(
                  (key) => {
                    const checked = selectedFeatures.includes(key);
                    return (
                      <label
                        key={key}
                        className={[
                          "flex min-h-11 items-center gap-2.5 rounded-control border px-3 py-2 text-xs",
                          checked
                            ? "border-soga bg-surface font-semibold text-ink"
                            : "border-hairline bg-canvas text-ink-muted",
                        ].join(" ")}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleFeature(key)}
                          className="h-4 w-4 shrink-0 accent-soga"
                        />
                        <span>{PRO_FEATURE_LABELS[key]}</span>
                      </label>
                    );
                  }
                )}
              </div>
            </fieldset>

            {feedback ? (
              <div
                role={feedback.tone === "error" ? "alert" : "status"}
                className={[
                  "rounded-control border p-3.5 text-xs font-semibold",
                  feedback.tone === "error"
                    ? "border-error bg-error-bg text-error"
                    : "border-verified bg-verified-bg text-verified",
                ].join(" ")}
              >
                <p className="m-0">{feedback.text}</p>
                {feedback.requestId ? (
                  <p className="mt-1 mb-0 font-mono text-[11px] text-ink">
                    Nomor permintaan: {feedback.requestId}
                  </p>
                ) : null}
              </div>
            ) : null}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <span className="font-mono text-xs text-ink-muted">
                Pilihan tagihan: {activePlan.billingLabel}
              </span>
              <Button
                type="submit"
                variant="primary"
                size="md"
                disabled={isSubmitting}
              >
                {isSubmitting
                  ? "Mencatat permintaan..."
                  : "Daftar akses awal Kreator Pro"}
              </Button>
            </div>
          </form>
        </SurfaceCard>
      </section>
    </div>
  );
}
