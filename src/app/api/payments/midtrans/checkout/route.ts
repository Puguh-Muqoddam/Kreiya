import { NextResponse, type NextRequest } from "next/server";
import { OrderStatus } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import {
  buildMidtransSnapPayload,
  computeMidtransSignature,
  createMidtransSnapTransaction,
} from "@/lib/payment/midtrans";
import {
  checkRateLimit,
  getClientIdentifier,
  rateLimitExceededResponse,
} from "@/lib/security/rate-limit";
import {
  buildEscrowFundingEntries,
  getOrderInvoiceSummary,
} from "@/lib/services/ledger";
import { calculateHybridPricing } from "@/lib/services/pricing";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createCheckoutSchema } from "@/lib/validators/payment";

/**
 * POST /api/payments/midtrans/checkout
 * - Membuat transaksi Midtrans Snap untuk order berstatus ACCEPTED dengan rincian
 *   Hybrid Margin-First (ESCROW_HOLD + BUYER_SERVICE_FEE + PG_MDR_PASSTHROUGH).
 * - Ketika Supabase / Midtrans belum diisi di `.env.local`, otomatis mengembalikan
 *   payload Snap siap-pakai + pratinjau webhook SHA-512 simulasi lokal.
 */
export async function POST(request: NextRequest) {
  const ip = getClientIdentifier(request);
  const limit = checkRateLimit(`midtrans-checkout:${ip}`, {
    limit: 15,
    windowMs: 60_000,
  });
  if (!limit.allowed) {
    return rateLimitExceededResponse(limit);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Payload checkout bukan JSON valid." },
      { status: 400 }
    );
  }

  const parsed = createCheckoutSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Validasi checkout gagal.",
      },
      { status: 400 }
    );
  }

  const supabase = await createSupabaseServerClient();
  const isDbLive = Boolean(process.env.DATABASE_URL);

  if (isDbLive && !supabase) {
    return NextResponse.json(
      {
        ok: false,
        error: "Supabase Auth wajib dikonfigurasi untuk checkout pada database live.",
      },
      { status: 401 }
    );
  }

  // Bila DB dan Supabase Auth aktif, tegakkan kepemilikan order oleh pembeli
  if (isDbLive && supabase) {
    const {
      data: { user: authUser },
    } = await supabase.auth.getUser();

    if (!authUser) {
      return NextResponse.json(
        { ok: false, error: "Silakan masuk terlebih dahulu untuk melanjutkan pembayaran." },
        { status: 401 }
      );
    }

    const appUser = await prisma.user.findUnique({
      where: { authUserId: authUser.id },
      select: { id: true },
    });

    const dbOrder = await prisma.order.findFirst({
      where: {
        OR: [
          { id: parsed.data.orderId },
          { invoiceNumber: parsed.data.orderId },
        ],
      },
      select: { id: true, buyerId: true, status: true },
    });

    if (!dbOrder) {
      return NextResponse.json(
        { ok: false, error: "Order tidak ditemukan." },
        { status: 404 }
      );
    }

    if (!appUser || dbOrder.buyerId !== appUser.id) {
      return NextResponse.json(
        { ok: false, error: "Kamu tidak memiliki izin untuk membayar order ini." },
        { status: 403 }
      );
    }

    if (dbOrder.status !== OrderStatus.ACCEPTED) {
      return NextResponse.json(
        {
          ok: false,
          error: `Pembayaran hanya dapat dibuat pada status ACCEPTED (status saat ini: ${dbOrder.status}).`,
        },
        { status: 409 }
      );
    }
  }

  const invoice = await getOrderInvoiceSummary(parsed.data.orderId);
  const pricing = calculateHybridPricing({
    basePrice: invoice.basePrice,
    licenseType: invoice.licenseType,
    commercialExtra:
      invoice.licenseType === "COMMERCIAL_STD" ? invoice.licenseFee : 250_000,
    exclusiveExtra:
      invoice.licenseType === "EXCLUSIVE_BUYOUT" ? invoice.licenseFee : 1_200_000,
    paymentMethod: parsed.data.paymentMethod,
  });

  // Bila DB dan sesi Supabase live dan metode pembayaran berubah, sinkronkan estimasi MDR sebelum membuat Snap
  if (isDbLive && supabase && invoice.isLiveDb) {
    try {
      await prisma.order.update({
        where: { id: invoice.orderId },
        data: { paymentGatewayFee: pricing.estimatedMdrFee },
      });
    } catch {
      // Tetap lanjut bila tabel belum dimigrasi
    }
  }

  const appUrl = (
    process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"
  ).replace(/\/$/, "");

  const snapPayload = buildMidtransSnapPayload({
    invoiceNumber: invoice.invoiceNumber,
    serviceTitle: invoice.serviceTitle,
    licenseLabel: invoice.licenseLabel,
    subtotalCommission: pricing.subtotalCommission,
    buyerServiceFee: pricing.buyerServiceFee,
    pgMdrFee: pricing.estimatedMdrFee,
    paymentMethod: parsed.data.paymentMethod,
    buyerName: invoice.buyerName,
    buyerEmail: invoice.buyerEmail,
    finishUrl: `${appUrl}/orders/${invoice.invoiceNumber}/invoice`,
  });

  const snapResult = await createMidtransSnapTransaction(snapPayload);

  if (snapResult.ok) {
    return NextResponse.json(
      {
        ok: true,
        mode: snapResult.mode,
        invoiceNumber: invoice.invoiceNumber,
        token: snapResult.token,
        redirectUrl: snapResult.redirectUrl,
        snapScriptUrl: snapResult.snapScriptUrl,
        clientKey: snapResult.clientKey,
        pricing,
        snapPayload: snapResult.payload,
      },
      { status: 200 }
    );
  }

  if (!snapResult.configured) {
    const simulatedTxId = `sim-midtrans-${Date.now().toString(36)}`;
    const grossAmountStr = `${snapPayload.transaction_details.gross_amount}.00`;
    const demoSignature = computeMidtransSignature({
      orderId: invoice.invoiceNumber,
      statusCode: "200",
      grossAmount: grossAmountStr,
      serverKey: "LOCAL_SANDBOX_SIMULATION_KEY",
    });

    const plannedLedger = buildEscrowFundingEntries({
      invoiceNumber: invoice.invoiceNumber,
      subtotalCommission: pricing.subtotalCommission,
      buyerServiceFee: pricing.buyerServiceFee,
      pgMdrFee: pricing.estimatedMdrFee,
      paymentType: parsed.data.paymentMethod.toLowerCase(),
    });

    return NextResponse.json(
      {
        ok: true,
        mode: "local_simulation",
        invoiceNumber: invoice.invoiceNumber,
        message: snapResult.message,
        pricing,
        snapPayload: snapResult.payload,
        simulatedWebhook: {
          order_id: invoice.invoiceNumber,
          transaction_id: simulatedTxId,
          status_code: "200",
          gross_amount: grossAmountStr,
          transaction_status: "settlement",
          fraud_status: "accept",
          payment_type: parsed.data.paymentMethod.toLowerCase(),
          signature_key: demoSignature,
        },
        plannedLedger,
      },
      { status: 200 }
    );
  }

  return NextResponse.json(
    {
      ok: false,
      mode: snapResult.mode,
      error: snapResult.message,
    },
    { status: 502 }
  );
}
