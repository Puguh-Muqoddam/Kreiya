"use client";

import React from "react";
import Link from "next/link";
import { StatusSeal } from "@/components/ui/StatusSeal";
import {
  StudioTabs,
  StudioTabsContent,
  StudioTabsList,
  StudioTabsTrigger,
} from "@/components/ui/StudioTabs";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import type { PublicCreatorProfileDTO } from "@/lib/services/service";

function formatIdr(amount: number): string {
  return `IDR ${Math.round(amount).toLocaleString("id-ID")}`;
}

const ART_GRADIENTS: Record<string, [string, string, string]> = {
  "rose-alchemist": ["#6D3B47", "#C47D7F", "#2F2127"],
  "crimson-ink": ["#1E1B1C", "#423336", "#141112"],
  "twilight-ridge": ["#253647", "#6B5B6E", "#191E29"],
  "soga-mandala": ["#5E2C23", "#B56A45", "#291815"],
  "vtuber-sheet": ["#223B4D", "#5887A6", "#18242E"],
  "emote-pack": ["#6B4A2D", "#C79252", "#2C2017"],
  "sepia-lineart": ["#453B34", "#8C7B6E", "#211C19"],
};

export function CreatorProfileView({
  profile,
}: {
  profile: PublicCreatorProfileDTO;
}) {
  const firstOpenService =
    profile.services.find((s) => s.slotStatus === "OPEN") ??
    profile.services[0];

  return (
    <div className="flex flex-col gap-6">
      {/* Header Profil Kreator */}
      <SurfaceCard className="p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-4">
            <span
              aria-hidden="true"
              className="kreiya-glossy-soga inline-flex h-16 w-16 shrink-0 items-center justify-center rounded-full font-serif text-xl font-bold text-soga-ink"
            >
              {profile.handle.slice(0, 2).toUpperCase()}
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="m-0 font-serif text-xl font-bold text-ink sm:text-2xl">
                  {profile.fullName}
                </h2>
                {profile.verified ? (
                  <StatusSeal
                    tone="verified"
                    label="Kreiya-Verified Human-Made"
                  />
                ) : null}
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                <span className="font-mono font-bold text-tarum">
                  @{profile.handle}
                </span>
                {profile.badgeSerialNumber ? (
                  <>
                    <span>·</span>
                    <span className="font-mono">
                      Seri {profile.badgeSerialNumber}
                    </span>
                  </>
                ) : null}
                <span>·</span>
                <span>{profile.culturalSpecialty}</span>
              </div>
              <p className="mt-2 mb-0 max-w-2xl text-sm leading-relaxed text-ink-muted">
                {profile.bio}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {firstOpenService ? (
              <Link
                href={`/brief/${firstOpenService.id}`}
                className="kreiya-glossy-soga inline-flex min-h-11 items-center justify-center rounded-glass-bar px-5 text-sm font-bold text-soga-ink no-underline"
              >
                Ajukan Komisi
              </Link>
            ) : null}
            <Link
              href="/studio"
              className="kreiya-glass-control inline-flex min-h-11 items-center justify-center rounded-glass-bar px-4 text-xs font-bold text-ink no-underline hover:bg-subtle/80"
            >
              Kelola di Studio
            </Link>
          </div>
        </div>
      </SurfaceCard>

      {/* Tab Komisi & Portofolio */}
      <StudioTabs defaultValue="komisi">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <StudioTabsList aria-label="Bagian profil kreator">
            <StudioTabsTrigger value="komisi">
              Komisi ({profile.services.length})
            </StudioTabsTrigger>
            <StudioTabsTrigger value="portofolio">
              Portofolio ({profile.portfolio.length})
            </StudioTabsTrigger>
          </StudioTabsList>

          <span className="kreiya-glass-control rounded-glass-bar px-3 py-1 font-mono text-[11px] font-semibold text-ink-muted">
            {profile.isLiveDb
              ? "Sumber: Database Supabase"
              : "Sumber: Data Contoh Lokal (DB belum dimigrasi)"}
          </span>
        </div>

        <StudioTabsContent value="komisi">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {profile.services.map((svc) => {
              const sealTone =
                svc.slotStatus === "OPEN"
                  ? "open"
                  : svc.slotStatus === "WAITLIST"
                    ? "waitlist"
                    : "full";
              const remaining = Math.max(0, svc.maxSlots - svc.activeSlots);

              return (
                <SurfaceCard
                  key={svc.id}
                  as="article"
                  className="flex flex-col justify-between p-5"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <StatusSeal
                        tone={sealTone}
                        label={
                          svc.slotStatus === "OPEN"
                            ? `OPEN · ${remaining} slot tersisa`
                            : svc.slotStatus
                        }
                      />
                      <span className="kreiya-glass-control rounded-glass-bar px-2.5 py-0.5 text-[11px] font-semibold text-ink-muted">
                        {svc.categoryName}
                      </span>
                    </div>

                    <h3 className="mt-3 mb-1 font-serif text-lg font-bold text-ink">
                      {svc.title}
                    </h3>
                    <p className="m-0 text-xs leading-relaxed text-ink-muted">
                      {svc.description}
                    </p>

                    <div className="kreiya-glass-well mt-4 grid grid-cols-3 gap-2 rounded-2xl p-3 text-center text-xs">
                      <div>
                        <span className="block text-[11px] text-ink-muted">
                          Personal
                        </span>
                        <span className="font-mono font-bold text-ink">
                          {formatIdr(svc.basePrice)}
                        </span>
                      </div>
                      <div>
                        <span className="block text-[11px] text-ink-muted">
                          Komersial
                        </span>
                        <span className="font-mono font-bold text-ink">
                          +{formatIdr(svc.commercialExtra)}
                        </span>
                      </div>
                      <div>
                        <span className="block text-[11px] text-ink-muted">
                          Eksklusif
                        </span>
                        <span className="font-mono font-bold text-ink">
                          +{formatIdr(svc.exclusiveExtra)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-hairline pt-3">
                    <span className="text-xs text-ink-muted">
                      Estimasi {svc.deliveryDaysEstimate} hari ·{" "}
                      {svc.maxRevisions}x revisi
                    </span>
                    <Link
                      href={`/brief/${svc.id}`}
                      className="kreiya-glossy-soga inline-flex min-h-10 items-center justify-center rounded-glass-bar px-4 text-xs font-bold text-soga-ink no-underline"
                    >
                      Pilih Layanan
                    </Link>
                  </div>
                </SurfaceCard>
              );
            })}
          </div>
        </StudioTabsContent>

        <StudioTabsContent value="portofolio">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <p className="m-0 text-xs text-ink-muted">
              Seluruh pratinjau portofolio dilindungi konversi WebP ber-watermark
              dan header{" "}
              <code className="font-mono">X-Robots-Tag: noai, noimageai</code>.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {profile.portfolio.map((work) => {
              const [c1, c2, c3] =
                ART_GRADIENTS[work.artVariant] ??
                ART_GRADIENTS["rose-alchemist"];
              return (
                <SurfaceCard
                  key={work.id}
                  as="article"
                  className="overflow-hidden p-2"
                >
                  <div
                    className="relative flex aspect-[4/3] items-end justify-between overflow-hidden rounded-xl p-3"
                    style={{
                      background: `linear-gradient(135deg, ${c1} 0%, ${c2} 55%, ${c3} 100%)`,
                    }}
                  >
                    <span className="pointer-events-none absolute inset-0 flex items-center justify-center font-mono text-[10px] font-bold tracking-widest text-[#FAF6F0]/25 uppercase">
                      KREIYA · @{profile.handle}
                    </span>
                    <span className="kreiya-hero-glass relative z-10 rounded-glass-bar px-2.5 py-0.5 text-[10px] font-semibold text-[#FAF6F0]">
                      {work.category}
                    </span>
                  </div>
                  <div className="px-1.5 pt-2.5 pb-1">
                    <h3 className="m-0 text-sm font-bold text-ink">
                      {work.title}
                    </h3>
                    <p className="mt-0.5 mb-0 text-[11px] text-ink-muted">
                      Pratinjau ber-watermark · Anti-AI Scraping
                    </p>
                  </div>
                </SurfaceCard>
              );
            })}
          </div>
        </StudioTabsContent>
      </StudioTabs>
    </div>
  );
}
