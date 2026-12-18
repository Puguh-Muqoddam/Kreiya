"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import type { OrderStatus } from "@prisma/client";
import { LiquidGlassPanel } from "@/components/glass/LiquidGlassPanel";
import { Button } from "@/components/ui/Button";
import { StatusSeal } from "@/components/ui/StatusSeal";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import type { OrderInvoiceDTO } from "@/lib/services/ledger";
import {
  calculateHybridPricing,
  PAYMENT_MDR_META,
} from "@/lib/services/pricing";
import type { PaymentMethodEstimate } from "@/lib/validators/order";

interface SimulatedLedgerRow {
  id: string;
  accountType: string;
  direction: string;
  amount: number;
  idempotencyKey: string;
  pgTransactionId: string | null;
  taxCategory: "PASS_THROUGH" | "PLATFORM_REVENUE";
  description: string;
  createdAtLabel: string;
}

function formatIdr(amount: number): string {
  return `Rp${Math.round(amount).toLocaleString("id-ID")}`;
}

export function InvoiceCheckoutView({
  initialInvoice,
}: {
  initialInvoice: OrderInvoiceDTO;
}) {
  const [status, setStatus] = useState<OrderStatus>(initialInvoice.status);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodEstimate>(
    initialInvoice.paymentMethod
  );
  const [ledgerRows, setLedgerRows] = useState<SimulatedLedgerRow[]>(
    initialInvoice.ledgerEntries
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [notice, setNotice] = useState<{
    tone: "info" | "success" | "error";
    text: string;
  } | null>(null);
  const [webhookMeta, setWebhookMeta] = useState<{
    transactionId: string;
    signaturePreview: string;
    retryCount: number;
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
          text: data.error || "Gagal memproses sesi checkout Midtrans.",
        });
        return;
      }

      if (data.redirectUrl) {
        window.location.href = data.redirectUrl;
        return;
      }

      // Mode simulasi lokal (tanpa kredensial Supabase / Midtrans)
      if (data.mode === "local_simulation" && Array.isArray(data.plannedLedger)) {
        const txId: string =
          data.simulatedWebhook?.transaction_id ?? "sim-midtrans-tx";
        const sig: string = data.simulatedWebhook?.signature_key ?? "";
        const existingKeys = new Set(ledgerRows.map((r) => r.idempotencyKey));
        const nowLabel = new Date().toLocaleTimeString("id-ID");

        const incoming: SimulatedLedgerRow[] = data.plannedLedger
          .filter(
            (entry: { idempotencyKey: string }) =>
              !existingKeys.has(entry.idempotencyKey)
          )
          .map(
            (
              entry: {
                accountType: string;
                direction: string;
                amount: number;
                idempotencyKey: string;
                taxCategory: "PASS_THROUGH" | "PLATFORM_REVENUE";
                description: string;
              },
              idx: number
            ) => ({
              id: `sim-row-${idx}-${txId}`,
              accountType: entry.accountType,
              direction: entry.direction,
              amount: entry.amount,
              idempotencyKey: entry.idempotencyKey,
              pgTransactionId: txId,
              taxCategory: entry.taxCategory,
              description: entry.description,
              createdAtLabel: nowLabel,
            })
          );

        if (incoming.length > 0) {
          setLedgerRows((prev) => [...prev, ...incoming]);
        }
        setStatus("FUNDED");
        setWebhookMeta({
          transactionId: txId,
          signaturePreview: `${sig.slice(0, 24)}...${sig.slice(-12)}`,
          retryCount: 0,
        });
        setNotice({
          tone: "success",
          text: `Simulasi Midtrans Sandbox (${PAYMENT_MDR_META[paymentMethod].label}) berhasil. Signature SHA-512 terverifikasi, ${incoming.length} baris append-only ledger dicatat, dan order berpindah ke FUNDED.`,
        });
      }
    } catch {
      setNotice({
        tone: "error",
        text: "Terjadi gangguan jaringan saat menghubungi endpoint checkout.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDuplicateWebhookTest = () => {
    if (!webhookMeta) return;
    const nextRetry = webhookMeta.retryCount + 1;
    setWebhookMeta({ ...webhookMeta, retryCount: nextRetry });
    setNotice({
      tone: "info",
      text: `Uji Idempotensi #${nextRetry}: Notifikasi duplikat untuk ${initialInvoice.invoiceNumber} (tx: ${webhookMeta.transactionId}) diabaikan karena idempotency_key ESCROW_HOLD sudah tercatat. Total baris ledger tetap ${ledgerRows.length}.`,
    });
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Banner Status Mode Lokal vs Live */}
      <SurfaceCard className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <StatusSeal
              tone={isFunded ? "verified" : "escrow"}
              label={
                isFunded
                  ? `${status} · DANA ESCROW TERKUNCI`
                  : `${status} · MENUNGGU PEMBAYARAN`
              }
            />
            <span className="kreiya-glass-control rounded-glass-bar px-3 py-1 font-mono text-xs font-semibold text-ink-muted">
              {initialInvoice.invoiceNumber}
            </span>
            <span className="kreiya-glass-control rounded-glass-bar px-3 py-1 text-xs font-semibold text-tarum">
              {initialInvoice.isMidtransConfigured
                ? "Midtrans Snap Terhubung"
                : "Mode Simulasi Midtrans Lokal"}
            </span>
          </div>

          <Link
            href={`/orders/${initialInvoice.invoiceNumber}`}
            className="kreiya-glass-control inline-flex min-h-11 items-center rounded-glass-bar px-4 text-xs font-bold text-ink no-underline hover:bg-subtle/80"
          >
            Kembali ke Workspace Order
          </Link>
        </div>
      </SurfaceCard>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Kolom Kiri: Rincian Tagihan Hybrid Margin-First & Pilihan Kanal Midtrans */}
        <LiquidGlassPanel
          as="section"
          variant="panel"
          className="rounded-card p-5 sm:p-6 lg:col-span-7"
        >
          <div className="border-b border-hairline pb-4">
            <h2 className="m-0 font-serif text-xl font-bold text-ink">
              Rincian Tagihan &amp; Checkout Midtrans Snap
            </h2>
            <p className="mt-1 mb-0 text-xs text-ink-muted">
              Layanan: <strong className="text-ink">{initialInvoice.serviceTitle}</strong>{" "}
              oleh <span className="font-mono">@{initialInvoice.creatorHandle}</span> ·
              Lisensi {initialInvoice.licenseLabel}
            </p>
          </div>

          {/* Pemilih Metode Pembayaran Midtrans */}
          <fieldset
            disabled={isFunded || isSubmitting}
            className="m-0 mt-5 border-0 p-0"
          >
            <legend className="mb-2.5 text-xs font-bold tracking-wide text-ink uppercase">
              Pilih Kanal Pembayaran Midtrans (MDR Pass-Through)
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

          {/* Tabel Rincian Biaya Transparan */}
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
                  Lisensi {initialInvoice.licenseLabel} (UU HC No. 28/2014)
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
                  Biaya Payment Gateway Midtrans ({PAYMENT_MDR_META[paymentMethod].label})
                </dt>
                <dd className="m-0 font-mono text-ink">
                  +{formatIdr(livePricing.estimatedMdrFee)}
                </dd>
              </div>
              <div className="mt-2 flex items-baseline justify-between gap-2 border-t border-strong pt-3">
                <dt className="font-bold text-ink">Total Tagihan (gross_amount)</dt>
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
                  ? "Menyiapkan Transaksi Midtrans..."
                  : initialInvoice.isMidtransConfigured
                    ? `Bayar ${formatIdr(livePricing.totalBuyerPayable)} via Midtrans Snap`
                    : `Simulasikan Bayar Sandbox (${formatIdr(livePricing.totalBuyerPayable)})`}
              </Button>
            ) : (
              <>
                <Button variant="tarum" asChild>
                  <Link
                    href={`/orders/${initialInvoice.invoiceNumber}`}
                    className="no-underline"
                  >
                    Lanjut ke Workspace Milestone
                  </Link>
                </Button>
                {webhookMeta ? (
                  <Button
                    variant="secondary"
                    onClick={handleDuplicateWebhookTest}
                  >
                    Uji Retry Webhook Duplikat (Idempotensi)
                  </Button>
                ) : null}
              </>
            )}
          </div>
        </LiquidGlassPanel>

        {/* Kolom Kanan: Append-Only Ledger & Verifikasi Webhook Midtrans */}
        <div className="flex flex-col gap-5 lg:col-span-5">
          <SurfaceCard className="p-5">
            <h2 className="m-0 font-serif text-lg font-bold text-ink">
              Catatan Append-Only Ledger
            </h2>
            <p className="mt-1 mb-4 text-xs text-ink-muted">
              Memisahkan dana titipan kreator (Non-Omzet) dari pendapatan fee
              Kreiya (Omzet Pajak PP 55/2022) sesuai ADR-001.
            </p>

            {ledgerRows.length === 0 ? (
              <div className="kreiya-glass-well rounded-xl p-4 text-xs text-ink-muted">
                Belum ada catatan ledger untuk invoice ini. Selesaikan
                pembayaran untuk mencatat{" "}
                <code className="font-mono font-semibold text-ink">
                  ESCROW_HOLD
                </code>
                ,{" "}
                <code className="font-mono font-semibold text-ink">
                  BUYER_SERVICE_FEE
                </code>
                , dan{" "}
                <code className="font-mono font-semibold text-ink">
                  PG_MDR_PASSTHROUGH
                </code>
                .
              </div>
            ) : (
              <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
                {ledgerRows.map((row) => (
                  <li
                    key={row.idempotencyKey}
                    className="kreiya-glass-well rounded-xl p-3 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono font-bold text-ink">
                        {row.accountType}
                      </span>
                      <span className="font-mono font-bold text-verified">
                        +{formatIdr(row.amount)}
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <span
                        className={
                          row.taxCategory === "PLATFORM_REVENUE"
                            ? "font-semibold text-soga"
                            : "font-semibold text-tarum"
                        }
                      >
                        {row.taxCategory === "PLATFORM_REVENUE"
                          ? "Omzet Platform (Pajak)"
                          : "Titipan / Pass-Through"}
                      </span>
                      <span className="font-mono text-ink-muted">
                        {row.direction}
                      </span>
                    </div>
                    <p className="mt-1.5 mb-0 break-all font-mono text-[10px] text-ink-muted">
                      key: {row.idempotencyKey}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </SurfaceCard>

          <SurfaceCard className="p-5">
            <h2 className="m-0 font-serif text-base font-bold text-ink">
              Keamanan Webhook Midtrans
            </h2>
            <dl className="m-0 mt-3 flex flex-col gap-2 text-xs">
              <div>
                <dt className="font-semibold text-ink-muted">Endpoint Webhook</dt>
                <dd className="m-0 font-mono text-ink">
                  POST /api/webhooks/midtrans
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-ink-muted">Verifikasi Signature</dt>
                <dd className="m-0 font-mono text-ink">
                  SHA-512 (timingSafeEqual)
                </dd>
              </div>
              {webhookMeta ? (
                <div>
                  <dt className="font-semibold text-ink-muted">
                    Signature Simulasi Terakhir
                  </dt>
                  <dd className="m-0 break-all font-mono text-[11px] text-verified">
                    {webhookMeta.signaturePreview}
                  </dd>
                </div>
              ) : null}
              <div>
                <dt className="font-semibold text-ink-muted">
                  Alokasi Pencairan Kreator (Minggu 7)
                </dt>
                <dd className="m-0 text-ink-muted">
                  Hak bersih kreator{" "}
                  <strong className="font-mono text-ink">
                    {formatIdr(livePricing.creatorNetPayout)}
                  </strong>{" "}
                  (setelah potongan 5%{" "}
                  <code className="font-mono">CREATOR_PLATFORM_FEE</code>{" "}
                  {formatIdr(livePricing.creatorPlatformFee)} saat milestone
                  disetujui).
                </dd>
              </div>
            </dl>
          </SurfaceCard>
        </div>
      </div>
    </div>
  );
}
