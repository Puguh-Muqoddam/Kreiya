export type B2BOrganizationType =
  | "UMKM"
  | "AGENSI"
  | "KORPORASI"
  | "INSTANSI";

export type B2BAssetType =
  | "BRAND_MASCOT"
  | "PACKAGING_ART"
  | "CAMPAIGN_KEY_VISUAL"
  | "VTUBER_CORPORATE";

export type B2BLicenseTier = "COMMERCIAL_STD" | "EXCLUSIVE_BUYOUT";

export type B2BInquiryStatus =
  | "NEW_INQUIRY"
  | "MATCHING_CREATOR"
  | "QUOTED"
  | "CLOSED";

export const B2B_MARGIN_RATE = 0.12;

export const B2B_ORG_LABELS: Record<B2BOrganizationType, string> = {
  UMKM: "UMKM / Brand Lokal",
  AGENSI: "Agensi Kreatif / Digital",
  KORPORASI: "Korporasi / Perusahaan",
  INSTANSI: "Instansi / Penerbit / Komunitas",
};

export const B2B_ASSET_PRESETS: Record<
  B2BAssetType,
  {
    label: string;
    baseUnitIdr: number;
    specNote: string;
  }
> = {
  BRAND_MASCOT: {
    label: "Maskot Brand & Karakter UMKM",
    baseUnitIdr: 650_000,
    specNote: "3 pose utama, palet warna brand, PNG 300 DPI + file kerja",
  },
  PACKAGING_ART: {
    label: "Ilustrasi Kemasan & Motif Nusantara",
    baseUnitIdr: 550_000,
    specNote: "Siap cetak CMYK + file vektor/layer terpisah untuk percetakan",
  },
  CAMPAIGN_KEY_VISUAL: {
    label: "Key Visual Kampanye & Editorial",
    baseUnitIdr: 950_000,
    specNote: "Resolusi 4K cetak/digital + adaptasi rasio banner & feed",
  },
  VTUBER_CORPORATE: {
    label: "Avatar Live2D / Talent Agensi",
    baseUnitIdr: 1_500_000,
    specNote: "PSD layer siap rigging + lembar ekspresi dan panduan warna",
  },
};

export const B2B_LICENSE_META: Record<
  B2BLicenseTier,
  {
    label: string;
    extraPerAssetIdr: number;
    note: string;
  }
> = {
  COMMERCIAL_STD: {
    label: "Komersial Standar",
    extraPerAssetIdr: 250_000,
    note: "Penggunaan komersial UMKM, kampanye digital, dan kemasan dengan atribusi kreator.",
  },
  EXCLUSIVE_BUYOUT: {
    label: "Eksklusif / Buyout",
    extraPerAssetIdr: 1_200_000,
    note: "Hak ekonomi eksklusif bagi klien; hak moral pencipta tetap melekat (UU HC No. 28/2014).",
  },
};

export interface B2BEstimateBreakdown {
  assetType: B2BAssetType;
  assetCount: number;
  unitBasePriceIdr: number;
  unitLicenseFeeIdr: number;
  creatorBaseSubtotalIdr: number;
  licenseSubtotalIdr: number;
  creatorEscrowPoolIdr: number;
  b2bManagedMarginIdr: number;
  marginRatePercent: number;
  estimatedTotalContractIdr: number;
}

/**
 * Menghitung estimasi proyek B2B Managed Commission dengan margin kelola 12% (`B2B_MARGIN`).
 * Memisahkan secara tegas dana hak kreator (Pass-Through Escrow) dari margin kelola 12%
 * (Platform Revenue / Omzet Kena Pajak Kreiya sesuai ADR-001).
 */
export function calculateB2BManagedEstimate(params: {
  assetType: B2BAssetType;
  assetCount: number;
  licenseType: B2BLicenseTier;
}): B2BEstimateBreakdown {
  const safeCount = Math.max(1, Math.min(50, Math.round(params.assetCount)));
  const unitBasePriceIdr = B2B_ASSET_PRESETS[params.assetType].baseUnitIdr;
  const unitLicenseFeeIdr =
    B2B_LICENSE_META[params.licenseType].extraPerAssetIdr;

  const creatorBaseSubtotalIdr = unitBasePriceIdr * safeCount;
  const licenseSubtotalIdr = unitLicenseFeeIdr * safeCount;
  const creatorEscrowPoolIdr = creatorBaseSubtotalIdr + licenseSubtotalIdr;
  const b2bManagedMarginIdr = Math.round(creatorEscrowPoolIdr * B2B_MARGIN_RATE);
  const estimatedTotalContractIdr = creatorEscrowPoolIdr + b2bManagedMarginIdr;

  return {
    assetType: params.assetType,
    assetCount: safeCount,
    unitBasePriceIdr,
    unitLicenseFeeIdr,
    creatorBaseSubtotalIdr,
    licenseSubtotalIdr,
    creatorEscrowPoolIdr,
    b2bManagedMarginIdr,
    marginRatePercent: 12,
    estimatedTotalContractIdr,
  };
}

export interface B2BInquiryDTO {
  id: string;
  ticketNumber: string;
  organizationName: string;
  organizationType: B2BOrganizationType;
  contactName: string;
  assetType: B2BAssetType;
  assetLabel: string;
  assetCount: number;
  licenseType: B2BLicenseTier;
  targetDeadlineDays: number;
  needNda: boolean;
  projectBrief: string;
  creatorEscrowPoolIdr: number;
  b2bManagedMarginIdr: number;
  estimatedTotalContractIdr: number;
  status: B2BInquiryStatus;
  assignedCreatorHandle: string | null;
  curatorNote: string | null;
  createdAtLabel: string;
}

export const DEMO_B2B_INQUIRIES: B2BInquiryDTO[] = [
  {
    id: "demo-b2b-01",
    ticketNumber: "KRY-B2B-2026-A101",
    organizationName: "Kopi Loka Roastery (Contoh UMKM)",
    organizationType: "UMKM",
    contactName: "Dimas Pratama",
    assetType: "PACKAGING_ART",
    assetLabel: B2B_ASSET_PRESETS.PACKAGING_ART.label,
    assetCount: 4,
    licenseType: "COMMERCIAL_STD",
    targetDeadlineDays: 21,
    needNda: false,
    projectBrief:
      "Membutuhkan 4 ilustrasi kemasan biji kopi single-origin (Gayo, Toraja, Kintamani, Flores) dengan ornamen flora dan tenun daerah buatan tangan.",
    creatorEscrowPoolIdr: 3_200_000,
    b2bManagedMarginIdr: 384_000,
    estimatedTotalContractIdr: 3_584_000,
    status: "NEW_INQUIRY",
    assignedCreatorHandle: null,
    curatorNote: null,
    createdAtLabel: "Hari ini · Menunggu pencocokan kurator",
  },
  {
    id: "demo-b2b-02",
    ticketNumber: "KRY-B2B-2026-B204",
    organizationName: "Surya Media Kreatif (Contoh Agensi)",
    organizationType: "AGENSI",
    contactName: "Larasati Wibowo",
    assetType: "BRAND_MASCOT",
    assetLabel: B2B_ASSET_PRESETS.BRAND_MASCOT.label,
    assetCount: 2,
    licenseType: "EXCLUSIVE_BUYOUT",
    targetDeadlineDays: 30,
    needNda: true,
    projectBrief:
      "Pengembangan 2 maskot utama kampanye literasi keuangan digital dengan kebutuhan lisensi eksklusif buyout dan sertifikat keaslian SHA-256.",
    creatorEscrowPoolIdr: 3_700_000,
    b2bManagedMarginIdr: 444_000,
    estimatedTotalContractIdr: 4_144_000,
    status: "MATCHING_CREATOR",
    assignedCreatorHandle: "arasati",
    curatorNote: "Sedang konfirmasi jadwal slot dengan @arasati dan @kala.kriya.",
    createdAtLabel: "Kemarin · Pencocokan kreator",
  },
];
