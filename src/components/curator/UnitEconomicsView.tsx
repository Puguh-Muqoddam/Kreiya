"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { LiquidGlassPanel } from "@/components/glass/LiquidGlassPanel";
import { StatusSeal } from "@/components/ui/StatusSeal";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import type { UnitEconomicsReportDTO } from "@/lib/services/analytics";

type LedgerTaxFilter = "ALL" | "PLATFORM_REVENUE" | "PASS_THROUGH";

function formatIdr(amount: number): string {
  return `Rp${Math.round(amount).toLocaleString("id-ID")}`;
}

export function UnitEconomicsView({
  report,
}: {
  report: UnitEconomicsReportDTO;
}) {
  const [taxFilter, setTaxFilter] = useState<LedgerTaxFilter>("ALL");

  const visibleEntries = useMemo(() => {
    if (taxFilter === "ALL") return report.entries;
    return report.entries.filter((e) => e.taxCategory === taxFilter);
  }, [report.entries, taxFilter]);

  const pkpBarWidth = Math.min(
    100,
    Math.max(report.taxCompliance.pkpUsagePercent > 0 ? 1 : 0, report.taxCompliance.pkpUsagePercent)
  );

  return (
    <div className="flex flex-col gap-6">
      {/* Bar Status Sumber Data & Aksi Ekspor CSV */}
      <SurfaceCard className="p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <StatusSeal
              tone={report.isLiveDb ? "verified" : "escrow"}
              label={
                report.isLiveDb
                  ? "Sumber: Database Live Ledger"
                  : "Simulasi Pembukuan Lokal (Contoh)"
              }
            />
            <span className="font-mono text-xs text-ink-muted">
              {report.entries.length} baris append-only ledger
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/curator"
              className="kreiya-glass-control inline-flex min-h-11 items-center rounded-control px-4 text-xs font-semibold text-ink no-underline hover:bg-subtle/80"
            >
              Kembali ke Meja Kurator
            </Link>
            <a
              href="/api/curator/tax-report.csv"
              className="kreiya-glossy-soga inline-flex min-h-11 items-center rounded-control px-4 text-xs font-semibold text-soga-ink no-underline"
            >
              Unduh Laporan Pajak (CSV)
            </a>
          </div>
        </div>
      </SurfaceCard>

      {/* Keputusan 1: Pemisahan Omzet Pajak Kreiya vs Dana Titipan (Agent Model) */}
      <section
        aria-labelledby="judul-agent-model"
        className="grid grid-cols-1 gap-5 lg:grid-cols-12"
      >
        {/* Kiri: Omzet Kena Pajak Kreiya (Platform Revenue) */}
        <LiquidGlassPanel
          as="article"
          variant="panel"
          className="rounded-card p-5 sm:p-6 lg:col-span-6"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-hairline pb-3">
            <div>
              <h2
                id="judul-agent-model"
                className="m-0 font-serif text-lg font-bold text-ink"
              >
                Omzet Kena Pajak Kreiya (Platform Revenue)
              </h2>
              <p className="mt-0.5 mb-0 text-xs text-ink-muted">
                Dasar penghitungan PPh Final UMKM 0,5% (PP 55/2022) &amp;
                pemantauan ambang PKP.
              </p>
            </div>
            <span className="font-mono text-xl font-bold text-soga">
              {formatIdr(report.platformRevenue.totalTaxableRevenue)}
            </span>
          </div>

          <dl className="m-0 mt-4 flex flex-col gap-2.5 text-xs">
            <div className="flex justify-between gap-2">
              <dt className="text-ink-muted">
                CREATOR_PLATFORM_FEE (5% komisi + lisensi)
              </dt>
              <dd className="m-0 font-mono font-semibold text-ink">
                {formatIdr(report.platformRevenue.creatorPlatformFeeTotal)}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-ink-muted">
                BUYER_SERVICE_FEE (3% min. Rp3.000)
              </dt>
              <dd className="m-0 font-mono font-semibold text-ink">
                {formatIdr(report.platformRevenue.buyerServiceFeeTotal)}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-ink-muted">PRO_SUBSCRIPTION (Kreator Pro)</dt>
              <dd className="m-0 font-mono font-semibold text-ink">
                {formatIdr(report.platformRevenue.proSubscriptionTotal)}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-ink-muted">B2B_MARGIN (12% proyek B2B)</dt>
              <dd className="m-0 font-mono font-semibold text-ink">
                {formatIdr(report.platformRevenue.b2bMarginTotal)}
              </dd>
            </div>
            <div className="flex justify-between gap-2 border-t border-hairline pt-2.5">
              <dt className="font-semibold text-ink">
                Estimasi PPh Final UMKM (0,5%)
              </dt>
              <dd className="m-0 font-mono font-bold text-soga">
                {formatIdr(report.taxCompliance.estimatedPphFinalIdr)}
              </dd>
            </div>
          </dl>

          {/* Pemantauan Ambang PKP Rp4,8 Miliar */}
          <div className="kreiya-glass-well mt-4 rounded-xl p-3.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-ink">
                Pemantauan Ambang PKP (Rp4,8 Miliar/tahun)
              </span>
              <span className="font-mono text-tarum">
                {report.taxCompliance.pkpUsagePercent.toFixed(4)}% terpakai
              </span>
            </div>
            <div
              aria-hidden="true"
              className="mt-2 h-2 w-full overflow-hidden rounded-full bg-subtle"
            >
              <div
                className="h-full rounded-full bg-tarum"
                style={{ width: `${pkpBarWidth}%` }}
              />
            </div>
            <p className="mt-1.5 mb-0 font-mono text-[11px] text-ink-muted">
              Sisa ruang sebelum wajib PKP:{" "}
              {formatIdr(report.taxCompliance.remainingBeforePkpIdr)}
            </p>
          </div>
        </LiquidGlassPanel>

        {/* Kanan: Kewajiban Dana Titipan (Pass-Through / Non-Omzet) */}
        <SurfaceCard className="p-5 sm:p-6 lg:col-span-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-hairline pb-3">
            <div>
              <h2 className="m-0 font-serif text-lg font-bold text-ink">
                Dana Titipan &amp; Pass-Through (Bukan Omzet Pajak)
              </h2>
              <p className="mt-0.5 mb-0 text-xs text-ink-muted">
                Dana milik kreator, refund pembeli, dan biaya Midtrans yang
                diteruskan.
              </p>
            </div>
            <span className="font-mono text-xl font-bold text-tarum">
              {formatIdr(report.passThrough.gmvEscrowTotal)}
            </span>
          </div>

          <dl className="m-0 mt-4 flex flex-col gap-2.5 text-xs">
            <div className="flex justify-between gap-2">
              <dt className="text-ink-muted">
                ESCROW_HOLD (Total GMV dititipkan)
              </dt>
              <dd className="m-0 font-mono font-semibold text-ink">
                {formatIdr(report.passThrough.gmvEscrowTotal)}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-ink-muted">
                CREATOR_RELEASE (Hak bersih kreator cair)
              </dt>
              <dd className="m-0 font-mono font-semibold text-ink">
                {formatIdr(report.passThrough.creatorReleaseTotal)}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-ink-muted">
                PAYOUT (Sudah ditransfer ke rekening kreator)
              </dt>
              <dd className="m-0 font-mono font-semibold text-ink">
                {formatIdr(report.passThrough.payoutTotal)}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-ink-muted">
                REFUND (Pengembalian porsi belum disetujui)
              </dt>
              <dd className="m-0 font-mono font-semibold text-ink">
                {formatIdr(report.passThrough.refundTotal)}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-ink-muted">
                PG_MDR_PASSTHROUGH (MDR Midtrans dari pembeli)
              </dt>
              <dd className="m-0 font-mono font-semibold text-ink">
                {formatIdr(report.passThrough.pgMdrPassThroughTotal)}
              </dd>
            </div>
            <div className="flex justify-between gap-2 border-t border-hairline pt-2.5">
              <dt className="font-semibold text-ink">
                Kewajiban Escrow Masih Tertahan
              </dt>
              <dd className="m-0 font-mono font-bold text-tarum">
                {formatIdr(report.passThrough.activeEscrowLiability)}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="font-semibold text-ink">
                Saldo Kreator Siap Tarik (Belum Payout)
              </dt>
              <dd className="m-0 font-mono font-bold text-verified">
                {formatIdr(report.passThrough.pendingCreatorPayoutLiability)}
              </dd>
            </div>
          </dl>
        </SurfaceCard>
      </section>

      {/* Keputusan 2: Unit Economics Take Rate & Kesehatan Order */}
      <section aria-labelledby="judul-unit-econ">
        <h2
          id="judul-unit-econ"
          className="m-0 mb-3 font-serif text-lg font-bold text-ink"
        >
          Kesehatan Unit Economics &amp; Retensi
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <SurfaceCard className="p-4">
            <span className="block text-xs text-ink-muted">
              Net Take Rate Komisi (di luar MDR)
            </span>
            <span className="mt-1 block font-mono text-2xl font-bold text-ink">
              {report.unitEconomics.netTakeRateExclMdrPercent.toFixed(2)}%
            </span>
            <span className="mt-1 block text-[11px] text-ink-muted">
              Target ADR-001: &gt;= {report.unitEconomics.targetNetTakeRatePercent}%
              saat seluruh milestone selesai (5% kreator + 3% pembeli).
            </span>
          </SurfaceCard>

          <SurfaceCard className="p-4">
            <span className="block text-xs text-ink-muted">
              Blended Take Rate (Termasuk Pro &amp; B2B 12%)
            </span>
            <span className="mt-1 block font-mono text-2xl font-bold text-soga">
              {report.unitEconomics.blendedTakeRatePercent.toFixed(2)}%
            </span>
            <span className="mt-1 block text-[11px] text-ink-muted">
              Rasio total omzet platform terhadap total GMV escrow.
            </span>
          </SurfaceCard>

          <SurfaceCard className="p-4">
            <span className="block text-xs text-ink-muted">
              Penyelesaian Order &amp; Retensi Pembeli
            </span>
            <span className="mt-1 block font-mono text-2xl font-bold text-tarum">
              {report.unitEconomics.completedOrders}/
              {report.unitEconomics.totalOrders} selesai
            </span>
            <span className="mt-1 block text-[11px] text-ink-muted">
              Sengketa aktif: {report.unitEconomics.disputedOrders} · Pembeli
              berulang: {report.unitEconomics.repeatBuyers}/
              {report.unitEconomics.uniqueBuyers} (
              {report.unitEconomics.buyerRetentionPercent}%)
            </span>
          </SurfaceCard>
        </div>
      </section>

      {/* Keputusan 3: Jurnal Append-Only Ledger (Filter Pajak) */}
      <section aria-labelledby="judul-jurnal">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2
            id="judul-jurnal"
            className="m-0 font-serif text-lg font-bold text-ink"
          >
            Jurnal Append-Only Ledger ({visibleEntries.length} entri)
          </h2>

          <div
            role="group"
            aria-label="Filter kategori pajak jurnal ledger"
            className="flex flex-wrap gap-1.5"
          >
            {(
              [
                { id: "ALL", label: "Semua akun" },
                { id: "PLATFORM_REVENUE", label: "Omzet pajak" },
                { id: "PASS_THROUGH", label: "Pass-through" },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                aria-pressed={taxFilter === f.id}
                onClick={() => setTaxFilter(f.id)}
                className={[
                  "min-h-11 rounded-control px-3.5 text-xs font-semibold transition-colors",
                  taxFilter === f.id
                    ? "kreiya-glossy-soga text-soga-ink"
                    : "kreiya-glass-control text-ink hover:bg-subtle/80",
                ].join(" ")}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <SurfaceCard className="p-4">
          {visibleEntries.length === 0 ? (
            <p className="m-0 py-6 text-center text-xs text-ink-muted">
              Tidak ada baris ledger untuk kategori filter ini.
            </p>
          ) : (
            <div className="flex flex-col gap-2.5">
              {visibleEntries.map((row) => (
                <div
                  key={row.idempotencyKey}
                  className="flex flex-col justify-between gap-2 rounded-control border border-hairline bg-canvas p-3 text-xs sm:flex-row sm:items-center"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-bold text-ink">
                        {row.accountType}
                      </span>
                      <span
                        className={[
                          "rounded-md px-2 py-0.5 font-mono text-[10px] font-bold",
                          row.taxCategory === "PLATFORM_REVENUE"
                            ? "bg-soga/15 text-soga"
                            : "bg-tarum/15 text-tarum",
                        ].join(" ")}
                      >
                        {row.taxCategory === "PLATFORM_REVENUE"
                          ? "OMZET PAJAK"
                          : "PASS-THROUGH"}
                      </span>
                      <span className="font-mono text-[11px] text-ink-muted">
                        {row.invoiceNumber}
                      </span>
                    </div>
                    <p className="mt-1 mb-0 text-[11px] text-ink-muted">
                      {row.description}
                    </p>
                  </div>

                  <div className="shrink-0 text-left sm:text-right">
                    <span className="block font-mono text-sm font-bold text-ink">
                      {row.direction === "DEBIT" ? "-" : "+"}
                      {formatIdr(row.amount)}
                    </span>
                    <span className="font-mono text-[10px] text-ink-muted">
                      {row.createdAtIso.slice(0, 10)} · {row.direction}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </SurfaceCard>
      </section>
    </div>
  );
}
