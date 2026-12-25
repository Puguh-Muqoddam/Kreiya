import { LedgerAccountType, LedgerDirection } from "@prisma/client";

// Modul murni tanpa akses database agar aman diimpor komponen browser.

/**
 * Klasifikasi ketat akun ledger sesuai ADR-001 (Agent / Intermediary Model):
 * - Pass-Through: dana titipan/kewajiban pihak ketiga (BUKAN omzet pajak Kreiya)
 * - Platform Revenue: pendapatan bersih platform (OMZET pajak Kreiya, dasar PPh Final 0,5% PP 55/2022)
 */
export const PASS_THROUGH_ACCOUNTS = new Set<LedgerAccountType>([
  LedgerAccountType.ESCROW_HOLD,
  LedgerAccountType.CREATOR_RELEASE,
  LedgerAccountType.REFUND,
  LedgerAccountType.PG_MDR_PASSTHROUGH,
  LedgerAccountType.PAYOUT,
]);

export const PLATFORM_REVENUE_ACCOUNTS = new Set<LedgerAccountType>([
  LedgerAccountType.CREATOR_PLATFORM_FEE,
  LedgerAccountType.BUYER_SERVICE_FEE,
  LedgerAccountType.PRO_SUBSCRIPTION,
  LedgerAccountType.B2B_MARGIN,
]);

export function classifyLedgerAccount(
  accountType: LedgerAccountType
): "PASS_THROUGH" | "PLATFORM_REVENUE" {
  return PLATFORM_REVENUE_ACCOUNTS.has(accountType)
    ? "PLATFORM_REVENUE"
    : "PASS_THROUGH";
}

export interface WorkspaceLedgerSummary {
  escrowHoldTotal: number;
  creatorReleasedTotal: number;
  creatorPlatformFeeTotal: number;
  buyerServiceFeeTotal: number;
  pgMdrPassThroughTotal: number;
  remainingEscrowBalance: number;
  platformTaxableRevenue: number;
}

/**
 * Mengagregasi seluruh saldo escrow, saldo kreator cair, dan omzet kena pajak
 * langsung dari baris append-only `ledger_entries` (tanpa mutasi kolom saldo).
 */
export function computeWorkspaceLedgerSummary(
  entries: Array<{
    accountType: LedgerAccountType;
    direction: LedgerDirection;
    amount: number;
  }>
): WorkspaceLedgerSummary {
  let escrowHoldTotal = 0;
  let creatorReleasedTotal = 0;
  let creatorPlatformFeeTotal = 0;
  let buyerServiceFeeTotal = 0;
  let pgMdrPassThroughTotal = 0;
  let refundTotal = 0;
  let platformTaxableRevenue = 0;

  for (const row of entries) {
    const val = Math.max(0, Math.round(row.amount));
    const signed = row.direction === LedgerDirection.CREDIT ? val : -val;

    if (PLATFORM_REVENUE_ACCOUNTS.has(row.accountType)) {
      platformTaxableRevenue += signed;
    }

    switch (row.accountType) {
      case LedgerAccountType.ESCROW_HOLD:
        escrowHoldTotal += signed;
        break;
      case LedgerAccountType.CREATOR_RELEASE:
        creatorReleasedTotal += signed;
        break;
      case LedgerAccountType.CREATOR_PLATFORM_FEE:
        creatorPlatformFeeTotal += signed;
        break;
      case LedgerAccountType.BUYER_SERVICE_FEE:
        buyerServiceFeeTotal += signed;
        break;
      case LedgerAccountType.PG_MDR_PASSTHROUGH:
        pgMdrPassThroughTotal += signed;
        break;
      case LedgerAccountType.REFUND:
        refundTotal += val;
        break;
      default:
        break;
    }
  }

  return {
    escrowHoldTotal: Math.max(0, escrowHoldTotal),
    creatorReleasedTotal: Math.max(0, creatorReleasedTotal),
    creatorPlatformFeeTotal: Math.max(0, creatorPlatformFeeTotal),
    buyerServiceFeeTotal: Math.max(0, buyerServiceFeeTotal),
    pgMdrPassThroughTotal: Math.max(0, pgMdrPassThroughTotal),
    remainingEscrowBalance: Math.max(
      0,
      escrowHoldTotal -
        creatorReleasedTotal -
        creatorPlatformFeeTotal -
        refundTotal
    ),
    platformTaxableRevenue: Math.max(0, platformTaxableRevenue),
  };
}
