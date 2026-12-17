"use client";

import React, { useActionState, useMemo, useState } from "react";
import Link from "next/link";
import {
  submitBriefAction,
  type SubmitBriefActionState,
} from "@/app/(marketplace)/brief/[serviceId]/actions";
import { InputField } from "@/components/ui/InputField";
import { StatusSeal } from "@/components/ui/StatusSeal";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import type { BriefServiceSummary } from "@/lib/services/order";
import {
  calculateHybridPricing,
  LICENSE_META,
  PAYMENT_MDR_META,
} from "@/lib/services/pricing";
import type {
  LicenseTier,
  PaymentMethodEstimate,
} from "@/lib/validators/order";

const initialState: SubmitBriefActionState = { status: "idle" };

function formatIdr(amount: number): string {
  return `IDR ${Math.round(amount).toLocaleString("id-ID")}`;
}

export function BriefWizard({ service }: { service: BriefServiceSummary }) {
  const [licenseType, setLicenseType] = useState<LicenseTier>("PERSONAL");
  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethodEstimate>("QRIS");
  const [state, formAction, isPending] = useActionState(
    submitBriefAction,
    initialState
  );

  const pricing = useMemo(
    () =>
      calculateHybridPricing({
        basePrice: service.basePrice,
        licenseType,
        commercialExtra: service.commercialExtra,
        exclusiveExtra: service.exclusiveExtra,
        paymentMethod,
      }),
    [
      licenseType,
      paymentMethod,
      service.basePrice,
      service.commercialExtra,
      service.exclusiveExtra,
    ]
  );

  const remainingSlots = Math.max(0, service.maxSlots - service.activeSlots);

  return (
    <form action={formAction} noValidate className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <input type="hidden" name="serviceId" value={service.id} />

      {/* Left Column: Structured Brief Form & License Wizard */}
      <div className="flex flex-col gap-5 lg:col-span-2">
        <SurfaceCard className="p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3">
            <div>
              <h2 className="m-0 font-serif text-lg font-bold text-ink">
                {service.title}
              </h2>
              <p className="mt-0.5 mb-0 text-xs text-ink-muted">
                Kreator{" "}
                <Link
                  href={`/@${service.creatorHandle}`}
                  className="font-semibold text-tarum no-underline hover:underline"
                >
                  @{service.creatorHandle}
                </Link>{" "}
                · Estimasi {service.deliveryDaysEstimate} hari ·{" "}
                {service.maxRevisions}x revisi
              </p>
            </div>
            <StatusSeal
              tone={service.slotStatus === "OPEN" ? "open" : "waitlist"}
              label={
                service.slotStatus === "OPEN"
                  ? `OPEN · ${remainingSlots} slot tersisa`
                  : service.slotStatus
              }
            />
          </div>

          <div className="flex flex-col gap-4">
            <InputField
              id="brief-project-title"
              name="projectTitle"
              label="1. Judul proyek komisi"
              placeholder="Contoh: Ilustrasi Karakter OC Kebaya Modern Senja"
              error={state.fieldErrors?.projectTitle}
            />

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="brief-summary"
                className="text-xs font-bold text-ink"
              >
                2. Deskripsi karakter, komposisi, &amp; suasana
              </label>
              <textarea
                id="brief-summary"
                name="characterSummary"
                rows={4}
                placeholder="Jelaskan pose, ekspresi, pakaian, nuansa pencahayaan, dan detail penting agar kreator tidak perlu menebak."
                className="kreiya-glass-control rounded-control p-3 text-sm text-ink placeholder:text-ink-muted"
              />
              {state.fieldErrors?.characterSummary ? (
                <span className="text-xs font-semibold text-error">
                  {state.fieldErrors.characterSummary}
                </span>
              ) : null}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <InputField
                id="brief-usage"
                name="usageContext"
                label="3. Rencana penggunaan karya"
                placeholder="Foto profil, aset stream VTuber, atau kemasan UMKM"
                error={state.fieldErrors?.usageContext}
              />
              <InputField
                id="brief-deadline"
                name="preferredDeadlineDays"
                type="number"
                label="4. Tenggat yang diharapkan (hari)"
                defaultValue={service.deliveryDaysEstimate}
                error={state.fieldErrors?.preferredDeadlineDays}
              />
            </div>

            <InputField
              id="brief-ref"
              name="referenceNotes"
              label="5. Tautan / catatan referensi visual (opsional)"
              placeholder="Tulis catatan palet warna, referensi kostum, atau tautan papan moodboard."
              error={state.fieldErrors?.referenceNotes}
            />
          </div>
        </SurfaceCard>

        {/* License Wizard */}
        <SurfaceCard className="p-5 sm:p-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="m-0 font-serif text-lg font-bold text-ink">
              Wizard Lisensi Hak Cipta (UU No. 28/2014)
            </h2>
            <Link
              href="/ketentuan"
              className="text-xs font-bold text-tarum no-underline hover:underline"
            >
              Baca rincian klausul →
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-2.5">
            {(Object.keys(LICENSE_META) as LicenseTier[]).map((tier) => {
              const meta = LICENSE_META[tier];
              const extra =
                tier === "COMMERCIAL_STD"
                  ? service.commercialExtra
                  : tier === "EXCLUSIVE_BUYOUT"
                    ? service.exclusiveExtra
                    : 0;
              const selected = licenseType === tier;

              return (
                <label
                  key={tier}
                  className={[
                    "kreiya-glass-control flex min-h-14 cursor-pointer items-center justify-between gap-3 rounded-2xl px-4 py-3 text-xs",
                    selected
                      ? "border-soga ring-1 ring-soga/40"
                      : "hover:border-strong/50",
                  ].join(" ")}
                >
                  <span className="flex items-start gap-3">
                    <input
                      type="radio"
                      name="licenseType"
                      value={tier}
                      checked={selected}
                      onChange={() => setLicenseType(tier)}
                      className="mt-0.5 h-4 w-4 accent-soga"
                    />
                    <span>
                      <span className="block text-sm font-bold text-ink">
                        {meta.label}
                      </span>
                      <span className="text-ink-muted">{meta.summary}</span>
                    </span>
                  </span>
                  <span className="shrink-0 font-mono text-sm font-bold text-ink">
                    +{formatIdr(extra)}
                  </span>
                </label>
              );
            })}
          </div>

          {/* Payment Method Estimator for MDR Pass-Through */}
          <div className="mt-5 border-t border-hairline pt-4">
            <span className="mb-2 block text-xs font-bold text-ink">
              Estimasi metode pembayaran Midtrans (MDR pass-through)
            </span>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {(Object.keys(PAYMENT_MDR_META) as PaymentMethodEstimate[]).map(
                (method) => {
                  const selected = paymentMethod === method;
                  return (
                    <label
                      key={method}
                      className={[
                        "kreiya-glass-control flex cursor-pointer flex-col rounded-xl p-3 text-xs",
                        selected ? "border-soga ring-1 ring-soga/40" : "",
                      ].join(" ")}
                    >
                      <input
                        type="radio"
                        name="paymentMethod"
                        value={method}
                        checked={selected}
                        onChange={() => setPaymentMethod(method)}
                        className="sr-only"
                      />
                      <span className="font-bold text-ink">
                        {PAYMENT_MDR_META[method].label}
                      </span>
                      <span className="mt-0.5 text-[11px] text-ink-muted">
                        {PAYMENT_MDR_META[method].note}
                      </span>
                    </label>
                  );
                }
              )}
            </div>
          </div>

          {/* Policy Agreement */}
          <label className="mt-4 flex cursor-pointer items-start gap-2.5 text-xs text-ink-muted">
            <input
              type="checkbox"
              name="agreeHumanMadePolicy"
              className="mt-0.5 h-4 w-4 accent-soga"
            />
            <span>
              Saya menyetujui kebijakan karya{" "}
              <strong className="text-ink">100% Human-Made</strong>, sistem
              milestone escrow Midtrans, dan ketentuan lisensi UU Hak Cipta No.
              28/2014.
            </span>
          </label>
          {state.fieldErrors?.agreeHumanMadePolicy ? (
            <p className="mt-1.5 mb-0 text-xs font-semibold text-error">
              {state.fieldErrors.agreeHumanMadePolicy}
            </p>
          ) : null}
        </SurfaceCard>
      </div>

      {/* Right Column: Live Sticky Hybrid Margin-First Breakdown */}
      <div className="flex flex-col gap-4">
        <SurfaceCard className="sticky top-24 p-5">
          <span className="kreiya-glass-control mb-2 inline-flex rounded-glass-bar px-2.5 py-0.5 font-mono text-[11px] font-bold text-tarum">
            HYBRID MARGIN-FIRST · TRANSPARAN
          </span>
          <h2 className="m-0 font-serif text-lg font-bold text-ink">
            Ringkasan Escrow Midtrans
          </h2>
          <p className="mt-1 mb-0 text-xs text-ink-muted">
            Pembayaran baru diminta setelah kreator menerima brief dan mengunci
            slot.
          </p>

          <div className="kreiya-glass-well mt-4 flex flex-col gap-2 rounded-2xl p-3.5 text-xs">
            <div className="flex justify-between text-ink-muted">
              <span>Harga dasar komisi</span>
              <span className="font-mono font-semibold text-ink">
                {formatIdr(pricing.basePrice)}
              </span>
            </div>
            <div className="flex justify-between text-ink-muted">
              <span>Lisensi ({LICENSE_META[licenseType].label})</span>
              <span className="font-mono font-semibold text-ink">
                +{formatIdr(pricing.licenseFee)}
              </span>
            </div>
            <div className="flex justify-between text-ink-muted">
              <span>Buyer Service Fee (3%, min. Rp3.000)</span>
              <span className="font-mono font-semibold text-ink">
                {formatIdr(pricing.buyerServiceFee)}
              </span>
            </div>
            <div className="flex justify-between text-ink-muted">
              <span>Estimasi MDR ({PAYMENT_MDR_META[paymentMethod].label})</span>
              <span className="font-mono font-semibold text-ink">
                {formatIdr(pricing.estimatedMdrFee)}
              </span>
            </div>
            <div className="mt-1 flex items-center justify-between border-t border-hairline pt-2 font-bold">
              <span className="text-ink">Total Estimasi Pembeli</span>
              <span className="font-mono text-base text-soga">
                {formatIdr(pricing.totalBuyerPayable)}
              </span>
            </div>
          </div>

          {/* Transparent Creator Payout Split */}
          <div className="kreiya-glass-well mt-3 rounded-2xl p-3.5 text-[11px] text-ink-muted">
            <strong className="mb-1 block text-ink">
              Transparansi Alokasi Dana Kreator
            </strong>
            <div className="flex justify-between">
              <span>Potongan platform sisi kreator (5%)</span>
              <span className="font-mono">
                −{formatIdr(pricing.creatorPlatformFee)}
              </span>
            </div>
            <div className="mt-1 flex justify-between font-semibold text-ink">
              <span>Diterima bersih kreator (95%)</span>
              <span className="font-mono text-verified">
                {formatIdr(pricing.creatorNetPayout)}
              </span>
            </div>
          </div>

          {state.status === "error" && state.message ? (
            <p
              role="alert"
              className="mt-4 mb-0 rounded-xl border border-error bg-error-bg p-3 text-xs font-semibold text-error"
            >
              {state.message}
            </p>
          ) : null}

          {state.status === "success" && state.message ? (
            <div
              role="status"
              className="mt-4 rounded-xl border border-verified bg-verified-bg p-3 text-xs font-semibold text-verified"
            >
              <p className="m-0">{state.message}</p>
              {state.invoiceNumber ? (
                <Link
                  href={`/orders/${state.invoiceNumber}`}
                  className="mt-2 inline-flex font-bold text-ink underline"
                >
                  Buka Workspace Order {state.invoiceNumber} →
                </Link>
              ) : null}
            </div>
          ) : null}

          <div className="mt-5 flex flex-col gap-2">
            <button
              type="submit"
              disabled={isPending}
              className="kreiya-glossy-soga inline-flex min-h-12 w-full items-center justify-center rounded-glass-bar px-5 text-sm font-bold text-soga-ink disabled:opacity-60"
            >
              {isPending ? "Mengirim Brief..." : "Ajukan Brief ke Kreator"}
            </button>
            <Link
              href="/explore"
              className="kreiya-glass-control inline-flex min-h-10 items-center justify-center rounded-glass-bar px-4 text-xs font-semibold text-ink no-underline"
            >
              Kembali ke Explore
            </Link>
          </div>
        </SurfaceCard>
      </div>
    </form>
  );
}
