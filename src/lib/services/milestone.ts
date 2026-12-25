import {
  LedgerAccountType,
  LedgerDirection,
  MilestoneStatus,
  OrderStatus,
  Prisma,
  SlotStatus,
} from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { sendOrderLifecycleEmail } from "@/lib/notifications/email";
import {
  buildEscrowFundingEntries,
  buildMilestoneReleaseEntries,
  classifyLedgerAccount,
  computeMilestoneReleaseSchedule,
  PLATFORM_REVENUE_ACCOUNTS,
} from "@/lib/services/ledger";
import { calculateHybridPricing, LICENSE_META } from "@/lib/services/pricing";
import type { LicenseTier } from "@/lib/validators/order";
import type {
  ReviewMilestoneInput,
  SubmitMilestoneInput,
} from "@/lib/validators/milestone";

export const PROOF_RETENTION_DAYS = 30;
export const REVISION_HISTORY_PREFIX = "[REVISI_MILESTONE]";

export interface WorkspaceMilestoneDTO {
  id: string;
  sequenceOrder: number;
  title: string;
  status: MilestoneStatus;
  releasePercentage: number;
  grossMilestoneShare: number;
  creatorPlatformFee: number;
  creatorNetRelease: number;
  previewWatermarkedUrl: string | null;
  proofOfProcessKey: string | null;
  proofExpiresAt: string | null;
  approvedAt: string | null;
  latestNote: string | null;
}

export interface WorkspaceLedgerRowDTO {
  id: string;
  accountType: LedgerAccountType;
  direction: LedgerDirection;
  amount: number;
  idempotencyKey: string;
  taxCategory: "PASS_THROUGH" | "PLATFORM_REVENUE";
  description: string;
  createdAtLabel: string;
}

export interface WorkspaceMessageDTO {
  id: string;
  senderId: string;
  senderName: string;
  senderRole: "BUYER" | "ARTIST" | "SYSTEM";
  body: string;
  attachmentUrl: string | null;
  createdAtIso: string;
  createdAtLabel: string;
}

export interface WorkspaceHistoryDTO {
  id: string;
  fromStatus: OrderStatus | null;
  toStatus: OrderStatus;
  note: string;
  createdAtLabel: string;
}

export interface OrderWorkspaceDTO {
  orderId: string;
  invoiceNumber: string;
  status: OrderStatus;
  serviceId: string;
  serviceTitle: string;
  projectTitle: string;
  characterSummary: string;
  creatorUserId: string;
  creatorHandle: string;
  creatorName: string;
  creatorEmail: string;
  buyerUserId: string;
  buyerName: string;
  buyerEmail: string;
  licenseType: LicenseTier;
  licenseLabel: string;
  sha256ArtworkHash: string | null;
  basePrice: number;
  licenseFee: number;
  subtotalCommission: number;
  buyerServiceFee: number;
  creatorPlatformFee: number;
  paymentGatewayFee: number;
  maxRevisions: number;
  usedRevisions: number;
  antiGhostingLocked: boolean;
  isLiveDb: boolean;
  isR2Configured: boolean;
  isResendConfigured: boolean;
  isSupabaseRealtimeReady: boolean;
  milestones: WorkspaceMilestoneDTO[];
  ledgerEntries: WorkspaceLedgerRowDTO[];
  messages: WorkspaceMessageDTO[];
  history: WorkspaceHistoryDTO[];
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

export function computeProofExpiryDate(baseDate: Date = new Date()): Date {
  return new Date(
    baseDate.getTime() + PROOF_RETENTION_DAYS * 24 * 60 * 60 * 1000
  );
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

function formatDateTimeId(date: Date): string {
  return date.toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * Mengambil seluruh data workspace order (milestones, append-only ledger,
 * riwayat status, kuota revisi, dan chat). Data simulasi hanya dipakai saat
 * DATABASE_URL kosong; pada DB live, galat diteruskan dan order yang tidak ada = null.
 */
export async function getOrderWorkspace(
  orderIdOrInvoice: string
): Promise<OrderWorkspaceDTO | null> {
  const isR2Ready = Boolean(
    process.env.R2_ACCOUNT_ID &&
      process.env.R2_ACCESS_KEY_ID &&
      process.env.R2_SECRET_ACCESS_KEY
  );
  const isResendReady = Boolean(process.env.RESEND_API_KEY?.trim());
  const isRealtimeReady = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );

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
        milestones: { orderBy: { sequenceOrder: "asc" } },
        ledgerEntries: { orderBy: { createdAt: "asc" } },
        statusHistory: { orderBy: { createdAt: "asc" } },
        messages: {
          orderBy: { createdAt: "asc" },
          include: { sender: true },
        },
      },
    });

    if (order) {
      const brief = (order.structuredBrief as Record<string, unknown> | null) ?? {};
      const licenseType: LicenseTier =
        (order.license?.licenseType as LicenseTier | undefined) ?? "PERSONAL";
      const basePrice = Math.round(Number(order.subtotalAmount));
      const licenseFee = Math.round(Number(order.licenseFeeAmount));
      const subtotalCommission = basePrice + licenseFee;
      const creatorPlatformFee = Math.round(Number(order.creatorPlatformFee));

      const schedule = computeMilestoneReleaseSchedule({
        subtotalCommission,
        totalCreatorPlatformFee: creatorPlatformFee,
        milestones: order.milestones.map((m) => ({
          sequenceOrder: m.sequenceOrder,
          releasePercentage: Number(m.releasePercentage),
        })),
      });

      const usedRevisions = order.statusHistory.filter((h) =>
        (h.note ?? "").startsWith(REVISION_HISTORY_PREFIX)
      ).length;

      const m1 = order.milestones.find((m) => m.sequenceOrder === 1);

      return {
        orderId: order.id,
        invoiceNumber: order.invoiceNumber,
        status: order.status,
        serviceId: order.serviceId,
        serviceTitle: order.service.title,
        projectTitle:
          typeof brief.projectTitle === "string" && brief.projectTitle.trim()
            ? brief.projectTitle
            : order.service.title,
        characterSummary:
          typeof brief.characterSummary === "string" ? brief.characterSummary : "",
        creatorUserId: order.artist.user.id,
        creatorHandle: order.artist.user.username,
        creatorName: order.artist.user.fullName,
        creatorEmail: order.artist.user.email,
        buyerUserId: order.buyer.id,
        buyerName: order.buyer.fullName,
        buyerEmail: order.buyer.email,
        licenseType,
        licenseLabel: LICENSE_META[licenseType].label,
        sha256ArtworkHash: order.license?.sha256ArtworkHash ?? null,
        basePrice,
        licenseFee,
        subtotalCommission,
        buyerServiceFee: Math.round(Number(order.buyerServiceFee)),
        creatorPlatformFee,
        paymentGatewayFee: Math.round(Number(order.paymentGatewayFee)),
        maxRevisions: order.service.maxRevisions,
        usedRevisions,
        antiGhostingLocked: m1?.status === MilestoneStatus.APPROVED,
        isLiveDb: true,
        isR2Configured: isR2Ready,
        isResendConfigured: isResendReady,
        isSupabaseRealtimeReady: isRealtimeReady,
        milestones: order.milestones.map((m) => {
          const split = schedule.find((s) => s.sequenceOrder === m.sequenceOrder);
          return {
            id: m.id,
            sequenceOrder: m.sequenceOrder,
            title: m.title,
            status: m.status,
            releasePercentage: Number(m.releasePercentage),
            grossMilestoneShare: split?.grossMilestoneShare ?? 0,
            creatorPlatformFee: split?.creatorPlatformFee ?? 0,
            creatorNetRelease: split?.creatorNetRelease ?? 0,
            previewWatermarkedUrl: m.previewWatermarkedUrl,
            proofOfProcessKey: m.proofOfProcessKey,
            proofExpiresAt: m.proofExpiresAt ? m.proofExpiresAt.toISOString() : null,
            approvedAt: m.approvedAt ? m.approvedAt.toISOString() : null,
            latestNote: null,
          };
        }),
        ledgerEntries: order.ledgerEntries.map((entry) => ({
          id: entry.id,
          accountType: entry.accountType,
          direction: entry.direction,
          amount: Math.round(Number(entry.amount)),
          idempotencyKey: entry.idempotencyKey,
          taxCategory: classifyLedgerAccount(entry.accountType),
          description: entry.description ?? "",
          createdAtLabel: formatDateTimeId(entry.createdAt),
        })),
        messages: order.messages.map((msg) => ({
          id: msg.id,
          senderId: msg.senderId,
          senderName: msg.sender.fullName,
          senderRole: msg.senderId === order.artist.userId ? "ARTIST" : "BUYER",
          body: msg.body,
          attachmentUrl: msg.attachmentUrl,
          createdAtIso: msg.createdAt.toISOString(),
          createdAtLabel: formatDateTimeId(msg.createdAt),
        })),
        history: order.statusHistory.map((h) => ({
          id: h.id,
          fromStatus: h.fromStatus,
          toStatus: h.toStatus,
          note: h.note ?? "",
          createdAtLabel: formatDateTimeId(h.createdAt),
        })),
      };
    }

    return null;
  }

  return buildLocalDemoWorkspace(orderIdOrInvoice, {
    isR2Configured: isR2Ready,
    isResendConfigured: isResendReady,
    isSupabaseRealtimeReady: isRealtimeReady,
  });
}

/** Workspace contoh untuk mode simulasi tanpa database. */
export function buildLocalDemoWorkspace(
  orderIdOrInvoice: string,
  flags: {
    isR2Configured: boolean;
    isResendConfigured: boolean;
    isSupabaseRealtimeReady: boolean;
  } = {
    isR2Configured: false,
    isResendConfigured: false,
    isSupabaseRealtimeReady: false,
  }
): OrderWorkspaceDTO {
  const normalizedInvoice = orderIdOrInvoice.toUpperCase().startsWith("KRY-")
    ? orderIdOrInvoice.toUpperCase()
    : `KRY-2026-${orderIdOrInvoice.slice(0, 6).toUpperCase() || "001"}`;

  const licenseType: LicenseTier = "COMMERCIAL_STD";
  const pricing = calculateHybridPricing({
    basePrice: 450_000,
    licenseType,
    commercialExtra: 250_000,
    exclusiveExtra: 1_200_000,
    paymentMethod: "QRIS",
  });

  const milestoneSpecs = [
    {
      id: `${normalizedInvoice}-m1`,
      sequenceOrder: 1,
      title: "Milestone 1: Sketsa Kasar (Watermark)",
      releasePercentage: 30,
    },
    {
      id: `${normalizedInvoice}-m2`,
      sequenceOrder: 2,
      title: "Milestone 2: Lineart & Warna Dasar",
      releasePercentage: 30,
    },
    {
      id: `${normalizedInvoice}-m3`,
      sequenceOrder: 3,
      title: "Milestone 3: Final Render + Proof of Process",
      releasePercentage: 40,
    },
  ];

  const schedule = computeMilestoneReleaseSchedule({
    subtotalCommission: pricing.subtotalCommission,
    totalCreatorPlatformFee: pricing.creatorPlatformFee,
    milestones: milestoneSpecs,
  });

  const fundingEntries = buildEscrowFundingEntries({
    invoiceNumber: normalizedInvoice,
    subtotalCommission: pricing.subtotalCommission,
    buyerServiceFee: pricing.buyerServiceFee,
    pgMdrFee: pricing.estimatedMdrFee,
    paymentType: "qris",
  });

  const nowIso = new Date().toISOString();

  return {
    orderId: orderIdOrInvoice,
    invoiceNumber: normalizedInvoice,
    status: OrderStatus.FUNDED,
    serviceId: "k-01",
    serviceTitle: "Ilustrasi Karakter Render Penuh & Pencahayaan Hangat",
    projectTitle: "Potret Karakter OC Kebaya Modern Senja",
    characterSummary:
      "Karakter perempuan mengenakan kebaya kutubaru modern warna krem hangat dan selendang motif parang lembut dengan pencahayaan sore.",
    creatorUserId: "demo-artist-arasati",
    creatorHandle: "arasati",
    creatorName: "Arasati (Contoh Kreator)",
    creatorEmail: "kreator.contoh@kreiya.local",
    buyerUserId: "demo-buyer-nadia",
    buyerName: "Nadia Pratama (Contoh Pembeli)",
    buyerEmail: "pembeli.contoh@kreiya.local",
    licenseType,
    licenseLabel: LICENSE_META[licenseType].label,
    sha256ArtworkHash: null,
    basePrice: pricing.basePrice,
    licenseFee: pricing.licenseFee,
    subtotalCommission: pricing.subtotalCommission,
    buyerServiceFee: pricing.buyerServiceFee,
    creatorPlatformFee: pricing.creatorPlatformFee,
    paymentGatewayFee: pricing.estimatedMdrFee,
    maxRevisions: 2,
    usedRevisions: 0,
    antiGhostingLocked: false,
    isLiveDb: false,
    isR2Configured: flags.isR2Configured,
    isResendConfigured: flags.isResendConfigured,
    isSupabaseRealtimeReady: flags.isSupabaseRealtimeReady,
    milestones: milestoneSpecs.map((spec) => {
      const split = schedule.find((s) => s.sequenceOrder === spec.sequenceOrder)!;
      return {
        id: spec.id,
        sequenceOrder: spec.sequenceOrder,
        title: spec.title,
        status: MilestoneStatus.PENDING,
        releasePercentage: spec.releasePercentage,
        grossMilestoneShare: split.grossMilestoneShare,
        creatorPlatformFee: split.creatorPlatformFee,
        creatorNetRelease: split.creatorNetRelease,
        previewWatermarkedUrl: null,
        proofOfProcessKey: null,
        proofExpiresAt: null,
        approvedAt: null,
        latestNote: null,
      };
    }),
    ledgerEntries: fundingEntries.map((entry, index) => ({
      id: `sim-fund-${index}`,
      accountType: entry.accountType,
      direction: entry.direction,
      amount: entry.amount,
      idempotencyKey: entry.idempotencyKey,
      taxCategory: entry.taxCategory,
      description: entry.description,
      createdAtLabel: "Dana Midtrans Terverifikasi (Simulasi)",
    })),
    messages: [
      {
        id: "sim-msg-1",
        senderId: "demo-buyer-nadia",
        senderName: "Nadia Pratama (Contoh Pembeli)",
        senderRole: "BUYER",
        body: "Halo Kak Arasati, dana escrow sudah masuk. Untuk pose kebayanya boleh dibuat agak santai menghadap tiga perempat kanan ya.",
        attachmentUrl: null,
        createdAtIso: nowIso,
        createdAtLabel: "Baru saja",
      },
      {
        id: "sim-msg-2",
        senderId: "demo-artist-arasati",
        senderName: "Arasati (Contoh Kreator)",
        senderRole: "ARTIST",
        body: "Siap Kak Nadia! Sketsa kasar Milestone 1 sedang aku rapikan, sebentar lagi aku unggah versi ber-watermark untuk ditinjau.",
        attachmentUrl: null,
        createdAtIso: nowIso,
        createdAtLabel: "Baru saja",
      },
    ],
    history: [
      {
        id: "sim-hist-1",
        fromStatus: null,
        toStatus: OrderStatus.BRIEF_SUBMITTED,
        note: "Brief komisi diajukan oleh pembeli.",
        createdAtLabel: "Tahap 1",
      },
      {
        id: "sim-hist-2",
        fromStatus: OrderStatus.BRIEF_SUBMITTED,
        toStatus: OrderStatus.ACCEPTED,
        note: "Brief diterima kreator dan 1 slot komisi dikunci atomik.",
        createdAtLabel: "Tahap 2",
      },
      {
        id: "sim-hist-3",
        fromStatus: OrderStatus.ACCEPTED,
        toStatus: OrderStatus.FUNDED,
        note: "Pembayaran Midtrans terverifikasi. Dana komisi + lisensi tercatat di ESCROW_HOLD.",
        createdAtLabel: "Tahap 3",
      },
    ],
  };
}

export type MilestoneActionResult =
  | {
      ok: true;
      idempotent: boolean;
      orderStatus: OrderStatus;
      milestoneStatus: MilestoneStatus;
      usedRevisions: number;
      antiGhostingLocked: boolean;
      proofExpiresAt: string | null;
      recordedEntries: WorkspaceLedgerRowDTO[];
      emailNotification: {
        mode: "resend_live" | "local_log";
        subject: string;
      };
      message: string;
    }
  | {
      ok: false;
      httpStatus: 400 | 403 | 404 | 409;
      error: string;
    };

/**
 * Kreator mengirim hasil milestone (pratinjau ber-watermark + bukti proses privat untuk M3).
 * Mengunci baris `orders` dengan `SELECT ... FOR UPDATE`, memverifikasi urutan milestone,
 * dan otomatis memindahkan order `FUNDED -> IN_PROGRESS`.
 */
export async function submitMilestoneDeliverable(params: {
  actorUserId: string;
  input: SubmitMilestoneInput;
}): Promise<MilestoneActionResult> {
  const result = await prisma.$transaction(async (tx) => {
    const lockedOrders = await tx.$queryRaw<
      Array<{
        id: string;
        invoice_number: string;
        status: OrderStatus;
        artist_id: string;
        buyer_id: string;
      }>
    >(
      Prisma.sql`SELECT id, invoice_number, status, artist_id, buyer_id FROM orders WHERE id = ${params.input.orderId} OR invoice_number = ${params.input.orderId} FOR UPDATE`
    );

    const lockedOrder = lockedOrders[0];
    if (!lockedOrder) {
      return {
        ok: false as const,
        httpStatus: 404 as const,
        error: "Order tidak ditemukan.",
      };
    }

    const orderMeta = await tx.order.findUnique({
      where: { id: lockedOrder.id },
      include: {
        buyer: true,
        artist: { include: { user: true } },
        service: true,
        milestones: { orderBy: { sequenceOrder: "asc" } },
        statusHistory: { select: { note: true } },
      },
    });

    if (!orderMeta) {
      return {
        ok: false as const,
        httpStatus: 404 as const,
        error: "Detail order tidak ditemukan.",
      };
    }

    if (orderMeta.artist.userId !== params.actorUserId) {
      return {
        ok: false as const,
        httpStatus: 403 as const,
        error: "Hanya kreator pemilik order yang dapat mengirim hasil milestone.",
      };
    }

    if (
      lockedOrder.status !== OrderStatus.FUNDED &&
      lockedOrder.status !== OrderStatus.IN_PROGRESS
    ) {
      return {
        ok: false as const,
        httpStatus: 409 as const,
        error: `Milestone hanya dapat dikirim saat order berstatus FUNDED atau IN_PROGRESS (status saat ini: ${lockedOrder.status}).`,
      };
    }

    const target = orderMeta.milestones.find(
      (m) =>
        m.id === params.input.milestoneId ||
        m.sequenceOrder === params.input.sequenceOrder
    );

    if (!target) {
      return {
        ok: false as const,
        httpStatus: 404 as const,
        error: "Milestone tidak ditemukan pada order ini.",
      };
    }

    if (target.status === MilestoneStatus.APPROVED) {
      return {
        ok: false as const,
        httpStatus: 409 as const,
        error: "Milestone ini sudah disetujui dan tidak dapat dikirim ulang.",
      };
    }

    if (target.sequenceOrder > 1) {
      const prev = orderMeta.milestones.find(
        (m) => m.sequenceOrder === target.sequenceOrder - 1
      );
      if (!prev || prev.status !== MilestoneStatus.APPROVED) {
        return {
          ok: false as const,
          httpStatus: 409 as const,
          error: `Milestone ${target.sequenceOrder - 1} harus disetujui pembeli terlebih dahulu sebelum mengirim Milestone ${target.sequenceOrder}.`,
        };
      }
    }

    if (target.sequenceOrder === 3 && !params.input.proofOfProcessKey) {
      return {
        ok: false as const,
        httpStatus: 400 as const,
        error:
          "Milestone 3 (Final) wajib melampirkan bukti proses (Proof of Process) ke bucket privat R2 sebelum dikirim.",
      };
    }

    const proofExpiresAt = params.input.proofOfProcessKey
      ? computeProofExpiryDate()
      : target.proofExpiresAt;

    await tx.milestone.update({
      where: { id: target.id },
      data: {
        status: MilestoneStatus.SUBMITTED,
        previewWatermarkedUrl:
          params.input.previewWatermarkedUrl || target.previewWatermarkedUrl,
        proofOfProcessKey:
          params.input.proofOfProcessKey || target.proofOfProcessKey,
        proofExpiresAt,
      },
    });

    let nextOrderStatus: OrderStatus = lockedOrder.status;
    if (lockedOrder.status === OrderStatus.FUNDED) {
      nextOrderStatus = OrderStatus.IN_PROGRESS;
      await tx.order.update({
        where: { id: lockedOrder.id },
        data: { status: OrderStatus.IN_PROGRESS },
      });
    }

    await tx.orderStatusHistory.create({
      data: {
        orderId: lockedOrder.id,
        fromStatus: lockedOrder.status,
        toStatus: nextOrderStatus,
        changedById: params.actorUserId,
        note: `Kreator mengirim ${target.title}. Catatan: ${params.input.note}`,
      },
    });

    const usedRevisions = orderMeta.statusHistory.filter((h) =>
      (h.note ?? "").startsWith(REVISION_HISTORY_PREFIX)
    ).length;

    const m1 = orderMeta.milestones.find((m) => m.sequenceOrder === 1);

    return {
      ok: true as const,
      orderStatus: nextOrderStatus,
      milestoneTitle: target.title,
      invoiceNumber: orderMeta.invoiceNumber,
      buyerEmail: orderMeta.buyer.email,
      buyerName: orderMeta.buyer.fullName,
      usedRevisions,
      antiGhostingLocked: m1?.status === MilestoneStatus.APPROVED,
      proofExpiresAt: proofExpiresAt ? proofExpiresAt.toISOString() : null,
    };
  });

  if (!result.ok) {
    return result;
  }

  const emailRes = await sendOrderLifecycleEmail({
    to: result.buyerEmail,
    recipientName: result.buyerName,
    invoiceNumber: result.invoiceNumber,
    event: "MILESTONE_SUBMITTED",
    summary: `Kreator telah mengunggah ${result.milestoneTitle}. Silakan tinjau pratinjau ber-watermark di workspace order.`,
  });

  return {
    ok: true,
    idempotent: false,
    orderStatus: result.orderStatus,
    milestoneStatus: MilestoneStatus.SUBMITTED,
    usedRevisions: result.usedRevisions,
    antiGhostingLocked: result.antiGhostingLocked,
    proofExpiresAt: result.proofExpiresAt,
    recordedEntries: [],
    emailNotification: {
      mode: emailRes.mode,
      subject: emailRes.subject,
    },
    message: `${result.milestoneTitle} berhasil dikirim untuk ditinjau pembeli.`,
  };
}

/**
 * Pembeli meninjau milestone (`APPROVE` atau `REQUEST_REVISION`).
 * Pada `APPROVE`:
 * - Mencatat `CREATOR_RELEASE` (hak bersih kreator) dan `CREATOR_PLATFORM_FEE` (5% omzet platform)
 *   secara atomik & idempoten di `ledger_entries`.
 * - Milestone 1 mengunci pembatalan sepihak (*anti-ghosting*).
 * - Milestone 3 memindahkan order ke `COMPLETED` dan melepas 1 slot layanan secara atomik (`FOR UPDATE`).
 */
export async function reviewMilestoneDeliverable(params: {
  actorUserId: string;
  input: ReviewMilestoneInput;
}): Promise<MilestoneActionResult> {
  const result = await prisma.$transaction(async (tx) => {
    const lockedOrders = await tx.$queryRaw<
      Array<{
        id: string;
        invoice_number: string;
        status: OrderStatus;
        service_id: string;
        subtotal_amount: string;
        license_fee_amount: string;
        creator_platform_fee: string;
      }>
    >(
      Prisma.sql`SELECT id, invoice_number, status, service_id, subtotal_amount, license_fee_amount, creator_platform_fee FROM orders WHERE id = ${params.input.orderId} OR invoice_number = ${params.input.orderId} FOR UPDATE`
    );

    const lockedOrder = lockedOrders[0];
    if (!lockedOrder) {
      return {
        ok: false as const,
        httpStatus: 404 as const,
        error: "Order tidak ditemukan.",
      };
    }

    const orderMeta = await tx.order.findUnique({
      where: { id: lockedOrder.id },
      include: {
        buyer: true,
        artist: { include: { user: true } },
        service: true,
        milestones: { orderBy: { sequenceOrder: "asc" } },
        statusHistory: { select: { note: true } },
      },
    });

    if (!orderMeta) {
      return {
        ok: false as const,
        httpStatus: 404 as const,
        error: "Detail order tidak ditemukan.",
      };
    }

    if (orderMeta.buyerId !== params.actorUserId) {
      return {
        ok: false as const,
        httpStatus: 403 as const,
        error: "Hanya pembeli pemilik order yang dapat menyetujui atau meminta revisi.",
      };
    }

    const target = orderMeta.milestones.find(
      (m) =>
        m.id === params.input.milestoneId ||
        m.sequenceOrder === params.input.sequenceOrder
    );

    if (!target) {
      return {
        ok: false as const,
        httpStatus: 404 as const,
        error: "Milestone tidak ditemukan.",
      };
    }

    const usedRevisions = orderMeta.statusHistory.filter((h) =>
      (h.note ?? "").startsWith(REVISION_HISTORY_PREFIX)
    ).length;

    const m1 = orderMeta.milestones.find((m) => m.sequenceOrder === 1);

    // Order DISPUTED/CANCELLED/COMPLETED tidak boleh lagi mencairkan dana atau meminta revisi
    const isOrderActive =
      lockedOrder.status === OrderStatus.FUNDED ||
      lockedOrder.status === OrderStatus.IN_PROGRESS;
    const inactiveOrderResult = {
      ok: false as const,
      httpStatus: 409 as const,
      error: `Milestone hanya dapat ditinjau saat order berstatus FUNDED atau IN_PROGRESS (status saat ini: ${lockedOrder.status}).`,
    };

    if (params.input.decision === "REQUEST_REVISION") {
      if (!isOrderActive) {
        return inactiveOrderResult;
      }

      if (target.status !== MilestoneStatus.SUBMITTED) {
        return {
          ok: false as const,
          httpStatus: 409 as const,
          error: "Revisi hanya dapat diminta pada milestone yang sedang berstatus SUBMITTED.",
        };
      }

      if (usedRevisions >= orderMeta.service.maxRevisions) {
        return {
          ok: false as const,
          httpStatus: 409 as const,
          error: `Kuota revisi (maksimal ${orderMeta.service.maxRevisions} kali) sudah habis terpakai.`,
        };
      }

      await tx.milestone.update({
        where: { id: target.id },
        data: { status: MilestoneStatus.REVISION_REQUESTED },
      });

      await tx.orderStatusHistory.create({
        data: {
          orderId: lockedOrder.id,
          fromStatus: lockedOrder.status,
          toStatus: lockedOrder.status,
          changedById: params.actorUserId,
          note: `${REVISION_HISTORY_PREFIX} M${target.sequenceOrder}: ${params.input.revisionNote}`,
        },
      });

      await tx.message.create({
        data: {
          orderId: lockedOrder.id,
          senderId: params.actorUserId,
          body: `[Permintaan Revisi M${target.sequenceOrder}] ${params.input.revisionNote}`,
        },
      });

      return {
        ok: true as const,
        idempotent: false,
        decision: "REQUEST_REVISION" as const,
        orderStatus: lockedOrder.status,
        milestoneStatus: MilestoneStatus.REVISION_REQUESTED,
        milestoneTitle: target.title,
        invoiceNumber: orderMeta.invoiceNumber,
        creatorEmail: orderMeta.artist.user.email,
        creatorName: orderMeta.artist.user.fullName,
        usedRevisions: usedRevisions + 1,
        antiGhostingLocked: m1?.status === MilestoneStatus.APPROVED,
        proofExpiresAt: target.proofExpiresAt
          ? target.proofExpiresAt.toISOString()
          : null,
        recordedEntries: [] as WorkspaceLedgerRowDTO[],
      };
    }

    // Decision === APPROVE
    const releaseKey = `milestone:release:${orderMeta.invoiceNumber}:m${target.sequenceOrder}:CREATOR_RELEASE`;
    const existingRelease = await tx.ledgerEntry.findUnique({
      where: { idempotencyKey: releaseKey },
      select: { id: true },
    });

    if (target.status === MilestoneStatus.APPROVED || existingRelease) {
      return {
        ok: true as const,
        idempotent: true,
        decision: "APPROVE" as const,
        orderStatus: lockedOrder.status,
        milestoneStatus: MilestoneStatus.APPROVED,
        milestoneTitle: target.title,
        invoiceNumber: orderMeta.invoiceNumber,
        creatorEmail: orderMeta.artist.user.email,
        creatorName: orderMeta.artist.user.fullName,
        usedRevisions,
        antiGhostingLocked:
          target.sequenceOrder === 1 || m1?.status === MilestoneStatus.APPROVED,
        proofExpiresAt: target.proofExpiresAt
          ? target.proofExpiresAt.toISOString()
          : null,
        recordedEntries: [] as WorkspaceLedgerRowDTO[],
      };
    }

    if (!isOrderActive) {
      return inactiveOrderResult;
    }

    if (target.status !== MilestoneStatus.SUBMITTED) {
      return {
        ok: false as const,
        httpStatus: 409 as const,
        error: "Hanya milestone berstatus SUBMITTED yang dapat disetujui.",
      };
    }

    if (target.sequenceOrder === 3 && !target.proofOfProcessKey) {
      return {
        ok: false as const,
        httpStatus: 409 as const,
        error:
          "Milestone 3 belum memiliki bukti proses (Proof of Process) yang valid sehingga belum bisa diselesaikan.",
      };
    }

    const subtotalCommission = Math.round(
      Number(lockedOrder.subtotal_amount) + Number(lockedOrder.license_fee_amount)
    );
    const totalCreatorPlatformFee = Math.round(
      Number(lockedOrder.creator_platform_fee)
    );

    const { entries } = buildMilestoneReleaseEntries({
      invoiceNumber: orderMeta.invoiceNumber,
      sequenceOrder: target.sequenceOrder,
      milestoneTitle: target.title,
      subtotalCommission,
      totalCreatorPlatformFee,
      milestones: orderMeta.milestones.map((m) => ({
        sequenceOrder: m.sequenceOrder,
        releasePercentage: Number(m.releasePercentage),
      })),
    });

    const now = new Date();

    await tx.milestone.update({
      where: { id: target.id },
      data: {
        status: MilestoneStatus.APPROVED,
        approvedAt: now,
      },
    });

    await tx.ledgerEntry.createMany({
      data: entries.map((entry) => ({
        orderId: lockedOrder.id,
        userId:
          entry.accountType === LedgerAccountType.CREATOR_RELEASE
            ? orderMeta.artist.userId
            : null,
        accountType: entry.accountType,
        direction: entry.direction,
        amount: entry.amount,
        currency: "IDR",
        idempotencyKey: entry.idempotencyKey,
        description: entry.description,
        metadata: {
          milestoneId: target.id,
          sequenceOrder: target.sequenceOrder,
          taxCategory: entry.taxCategory,
        },
      })),
      skipDuplicates: true,
    });

    const isFinalMilestone =
      target.sequenceOrder ===
      Math.max(...orderMeta.milestones.map((m) => m.sequenceOrder));

    let nextOrderStatus: OrderStatus = lockedOrder.status;

    if (isFinalMilestone) {
      nextOrderStatus = OrderStatus.COMPLETED;
      await tx.order.update({
        where: { id: lockedOrder.id },
        data: { status: OrderStatus.COMPLETED },
      });

      const lockedSvc = await tx.$queryRaw<
        Array<{ id: string; max_slots: number; active_slots: number }>
      >(
        Prisma.sql`SELECT id, max_slots, active_slots FROM services WHERE id = ${lockedOrder.service_id} FOR UPDATE`
      );
      const svc = lockedSvc[0];
      if (svc && svc.active_slots > 0) {
        const nextActive = svc.active_slots - 1;
        await tx.service.update({
          where: { id: svc.id },
          data: {
            activeSlots: nextActive,
            slotStatus:
              nextActive < svc.max_slots ? SlotStatus.OPEN : SlotStatus.FULL,
          },
        });
      }
    }

    const historyNote =
      target.sequenceOrder === 1
        ? "Milestone 1 disetujui. Pembatalan sepihak terkunci (anti-ghosting) dan pencairan tahap 1 dicatat di ledger."
        : isFinalMilestone
          ? "Milestone 3 & bukti proses disetujui. Order berstatus COMPLETED, seluruh sisa hak kreator cair, dan slot layanan dilepas."
          : `Milestone ${target.sequenceOrder} disetujui dan pencairan tahap ${target.sequenceOrder} dicatat di ledger.`;

    await tx.orderStatusHistory.create({
      data: {
        orderId: lockedOrder.id,
        fromStatus: lockedOrder.status,
        toStatus: nextOrderStatus,
        changedById: params.actorUserId,
        note: historyNote,
      },
    });

    const recordedEntries: WorkspaceLedgerRowDTO[] = entries.map((e, idx) => ({
      id: `live-m${target.sequenceOrder}-${idx}-${now.getTime()}`,
      accountType: e.accountType,
      direction: e.direction,
      amount: e.amount,
      idempotencyKey: e.idempotencyKey,
      taxCategory: e.taxCategory,
      description: e.description,
      createdAtLabel: formatDateTimeId(now),
    }));

    return {
      ok: true as const,
      idempotent: false,
      decision: "APPROVE" as const,
      orderStatus: nextOrderStatus,
      milestoneStatus: MilestoneStatus.APPROVED,
      milestoneTitle: target.title,
      invoiceNumber: orderMeta.invoiceNumber,
      creatorEmail: orderMeta.artist.user.email,
      creatorName: orderMeta.artist.user.fullName,
      usedRevisions,
      antiGhostingLocked:
        target.sequenceOrder === 1 || m1?.status === MilestoneStatus.APPROVED,
      proofExpiresAt: target.proofExpiresAt
        ? target.proofExpiresAt.toISOString()
        : null,
      recordedEntries,
    };
  });

  if (!result.ok) {
    return result;
  }

  const emailEvent =
    result.decision === "REQUEST_REVISION"
      ? "MILESTONE_REVISION_REQUESTED"
      : result.orderStatus === OrderStatus.COMPLETED
        ? "ORDER_COMPLETED"
        : "MILESTONE_APPROVED";

  const emailRes = await sendOrderLifecycleEmail({
    to: result.creatorEmail,
    recipientName: result.creatorName,
    invoiceNumber: result.invoiceNumber,
    event: emailEvent,
    summary:
      result.decision === "REQUEST_REVISION"
        ? `Pembeli meminta revisi pada ${result.milestoneTitle}: "${params.input.revisionNote}".`
        : result.orderStatus === OrderStatus.COMPLETED
          ? `${result.milestoneTitle} disetujui! Order selesai (COMPLETED) dan seluruh pencairan kreator sudah tercatat di ledger.`
          : `${result.milestoneTitle} disetujui pembeli. Dana porsi milestone sudah dicatat di ledger.`,
  });

  return {
    ok: true,
    idempotent: result.idempotent,
    orderStatus: result.orderStatus,
    milestoneStatus: result.milestoneStatus,
    usedRevisions: result.usedRevisions,
    antiGhostingLocked: result.antiGhostingLocked,
    proofExpiresAt: result.proofExpiresAt,
    recordedEntries: result.recordedEntries,
    emailNotification: {
      mode: emailRes.mode,
      subject: emailRes.subject,
    },
    message: result.idempotent
      ? "Persetujuan duplikat diabaikan secara idempoten (ledger milestone sudah tercatat)."
      : result.decision === "REQUEST_REVISION"
        ? `Permintaan revisi terkirim (kuota terpakai ${result.usedRevisions}).`
        : result.orderStatus === OrderStatus.COMPLETED
          ? "Milestone 3 disetujui! Order kini COMPLETED dan hak bersih kreator telah cair ke ledger."
          : `${result.milestoneTitle} disetujui dan porsi dana telah cair ke ledger.`,
  };
}
