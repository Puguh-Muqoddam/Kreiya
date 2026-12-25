import {
  LedgerAccountType,
  LedgerDirection,
  OrderStatus,
  PaymentAttemptStatus,
  Prisma,
  ReportReason,
  SlotStatus,
} from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import {
  calculateHybridPricing,
  LICENSE_META,
} from "@/lib/services/pricing";
import type { LicenseTier, PaymentMethodEstimate } from "@/lib/validators/order";
import type { MidtransWebhookPayload } from "@/lib/validators/payment";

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

export interface PlannedLedgerEntry {
  accountType: LedgerAccountType;
  direction: LedgerDirection;
  amount: number;
  idempotencyKey: string;
  taxCategory: "PASS_THROUGH" | "PLATFORM_REVENUE";
  description: string;
}

export interface OrderInvoiceDTO {
  orderId: string;
  invoiceNumber: string;
  status: OrderStatus;
  serviceTitle: string;
  creatorHandle: string;
  creatorName: string;
  creatorUserId: string;
  buyerUserId: string;
  buyerName: string;
  buyerEmail: string;
  licenseType: LicenseTier;
  licenseLabel: string;
  paymentMethod: PaymentMethodEstimate;
  basePrice: number;
  licenseFee: number;
  subtotalCommission: number;
  buyerServiceFee: number;
  creatorPlatformFee: number;
  paymentGatewayFee: number;
  totalBuyerPayable: number;
  creatorNetPayout: number;
  platformNetRevenue: number;
  createdAtLabel: string;
  isLiveDb: boolean;
  isMidtransConfigured: boolean;
  ledgerEntries: Array<{
    id: string;
    accountType: LedgerAccountType;
    direction: LedgerDirection;
    amount: number;
    idempotencyKey: string;
    pgTransactionId: string | null;
    taxCategory: "PASS_THROUGH" | "PLATFORM_REVENUE";
    description: string;
    createdAtLabel: string;
  }>;
}

/** Data invoice yang aman dikirim ke browser (tanpa email dan ID pengguna). */
export type ClientOrderInvoiceDTO = Omit<
  OrderInvoiceDTO,
  "buyerEmail" | "buyerUserId" | "creatorUserId"
>;

export type WebhookProcessResult =
  | {
      ok: true;
      httpStatus: 200;
      idempotent: boolean;
      orderId: string;
      invoiceNumber: string;
      status: OrderStatus;
      entriesRecorded: number;
      needsManualRefund?: boolean;
      message: string;
    }
  | {
      ok: false;
      httpStatus: 404;
      code: "ORDER_NOT_FOUND";
      message: string;
    };

export function classifyLedgerAccount(
  accountType: LedgerAccountType
): "PASS_THROUGH" | "PLATFORM_REVENUE" {
  return PLATFORM_REVENUE_ACCOUNTS.has(accountType)
    ? "PLATFORM_REVENUE"
    : "PASS_THROUGH";
}

/**
 * Menyusun baris append-only ledger saat pembayaran Midtrans berhasil (settlement/capture).
 * Idempotency key dikunci pada `invoiceNumber + accountType` agar retry webhook
 * tidak pernah menggandakan pencatatan dana di PostgreSQL.
 */
export function buildEscrowFundingEntries(params: {
  invoiceNumber: string;
  subtotalCommission: number;
  buyerServiceFee: number;
  pgMdrFee: number;
  paymentType?: string;
}): PlannedLedgerEntry[] {
  const paymentNote = params.paymentType
    ? `via Midtrans (${params.paymentType})`
    : "via Midtrans";

  const entries: PlannedLedgerEntry[] = [
    {
      accountType: LedgerAccountType.ESCROW_HOLD,
      direction: LedgerDirection.CREDIT,
      amount: Math.max(0, Math.round(params.subtotalCommission)),
      idempotencyKey: `midtrans:fund:${params.invoiceNumber}:ESCROW_HOLD`,
      taxCategory: "PASS_THROUGH",
      description: `Dana komisi + lisensi ditahan di rekening escrow ${paymentNote}.`,
    },
    {
      accountType: LedgerAccountType.BUYER_SERVICE_FEE,
      direction: LedgerDirection.CREDIT,
      amount: Math.max(0, Math.round(params.buyerServiceFee)),
      idempotencyKey: `midtrans:fund:${params.invoiceNumber}:BUYER_SERVICE_FEE`,
      taxCategory: "PLATFORM_REVENUE",
      description: `Biaya layanan pembeli (3%, min. Rp3.000) ${paymentNote}.`,
    },
  ];

  const mdr = Math.max(0, Math.round(params.pgMdrFee));
  if (mdr > 0) {
    entries.push({
      accountType: LedgerAccountType.PG_MDR_PASSTHROUGH,
      direction: LedgerDirection.CREDIT,
      amount: mdr,
      idempotencyKey: `midtrans:fund:${params.invoiceNumber}:PG_MDR_PASSTHROUGH`,
      taxCategory: "PASS_THROUGH",
      description: `Biaya MDR payment gateway diteruskan dari pembeli ${paymentNote}.`,
    });
  }

  return entries;
}

export interface MilestoneReleaseSplit {
  sequenceOrder: number;
  releasePercentage: number;
  grossMilestoneShare: number;
  creatorPlatformFee: number;
  creatorNetRelease: number;
}

/**
 * Menghitung pembagian rilis escrow per milestone tanpa selisih pembulatan (0 Rupiah drift).
 * Milestone terakhir selalu menerima sisa persis dari total komisi & total fee 5% kreator.
 */
export function computeMilestoneReleaseSchedule(params: {
  subtotalCommission: number;
  totalCreatorPlatformFee?: number;
  milestones: Array<{ sequenceOrder: number; releasePercentage: number }>;
}): MilestoneReleaseSplit[] {
  const subtotal = Math.max(0, Math.round(params.subtotalCommission));
  const totalFee =
    params.totalCreatorPlatformFee !== undefined
      ? Math.max(0, Math.round(params.totalCreatorPlatformFee))
      : Math.round(subtotal * 0.05);

  const sorted = [...params.milestones].sort(
    (a, b) => a.sequenceOrder - b.sequenceOrder
  );

  let allocatedGross = 0;
  let allocatedFee = 0;

  return sorted.map((item, idx) => {
    const isLast = idx === sorted.length - 1;
    const grossShare = isLast
      ? Math.max(0, subtotal - allocatedGross)
      : Math.round((subtotal * item.releasePercentage) / 100);
    const feeShare = isLast
      ? Math.max(0, totalFee - allocatedFee)
      : Math.round((totalFee * item.releasePercentage) / 100);

    allocatedGross += grossShare;
    allocatedFee += feeShare;

    return {
      sequenceOrder: item.sequenceOrder,
      releasePercentage: item.releasePercentage,
      grossMilestoneShare: grossShare,
      creatorPlatformFee: feeShare,
      creatorNetRelease: Math.max(0, grossShare - feeShare),
    };
  });
}

/**
 * Menyusun baris append-only ledger saat satu milestone disetujui pembeli:
 * - CREATOR_RELEASE (Pass-Through / Non-Omzet): hak bersih kreator (95% porsi milestone)
 * - CREATOR_PLATFORM_FEE (Platform Revenue / Omzet Pajak Kreiya): potongan 5% porsi milestone
 */
export function buildMilestoneReleaseEntries(params: {
  invoiceNumber: string;
  sequenceOrder: number;
  milestoneTitle: string;
  subtotalCommission: number;
  totalCreatorPlatformFee?: number;
  milestones: Array<{ sequenceOrder: number; releasePercentage: number }>;
}): { split: MilestoneReleaseSplit; entries: PlannedLedgerEntry[] } {
  const schedule = computeMilestoneReleaseSchedule({
    subtotalCommission: params.subtotalCommission,
    totalCreatorPlatformFee: params.totalCreatorPlatformFee,
    milestones: params.milestones,
  });

  const split = schedule.find(
    (item) => item.sequenceOrder === params.sequenceOrder
  ) ?? {
    sequenceOrder: params.sequenceOrder,
    releasePercentage: 0,
    grossMilestoneShare: 0,
    creatorPlatformFee: 0,
    creatorNetRelease: 0,
  };

  const entries: PlannedLedgerEntry[] = [
    {
      accountType: LedgerAccountType.CREATOR_RELEASE,
      direction: LedgerDirection.CREDIT,
      amount: split.creatorNetRelease,
      idempotencyKey: `milestone:release:${params.invoiceNumber}:m${params.sequenceOrder}:CREATOR_RELEASE`,
      taxCategory: "PASS_THROUGH",
      description: `Pencairan hak bersih kreator (${split.releasePercentage}%) untuk ${params.milestoneTitle}.`,
    },
    {
      accountType: LedgerAccountType.CREATOR_PLATFORM_FEE,
      direction: LedgerDirection.CREDIT,
      amount: split.creatorPlatformFee,
      idempotencyKey: `milestone:release:${params.invoiceNumber}:m${params.sequenceOrder}:CREATOR_PLATFORM_FEE`,
      taxCategory: "PLATFORM_REVENUE",
      description: `Potongan platform 5% (${split.releasePercentage}% porsi) untuk ${params.milestoneTitle}.`,
    },
  ];

  return { split, entries };
}

export function isMidtransSettled(payload: MidtransWebhookPayload): boolean {
  if (payload.transaction_status === "settlement") {
    return true;
  }
  if (
    payload.transaction_status === "capture" &&
    (!payload.fraud_status || payload.fraud_status === "accept")
  ) {
    return true;
  }
  return false;
}

export function isMidtransFailed(payload: MidtransWebhookPayload): boolean {
  return (
    payload.transaction_status === "deny" ||
    payload.transaction_status === "cancel" ||
    payload.transaction_status === "expire" ||
    payload.transaction_status === "failure"
  );
}

/** Sesi Snap berumur lebih dari ini dianggap tidak akan dibayar lagi. */
export const PAYMENT_ATTEMPT_TTL_MS = 24 * 60 * 60 * 1000;

/**
 * Memproses notifikasi webhook Midtrans yang sudah lolos verifikasi SHA-512 secara atomik & idempoten:
 * 1. Mencari sesi pembayaran (`payment_attempts`) lalu mengunci baris `orders` dengan `FOR UPDATE`.
 * 2. Mencocokkan `gross_amount` dengan nominal yang dikunci pada sesi tersebut.
 * 3. Mencatat 3 baris append-only ledger + memindah status `ACCEPTED -> FUNDED` + audit trail.
 * 4. Dana sah yang tidak bisa dipakai (order batal, bayar ganda, nominal beda) ditandai
 *    `NEEDS_REFUND` dan masuk antrean laporan kurator, tidak pernah dibuang diam-diam.
 */
export async function processMidtransWebhookNotification(
  payload: MidtransWebhookPayload
): Promise<WebhookProcessResult> {
  return prisma.$transaction(async (tx): Promise<WebhookProcessResult> => {
    const notFound: WebhookProcessResult = {
      ok: false,
      httpStatus: 404,
      code: "ORDER_NOT_FOUND",
      message: `Sesi pembayaran ${payload.order_id} tidak ditemukan.`,
    };

    const attemptRef = await tx.paymentAttempt.findUnique({
      where: { midtransOrderId: payload.order_id },
      select: { id: true, orderId: true },
    });
    if (!attemptRef) return notFound;

    const lockedOrders = await tx.$queryRaw<
      Array<{
        id: string;
        invoice_number: string;
        buyer_id: string;
        service_id: string;
        status: OrderStatus;
      }>
    >(
      Prisma.sql`SELECT id, invoice_number, buyer_id, service_id, status FROM orders WHERE id = ${attemptRef.orderId} FOR UPDATE`
    );
    const order = lockedOrders[0];
    if (!order) return notFound;

    // Baca ulang setelah order terkunci agar notifikasi paralel melihat status terbaru
    const attempt = await tx.paymentAttempt.findUniqueOrThrow({
      where: { id: attemptRef.id },
    });

    const respond = (
      message: string,
      extra: {
        status?: OrderStatus;
        idempotent?: boolean;
        entriesRecorded?: number;
        needsManualRefund?: boolean;
      } = {}
    ): WebhookProcessResult => ({
      ok: true,
      httpStatus: 200,
      idempotent: extra.idempotent ?? false,
      orderId: order.id,
      invoiceNumber: order.invoice_number,
      status: extra.status ?? order.status,
      entriesRecorded: extra.entriesRecorded ?? 0,
      ...(extra.needsManualRefund ? { needsManualRefund: true } : {}),
      message,
    });

    if (isMidtransSettled(payload)) {
      if (
        attempt.status === PaymentAttemptStatus.SETTLED ||
        attempt.status === PaymentAttemptStatus.NEEDS_REFUND
      ) {
        return respond(
          "Notifikasi duplikat diabaikan secara idempoten (pembayaran sudah tercatat).",
          {
            idempotent: true,
            needsManualRefund: attempt.status === PaymentAttemptStatus.NEEDS_REFUND,
          }
        );
      }

      const expectedGross = Number(attempt.grossAmount);
      const receivedGross = Number(payload.gross_amount);
      const refundReason =
        receivedGross !== expectedGross
          ? `nominal diterima Rp${receivedGross.toLocaleString("id-ID")} berbeda dari tagihan sesi Rp${expectedGross.toLocaleString("id-ID")}`
          : order.status !== OrderStatus.ACCEPTED
            ? `order sudah berstatus ${order.status} saat dana masuk`
            : null;

      if (refundReason) {
        const note = `Perlu refund manual Rp${receivedGross.toLocaleString("id-ID")}: ${refundReason}. Midtrans order_id ${payload.order_id}, tx ${payload.transaction_id}.`;
        await tx.paymentAttempt.update({
          where: { id: attempt.id },
          data: {
            status: PaymentAttemptStatus.NEEDS_REFUND,
            pgTransactionId: payload.transaction_id,
            note,
          },
        });
        await tx.report.create({
          data: {
            orderId: order.id,
            reporterId: order.buyer_id,
            reason: ReportReason.PAYMENT_DISPUTE,
            details: `[Otomatis] ${note}`,
            evidenceUrl: `/orders/${order.invoice_number}`,
          },
        });
        await tx.orderStatusHistory.create({
          data: {
            orderId: order.id,
            fromStatus: order.status,
            toStatus: order.status,
            changedById: null,
            note,
          },
        });
        return respond(note, { needsManualRefund: true });
      }

      const planned = buildEscrowFundingEntries({
        invoiceNumber: order.invoice_number,
        subtotalCommission: Number(attempt.subtotalCommission),
        buyerServiceFee: Number(attempt.buyerServiceFee),
        pgMdrFee: Number(attempt.paymentGatewayFee),
        paymentType: payload.payment_type,
      });

      const created = await tx.ledgerEntry.createMany({
        data: planned.map((entry) => ({
          orderId: order.id,
          userId: order.buyer_id,
          accountType: entry.accountType,
          direction: entry.direction,
          amount: entry.amount,
          currency: payload.currency || "IDR",
          idempotencyKey: entry.idempotencyKey,
          pgTransactionId: payload.transaction_id,
          description: entry.description,
          metadata: {
            paymentAttemptId: attempt.id,
            paymentType: payload.payment_type ?? null,
            settlementTime: payload.settlement_time ?? null,
            taxCategory: entry.taxCategory,
          },
        })),
      });

      await tx.paymentAttempt.update({
        where: { id: attempt.id },
        data: {
          status: PaymentAttemptStatus.SETTLED,
          pgTransactionId: payload.transaction_id,
        },
      });

      await tx.order.update({
        where: { id: order.id },
        data: {
          status: OrderStatus.FUNDED,
          paymentGatewayFee: attempt.paymentGatewayFee,
        },
      });

      await tx.orderStatusHistory.create({
        data: {
          orderId: order.id,
          fromStatus: order.status,
          toStatus: OrderStatus.FUNDED,
          changedById: null,
          note: `Pembayaran Midtrans terverifikasi (tx: ${payload.transaction_id}, kanal: ${payload.payment_type ?? "snap"}). Dana tercatat di ESCROW_HOLD.`,
        },
      });

      return respond(
        "Pembayaran terverifikasi, ledger escrow tercatat, dan order kini berstatus FUNDED.",
        { status: OrderStatus.FUNDED, entriesRecorded: created.count }
      );
    }

    if (isMidtransFailed(payload) && attempt.status === PaymentAttemptStatus.PENDING) {
      await tx.paymentAttempt.update({
        where: { id: attempt.id },
        data: {
          status: PaymentAttemptStatus.FAILED,
          pgTransactionId: payload.transaction_id,
          note: `Midtrans: ${payload.transaction_status}`,
        },
      });

      // Sesi lain yang masih bisa dibayar tidak boleh ikut dibatalkan
      const otherPayableAttempts = await tx.paymentAttempt.count({
        where: {
          orderId: order.id,
          status: PaymentAttemptStatus.PENDING,
          createdAt: { gt: new Date(Date.now() - PAYMENT_ATTEMPT_TTL_MS) },
        },
      });

      if (order.status !== OrderStatus.ACCEPTED || otherPayableAttempts > 0) {
        return respond(
          `Sesi pembayaran ${payload.transaction_status}; status order tidak berubah.`
        );
      }

      const lockedSvc = await tx.$queryRaw<
        Array<{ id: string; max_slots: number; active_slots: number }>
      >(
        Prisma.sql`SELECT id, max_slots, active_slots FROM services WHERE id = ${order.service_id} FOR UPDATE`
      );
      const svc = lockedSvc[0];
      if (svc && svc.active_slots > 0) {
        const nextActive = svc.active_slots - 1;
        await tx.service.update({
          where: { id: svc.id },
          data: {
            activeSlots: nextActive,
            slotStatus: nextActive < svc.max_slots ? SlotStatus.OPEN : SlotStatus.FULL,
          },
        });
      }

      await tx.order.update({
        where: { id: order.id },
        data: { status: OrderStatus.CANCELLED },
      });

      await tx.orderStatusHistory.create({
        data: {
          orderId: order.id,
          fromStatus: order.status,
          toStatus: OrderStatus.CANCELLED,
          changedById: null,
          note: `Pembayaran Midtrans berstatus ${payload.transaction_status} (tx: ${payload.transaction_id}). Slot layanan dilepas kembali.`,
        },
      });

      return respond(
        `Pembayaran ${payload.transaction_status}; order dibatalkan dan slot layanan dilepas kembali.`,
        { status: OrderStatus.CANCELLED }
      );
    }

    return respond(
      `Notifikasi Midtrans berstatus ${payload.transaction_status} diterima tanpa perubahan status.`,
      { idempotent: true }
    );
  });
}

/**
 * Menghitung saldo kreator langsung dari agregasi `ledger_entries` (tanpa kolom wallet_balance).
 */
export async function getCreatorLedgerBalance(
  userId: string,
  db: Prisma.TransactionClient = prisma
) {
  const rows = await db.ledgerEntry.groupBy({
    by: ["accountType", "direction"],
    where: {
      userId,
      accountType: {
        in: [LedgerAccountType.CREATOR_RELEASE, LedgerAccountType.PAYOUT],
      },
    },
    _sum: { amount: true },
  });
  return computeCreatorBalance(
    rows.map((row) => ({ ...row, amount: Number(row._sum.amount ?? 0) }))
  );
}

/** PAYOUT DEBIT mengurangi saldo; PAYOUT CREDIT adalah pembalikan pencairan yang gagal. */
export function computeCreatorBalance(
  rows: Array<{
    accountType: LedgerAccountType;
    direction: LedgerDirection;
    amount: number;
  }>
) {
  let totalReleased = 0;
  let totalPaidOut = 0;
  for (const row of rows) {
    if (row.accountType === LedgerAccountType.CREATOR_RELEASE) {
      totalReleased +=
        row.direction === LedgerDirection.CREDIT ? row.amount : -row.amount;
    } else if (row.accountType === LedgerAccountType.PAYOUT) {
      totalPaidOut +=
        row.direction === LedgerDirection.DEBIT ? row.amount : -row.amount;
    }
  }
  return {
    totalReleased,
    totalPaidOut,
    availableBalance: Math.max(0, totalReleased - totalPaidOut),
  };
}

/**
 * Menghitung ringkasan pembukuan pajak Agent-Model langsung dari `ledger_entries`:
 * memisahkan kewajiban titipan (pass-through) dari omzet kena pajak Kreiya.
 */
export async function getPlatformTaxableRevenueSummary() {
  const grouped = await prisma.ledgerEntry.groupBy({
    by: ["accountType", "direction"],
    _sum: { amount: true },
  });

  let escrowHoldTotal = 0;
  let creatorReleaseTotal = 0;
  let creatorPlatformFeeTotal = 0;
  let refundTotal = 0;
  let pgMdrPassThroughTotal = 0;
  let platformTaxableRevenue = 0;

  for (const row of grouped) {
    const val = Number(row._sum.amount ?? 0);
    if (PLATFORM_REVENUE_ACCOUNTS.has(row.accountType)) {
      platformTaxableRevenue +=
        row.direction === LedgerDirection.CREDIT ? val : -val;
      if (row.accountType === LedgerAccountType.CREATOR_PLATFORM_FEE) {
        creatorPlatformFeeTotal +=
          row.direction === LedgerDirection.CREDIT ? val : -val;
      }
    } else if (row.accountType === LedgerAccountType.ESCROW_HOLD) {
      escrowHoldTotal += val;
    } else if (row.accountType === LedgerAccountType.CREATOR_RELEASE) {
      creatorReleaseTotal += val;
    } else if (row.accountType === LedgerAccountType.REFUND) {
      refundTotal += val;
    } else if (row.accountType === LedgerAccountType.PG_MDR_PASSTHROUGH) {
      pgMdrPassThroughTotal += val;
    }
  }

  return {
    passThrough: {
      escrowHoldTotal,
      creatorReleaseTotal,
      refundTotal,
      pgMdrPassThroughTotal,
      activeEscrowLiability: Math.max(
        0,
        escrowHoldTotal -
          creatorReleaseTotal -
          creatorPlatformFeeTotal -
          refundTotal
      ),
    },
    platformTaxableRevenue: Math.max(0, platformTaxableRevenue),
  };
}

/**
 * Mengambil rincian invoice & status pembayaran order (live DB bila terhubung,
 * atau data simulasi hanya bila DATABASE_URL kosong). `null` = order tidak ada.
 */
export async function getOrderInvoiceSummary(
  orderIdOrInvoice: string
): Promise<OrderInvoiceDTO | null> {
  const midtransReady = Boolean(process.env.MIDTRANS_SERVER_KEY?.trim());

  if (process.env.DATABASE_URL) {
    const order = await prisma.order.findFirst({
      where: {
        OR: [{ id: orderIdOrInvoice }, { invoiceNumber: orderIdOrInvoice }],
      },
      include: {
        buyer: true,
        service: true,
        artist: { include: { user: true } },
        license: true,
        ledgerEntries: { orderBy: { createdAt: "asc" } },
      },
    });

    if (order) {
      const licenseType: LicenseTier =
        (order.license?.licenseType as LicenseTier | undefined) ?? "PERSONAL";
      const brief = (order.structuredBrief as Record<string, unknown> | null) ?? {};
      const paymentMethod: PaymentMethodEstimate =
        brief.preferredPaymentMethod === "VIRTUAL_ACCOUNT" ||
        brief.preferredPaymentMethod === "EWALLET"
          ? brief.preferredPaymentMethod
          : "QRIS";

      const basePrice = Math.round(Number(order.subtotalAmount));
      const licenseFee = Math.round(Number(order.licenseFeeAmount));
      const subtotalCommission = basePrice + licenseFee;
      const buyerServiceFee = Math.round(Number(order.buyerServiceFee));
      const creatorPlatformFee = Math.round(Number(order.creatorPlatformFee));
      const paymentGatewayFee = Math.round(Number(order.paymentGatewayFee));

      return {
        orderId: order.id,
        invoiceNumber: order.invoiceNumber,
        status: order.status,
        serviceTitle: order.service.title,
        creatorHandle: order.artist.user.username,
        creatorName: order.artist.user.fullName,
        creatorUserId: order.artist.userId,
        buyerUserId: order.buyerId,
        buyerName: order.buyer.fullName,
        buyerEmail: order.buyer.email,
        licenseType,
        licenseLabel: LICENSE_META[licenseType].label,
        paymentMethod,
        basePrice,
        licenseFee,
        subtotalCommission,
        buyerServiceFee,
        creatorPlatformFee,
        paymentGatewayFee,
        totalBuyerPayable: subtotalCommission + buyerServiceFee + paymentGatewayFee,
        creatorNetPayout: Math.max(0, subtotalCommission - creatorPlatformFee),
        platformNetRevenue: buyerServiceFee + creatorPlatformFee,
        createdAtLabel: order.createdAt.toLocaleDateString("id-ID", {
          day: "numeric",
          month: "long",
          year: "numeric",
        }),
        isLiveDb: true,
        isMidtransConfigured: midtransReady,
        ledgerEntries: order.ledgerEntries.map((entry) => ({
          id: entry.id,
          accountType: entry.accountType,
          direction: entry.direction,
          amount: Math.round(Number(entry.amount)),
          idempotencyKey: entry.idempotencyKey,
          pgTransactionId: entry.pgTransactionId,
          taxCategory: classifyLedgerAccount(entry.accountType),
          description: entry.description ?? "",
          createdAtLabel: entry.createdAt.toLocaleString("id-ID"),
        })),
      };
    }

    return null;
  }

  return buildDemoOrderInvoice(orderIdOrInvoice);
}

export function toClientOrderInvoice(invoice: OrderInvoiceDTO): ClientOrderInvoiceDTO {
  const {
    buyerEmail: _buyerEmail,
    buyerUserId: _buyerUserId,
    creatorUserId: _creatorUserId,
    ...clientInvoice
  } = invoice;
  void _buyerEmail;
  void _buyerUserId;
  void _creatorUserId;
  return clientInvoice;
}

/** Invoice contoh untuk mode simulasi tanpa database. */
export function buildDemoOrderInvoice(orderIdOrInvoice: string): OrderInvoiceDTO {
  const midtransReady = Boolean(process.env.MIDTRANS_SERVER_KEY?.trim());
  const normalizedInvoice = orderIdOrInvoice.toUpperCase().startsWith("KRY-")
    ? orderIdOrInvoice.toUpperCase()
    : `KRY-2026-${orderIdOrInvoice.slice(0, 6).toUpperCase() || "001"}`;

  const licenseType: LicenseTier = "COMMERCIAL_STD";
  const paymentMethod: PaymentMethodEstimate = "QRIS";
  const pricing = calculateHybridPricing({
    basePrice: 450_000,
    licenseType,
    commercialExtra: 250_000,
    exclusiveExtra: 1_200_000,
    paymentMethod,
  });

  return {
    orderId: orderIdOrInvoice,
    invoiceNumber: normalizedInvoice,
    status: OrderStatus.ACCEPTED,
    serviceTitle: "Ilustrasi Karakter Render Penuh & Pencahayaan Hangat",
    creatorHandle: "arasati",
    creatorName: "Arasati (Contoh Kreator)",
    creatorUserId: "demo-artist-arasati",
    buyerUserId: "demo-buyer-nadia",
    buyerName: "Nadia Pratama (Contoh Pembeli)",
    buyerEmail: "pembeli.contoh@kreiya.local",
    licenseType,
    licenseLabel: LICENSE_META[licenseType].label,
    paymentMethod,
    basePrice: pricing.basePrice,
    licenseFee: pricing.licenseFee,
    subtotalCommission: pricing.subtotalCommission,
    buyerServiceFee: pricing.buyerServiceFee,
    creatorPlatformFee: pricing.creatorPlatformFee,
    paymentGatewayFee: pricing.estimatedMdrFee,
    totalBuyerPayable: pricing.totalBuyerPayable,
    creatorNetPayout: pricing.creatorNetPayout,
    platformNetRevenue: pricing.platformNetRevenue,
    createdAtLabel: "Simulasi Lokal (Supabase Dikesampingkan)",
    isLiveDb: false,
    isMidtransConfigured: midtransReady,
    ledgerEntries: [],
  };
}
