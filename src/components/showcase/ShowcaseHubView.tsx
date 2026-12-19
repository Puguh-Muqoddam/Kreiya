"use client";

import React, { useState } from "react";
import Link from "next/link";
import { LiquidGlassPanel } from "@/components/glass/LiquidGlassPanel";
import { Button } from "@/components/ui/Button";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import {
  CREATIVE_CHALLENGE_TRACKS,
  SHOWCASE_SPOTLIGHTS,
} from "@/lib/services/showcase-data";
import type { ChallengeTrack } from "@/lib/validators/commercial";

function formatIdr(amount: number): string {
  return `Rp${Math.round(amount).toLocaleString("id-ID")}`;
}

export function ShowcaseHubView() {
  const [fullName, setFullName] = useState("");
  const [creatorHandle, setCreatorHandle] = useState("");
  const [email, setEmail] = useState("");
  const [themeTrack, setThemeTrack] = useState<ChallengeTrack>(
    "NUSANTARA_KONTEMPORER"
  );
  const [portfolioUrl, setPortfolioUrl] = useState("");
  const [conceptSummary, setConceptSummary] = useState("");
  const [humanMadeConfirmed, setHumanMadeConfirmed] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    tone: "success" | "error";
    text: string;
    ticketId?: string;
  } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/showcase/challenge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          creatorHandle,
          email,
          themeTrack,
          portfolioUrl,
          conceptSummary,
          humanMadeConfirmed,
        }),
      });
      const data = await res.json();

      if (!res.ok || !data.ok) {
        setFeedback({
          tone: "error",
          text: data.error || "Gagal mengirim pendaftaran Creative Challenge.",
        });
        return;
      }

      setFeedback({
        tone: "success",
        text: data.message,
        ticketId: data.ticketId,
      });
      setFullName("");
      setCreatorHandle("");
      setEmail("");
      setPortfolioUrl("");
      setConceptSummary("");
      setHumanMadeConfirmed(false);
    } catch {
      setFeedback({
        tone: "error",
        text: "Terjadi gangguan jaringan saat mengirim pendaftaran.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col gap-10">
      {/* 1. Sorotan Kreator Terverifikasi (Galeri Spesimen Kurasi) */}
      <section aria-labelledby="judul-sorotan">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2
              id="judul-sorotan"
              className="m-0 font-serif text-xl font-bold text-ink sm:text-2xl"
            >
              Sorotan kreator terverifikasi
            </h2>
            <p className="mt-1 mb-0 text-xs text-ink-muted">
              Contoh kurasi profil kreator non-AI lengkap dengan catatan bukti
              proses dan tautan langsung ke layanan komisi.
            </p>
          </div>
          <Link
            href="/explore"
            className="inline-flex min-h-11 items-center rounded-control px-3 text-xs font-semibold text-soga no-underline hover:underline"
          >
            Lihat seluruh katalog
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {SHOWCASE_SPOTLIGHTS.map((spot) => (
            <SurfaceCard
              key={spot.id}
              as="article"
              className="flex flex-col justify-between p-4"
            >
              <div>
                <div
                  className="relative flex aspect-[16/8] flex-col justify-between overflow-hidden rounded-xl p-4 text-[#FAF6F0]"
                  style={{ background: spot.swatchBg }}
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-2 rounded-lg border border-white/15"
                  />
                  <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-md bg-[#215C38] px-2 py-0.5 font-mono text-[11px] font-bold text-[#FAF6F0]">
                      Kreiya-Verified
                    </span>
                    <span className="font-mono text-[11px] text-[#FAF6F0]/85">
                      {spot.canvasSpec}
                    </span>
                  </div>
                  <div className="relative z-10 mt-auto">
                    <span className="block font-mono text-[10px] tracking-wider text-[#FAF6F0]/80 uppercase">
                      {spot.mediumSpec}
                    </span>
                    <h3 className="mt-0.5 mb-0 font-serif text-base font-bold text-[#FAF6F0]">
                      {spot.workTitle}
                    </h3>
                  </div>
                </div>

                <div className="mt-3.5 flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      aria-hidden="true"
                      className={[
                        "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-xs font-bold",
                        spot.badgeColor,
                      ].join(" ")}
                    >
                      {spot.initials}
                    </span>
                    <div className="min-w-0">
                      <p className="m-0 truncate text-sm font-bold text-ink">
                        {spot.creatorName}{" "}
                        <span className="font-mono text-xs font-normal text-ink-muted">
                          @{spot.creatorHandle}
                        </span>
                      </p>
                      <p className="m-0 truncate text-xs text-ink-muted">
                        {spot.specialty}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 font-mono text-xs font-bold text-ink">
                    Mulai {formatIdr(spot.startingPrice)}
                  </span>
                </div>

                <p className="mt-3 mb-0 rounded-control border border-hairline bg-canvas px-3 py-2 text-xs text-ink-muted">
                  <strong className="text-ink">Bukti proses:</strong>{" "}
                  {spot.processProofSummary}
                </p>
              </div>

              <div className="mt-4 flex flex-wrap gap-2 border-t border-hairline pt-3">
                <Link
                  href={`/brief/${spot.serviceId}`}
                  className="kreiya-glossy-soga inline-flex min-h-11 flex-1 items-center justify-center rounded-control px-3.5 text-xs font-semibold text-soga-ink no-underline"
                >
                  Ajukan brief ke @{spot.creatorHandle}
                </Link>
                <Link
                  href={`/@${spot.creatorHandle}`}
                  className="kreiya-glass-control inline-flex min-h-11 items-center justify-center rounded-control px-4 text-xs font-semibold text-ink no-underline hover:bg-subtle/80"
                >
                  Lihat profil
                </Link>
              </div>
            </SurfaceCard>
          ))}
        </div>
      </section>

      {/* 2. Kreiya Creative Challenge (Aturan & Formulir Pendaftaran) */}
      <section
        id="creative-challenge"
        aria-labelledby="judul-challenge"
        className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12"
      >
        <div className="flex flex-col gap-4 lg:col-span-5">
          <div>
            <h2
              id="judul-challenge"
              className="m-0 font-serif text-xl font-bold text-ink sm:text-2xl"
            >
              Kreiya Creative Challenge
            </h2>
            <p className="mt-1.5 mb-0 text-sm leading-relaxed text-ink-muted">
              Ajang kurasi karya orisinal buatan manusia untuk memperkenalkan
              ilustrator Indonesia ke pembeli komersial dan mitra UMKM. Hak
              cipta karya tetap sepenuhnya milik peserta sesuai UU Hak Cipta No.
              28 Tahun 2014.
            </p>
          </div>

          <div className="flex flex-col gap-3">
            {CREATIVE_CHALLENGE_TRACKS.map((track) => (
              <SurfaceCard key={track.id} className="p-4">
                <h3 className="m-0 font-serif text-sm font-bold text-ink">
                  {track.label}
                </h3>
                <p className="mt-1 mb-1.5 text-xs leading-relaxed text-ink-muted">
                  {track.briefNote}
                </p>
                <p className="m-0 font-mono text-[11px] text-tarum">
                  Syarat unggah: {track.deliverableSpec}
                </p>
              </SurfaceCard>
            ))}
          </div>

          <SurfaceCard className="p-4 text-xs text-ink-muted">
            <strong className="block text-ink">
              Ketentuan Integritas &amp; Privasi UU PDP
            </strong>
            Karya yang memakai Generative AI didiskualifikasi. File kerja mentah
            atau timelapse bukti proses hanya diperiksa tim kurator dan otomatis
            dihapus maksimal 30 hari setelah penjurian selesai.
          </SurfaceCard>
        </div>

        <LiquidGlassPanel
          as="div"
          variant="panel"
          className="rounded-card p-5 sm:p-6 lg:col-span-7"
        >
          <h3 className="m-0 font-serif text-lg font-bold text-ink">
            Daftar peserta Creative Challenge
          </h3>
          <p className="mt-1 mb-5 text-xs text-ink-muted">
            Isi biodata singkat dan konsep karyamu untuk mendapatkan nomor tiket
            kurasi.
          </p>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="chg-fullname"
                  className="block text-xs font-semibold text-ink"
                >
                  Nama lengkap atau nama pena
                </label>
                <input
                  id="chg-fullname"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Nama lengkapmu"
                  className="mt-1 min-h-11 w-full rounded-control border border-strong bg-surface px-3 text-sm text-ink placeholder:text-ink-muted focus:border-soga focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="chg-handle"
                  className="block text-xs font-semibold text-ink"
                >
                  Handle kreator
                </label>
                <input
                  id="chg-handle"
                  type="text"
                  required
                  value={creatorHandle}
                  onChange={(e) => setCreatorHandle(e.target.value)}
                  placeholder="@namastudio"
                  className="mt-1 min-h-11 w-full rounded-control border border-strong bg-surface px-3 font-mono text-sm text-ink placeholder:text-ink-muted focus:border-soga focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="chg-email"
                  className="block text-xs font-semibold text-ink"
                >
                  Email aktif
                </label>
                <input
                  id="chg-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="email@contoh.id"
                  className="mt-1 min-h-11 w-full rounded-control border border-strong bg-surface px-3 text-sm text-ink placeholder:text-ink-muted focus:border-soga focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="chg-track"
                  className="block text-xs font-semibold text-ink"
                >
                  Kategori tema
                </label>
                <select
                  id="chg-track"
                  value={themeTrack}
                  onChange={(e) =>
                    setThemeTrack(e.target.value as ChallengeTrack)
                  }
                  className="mt-1 min-h-11 w-full rounded-control border border-strong bg-surface px-3 text-sm text-ink focus:border-soga focus:outline-none"
                >
                  {CREATIVE_CHALLENGE_TRACKS.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="chg-portfolio"
                className="block text-xs font-semibold text-ink"
              >
                Tautan portofolio atau profil Kreiya (opsional)
              </label>
              <input
                id="chg-portfolio"
                type="url"
                value={portfolioUrl}
                onChange={(e) => setPortfolioUrl(e.target.value)}
                placeholder="https://kreiya.id/@namastudio"
                className="mt-1 min-h-11 w-full rounded-control border border-strong bg-surface px-3 text-sm text-ink placeholder:text-ink-muted focus:border-soga focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="chg-concept"
                className="block text-xs font-semibold text-ink"
              >
                Ringkasan konsep karya dan media pengerjaan
              </label>
              <textarea
                id="chg-concept"
                rows={3}
                required
                value={conceptSummary}
                onChange={(e) => setConceptSummary(e.target.value)}
                placeholder="Jelaskan ide ilustrasi, perangkat lunak/media manual, dan inspirasi yang akan kamu buat..."
                className="mt-1 w-full rounded-control border border-strong bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-soga focus:outline-none"
              />
            </div>

            <label className="flex items-start gap-2.5 rounded-control border border-hairline bg-canvas p-3 text-xs text-ink">
              <input
                type="checkbox"
                checked={humanMadeConfirmed}
                onChange={(e) => setHumanMadeConfirmed(e.target.checked)}
                className="mt-0.5 h-4 w-4 shrink-0 accent-soga"
              />
              <span>
                Saya menyatakan karya yang didaftarkan 100% dikerjakan tangan
                manusia tanpa Generative AI dan bersedia melampirkan bukti
                proses (file layer atau timelapse) untuk pemeriksaan kurator.
              </span>
            </label>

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
                {feedback.ticketId ? (
                  <p className="mt-1 mb-0 font-mono text-[11px] text-ink">
                    Tiket pendaftaran: {feedback.ticketId}
                  </p>
                ) : null}
              </div>
            ) : null}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <span className="text-[11px] text-ink-muted">
                Gratis biaya pendaftaran · Hak cipta 100% tetap milik kreator.
              </span>
              <Button
                type="submit"
                variant="primary"
                size="md"
                disabled={isSubmitting}
              >
                {isSubmitting
                  ? "Mengirim pendaftaran..."
                  : "Kirim pendaftaran tantangan"}
              </Button>
            </div>
          </form>
        </LiquidGlassPanel>
      </section>
    </div>
  );
}
