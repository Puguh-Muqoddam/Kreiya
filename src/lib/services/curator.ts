import crypto from "node:crypto";
import {
  LedgerAccountType,
  LedgerDirection,
  MilestoneStatus,
  OrderStatus,
  Prisma,
  ReportReason,
  ReportStatus,
  SlotStatus,
  VerificationStatus,
} from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { sendOrderLifecycleEmail } from "@/lib/notifications/email";
import {
  createMidtransIrisPayout,
  isMidtransIrisConfigured,
} from "@/lib/payment/iris";
import {
  listB2BInquiries,
  listB2BInquiriesLive,
  triageB2BInquiryLive,
  type B2BInquiryDTO,
} from "@/lib/services/b2b";
import {
  buildMilestoneReleaseEntries,
  computeMilestoneReleaseSchedule,
  getPlatformTaxableRevenueSummary,
} from "@/lib/services/ledger";
import type { CuratorActionInput } from "@/lib/validators/curator";

export interface VerificationQueueItem {
  artistProfileId: string;
  userId: string;
  fullName: string;
  handle: string;
  culturalSpecialty: string;
  bio: string;
  verificationStatus: VerificationStatus;
  badgeSerialNumber: string | null;
  sampleProofKey: string;
  submittedAtLabel: string;
}

export interface ReportQueueItem {
  id: string;
  orderId: string | null;
  invoiceNumber: string | null;
  reporterName: string;
  reason: ReportReason;
  details: string;
  evidenceUrl: string | null;
  status: ReportStatus;
  resolutionNote: string | null;
  createdAtLabel: string;
}

export interface DisputeQueueItem {
  orderId: string;
  invoiceNumber: string;
  serviceTitle: string;
  creatorHandle: string;
  buyerName: string;
  subtotalCommission: number;
  creatorPlatformFee: number;
  approvedMilestonesCount: number;
  antiGhostingLocked: boolean;
  refundableUnapprovedAmount: number;
  remainingCreatorNetAmount: number;
  status: OrderStatus;
  disputeSummary: string;
}

export interface CreatorPayoutQueueItem {
  creatorUserId: string;
  creatorName: string;
  creatorHandle: string;
  totalReleased: number;
  totalPaidOut: number;
  availableBalance: number;
}

export interface CuratorWorkbenchDTO {
  isLiveDb: boolean;
  isIrisConfigured: boolean;
  verificationQueue: VerificationQueueItem[];
  reportQueue: ReportQueueItem[];
  disputeQueue: DisputeQueueItem[];
  payoutQueue: CreatorPayoutQueueItem[];
  b2bQueue: B2BInquiryDTO[];
  taxSummary: {
    escrowHoldTotal: number;
    creatorReleaseTotal: number;
    refundTotal: number;
    pgMdrPassThroughTotal: number;
    activeEscrowLiability: number;
    platformTaxableRevenue: number;
  };
}

/**
 * Menghitung porsi refund yang sah saat sengketa diselesaikan dengan pembatalan (`RESOLVE_CANCEL`):
 * hanya mengembalikan porsi milestone yang BELUM disetujui (menghormati kunci anti-ghosting M1).
 */
export function computeUnapprovedRefundAmount(params: {
  subtotalCommission: number;
  totalCreatorPlatformFee?: number;
  milestones: Array<{
    sequenceOrder: number;
    releasePercentage: number;
    status: MilestoneStatus;
  }>;
}): number {
  const schedule = computeMilestoneReleaseSchedule({
    subtotalCommission: params.subtotalCommission,
    totalCreatorPlatformFee: params.totalCreatorPlatformFee,
    milestones: params.milestones.map((m) => ({
      sequenceOrder: m.sequenceOrder,
      releasePercentage: m.releasePercentage,
    })),
  });

  let refundTotal = 0;
  for (const m of params.milestones) {
    if (m.status !== MilestoneStatus.APPROVED) {
      const split = schedule.find((s) => s.sequenceOrder === m.sequenceOrder);
      refundTotal += split?.grossMilestoneShare ?? 0;
    }
  }
  return Math.max(0, refundTotal);
}

export function generateBadgeSerialNumber(year: number = new Date().getFullYear()): string {
  const token = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `KRY-VER-${year}-${token}`;
}

export async function getCuratorWorkbenchData(): Promise<CuratorWorkbenchDTO> {
  if (process.env.DATABASE_URL?.trim()) {
    try {
      const [artists, reports, disputedOrders, artistUsers, taxSummaryRaw] =
        await Promise.all([
          prisma.artistProfile.findMany({
            where: {
              verificationStatus: {
                in: [VerificationStatus.PENDING, VerificationStatus.UNVERIFIED],
              },
            },
            include: { user: true },
            orderBy: { createdAt: "asc" },
            take: 25,
          }),
          prisma.report.findMany({
            include: {
              reporter: { select: { fullName: true } },
              order: { select: { invoiceNumber: true } },
            },
            orderBy: { createdAt: "desc" },
            take: 25,
          }),
          prisma.order.findMany({
            where: { status: OrderStatus.DISPUTED },
            include: {
              buyer: { select: { fullName: true } },
              artist: { include: { user: { select: { username: true } } } },
              service: { select: { title: true } },
              milestones: { orderBy: { sequenceOrder: "asc" } },
              statusHistory: { orderBy: { createdAt: "desc" }, take: 1 },
            },
            orderBy: { updatedAt: "desc" },
            take: 25,
          }),
          prisma.artistProfile.findMany({
            include: { user: { select: { id: true, fullName: true, username: true } } },
            take: 30,
          }),
          getPlatformTaxableRevenueSummary(),
        ]);

      const ledgerGrouped = await prisma.ledgerEntry.groupBy({
        by: ["userId", "accountType", "direction"],
        where: {
          userId: { in: artistUsers.map((a) => a.userId) },
          accountType: {
            in: [LedgerAccountType.CREATOR_RELEASE, LedgerAccountType.PAYOUT],
          },
        },
        _sum: { amount: true },
      });

      const balanceMap = new Map<
        string,
        { released: number; paidOut: number }
      >();
      for (const row of ledgerGrouped) {
        if (!row.userId) continue;
        const curr = balanceMap.get(row.userId) ?? { released: 0, paidOut: 0 };
        const amt = Math.round(Number(row._sum.amount ?? 0));
        if (
          row.accountType === LedgerAccountType.CREATOR_RELEASE &&
          row.direction === LedgerDirection.CREDIT
        ) {
          curr.released += amt;
        } else if (
          row.accountType === LedgerAccountType.PAYOUT &&
          row.direction === LedgerDirection.DEBIT
        ) {
          curr.paidOut += amt;
        }
        balanceMap.set(row.userId, curr);
      }

      return {
        isLiveDb: true,
        isIrisConfigured: isMidtransIrisConfigured(),
        verificationQueue: artists.map((a) => ({
          artistProfileId: a.id,
          userId: a.userId,
          fullName: a.user.fullName,
          handle: a.user.username,
          culturalSpecialty: a.culturalSpecialty ?? "Ilustrasi Kontemporer",
          bio: a.bio ?? "Menunggu pemeriksaan portofolio dan bukti proses.",
          verificationStatus: a.verificationStatus,
          badgeSerialNumber: a.badgeSerialNumber,
          sampleProofKey: `proof-of-process/onboarding/${a.user.username}/lapisan-kerja.psd`,
          submittedAtLabel: a.createdAt.toLocaleDateString("id-ID", {
            day: "numeric",
            month: "short",
            year: "numeric",
          }),
        })),
        reportQueue: reports.map((r) => ({
          id: r.id,
          orderId: r.orderId,
          invoiceNumber: r.order?.invoiceNumber ?? null,
          reporterName: r.reporter.fullName,
          reason: r.reason,
          details: r.details,
          evidenceUrl: r.evidenceUrl,
          status: r.status,
          resolutionNote: r.resolutionNote,
          createdAtLabel: r.createdAt.toLocaleDateString("id-ID", {
            day: "numeric",
            month: "short",
            year: "numeric",
          }),
        })),
        disputeQueue: disputedOrders.map((o) => {
          const subtotal = Math.round(
            Number(o.subtotalAmount) + Number(o.licenseFeeAmount)
          );
          const fee = Math.round(Number(o.creatorPlatformFee));
          const ms = o.milestones.map((m) => ({
            sequenceOrder: m.sequenceOrder,
            releasePercentage: Number(m.releasePercentage),
            status: m.status,
          }));
          const refundable = computeUnapprovedRefundAmount({
            subtotalCommission: subtotal,
            totalCreatorPlatformFee: fee,
            milestones: ms,
          });
          const schedule = computeMilestoneReleaseSchedule({
            subtotalCommission: subtotal,
            totalCreatorPlatformFee: fee,
            milestones: ms,
          });
          const remainingNet = ms
            .filter((m) => m.status !== MilestoneStatus.APPROVED)
            .reduce(
              (sum, m) =>
                sum +
                (schedule.find((s) => s.sequenceOrder === m.sequenceOrder)
                  ?.creatorNetRelease ?? 0),
              0
            );
          const approvedCount = ms.filter(
            (m) => m.status === MilestoneStatus.APPROVED
          ).length;

          return {
            orderId: o.id,
            invoiceNumber: o.invoiceNumber,
            serviceTitle: o.service.title,
            creatorHandle: o.artist.user.username,
            buyerName: o.buyer.fullName,
            subtotalCommission: subtotal,
            creatorPlatformFee: fee,
            approvedMilestonesCount: approvedCount,
            antiGhostingLocked: ms.some(
              (m) =>
                m.sequenceOrder === 1 && m.status === MilestoneStatus.APPROVED
            ),
            refundableUnapprovedAmount: refundable,
            remainingCreatorNetAmount: remainingNet,
            status: o.status,
            disputeSummary:
              o.statusHistory[0]?.note ?? "Sengketa dibuka untuk mediasi kurator.",
          };
        }),
        payoutQueue: artistUsers.map((a) => {
          const bal = balanceMap.get(a.userId) ?? { released: 0, paidOut: 0 };
          return {
            creatorUserId: a.userId,
            creatorName: a.user.fullName,
            creatorHandle: a.user.username,
            totalReleased: bal.released,
            totalPaidOut: bal.paidOut,
            availableBalance: Math.max(0, bal.released - bal.paidOut),
          };
        }),
        b2bQueue: await listB2BInquiriesLive(),
        taxSummary: {
          escrowHoldTotal: taxSummaryRaw.passThrough.escrowHoldTotal,
          creatorReleaseTotal: taxSummaryRaw.passThrough.creatorReleaseTotal,
          refundTotal: taxSummaryRaw.passThrough.refundTotal,
          pgMdrPassThroughTotal: taxSummaryRaw.passThrough.pgMdrPassThroughTotal,
          activeEscrowLiability: taxSummaryRaw.passThrough.activeEscrowLiability,
          platformTaxableRevenue: taxSummaryRaw.platformTaxableRevenue,
        },
      };
    } catch {
      // Fallback ke data simulasi lokal bila DB belum dimigrasi
    }
  }

  return buildDemoCuratorWorkbench();
}

function buildDemoCuratorWorkbench(): CuratorWorkbenchDTO {
  return {
    isLiveDb: false,
    isIrisConfigured: isMidtransIrisConfigured(),
    verificationQueue: [
      {
        artistProfileId: "demo-artist-prof-1",
        userId: "demo-user-kirana",
        fullName: "Kirana Wulandari (Contoh Pengaju)",
        handle: "kirana_wayang",
        culturalSpecialty: "Ilustrasi Wayang Kontemporer & Motif Batik",
        bio: "Ilustrator karakter berbasis Yogyakarta dengan pengalaman 6 tahun di komik indie dan sampul buku.",
        verificationStatus: VerificationStatus.PENDING,
        badgeSerialNumber: null,
        sampleProofKey:
          "proof-of-process/onboarding/kirana_wayang/timelapse-sketsa-lapisan.clip",
        submittedAtLabel: "Hari ini · Menunggu kurator",
      },
      {
        artistProfileId: "demo-artist-prof-2",
        userId: "demo-user-damar",
        fullName: "Damar Pradipta (Contoh Pengaju)",
        handle: "damar_ink",
        culturalSpecialty: "Model 2D VTuber & Cel Shading",
        bio: "Fokus rig-ready Live2D dengan arsip file kerja terstruktur per lapisan.",
        verificationStatus: VerificationStatus.PENDING,
        badgeSerialNumber: null,
        sampleProofKey:
          "proof-of-process/onboarding/damar_ink/live2d-layer-tree.psd",
        submittedAtLabel: "Kemarin · Menunggu kurator",
      },
    ],
    reportQueue: [
      {
        id: "demo-report-01",
        orderId: "demo-order-009",
        invoiceNumber: "KRY-2026-009",
        reporterName: "Raka Wijaya (Contoh Pelapor)",
        reason: ReportReason.SUSPECTED_AI_GENERATION,
        details:
          "Pelapor meminta kurator memeriksa struktur lapisan bukti proses pada karya sampel karena detail jari tampak tidak konsisten dengan sketsa awal.",
        evidenceUrl: "/orders/KRY-2026-009",
        status: ReportStatus.OPEN,
        resolutionNote: null,
        createdAtLabel: "2 jam lalu",
      },
    ],
    disputeQueue: [
      {
        orderId: "demo-dispute-01",
        invoiceNumber: "KRY-2026-014",
        serviceTitle: "Ilustrasi Karakter Render Penuh & Pencahayaan Hangat",
        creatorHandle: "arasati",
        buyerName: "Bagas Santoso (Contoh Pembeli)",
        subtotalCommission: 700_000,
        creatorPlatformFee: 35_000,
        approvedMilestonesCount: 1,
        antiGhostingLocked: true,
        refundableUnapprovedAmount: 490_000,
        remainingCreatorNetAmount: 465_500,
        status: OrderStatus.DISPUTED,
        disputeSummary:
          "Milestone 1 (30%) sudah disetujui pembeli. Pembeli mengajukan pembatalan di tengah Milestone 2 karena perubahan jadwal rilis proyek.",
      },
    ],
    payoutQueue: [
      {
        creatorUserId: "demo-artist-arasati",
        creatorName: "Arasati (Contoh Kreator)",
        creatorHandle: "arasati",
        totalReleased: 665_000,
        totalPaidOut: 200_000,
        availableBalance: 465_000,
      },
    ],
    b2bQueue: listB2BInquiries(),
    taxSummary: {
      escrowHoldTotal: 1_400_000,
      creatorReleaseTotal: 864_500,
      refundTotal: 0,
      pgMdrPassThroughTotal: 10_094,
      activeEscrowLiability: 490_000,
      platformTaxableRevenue: 87_500,
    },
  };
}

export type CuratorMutationResult =
  | {
      ok: true;
      mode: "live_db" | "local_simulation";
      message: string;
      data: Record<string, unknown>;
    }
  | {
      ok: false;
      httpStatus: 400 | 404 | 409;
      error: string;
    };

export async function executeCuratorActionLive(params: {
  curatorUserId: string;
  input: CuratorActionInput;
}): Promise<CuratorMutationResult> {
  const { input, curatorUserId } = params;

  if (input.action === "VERIFY_ARTIST") {
    const profile = await prisma.artistProfile.findUnique({
      where: { id: input.artistProfileId },
      include: { user: true },
    });
    if (!profile) {
      return {
        ok: false,
        httpStatus: 404,
        error: "Profil kreator tidak ditemukan.",
      };
    }

    const nextStatus =
      input.decision === "APPROVE"
        ? VerificationStatus.KREIYA_VERIFIED
        : input.decision === "SUSPEND"
          ? VerificationStatus.SUSPENDED
          : VerificationStatus.UNVERIFIED;

    const serial =
      input.decision === "APPROVE"
        ? profile.badgeSerialNumber ?? generateBadgeSerialNumber()
        : profile.badgeSerialNumber;

    await prisma.artistProfile.update({
      where: { id: profile.id },
      data: {
        verificationStatus: nextStatus,
        badgeSerialNumber: serial,
      },
    });

    return {
      ok: true,
      mode: "live_db",
      message:
        input.decision === "APPROVE"
          ? `Badge Kreiya-Verified (${serial}) diterbitkan untuk @${profile.user.username}.`
          : `Status verifikasi @${profile.user.username} diperbarui menjadi ${nextStatus}.`,
      data: {
        artistProfileId: profile.id,
        verificationStatus: nextStatus,
        badgeSerialNumber: serial,
      },
    };
  }

  if (input.action === "RESOLVE_REPORT") {
    const report = await prisma.report.findUnique({
      where: { id: input.reportId },
    });
    if (!report) {
      return { ok: false, httpStatus: 404, error: "Laporan tidak ditemukan." };
    }

    const nextStatus =
      input.decision === "RESOLVED"
        ? ReportStatus.RESOLVED
        : ReportStatus.DISMISSED;

    await prisma.report.update({
      where: { id: report.id },
      data: {
        status: nextStatus,
        resolvedById: curatorUserId,
        resolutionNote: input.resolutionNote,
      },
    });

    return {
      ok: true,
      mode: "live_db",
      message: `Laporan berhasil ditandai sebagai ${nextStatus}.`,
      data: { reportId: report.id, status: nextStatus },
    };
  }

  if (input.action === "RESOLVE_DISPUTE") {
    const res = await prisma.$transaction(async (tx) => {
      const lockedOrders = await tx.$queryRaw<
        Array<{
          id: string;
          invoice_number: string;
          status: OrderStatus;
          service_id: string;
          buyer_id: string;
          subtotal_amount: string;
          license_fee_amount: string;
          creator_platform_fee: string;
        }>
      >(
        Prisma.sql`SELECT id, invoice_number, status, service_id, buyer_id, subtotal_amount, license_fee_amount, creator_platform_fee FROM orders WHERE id = ${input.orderId} OR invoice_number = ${input.orderId} FOR UPDATE`
      );

      const locked = lockedOrders[0];
      if (!locked) {
        return {
          ok: false as const,
          httpStatus: 404 as const,
          error: "Order sengketa tidak ditemukan.",
        };
      }
      if (locked.status !== OrderStatus.DISPUTED) {
        return {
          ok: false as const,
          httpStatus: 409 as const,
          error: `Order berstatus ${locked.status}, bukan DISPUTED.`,
        };
      }

      const fullOrder = await tx.order.findUnique({
        where: { id: locked.id },
        include: {
          artist: { include: { user: true } },
          buyer: true,
          milestones: { orderBy: { sequenceOrder: "asc" } },
        },
      });
      if (!fullOrder) {
        return {
          ok: false as const,
          httpStatus: 404 as const,
          error: "Detail order tidak ditemukan.",
        };
      }

      const subtotal = Math.round(
        Number(locked.subtotal_amount) + Number(locked.license_fee_amount)
      );
      const totalFee = Math.round(Number(locked.creator_platform_fee));
      const msSummary = fullOrder.milestones.map((m) => ({
        sequenceOrder: m.sequenceOrder,
        releasePercentage: Number(m.releasePercentage),
        status: m.status,
      }));

      let nextOrderStatus: OrderStatus;
      let ledgerAmount = 0;

      if (input.decision === "RESOLVE_CANCEL") {
        nextOrderStatus = OrderStatus.CANCELLED;
        const refundAmount = computeUnapprovedRefundAmount({
          subtotalCommission: subtotal,
          totalCreatorPlatformFee: totalFee,
          milestones: msSummary,
        });
        ledgerAmount = refundAmount;

        if (refundAmount > 0) {
          await tx.ledgerEntry.createMany({
            data: [
              {
                orderId: locked.id,
                userId: locked.buyer_id,
                accountType: LedgerAccountType.REFUND,
                direction: LedgerDirection.DEBIT,
                amount: refundAmount,
                currency: "IDR",
                idempotencyKey: `dispute:refund:${locked.invoice_number}:REFUND`,
                description: `Refund parsial sengketa untuk porsi milestone yang belum disetujui. Catatan kurator: ${input.resolutionNote}`,
                metadata: {
                  taxCategory: "PASS_THROUGH",
                  resolvedById: curatorUserId,
                },
              },
            ],
            skipDuplicates: true,
          });
        }
      } else {
        nextOrderStatus = OrderStatus.COMPLETED;
        const now = new Date();
        for (const m of fullOrder.milestones) {
          if (m.status !== MilestoneStatus.APPROVED) {
            const { entries } = buildMilestoneReleaseEntries({
              invoiceNumber: locked.invoice_number,
              sequenceOrder: m.sequenceOrder,
              milestoneTitle: m.title,
              subtotalCommission: subtotal,
              totalCreatorPlatformFee: totalFee,
              milestones: msSummary,
            });
            await tx.milestone.update({
              where: { id: m.id },
              data: { status: MilestoneStatus.APPROVED, approvedAt: now },
            });
            await tx.ledgerEntry.createMany({
              data: entries.map((e) => ({
                orderId: locked.id,
                userId:
                  e.accountType === LedgerAccountType.CREATOR_RELEASE
                    ? fullOrder.artist.userId
                    : null,
                accountType: e.accountType,
                direction: e.direction,
                amount: e.amount,
                currency: "IDR",
                idempotencyKey: e.idempotencyKey,
                description: `${e.description} (Mediasi Kurator)`,
                metadata: {
                  taxCategory: e.taxCategory,
                  resolvedById: curatorUserId,
                },
              })),
              skipDuplicates: true,
            });
            ledgerAmount +=
              entries.find(
                (e) => e.accountType === LedgerAccountType.CREATOR_RELEASE
              )?.amount ?? 0;
          }
        }
      }

      // Lepas 1 slot layanan secara atomik
      const lockedSvc = await tx.$queryRaw<
        Array<{ id: string; max_slots: number; active_slots: number }>
      >(
        Prisma.sql`SELECT id, max_slots, active_slots FROM services WHERE id = ${locked.service_id} FOR UPDATE`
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

      await tx.order.update({
        where: { id: locked.id },
        data: { status: nextOrderStatus },
      });

      await tx.orderStatusHistory.create({
        data: {
          orderId: locked.id,
          fromStatus: OrderStatus.DISPUTED,
          toStatus: nextOrderStatus,
          changedById: curatorUserId,
          note: `Keputusan mediasi kurator (${input.decision}): ${input.resolutionNote}`,
        },
      });

      return {
        ok: true as const,
        nextOrderStatus,
        invoiceNumber: locked.invoice_number,
        ledgerAmount,
      };
    });

    if (!res.ok) return res;

    return {
      ok: true,
      mode: "live_db",
      message:
        res.nextOrderStatus === OrderStatus.CANCELLED
          ? `Sengketa ${res.invoiceNumber} dibatalkan. Refund porsi belum disetujui (Rp${res.ledgerAmount.toLocaleString("id-ID")}) tercatat di ledger.`
          : `Sengketa ${res.invoiceNumber} diselesaikan ke kreator (COMPLETED) dan sisa dana dicairkan ke ledger.`,
      data: {
        orderId: input.orderId,
        status: res.nextOrderStatus,
        ledgerAmount: res.ledgerAmount,
      },
    };
  }

  if (input.action === "TRIAGE_B2B") {
    const res = await triageB2BInquiryLive({
      inquiryId: input.inquiryId,
      status: input.status,
      assignedCreatorHandle: input.assignedCreatorHandle,
      curatorNote: input.curatorNote,
    });
    if (!res.ok) {
      return { ok: false, httpStatus: 404, error: res.error };
    }
    return {
      ok: true,
      mode: "live_db",
      message: res.message,
      data: {
        inquiryId: res.inquiry.id,
        status: res.inquiry.status,
        assignedCreatorHandle: res.inquiry.assignedCreatorHandle,
      },
    };
  }

  // RECORD_PAYOUT (Penarikan Dana Manual Admin -> Append-Only PAYOUT DEBIT)
  const payoutRes = await prisma.$transaction(async (tx) => {
    const lockedUsers = await tx.$queryRaw<
      Array<{ id: string; full_name: string; email: string }>
    >(
      Prisma.sql`SELECT id, full_name, email FROM users WHERE id = ${input.creatorUserId} FOR UPDATE`
    );

    const userRow = lockedUsers[0];
    if (!userRow) {
      return {
        ok: false as const,
        httpStatus: 404 as const,
        error: "Akun kreator tidak ditemukan.",
      };
    }

    const [released, payouts] = await Promise.all([
      tx.ledgerEntry.aggregate({
        where: {
          userId: userRow.id,
          accountType: LedgerAccountType.CREATOR_RELEASE,
          direction: LedgerDirection.CREDIT,
        },
        _sum: { amount: true },
      }),
      tx.ledgerEntry.aggregate({
        where: {
          userId: userRow.id,
          accountType: LedgerAccountType.PAYOUT,
          direction: LedgerDirection.DEBIT,
        },
        _sum: { amount: true },
      }),
    ]);

    const available = Math.max(
      0,
      Math.round(Number(released._sum.amount ?? 0)) -
        Math.round(Number(payouts._sum.amount ?? 0))
    );

    const safeRef = input.bankReference
      .toUpperCase()
      .replace(/[^A-Z0-9_-]/g, "");
    const idempotencyKey = `payout:manual:${userRow.id}:${safeRef}`;

    const existing = await tx.ledgerEntry.findUnique({
      where: { idempotencyKey },
      select: { id: true },
    });
    if (existing) {
      return {
        ok: true as const,
        idempotent: true,
        userRow,
        remainingBalance: available,
        idempotencyKey,
      };
    }

    if (input.amountIdr > available) {
      return {
        ok: false as const,
        httpStatus: 409 as const,
        error: `Nominal penarikan (Rp${input.amountIdr.toLocaleString("id-ID")}) melebihi saldo kreator tersedia di ledger (Rp${available.toLocaleString("id-ID")}).`,
      };
    }

    let effectiveChannel = input.payoutChannel ?? "MANUAL_ADMIN_TRANSFER";
    let effectiveReference = input.bankReference;

    if (
      effectiveChannel === "MIDTRANS_IRIS" &&
      input.beneficiaryBank &&
      input.beneficiaryAccount &&
      input.beneficiaryName
    ) {
      const irisRes = await createMidtransIrisPayout({
        beneficiaryName: input.beneficiaryName,
        beneficiaryAccount: input.beneficiaryAccount,
        beneficiaryBank: input.beneficiaryBank,
        beneficiaryEmail: userRow.email,
        amountIdr: input.amountIdr,
        notes: input.note || `Payout Kreiya ${input.bankReference}`,
        idempotencyKey,
      });

      if (irisRes.ok) {
        effectiveReference = irisRes.referenceNo;
      } else if (!irisRes.configured) {
        effectiveChannel = "MANUAL_ADMIN_TRANSFER";
      } else {
        return {
          ok: false as const,
          httpStatus: 409 as const,
          error: irisRes.error,
        };
      }
    }

    await tx.ledgerEntry.create({
      data: {
        userId: userRow.id,
        accountType: LedgerAccountType.PAYOUT,
        direction: LedgerDirection.DEBIT,
        amount: input.amountIdr,
        currency: "IDR",
        idempotencyKey,
        pgTransactionId: effectiveReference,
        description: `Penarikan dana (${effectiveChannel === "MIDTRANS_IRIS" ? "Midtrans Iris" : "Transfer Manual Admin"}) ke rekening kreator (Ref: ${effectiveReference}). ${input.note}`.trim(),
        metadata: {
          taxCategory: "PASS_THROUGH",
          processedById: curatorUserId,
          channel: effectiveChannel,
          beneficiaryBank: input.beneficiaryBank ?? null,
        },
      },
    });

    return {
      ok: true as const,
      idempotent: false,
      userRow,
      remainingBalance: available - input.amountIdr,
      idempotencyKey,
    };
  });

  if (!payoutRes.ok) return payoutRes;

  await sendOrderLifecycleEmail({
    to: payoutRes.userRow.email,
    recipientName: payoutRes.userRow.full_name,
    invoiceNumber: input.bankReference,
    event: "MILESTONE_APPROVED",
    summary: `Penarikan dana sebesar Rp${input.amountIdr.toLocaleString("id-ID")} telah dicatat dan ditransfer manual (Ref: ${input.bankReference}).`,
    actionUrl: "/studio",
  });

  return {
    ok: true,
    mode: "live_db",
    message: payoutRes.idempotent
      ? `Referensi payout ${input.bankReference} sudah tercatat sebelumnya (idempoten).`
      : `Payout manual Rp${input.amountIdr.toLocaleString("id-ID")} tercatat di ledger (Ref: ${input.bankReference}).`,
    data: {
      creatorUserId: input.creatorUserId,
      amountIdr: input.amountIdr,
      remainingBalance: payoutRes.remainingBalance,
      idempotencyKey: payoutRes.idempotencyKey,
    },
  };
}
