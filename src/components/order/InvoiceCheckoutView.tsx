"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import type { OrderStatus } from "@prisma/client";
import { LiquidGlassPanel } from "@/components/glass/LiquidGlassPanel";
import { Button } from "@/components/ui/Button";
import { StatusSeal } from "@/components/ui/StatusSeal";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import type { ClientOrderInvoiceDTO } from "@/lib/services/ledger";
import { calculateHybridPricing, PAYMENT_MDR_META } from "@/lib/services/pricing";
import type { PaymentMethodEstimate } from "@/lib/validators/order";

interface PaymentAllocationRow {
  id: string;
  label: string;
  categoryLabel: string;
  amount: number;
  createdAtLabel: string;
}

const ACCOUNT_LABELS: Record<string, { label: string; category: string }> = {
  ESCROW_HOLD: {
    label: "Dana Ditahan di Escrow",
    category: "Untuk Kreator (Bertahap)",
  },
  BUYER_SERVICE_FEE: {
    label: "Biaya Layanan Pembeli",
    category: "Biaya Platform",
  },
  PG_MDR_PASSTHROUGH: {
    label: "Biaya Kanal Pembayaran",
    category: "Penyedia Pembayaran",
  },
  CREATOR_RELEASE: {
    label: "Pencairan ke Kreator",
    category: "Milestone Disetujui",
  },
  CREATOR_PLATFORM_FEE: {
    label: "Biaya Platform Kreator",
    category: "Biaya Platform",
  },
  REFUND: {
    label: "Pengembalian Dana",
    category: "Refund Pembeli",
  },
};

function formatIdr(amount: number): string {
  return `Rp${Math.round(amount).toLocaleString("id-ID")}`;
}

function mapLedgerRowToCustomer(entry: {
  id?: string;
  accountType: string;
  amount: number;
  idempotencyKey: string;
  createdAtLabel?: string;
}): PaymentAllocationRow {
  const meta = ACCOUNT_LABELS[entry.accountType] ?? {
    label: "Catatan Pembayaran",
    category: "Transaksi",
  };
  return {
    id: entry.id ?? entry.idempotencyKey,
    label: meta.label,
    categoryLabel: meta.category,
    amount: entry.amount,
    createdAtLabel: entry.createdAtLabel ?? "Tercatat",
  };
}

export function InvoiceCheckoutView({
  initialInvoice,
}: {
  initialInvoice: ClientOrderInvoiceDTO;
}) {
  const [status, setStatus] = useState<OrderStatus>(initialInvoice.status);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodEstimate>(
    initialInvoice.paymentMethod
  );
  const [allocations, setAllocations] = useState<PaymentAllocationRow[]>(
    initialInvoice.ledgerEntries.map(mapLedgerRowToCustomer)
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [notice, setNotice] = useState<{
    tone: "info" | "success" | "error";
    text: string;
  } | null>(null);

  const livePricing = useMemo(
    () =>
      calculateHybridPricing({
        basePrice: initialInvoice.basePrice,
        licenseType: initialInvoice.licenseType,
        commercialExtra:
          initialInvoice.licenseType === "COMMERCIAL_STD"
            ? initialInvoice.licenseFee
            : 250_000,
        exclusiveExtra:
          initialInvoice.licenseType === "EXCLUSIVE_BUYOUT"
            ? initialInvoice.licenseFee
            : 1_200_000,
        paymentMethod,
      }),
    [initialInvoice, paymentMethod]
  );

  const isFunded =
    status === "FUNDED" || status === "IN_PROGRESS" || status === "COMPLETED";

  const handleCheckout = async () => {
    setIsSubmitting(true);
    setNotice(null);

    try {
      const res = await fetch("/api/payments/midtrans/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: initialInvoice.orderId,
          paymentMethod,
        }),
      });

      const data = await res.json();

      if (!res.ok || !data.ok) {
        setNotice({
          tone: "error",
          text: data.error || "Gagal memulai pembayaran. Silakan coba lagi.",
        });
        return;
      }

      if (data.redirectUrl) {
        window.location.href = data.redirectUrl;
        return;
      }

      if (data.mode === "local_simulation" && Array.isArray(data.plannedLedger)) {
        const nowLabel = new Date().toLocaleTimeString("id-ID", {
          hour: "2-digit",
          minute: "2-digit",
        });
        const existingIds = new Set(allocations.map((r) => r.id));
        const incoming = data.plannedLedger
          .filter(
            (entry: { idempotencyKey: string }) =>
              !existingIds.has(entry.idempotencyKey)
          )
          .map(
            (entry: {
              accountType: string;
              amount: number;
              idempotencyKey: string;
            }) =>
              mapLedgerRowToCustomer({
                accountType: entry.accountType,
                amount: entry.amount,
                idempotencyKey: entry.idempotencyKey,
                createdAtLabel: nowLabel,
              })
          );

        if (incoming.length > 0) {
          setAllocations((prev) => [...prev, ...incoming]);
        }
        setStatus("FUNDED");
        setNotice({
          tone: "success",
          text: `Pembayaran via ${PAYMENT_MDR_META[paymentMethod].label} berhasil dikonfirmasi. Dana kini aman di escrow dan kreator dapat mulai mengerjakan Milestone 1.`,
        });
      }
    } catch {
      setNotice({
        tone: "error",
        text: "Terjadi gangguan jaringan saat memproses pembayaran.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Status Invoice */}
      <SurfaceCard className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <StatusSeal
              tone={isFunded ? "verified" : "escrow"}
              label={
                isFunded ? "Dana Escrow Terkunci" : "Menunggu Pembayaran"
              }
            />
            <span className="kreiya-glass-control rounded-control px-3 py-1 font-mono text-xs font-semibold text-ink-muted">
              {initialInvoice.invoiceNumber}
            </span>
          </div>

          <Link
            href={`/orders/${initialInvoice.invoiceNumber}`}
            className="kreiya-glass-control inline-flex min-h-11 items-center rounded-control px-4 text-xs font-bold text-ink no-underline hover:bg-subtle/80"
          >
            Kembali ke Workspace Order
          </Link>
        </div>
      </SurfaceCard>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Kolom Kiri: Rincian Tagihan & Metode Bayar */}
        <LiquidGlassPanel
          as="section"
          variant="panel"
          className="rounded-card p-5 sm:p-6 lg:col-span-7"
        >
          <div className="border-b border-hairline pb-4">
            <h2 className="m-0 font-serif text-xl font-bold text-ink">
              Rincian Pembayaran
            </h2>
            <p className="mt-1 mb-0 text-xs text-ink-muted">
              <strong className="text-ink">{initialInvoice.serviceTitle}</strong>{" "}
              oleh <span className="font-mono">@{initialInvoice.creatorHandle}</span> ·
              Lisensi {initialInvoice.licenseLabel}
            </p>
          </div>

          <fieldset
            disabled={isFunded || isSubmitting}
            className="m-0 mt-5 border-0 p-0"
          >
            <legend className="mb-2.5 text-xs font-bold text-ink">
              Pilih metode pembayaran
            </legend>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {(
                Object.keys(PAYMENT_MDR_META) as PaymentMethodEstimate[]
              ).map((methodKey) => {
                const meta = PAYMENT_MDR_META[methodKey];
                const active = paymentMethod === methodKey;
                return (
                  <label
                    key={methodKey}
                    className={[
                      "kreiya-glass-control flex min-h-14 flex-col justify-center rounded-control px-3.5 py-2.5 transition-colors",
                      active
                        ? "border-2 border-soga bg-surface"
                        : "border border-hairline hover:bg-subtle/60",
                      isFunded ? "opacity-70" : "",
                    ].join(" ")}
                  >
                    <span className="flex items-center gap-2 text-xs font-bold text-ink">
                      <input
                        type="radio"
                        name="paymentMethod"
                        value={methodKey}
                        checked={active}
                        onChange={() => setPaymentMethod(methodKey)}
                        className="h-4 w-4 accent-soga"
                      />
                      <span>{meta.label}</span>
                    </span>
                    <span className="mt-0.5 pl-6 text-[11px] text-ink-muted">
                      {meta.note}
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <div className="kreiya-glass-well mt-5 rounded-xl p-4">
            <dl className="m-0 flex flex-col gap-2 text-sm">
              <div className="flex justify-between gap-2">
                <dt className="text-ink-muted">Harga Dasar Komisi</dt>
                <dd className="m-0 font-mono text-ink">
                  {formatIdr(livePricing.basePrice)}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-ink-muted">
                  Lisensi {initialInvoice.licenseLabel}
                </dt>
                <dd className="m-0 font-mono text-ink">
                  +{formatIdr(livePricing.licenseFee)}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-ink-muted">
                  Biaya Layanan Pembeli (3%, min. Rp3.000)
                </dt>
                <dd className="m-0 font-mono text-ink">
                  +{formatIdr(livePricing.buyerServiceFee)}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-ink-muted">
                  Biaya Metode Bayar ({PAYMENT_MDR_META[paymentMethod].label})
                </dt>
                <dd className="m-0 font-mono text-ink">
                  +{formatIdr(livePricing.estimatedMdrFee)}
                </dd>
              </div>
              <div className="mt-2 flex items-baseline justify-between gap-2 border-t border-strong pt-3">
                <dt className="font-bold text-ink">Total Tagihan</dt>
                <dd className="m-0 font-mono text-lg font-bold text-ink">
                  {formatIdr(livePricing.totalBuyerPayable)}
                </dd>
              </div>
            </dl>
          </div>

          {notice ? (
            <p
              role={notice.tone === "error" ? "alert" : "status"}
              className={[
                "mt-4 mb-0 rounded-control border p-3.5 text-xs font-semibold",
                notice.tone === "error"
                  ? "border-error bg-error-bg text-error"
                  : notice.tone === "success"
                    ? "border-verified bg-verified-bg text-verified"
                    : "border-tarum bg-surface text-tarum",
              ].join(" ")}
            >
              {notice.text}
            </p>
          ) : null}

          <div className="mt-5 flex flex-wrap items-center gap-3">
            {!isFunded ? (
              <Button
                variant="primary"
                size="lg"
                disabled={isSubmitting}
                onClick={handleCheckout}
              >
                {isSubmitting
                  ? "Memproses Pembayaran..."
                  : `Bayar ${formatIdr(livePricing.totalBuyerPayable)}`}
              </Button>
            ) : (
              <Button variant="tarum" asChild>
                <Link
                  href={`/orders/${initialInvoice.invoiceNumber}`}
                  className="no-underline"
                >
                  Lanjut ke Workspace Milestone
                </Link>
              </Button>
            )}
          </div>
        </LiquidGlassPanel>

        {/* Kolom Kanan: Ringkasan Perlindungan & Alokasi Dana */}
        <div className="flex flex-col gap-5 lg:col-span-5">
          <SurfaceCard className="p-5">
            <h2 className="m-0 font-serif text-lg font-bold text-ink">
              Status Alokasi Dana
            </h2>
            <p className="mt-1 mb-4 text-xs text-ink-muted">
              Dana komisi ditahan di escrow dan hanya dicairkan ke kreator
              sesuai persetujuan milestone.
            </p>

            {allocations.length === 0 ? (
              <div className="kreiya-glass-well rounded-xl p-4 text-xs leading-relaxed text-ink-muted">
                Setelah pembayaran berhasil, dana komisi sebesar{" "}
                <strong className="font-mono text-ink">
                  {formatIdr(livePricing.subtotalCommission)}
                </strong>{" "}
                akan otomatis tersimpan di rekening escrow Kreiya.
              </div>
            ) : (
              <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
                {allocations.map((row) => (
                  <li
                    key={row.id}
                    className="kreiya-glass-well rounded-xl p-3 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-ink">{row.label}</span>
                      <span className="font-mono font-bold text-verified">
                        {formatIdr(row.amount)}
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-[11px] text-ink-muted">
                      <span>{row.categoryLabel}</span>
                      <span className="font-mono">{row.createdAtLabel}</span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </SurfaceCard>

          <SurfaceCard className="p-5">
            <h2 className="m-0 font-serif text-base font-bold text-ink">
              Jaminan Transaksi Kreiya
            </h2>
            <ul className="m-0 mt-3 flex list-none flex-col gap-2.5 p-0 text-xs leading-relaxed text-ink-muted">
              <li className="rounded-control border border-hairline bg-canvas px-3 py-2">
                <strong className="text-ink">Pencairan bertahap:</strong> 30%
                saat Sketsa disetujui, 30% saat Lineart &amp; Warna, dan 40%
                saat karya final diterima.
              </li>
              <li className="rounded-control border border-hairline bg-canvas px-3 py-2">
                <strong className="text-ink">Hak kreator jelas:</strong> Kreator
                menerima bersih{" "}
                <strong className="font-mono text-ink">
                  {formatIdr(livePricing.creatorNetPayout)}
                </strong>{" "}
                (95% dari nilai komisi dan lisensi).
              </li>
              <li className="rounded-control border border-hairline bg-canvas px-3 py-2">
                <strong className="text-ink">Sertifikat lisensi resmi:</strong>{" "}
                PDF lisensi sesuai UU Hak Cipta No. 28/2014 tersedia otomatis
                setelah pesanan selesai.
              </li>
            </ul>
          </SurfaceCard>
        </div>
      </div>
    </div>
  );
}
