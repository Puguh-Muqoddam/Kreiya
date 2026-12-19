import {
  LedgerAccountType,
  LedgerDirection,
  OrderStatus,
} from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import {
  classifyLedgerAccount,
  PLATFORM_REVENUE_ACCOUNTS,
} from "@/lib/services/ledger";

export const PPH_FINAL_UMKM_RATE = 0.005; // 0,5% (PP No. 55 Tahun 2022)
export const PKP_ANNUAL_THRESHOLD_IDR = 4_800_000_000; // Rp4,8 Miliar per tahun

export interface LedgerAnalyticsInputRow {
  id: string;
  invoiceNumber: string;
  accountType: LedgerAccountType;
  direction: LedgerDirection;
  amount: number;
  idempotencyKey: string;
  description: string;
  createdAtIso: string;
}

export interface UnitEconomicsReportDTO {
  isLiveDb: boolean;
  generatedAtIso: string;
  passThrough: {
    gmvEscrowTotal: number;
    creatorReleaseTotal: number;
    payoutTotal: number;
    refundTotal: number;
    pgMdrPassThroughTotal: number;
    activeEscrowLiability: number;
    pendingCreatorPayoutLiability: number;
  };
  platformRevenue: {
    creatorPlatformFeeTotal: number;
    buyerServiceFeeTotal: number;
    proSubscriptionTotal: number;
    b2bMarginTotal: number;
    totalTaxableRevenue: number;
  };
  taxCompliance: {
    pphFinalRatePercent: number;
    estimatedPphFinalIdr: number;
    pkpThresholdIdr: number;
    pkpUsagePercent: number;
    remainingBeforePkpIdr: number;
  };
  unitEconomics: {
    netTakeRateExclMdrPercent: number;
    blendedTakeRatePercent: number;
    targetNetTakeRatePercent: number;
    totalOrders: number;
    completedOrders: number;
    disputedOrders: number;
    uniqueBuyers: number;
    repeatBuyers: number;
    buyerRetentionPercent: number;
  };
  entries: Array<
    LedgerAnalyticsInputRow & {
      taxCategory: "PASS_THROUGH" | "PLATFORM_REVENUE";
    }
  >;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Menghitung seluruh metrik Unit Economics dan pembukuan pajak Agent-Model
 * langsung dari baris append-only `ledger_entries`.
 */
export function computeUnitEconomicsFromLedger(params: {
  isLiveDb: boolean;
  entries: LedgerAnalyticsInputRow[];
  orderCounts: {
    totalOrders: number;
    completedOrders: number;
    disputedOrders: number;
    uniqueBuyers: number;
    repeatBuyers: number;
  };
  now?: Date;
}): UnitEconomicsReportDTO {
  let gmvEscrowTotal = 0;
  let creatorReleaseTotal = 0;
  let payoutTotal = 0;
  let refundTotal = 0;
  let pgMdrPassThroughTotal = 0;

  let creatorPlatformFeeTotal = 0;
  let buyerServiceFeeTotal = 0;
  let proSubscriptionTotal = 0;
  let b2bMarginTotal = 0;

  const classifiedEntries = params.entries.map((row) => {
    const amt = Math.max(0, Math.round(row.amount));
    const signed = row.direction === LedgerDirection.CREDIT ? amt : -amt;
    const taxCategory = classifyLedgerAccount(row.accountType);

    switch (row.accountType) {
      case LedgerAccountType.ESCROW_HOLD:
        gmvEscrowTotal += signed;
        break;
      case LedgerAccountType.CREATOR_RELEASE:
        creatorReleaseTotal += signed;
        break;
      case LedgerAccountType.PAYOUT:
        payoutTotal += amt;
        break;
      case LedgerAccountType.REFUND:
        refundTotal += amt;
        break;
      case LedgerAccountType.PG_MDR_PASSTHROUGH:
        pgMdrPassThroughTotal += signed;
        break;
      case LedgerAccountType.CREATOR_PLATFORM_FEE:
        creatorPlatformFeeTotal += signed;
        break;
      case LedgerAccountType.BUYER_SERVICE_FEE:
        buyerServiceFeeTotal += signed;
        break;
      case LedgerAccountType.PRO_SUBSCRIPTION:
        proSubscriptionTotal += signed;
        break;
      case LedgerAccountType.B2B_MARGIN:
        b2bMarginTotal += signed;
        break;
      default:
        break;
    }

    return {
      ...row,
      amount: amt,
      taxCategory,
    };
  });

  gmvEscrowTotal = Math.max(0, gmvEscrowTotal);
  creatorReleaseTotal = Math.max(0, creatorReleaseTotal);
  creatorPlatformFeeTotal = Math.max(0, creatorPlatformFeeTotal);
  buyerServiceFeeTotal = Math.max(0, buyerServiceFeeTotal);
  proSubscriptionTotal = Math.max(0, proSubscriptionTotal);
  b2bMarginTotal = Math.max(0, b2bMarginTotal);

  const totalTaxableRevenue =
    creatorPlatformFeeTotal +
    buyerServiceFeeTotal +
    proSubscriptionTotal +
    b2bMarginTotal;

  const activeEscrowLiability = Math.max(
    0,
    gmvEscrowTotal - creatorReleaseTotal - creatorPlatformFeeTotal - refundTotal
  );
  const pendingCreatorPayoutLiability = Math.max(
    0,
    creatorReleaseTotal - payoutTotal
  );

  const coreMarketplaceFee = creatorPlatformFeeTotal + buyerServiceFeeTotal;
  const netTakeRateExclMdrPercent =
    gmvEscrowTotal > 0 ? round2((coreMarketplaceFee / gmvEscrowTotal) * 100) : 0;
  const blendedTakeRatePercent =
    gmvEscrowTotal > 0
      ? round2((totalTaxableRevenue / gmvEscrowTotal) * 100)
      : 0;

  const estimatedPphFinalIdr = Math.round(
    totalTaxableRevenue * PPH_FINAL_UMKM_RATE
  );
  const pkpUsagePercent = round2(
    (totalTaxableRevenue / PKP_ANNUAL_THRESHOLD_IDR) * 100
  );
  const remainingBeforePkpIdr = Math.max(
    0,
    PKP_ANNUAL_THRESHOLD_IDR - totalTaxableRevenue
  );

  const buyerRetentionPercent =
    params.orderCounts.uniqueBuyers > 0
      ? round2(
          (params.orderCounts.repeatBuyers / params.orderCounts.uniqueBuyers) *
            100
        )
      : 0;

  return {
    isLiveDb: params.isLiveDb,
    generatedAtIso: (params.now ?? new Date()).toISOString(),
    passThrough: {
      gmvEscrowTotal,
      creatorReleaseTotal,
      payoutTotal,
      refundTotal,
      pgMdrPassThroughTotal: Math.max(0, pgMdrPassThroughTotal),
      activeEscrowLiability,
      pendingCreatorPayoutLiability,
    },
    platformRevenue: {
      creatorPlatformFeeTotal,
      buyerServiceFeeTotal,
      proSubscriptionTotal,
      b2bMarginTotal,
      totalTaxableRevenue,
    },
    taxCompliance: {
      pphFinalRatePercent: 0.5,
      estimatedPphFinalIdr,
      pkpThresholdIdr: PKP_ANNUAL_THRESHOLD_IDR,
      pkpUsagePercent,
      remainingBeforePkpIdr,
    },
    unitEconomics: {
      netTakeRateExclMdrPercent,
      blendedTakeRatePercent,
      targetNetTakeRatePercent: 8,
      totalOrders: params.orderCounts.totalOrders,
      completedOrders: params.orderCounts.completedOrders,
      disputedOrders: params.orderCounts.disputedOrders,
      uniqueBuyers: params.orderCounts.uniqueBuyers,
      repeatBuyers: params.orderCounts.repeatBuyers,
      buyerRetentionPercent,
    },
    entries: classifiedEntries,
  };
}

/**
 * Mengamankan nilai sel CSV terhadap formula injection (=, +, -, @, tab, CR)
 * serta meng-escape koma, kutip ganda, dan baris baru sesuai RFC 4180.
 */
export function sanitizeCsvCell(raw: string | number | null | undefined): string {
  const str = String(raw ?? "");
  const trimmedLeading = str.replace(/\r?\n/g, " ");
  const formulaSafe = /^[=+\-@\t\r]/.test(trimmedLeading)
    ? `'${trimmedLeading}`
    : trimmedLeading;
  if (/[",]/.test(formulaSafe)) {
    return `"${formulaSafe.replace(/"/g, '""')}"`;
  }
  return formulaSafe;
}

/**
 * Menyusun berkas CSV laporan pembukuan pajak Agent-Model siap serah ke konsultan pajak.
 * Memisahkan ringkasan OMZET PAJAK (Platform Revenue) dari PASS-THROUGH (Non-Omzet).
 */
export function buildAgentModelTaxCsv(report: UnitEconomicsReportDTO): string {
  const lines: string[] = [];

  const pushRow = (cols: Array<string | number>) => {
    lines.push(cols.map((c) => sanitizeCsvCell(c)).join(","));
  };

  pushRow([
    "LAPORAN PEMBUKUAN PAJAK AGENT-MODEL KREIYA",
    report.isLiveDb ? "SUMBER: DATABASE LIVE" : "SUMBER: SIMULASI LOKAL",
    `TANGGAL_UTC: ${report.generatedAtIso}`,
  ]);
  pushRow([]);

  pushRow([
    "BAGIAN",
    "KATEGORI_PAJAK",
    "AKUN_LEDGER",
    "NOMINAL_IDR",
    "CATATAN",
  ]);
  pushRow([
    "RINGKASAN",
    "PLATFORM_REVENUE (OMZET PAJAK)",
    "CREATOR_PLATFORM_FEE",
    report.platformRevenue.creatorPlatformFeeTotal,
    "Potongan platform 5% dari nilai komisi + lisensi",
  ]);
  pushRow([
    "RINGKASAN",
    "PLATFORM_REVENUE (OMZET PAJAK)",
    "BUYER_SERVICE_FEE",
    report.platformRevenue.buyerServiceFeeTotal,
    "Biaya layanan pembeli 3% (min. Rp3.000)",
  ]);
  pushRow([
    "RINGKASAN",
    "PLATFORM_REVENUE (OMZET PAJAK)",
    "PRO_SUBSCRIPTION",
    report.platformRevenue.proSubscriptionTotal,
    "Langganan Kreator Pro",
  ]);
  pushRow([
    "RINGKASAN",
    "PLATFORM_REVENUE (OMZET PAJAK)",
    "B2B_MARGIN",
    report.platformRevenue.b2bMarginTotal,
    "Margin kelola 12% proyek B2B Managed Commission",
  ]);
  pushRow([
    "TOTAL_OMZET",
    "PLATFORM_REVENUE (DASAR PPH FINAL PP 55/2022)",
    "TOTAL_OMZET_PAJAK_KREIYA",
    report.platformRevenue.totalTaxableRevenue,
    `Estimasi PPh Final 0.5%: IDR ${report.taxCompliance.estimatedPphFinalIdr}`,
  ]);
  pushRow([
    "RINGKASAN",
    "PASS_THROUGH (BUKAN OMZET)",
    "ESCROW_HOLD",
    report.passThrough.gmvEscrowTotal,
    "Dana titipan pembeli untuk kreator (GMV)",
  ]);
  pushRow([
    "RINGKASAN",
    "PASS_THROUGH (BUKAN OMZET)",
    "CREATOR_RELEASE",
    report.passThrough.creatorReleaseTotal,
    "Hak bersih kreator cair per milestone",
  ]);
  pushRow([
    "RINGKASAN",
    "PASS_THROUGH (BUKAN OMZET)",
    "PAYOUT",
    report.passThrough.payoutTotal,
    "Penarikan saldo kreator ke rekening bank",
  ]);
  pushRow([
    "RINGKASAN",
    "PASS_THROUGH (BUKAN OMZET)",
    "REFUND",
    report.passThrough.refundTotal,
    "Pengembalian dana ke pembeli untuk porsi belum disetujui",
  ]);
  pushRow([
    "RINGKASAN",
    "PASS_THROUGH (BUKAN OMZET)",
    "PG_MDR_PASSTHROUGH",
    report.passThrough.pgMdrPassThroughTotal,
    "Biaya transaksi Midtrans diteruskan dari pembeli",
  ]);
  pushRow([]);

  pushRow([
    "TANGGAL_UTC",
    "INVOICE",
    "AKUN_LEDGER",
    "KATEGORI_PAJAK",
    "ARAH",
    "NOMINAL_IDR",
    "IDEMPOTENCY_KEY",
    "DESKRIPSI",
  ]);

  for (const entry of report.entries) {
    const taxLabel = PLATFORM_REVENUE_ACCOUNTS.has(entry.accountType)
      ? "PLATFORM_REVENUE"
      : "PASS_THROUGH";
    pushRow([
      entry.createdAtIso,
      entry.invoiceNumber,
      entry.accountType,
      taxLabel,
      entry.direction,
      entry.amount,
      entry.idempotencyKey,
      entry.description,
    ]);
  }

  // UTF-8 BOM agar Excel di Windows langsung membaca karakter dengan benar
  return `\uFEFF${lines.join("\r\n")}\r\n`;
}

function buildLocalPreviewReport(): UnitEconomicsReportDTO {
  const sampleEntries: LedgerAnalyticsInputRow[] = [
    {
      id: "sim-an-1",
      invoiceNumber: "KRY-2026-001",
      accountType: LedgerAccountType.ESCROW_HOLD,
      direction: LedgerDirection.CREDIT,
      amount: 700_000,
      idempotencyKey: "midtrans:fund:KRY-2026-001:ESCROW_HOLD",
      description: "Dana komisi + lisensi Komersial Standar ditahan di escrow.",
      createdAtIso: "2026-12-10T04:15:00.000Z",
    },
    {
      id: "sim-an-2",
      invoiceNumber: "KRY-2026-001",
      accountType: LedgerAccountType.BUYER_SERVICE_FEE,
      direction: LedgerDirection.CREDIT,
      amount: 21_000,
      idempotencyKey: "midtrans:fund:KRY-2026-001:BUYER_SERVICE_FEE",
      description: "Biaya layanan pembeli 3% via Midtrans QRIS.",
      createdAtIso: "2026-12-10T04:15:00.000Z",
    },
    {
      id: "sim-an-3",
      invoiceNumber: "KRY-2026-001",
      accountType: LedgerAccountType.PG_MDR_PASSTHROUGH,
      direction: LedgerDirection.CREDIT,
      amount: 5_047,
      idempotencyKey: "midtrans:fund:KRY-2026-001:PG_MDR_PASSTHROUGH",
      description: "MDR QRIS 0,7% diteruskan dari pembeli.",
      createdAtIso: "2026-12-10T04:15:00.000Z",
    },
    {
      id: "sim-an-4",
      invoiceNumber: "KRY-2026-001",
      accountType: LedgerAccountType.CREATOR_RELEASE,
      direction: LedgerDirection.CREDIT,
      amount: 665_000,
      idempotencyKey: "milestone:release:KRY-2026-001:all:CREATOR_RELEASE",
      description: "Pencairan penuh 3 milestone (30/30/40) untuk @arasati.",
      createdAtIso: "2026-12-14T09:20:00.000Z",
    },
    {
      id: "sim-an-5",
      invoiceNumber: "KRY-2026-001",
      accountType: LedgerAccountType.CREATOR_PLATFORM_FEE,
      direction: LedgerDirection.CREDIT,
      amount: 35_000,
      idempotencyKey: "milestone:release:KRY-2026-001:all:CREATOR_PLATFORM_FEE",
      description: "Potongan platform 5% dari nilai komisi + lisensi.",
      createdAtIso: "2026-12-14T09:20:00.000Z",
    },
    {
      id: "sim-an-6",
      invoiceNumber: "TRF-BCA-2026-001",
      accountType: LedgerAccountType.PAYOUT,
      direction: LedgerDirection.DEBIT,
      amount: 200_000,
      idempotencyKey: "payout:manual:arasati:TRF-BCA-2026-001",
      description: "Penarikan saldo manual ke rekening kreator @arasati.",
      createdAtIso: "2026-12-15T06:00:00.000Z",
    },
    {
      id: "sim-an-7",
      invoiceNumber: "KRY-2026-014",
      accountType: LedgerAccountType.ESCROW_HOLD,
      direction: LedgerDirection.CREDIT,
      amount: 700_000,
      idempotencyKey: "midtrans:fund:KRY-2026-014:ESCROW_HOLD",
      description: "Dana komisi aktif ditahan di escrow Midtrans.",
      createdAtIso: "2026-12-16T03:40:00.000Z",
    },
    {
      id: "sim-an-8",
      invoiceNumber: "KRY-2026-014",
      accountType: LedgerAccountType.BUYER_SERVICE_FEE,
      direction: LedgerDirection.CREDIT,
      amount: 21_000,
      idempotencyKey: "midtrans:fund:KRY-2026-014:BUYER_SERVICE_FEE",
      description: "Biaya layanan pembeli 3% via Midtrans Virtual Account.",
      createdAtIso: "2026-12-16T03:40:00.000Z",
    },
    {
      id: "sim-an-9",
      invoiceNumber: "KRY-2026-014",
      accountType: LedgerAccountType.PG_MDR_PASSTHROUGH,
      direction: LedgerDirection.CREDIT,
      amount: 4_000,
      idempotencyKey: "midtrans:fund:KRY-2026-014:PG_MDR_PASSTHROUGH",
      description: "MDR Virtual Account diteruskan dari pembeli.",
      createdAtIso: "2026-12-16T03:40:00.000Z",
    },
    {
      id: "sim-an-10",
      invoiceNumber: "KRY-2026-014",
      accountType: LedgerAccountType.CREATOR_RELEASE,
      direction: LedgerDirection.CREDIT,
      amount: 199_500,
      idempotencyKey: "milestone:release:KRY-2026-014:m1:CREATOR_RELEASE",
      description: "Pencairan Milestone 1 (30%, anti-ghosting terkunci).",
      createdAtIso: "2026-12-17T08:10:00.000Z",
    },
    {
      id: "sim-an-11",
      invoiceNumber: "KRY-2026-014",
      accountType: LedgerAccountType.CREATOR_PLATFORM_FEE,
      direction: LedgerDirection.CREDIT,
      amount: 10_500,
      idempotencyKey: "milestone:release:KRY-2026-014:m1:CREATOR_PLATFORM_FEE",
      description: "Potongan platform 5% porsi Milestone 1.",
      createdAtIso: "2026-12-17T08:10:00.000Z",
    },
    {
      id: "sim-an-12",
      invoiceNumber: "KRY-B2B-2026-A101",
      accountType: LedgerAccountType.B2B_MARGIN,
      direction: LedgerDirection.CREDIT,
      amount: 384_000,
      idempotencyKey: "b2b:margin:KRY-B2B-2026-A101:B2B_MARGIN",
      description: "Margin kelola 12% proyek kemasan UMKM Kopi Loka (simulasi).",
      createdAtIso: "2026-12-18T10:00:00.000Z",
    },
    {
      id: "sim-an-13",
      invoiceNumber: "KRY-PRO-2026-001",
      accountType: LedgerAccountType.PRO_SUBSCRIPTION,
      direction: LedgerDirection.CREDIT,
      amount: 79_000,
      idempotencyKey: "pro:sub:arasati:2026-12:PRO_SUBSCRIPTION",
      description: "Langganan bulanan Kreator Pro (simulasi).",
      createdAtIso: "2026-12-18T11:30:00.000Z",
    },
  ];

  return computeUnitEconomicsFromLedger({
    isLiveDb: false,
    entries: sampleEntries,
    orderCounts: {
      totalOrders: 2,
      completedOrders: 1,
      disputedOrders: 1,
      uniqueBuyers: 2,
      repeatBuyers: 0,
    },
  });
}

export async function getUnitEconomicsReport(): Promise<UnitEconomicsReportDTO> {
  if (process.env.DATABASE_URL?.trim()) {
    try {
      const [ledgerRows, orders] = await Promise.all([
        prisma.ledgerEntry.findMany({
          include: { order: { select: { invoiceNumber: true } } },
          orderBy: { createdAt: "desc" },
          take: 500,
        }),
        prisma.order.findMany({
          select: { status: true, buyerId: true },
        }),
      ]);

      const buyerCountMap = new Map<string, number>();
      let completedOrders = 0;
      let disputedOrders = 0;

      for (const ord of orders) {
        buyerCountMap.set(ord.buyerId, (buyerCountMap.get(ord.buyerId) ?? 0) + 1);
        if (ord.status === OrderStatus.COMPLETED) completedOrders += 1;
        if (ord.status === OrderStatus.DISPUTED) disputedOrders += 1;
      }

      let repeatBuyers = 0;
      for (const count of buyerCountMap.values()) {
        if (count >= 2) repeatBuyers += 1;
      }

      return computeUnitEconomicsFromLedger({
        isLiveDb: true,
        entries: ledgerRows.map((row) => ({
          id: row.id,
          invoiceNumber: row.order?.invoiceNumber ?? row.pgTransactionId ?? "-",
          accountType: row.accountType,
          direction: row.direction,
          amount: Math.round(Number(row.amount)),
          idempotencyKey: row.idempotencyKey,
          description: row.description ?? "",
          createdAtIso: row.createdAt.toISOString(),
        })),
        orderCounts: {
          totalOrders: orders.length,
          completedOrders,
          disputedOrders,
          uniqueBuyers: buyerCountMap.size,
          repeatBuyers,
        },
      });
    } catch {
      // Fallback ke simulasi lokal bila DB belum dimigrasi
    }
  }

  return buildLocalPreviewReport();
}
