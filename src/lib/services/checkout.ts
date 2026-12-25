import crypto from "node:crypto";
import { OrderStatus, PaymentAttemptStatus, Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import {
  buildMidtransSnapPayload,
  createMidtransSnapTransaction,
  getMidtransConfig,
} from "@/lib/payment/midtrans";
import { PAYMENT_ATTEMPT_TTL_MS } from "@/lib/services/ledger";
import { calculateHybridPricing, LICENSE_META } from "@/lib/services/pricing";
import type { PaymentMethodEstimate } from "@/lib/validators/order";

/** Sisakan satu jam agar pembeli tidak diarahkan ke sesi Snap yang hampir kedaluwarsa. */
const REUSE_WINDOW_MS = PAYMENT_ATTEMPT_TTL_MS - 60 * 60 * 1000;

export type CheckoutResult =
  | {
      ok: true;
      mode: "sandbox" | "production";
      invoiceNumber: string;
      redirectUrl: string;
    }
  | { ok: false; httpStatus: 403 | 404 | 409 | 502 | 503; error: string };

/**
 * Membuka sesi Midtrans Snap untuk order live. Setiap sesi memakai `order_id` Midtrans
 * sendiri dan nominalnya dikunci di `payment_attempts`, sehingga ganti metode pembayaran
 * tidak membatalkan sesi yang sudah terlanjur dibuka.
 */
export async function createOrderCheckout(params: {
  buyerUserId: string;
  orderIdOrInvoice: string;
  paymentMethod: PaymentMethodEstimate;
  appUrl: string;
}): Promise<CheckoutResult> {
  const config = getMidtransConfig();
  if (!config) {
    return {
      ok: false,
      httpStatus: 503,
      error: "Pembayaran belum tersedia. Coba lagi nanti.",
    };
  }

  const prepared = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw(
      Prisma.sql`SELECT id FROM orders WHERE id = ${params.orderIdOrInvoice} OR invoice_number = ${params.orderIdOrInvoice} FOR UPDATE`
    );
    const order = await tx.order.findFirst({
      where: {
        OR: [
          { id: params.orderIdOrInvoice },
          { invoiceNumber: params.orderIdOrInvoice },
        ],
      },
      include: { buyer: true, service: true, license: true },
    });

    if (!order) {
      return {
        ok: false as const,
        httpStatus: 404 as const,
        error: "Order tidak ditemukan.",
      };
    }
    if (order.buyerId !== params.buyerUserId) {
      return {
        ok: false as const,
        httpStatus: 403 as const,
        error: "Kamu tidak memiliki izin untuk membayar order ini.",
      };
    }
    if (order.status !== OrderStatus.ACCEPTED) {
      return {
        ok: false as const,
        httpStatus: 409 as const,
        error: `Pembayaran hanya dapat dibuat pada status ACCEPTED (status saat ini: ${order.status}).`,
      };
    }

    const reusable = await tx.paymentAttempt.findFirst({
      where: {
        orderId: order.id,
        paymentMethod: params.paymentMethod,
        status: PaymentAttemptStatus.PENDING,
        redirectUrl: { not: null },
        createdAt: { gt: new Date(Date.now() - REUSE_WINDOW_MS) },
      },
      orderBy: { createdAt: "desc" },
    });
    if (reusable?.redirectUrl) {
      return {
        ok: true as const,
        order,
        reuseUrl: reusable.redirectUrl,
        attempt: reusable,
      };
    }

    const licenseType = order.license?.licenseType ?? "PERSONAL";
    const licenseFee = Number(order.licenseFeeAmount);
    const pricing = calculateHybridPricing({
      basePrice: Number(order.subtotalAmount),
      licenseType,
      commercialExtra: licenseFee,
      exclusiveExtra: licenseFee,
      paymentMethod: params.paymentMethod,
    });

    const attempt = await tx.paymentAttempt.create({
      data: {
        orderId: order.id,
        midtransOrderId: `${order.invoiceNumber}-${crypto.randomBytes(4).toString("hex")}`,
        paymentMethod: params.paymentMethod,
        subtotalCommission: pricing.subtotalCommission,
        buyerServiceFee: pricing.buyerServiceFee,
        paymentGatewayFee: pricing.estimatedMdrFee,
        grossAmount: pricing.totalBuyerPayable,
      },
    });
    return { ok: true as const, order, reuseUrl: null, attempt };
  });

  if (!prepared.ok) return prepared;
  const { order, attempt } = prepared;
  const mode = config.isProduction ? "production" : "sandbox";

  if (prepared.reuseUrl) {
    return {
      ok: true,
      mode,
      invoiceNumber: order.invoiceNumber,
      redirectUrl: prepared.reuseUrl,
    };
  }

  const snap = await createMidtransSnapTransaction(
    buildMidtransSnapPayload({
      midtransOrderId: attempt.midtransOrderId,
      serviceTitle: order.service.title,
      licenseLabel: LICENSE_META[order.license?.licenseType ?? "PERSONAL"].label,
      subtotalCommission: Number(attempt.subtotalCommission),
      buyerServiceFee: Number(attempt.buyerServiceFee),
      pgMdrFee: Number(attempt.paymentGatewayFee),
      paymentMethod: params.paymentMethod,
      buyerName: order.buyer.fullName,
      buyerEmail: order.buyer.email,
      finishUrl: `${params.appUrl}/orders/${order.invoiceNumber}/invoice`,
    })
  );

  if (!snap.ok) {
    await prisma.paymentAttempt.update({
      where: { id: attempt.id },
      data: { status: PaymentAttemptStatus.FAILED, note: snap.message },
    });
    return { ok: false, httpStatus: 502, error: snap.message };
  }

  await prisma.paymentAttempt.update({
    where: { id: attempt.id },
    data: { snapToken: snap.token, redirectUrl: snap.redirectUrl },
  });

  return {
    ok: true,
    mode,
    invoiceNumber: order.invoiceNumber,
    redirectUrl: snap.redirectUrl,
  };
}
