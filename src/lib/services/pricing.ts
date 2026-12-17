import type {
  LicenseTier,
  PaymentMethodEstimate,
} from "@/lib/validators/order";

export interface HybridPricingBreakdown {
  basePrice: number;
  licenseFee: number;
  subtotalCommission: number;
  buyerServiceFee: number;
  estimatedMdrFee: number;
  totalBuyerPayable: number;
  creatorPlatformFee: number;
  creatorNetPayout: number;
  platformNetRevenue: number;
}

export const LICENSE_META: Record<
  LicenseTier,
  { label: string; defaultExtra: number; summary: string }
> = {
  PERSONAL: {
    label: "Personal",
    defaultExtra: 0,
    summary: "Penggunaan pribadi non-komersial (profil, koleksi, hadiah).",
  },
  COMMERCIAL_STD: {
    label: "Komersial Standar",
    defaultExtra: 250_000,
    summary: "Monetisasi kanal/VTuber, aset stream, & kemasan UMKM.",
  },
  EXCLUSIVE_BUYOUT: {
    label: "Eksklusif (Buyout)",
    defaultExtra: 1_200_000,
    summary: "Hak ekonomi eksklusif (hak moral tetap milik kreator, UU HC 28/2014).",
  },
};

export const PAYMENT_MDR_META: Record<
  PaymentMethodEstimate,
  { label: string; note: string }
> = {
  QRIS: { label: "QRIS", note: "Estimasi MDR ~0,7% (pass-through)" },
  VIRTUAL_ACCOUNT: {
    label: "Virtual Account Bank",
    note: "Estimasi MDR Rp4.000 flat (pass-through)",
  },
  EWALLET: {
    label: "E-Wallet (GoPay / ShopeePay / DANA)",
    note: "Estimasi MDR ~2% (pass-through)",
  },
};

/**
 * Kalkulator resmi Hybrid Margin-First (ADR-001 & AGENTS.md):
 * - Buyer Service Fee: 3% dari (harga dasar + lisensi), minimum Rp3.000
 * - Creator Platform Fee: 5% dari (harga dasar + lisensi)
 * - MDR Midtrans: diteruskan transparan ke pembeli (PG_MDR_PASSTHROUGH)
 */
export function calculateHybridPricing(params: {
  basePrice: number;
  licenseType: LicenseTier;
  commercialExtra?: number;
  exclusiveExtra?: number;
  paymentMethod?: PaymentMethodEstimate;
}): HybridPricingBreakdown {
  const basePrice = Math.max(0, Math.round(params.basePrice));
  const licenseFee =
    params.licenseType === "COMMERCIAL_STD"
      ? Math.max(0, Math.round(params.commercialExtra ?? 250_000))
      : params.licenseType === "EXCLUSIVE_BUYOUT"
        ? Math.max(0, Math.round(params.exclusiveExtra ?? 1_200_000))
        : 0;

  const subtotalCommission = basePrice + licenseFee;
  const buyerServiceFee = Math.max(3_000, Math.round(subtotalCommission * 0.03));
  const creatorPlatformFee = Math.round(subtotalCommission * 0.05);
  const creatorNetPayout = Math.max(0, subtotalCommission - creatorPlatformFee);

  const preMdrTotal = subtotalCommission + buyerServiceFee;
  const method = params.paymentMethod ?? "QRIS";

  let estimatedMdrFee = 0;
  if (method === "QRIS") {
    estimatedMdrFee = Math.round(preMdrTotal * 0.007);
  } else if (method === "VIRTUAL_ACCOUNT") {
    estimatedMdrFee = 4_000;
  } else {
    estimatedMdrFee = Math.round(preMdrTotal * 0.02);
  }

  return {
    basePrice,
    licenseFee,
    subtotalCommission,
    buyerServiceFee,
    estimatedMdrFee,
    totalBuyerPayable: preMdrTotal + estimatedMdrFee,
    creatorPlatformFee,
    creatorNetPayout,
    platformNetRevenue: buyerServiceFee + creatorPlatformFee,
  };
}
