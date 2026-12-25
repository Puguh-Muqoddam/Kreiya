import { NextResponse, type NextRequest } from "next/server";
import {
  getMidtransConfig,
  verifyMidtransSignature,
} from "@/lib/payment/midtrans";
import { processMidtransWebhookNotification } from "@/lib/services/ledger";
import { midtransWebhookSchema } from "@/lib/validators/payment";

/**
 * POST /api/webhooks/midtrans
 * Endpoint penerima Payment Notification resmi dari Midtrans:
 * 1. Validasi bentuk payload menggunakan Zod.
 * 2. Verifikasi SHA-512 signature (`SHA512(order_id + status_code + gross_amount + SERVER_KEY)`)
 *    dengan perbandingan constant-time. Menolak payload tidak valid dengan HTTP 401.
 * 3. Memproses pencatatan append-only ledger (`ESCROW_HOLD`, `BUYER_SERVICE_FEE`,
 *    `PG_MDR_PASSTHROUGH`) dan transisi `ACCEPTED -> FUNDED` secara atomik & idempoten.
 */
export async function POST(request: NextRequest) {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Payload webhook Midtrans bukan JSON valid." },
      { status: 400 }
    );
  }

  const parsed = midtransWebhookSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Validasi payload Midtrans gagal.",
      },
      { status: 400 }
    );
  }

  const midtransConfig = getMidtransConfig();
  if (!midtransConfig) {
    return NextResponse.json(
      {
        ok: false,
        configured: false,
        error:
          "MIDTRANS_SERVER_KEY belum dikonfigurasi di environment server. Webhook ditolak demi keamanan.",
      },
      { status: 503 }
    );
  }

  const isSignatureValid = verifyMidtransSignature({
    orderId: parsed.data.order_id,
    statusCode: parsed.data.status_code,
    grossAmount: parsed.data.gross_amount,
    signatureKey: parsed.data.signature_key,
    serverKey: midtransConfig.serverKey,
  });

  if (!isSignatureValid) {
    return NextResponse.json(
      {
        ok: false,
        error: "Signature SHA-512 Midtrans tidak valid.",
      },
      { status: 401 }
    );
  }

  if (!process.env.DATABASE_URL) {
    return NextResponse.json(
      {
        ok: true,
        mode: "signature_verified_no_db",
        signatureValid: true,
        orderId: parsed.data.order_id,
        transactionStatus: parsed.data.transaction_status,
        message:
          "Signature SHA-512 Midtrans terverifikasi; DATABASE_URL belum terhubung sehingga pencatatan ledger dilewati.",
      },
      { status: 200 }
    );
  }

  try {
    const result = await processMidtransWebhookNotification(parsed.data);

    if (!result.ok) {
      return NextResponse.json(
        {
          ok: false,
          code: result.code,
          error: result.message,
        },
        { status: result.httpStatus }
      );
    }

    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    console.error("Webhook Midtrans gagal diproses", error);
    return NextResponse.json(
      {
        ok: false,
        error: "Terjadi kesalahan internal saat mencatat transaksi ledger escrow.",
      },
      { status: 500 }
    );
  }
}
