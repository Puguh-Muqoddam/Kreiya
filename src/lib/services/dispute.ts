import { Prisma, ReportStatus, type OrderStatus } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { sendOrderLifecycleEmail } from "@/lib/notifications/email";
import { getNextOrderStatus } from "@/lib/services/order";
import type { CreateOrderReportInput } from "@/lib/validators/report";

export type OrderReportResult =
  | {
      ok: true;
      reportId: string;
      orderStatus: OrderStatus;
      message: string;
    }
  | { ok: false; httpStatus: 403 | 404 | 409; error: string };

/**
 * Pembeli atau kreator melaporkan masalah order ke kurator. Bila `openDispute`,
 * order pindah ke DISPUTED sehingga pencairan (termasuk auto-approve 7 hari) berhenti
 * sampai kurator memutuskan.
 */
export async function reportOrderIssue(params: {
  actorUserId: string;
  input: CreateOrderReportInput;
}): Promise<OrderReportResult> {
  const { actorUserId, input } = params;

  const result = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw(
      Prisma.sql`SELECT id FROM orders WHERE id = ${input.orderId} OR invoice_number = ${input.orderId} FOR UPDATE`
    );
    const order = await tx.order.findFirst({
      where: {
        OR: [{ id: input.orderId }, { invoiceNumber: input.orderId }],
      },
      include: { buyer: true, artist: { include: { user: true } } },
    });

    if (!order) {
      return {
        ok: false as const,
        httpStatus: 404 as const,
        error: "Order tidak ditemukan.",
      };
    }

    const isBuyer = order.buyerId === actorUserId;
    if (!isBuyer && order.artist.userId !== actorUserId) {
      return {
        ok: false as const,
        httpStatus: 403 as const,
        error: "Hanya pembeli atau kreator order ini yang dapat melapor.",
      };
    }

    let orderStatus = order.status;
    if (input.openDispute) {
      const next = getNextOrderStatus(order.status, "OPEN_DISPUTE");
      if (!next) {
        return {
          ok: false as const,
          httpStatus: 409 as const,
          error: `Mediasi hanya dapat dibuka saat order berjalan (status saat ini: ${order.status}).`,
        };
      }
      orderStatus = next;
    } else {
      const duplicate = await tx.report.findFirst({
        where: {
          orderId: order.id,
          reporterId: actorUserId,
          reason: input.reason,
          status: { in: [ReportStatus.OPEN, ReportStatus.UNDER_REVIEW] },
        },
        select: { id: true },
      });
      if (duplicate) {
        return {
          ok: false as const,
          httpStatus: 409 as const,
          error: "Laporanmu dengan alasan ini masih ditinjau kurator.",
        };
      }
    }

    const report = await tx.report.create({
      data: {
        orderId: order.id,
        reporterId: actorUserId,
        reason: input.reason,
        details: input.details,
        evidenceUrl: `/orders/${order.invoiceNumber}`,
      },
    });

    if (input.openDispute) {
      await tx.order.update({
        where: { id: order.id },
        data: { status: orderStatus },
      });
      await tx.orderStatusHistory.create({
        data: {
          orderId: order.id,
          fromStatus: order.status,
          toStatus: orderStatus,
          changedById: actorUserId,
          note: `Mediasi dibuka oleh ${isBuyer ? "pembeli" : "kreator"}: ${input.details}`,
        },
      });
    }

    return {
      ok: true as const,
      reportId: report.id,
      orderStatus,
      invoiceNumber: order.invoiceNumber,
      counterpart: isBuyer ? order.artist.user : order.buyer,
    };
  });

  if (!result.ok) return result;

  if (input.openDispute) {
    await sendOrderLifecycleEmail({
      to: result.counterpart.email,
      recipientName: result.counterpart.fullName,
      invoiceNumber: result.invoiceNumber,
      event: "DISPUTE_OPENED",
      summary:
        "Mediasi kurator dibuka untuk order ini. Dana yang belum cair ditahan sampai kurator memberi keputusan.",
    });
  }

  return {
    ok: true,
    reportId: result.reportId,
    orderStatus: result.orderStatus,
    message: input.openDispute
      ? "Mediasi dibuka. Dana yang belum cair ditahan sampai kurator memutuskan."
      : "Laporan terkirim ke kurator.",
  };
}
