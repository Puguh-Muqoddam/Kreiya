import {
  LedgerAccountType,
  MilestoneStatus,
  OrderStatus,
  Prisma,
  SlotStatus,
} from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { sendOrderLifecycleEmail } from "@/lib/notifications/email";
import { buildMilestoneReleaseEntries } from "@/lib/services/ledger";

export const AUTO_APPROVE_DAYS = 7;
export const OVERDUE_HISTORY_PREFIX = "[OVERDUE_FLAG]";

export function isMilestoneEligibleForAutoApprove(
  milestone: {
    status: MilestoneStatus;
    updatedAt: Date;
    sequenceOrder: number;
    proofOfProcessKey: string | null;
  },
  now: Date = new Date()
): boolean {
  if (milestone.status !== MilestoneStatus.SUBMITTED) {
    return false;
  }
  if (milestone.sequenceOrder === 3 && !milestone.proofOfProcessKey) {
    return false;
  }
  const thresholdMs = AUTO_APPROVE_DAYS * 24 * 60 * 60 * 1000;
  return now.getTime() - milestone.updatedAt.getTime() >= thresholdMs;
}

export function isOrderOverdue(
  order: { status: OrderStatus; dueDate: Date | null },
  now: Date = new Date()
): boolean {
  if (
    order.status !== OrderStatus.FUNDED &&
    order.status !== OrderStatus.IN_PROGRESS
  ) {
    return false;
  }
  if (!order.dueDate) {
    return false;
  }
  return now.getTime() > order.dueDate.getTime();
}

export interface CronMaintenanceSummary {
  ok: true;
  mode: "live_db" | "local_dry_run";
  executedAtIso: string;
  autoApproveCutoffIso: string;
  autoApprovedMilestones: string[];
  flaggedOverdueOrders: string[];
  message: string;
}

/**
 * Job pemeliharaan order harian Kreiya:
 * 1. Auto-approve milestone `SUBMITTED` yang tidak ditanggapi pembeli selama >= 7 hari,
 *    mencairkan porsi `CREATOR_RELEASE` + `CREATOR_PLATFORM_FEE` 5% secara atomik & idempoten.
 * 2. Menandai order aktif (`FUNDED`/`IN_PROGRESS`) yang melewati `dueDate` pada `order_status_history`
 *    dan mengirim pengingat email (idempoten per order).
 */
export async function runDailyOrderMaintenanceCron(
  now: Date = new Date()
): Promise<CronMaintenanceSummary> {
  const cutoffDate = new Date(
    now.getTime() - AUTO_APPROVE_DAYS * 24 * 60 * 60 * 1000
  );

  if (!process.env.DATABASE_URL?.trim()) {
    return {
      ok: true,
      mode: "local_dry_run",
      executedAtIso: now.toISOString(),
      autoApproveCutoffIso: cutoffDate.toISOString(),
      autoApprovedMilestones: [],
      flaggedOverdueOrders: [],
      message:
        "Cron berjalan dalam mode dry-run lokal (DATABASE_URL belum dikonfigurasi). Logika auto-approve 7 hari dan penanda keterlambatan siap aktif saat Supabase terhubung.",
    };
  }

  const autoApprovedMilestones: string[] = [];
  const flaggedOverdueOrders: string[] = [];

  // 1. Cari milestone SUBMITTED >= 7 hari
  const staleMilestones = await prisma.milestone.findMany({
    where: {
      status: MilestoneStatus.SUBMITTED,
      updatedAt: { lte: cutoffDate },
      order: {
        status: { in: [OrderStatus.FUNDED, OrderStatus.IN_PROGRESS] },
      },
    },
    include: {
      order: {
        include: {
          buyer: true,
          artist: { include: { user: true } },
          milestones: { orderBy: { sequenceOrder: "asc" } },
        },
      },
    },
    take: 50,
  });

  for (const stale of staleMilestones) {
    if (!isMilestoneEligibleForAutoApprove(stale, now)) {
      continue;
    }

    const approvedInvoice = await prisma.$transaction(async (tx) => {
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
        Prisma.sql`SELECT id, invoice_number, status, service_id, subtotal_amount, license_fee_amount, creator_platform_fee FROM orders WHERE id = ${stale.orderId} FOR UPDATE`
      );

      const locked = lockedOrders[0];
      if (
        !locked ||
        (locked.status !== OrderStatus.FUNDED &&
          locked.status !== OrderStatus.IN_PROGRESS)
      ) {
        return null;
      }

      const freshMilestone = await tx.milestone.findUnique({
        where: { id: stale.id },
      });
      if (!freshMilestone || freshMilestone.status !== MilestoneStatus.SUBMITTED) {
        return null;
      }

      const subtotalCommission = Math.round(
        Number(locked.subtotal_amount) + Number(locked.license_fee_amount)
      );
      const totalFee = Math.round(Number(locked.creator_platform_fee));

      const { entries } = buildMilestoneReleaseEntries({
        invoiceNumber: locked.invoice_number,
        sequenceOrder: freshMilestone.sequenceOrder,
        milestoneTitle: freshMilestone.title,
        subtotalCommission,
        totalCreatorPlatformFee: totalFee,
        milestones: stale.order.milestones.map((m) => ({
          sequenceOrder: m.sequenceOrder,
          releasePercentage: Number(m.releasePercentage),
        })),
      });

      await tx.milestone.update({
        where: { id: freshMilestone.id },
        data: {
          status: MilestoneStatus.APPROVED,
          approvedAt: now,
        },
      });

      await tx.ledgerEntry.createMany({
        data: entries.map((e) => ({
          orderId: locked.id,
          userId:
            e.accountType === LedgerAccountType.CREATOR_RELEASE
              ? stale.order.artist.userId
              : null,
          accountType: e.accountType,
          direction: e.direction,
          amount: e.amount,
          currency: "IDR",
          idempotencyKey: e.idempotencyKey,
          description: `${e.description} (Auto-Approve 7 Hari)`,
          metadata: {
            milestoneId: freshMilestone.id,
            sequenceOrder: freshMilestone.sequenceOrder,
            taxCategory: e.taxCategory,
            source: "CRON_AUTO_APPROVE_7D",
          },
        })),
        skipDuplicates: true,
      });

      const maxSeq = Math.max(
        ...stale.order.milestones.map((m) => m.sequenceOrder)
      );
      const isFinal = freshMilestone.sequenceOrder === maxSeq;
      const nextStatus = isFinal ? OrderStatus.COMPLETED : locked.status;

      if (isFinal) {
        await tx.order.update({
          where: { id: locked.id },
          data: { status: OrderStatus.COMPLETED },
        });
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
      }

      await tx.orderStatusHistory.create({
        data: {
          orderId: locked.id,
          fromStatus: locked.status,
          toStatus: nextStatus,
          changedById: null,
          note: `[AUTO_APPROVE_7HARI] ${freshMilestone.title} disetujui otomatis setelah 7 hari tanpa respons pembeli. Dana porsi milestone cair ke ledger.`,
        },
      });

      return `${locked.invoice_number}:M${freshMilestone.sequenceOrder}`;
    });

    if (approvedInvoice) {
      autoApprovedMilestones.push(approvedInvoice);
      await sendOrderLifecycleEmail({
        to: stale.order.artist.user.email,
        recipientName: stale.order.artist.user.fullName,
        invoiceNumber: stale.order.invoiceNumber,
        event:
          stale.sequenceOrder === 3 ? "ORDER_COMPLETED" : "MILESTONE_APPROVED",
        summary: `${stale.title} disetujui otomatis oleh sistem setelah 7 hari tanpa respons pembeli. Hak bersih kreator telah tercatat di ledger.`,
      });
    }
  }

  // 2. Tandai order aktif yang melewati tenggat waktu (dueDate)
  const overdueCandidates = await prisma.order.findMany({
    where: {
      status: { in: [OrderStatus.FUNDED, OrderStatus.IN_PROGRESS] },
      dueDate: { lt: now },
    },
    include: {
      buyer: true,
      artist: { include: { user: true } },
      statusHistory: {
        where: { note: { startsWith: OVERDUE_HISTORY_PREFIX } },
        take: 1,
      },
    },
    take: 50,
  });

  for (const ord of overdueCandidates) {
    if (!isOrderOverdue(ord, now) || ord.statusHistory.length > 0) {
      continue;
    }

    await prisma.orderStatusHistory.create({
      data: {
        orderId: ord.id,
        fromStatus: ord.status,
        toStatus: ord.status,
        changedById: null,
        note: `${OVERDUE_HISTORY_PREFIX} Order melewati estimasi tenggat waktu (${ord.dueDate?.toISOString().slice(0, 10)}). Pengingat dikirim ke kreator dan pembeli.`,
      },
    });

    flaggedOverdueOrders.push(ord.invoiceNumber);

    await sendOrderLifecycleEmail({
      to: ord.artist.user.email,
      recipientName: ord.artist.user.fullName,
      invoiceNumber: ord.invoiceNumber,
      event: "NEW_ORDER_MESSAGE",
      summary: `Order ${ord.invoiceNumber} telah melewati estimasi tenggat pengerjaan. Segera perbarui progres di workspace atau komunikasikan jadwal baru dengan pembeli.`,
    });
  }

  return {
    ok: true,
    mode: "live_db",
    executedAtIso: now.toISOString(),
    autoApproveCutoffIso: cutoffDate.toISOString(),
    autoApprovedMilestones,
    flaggedOverdueOrders,
    message: `Pemeliharaan harian selesai: ${autoApprovedMilestones.length} milestone auto-approve, ${flaggedOverdueOrders.length} order ditandai terlambat.`,
  };
}
