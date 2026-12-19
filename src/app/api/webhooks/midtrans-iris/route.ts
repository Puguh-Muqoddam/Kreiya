import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import {
  getMidtransIrisConfig,
  verifyIrisWebhookSignature,
} from "@/lib/payment/iris";

const irisWebhookSchema = z.object({
  reference_no: z.string().trim().min(3),
  amount: z.union([z.string(), z.number()]),
  status: z.enum(["queued", "processed", "completed", "failed"]),
  updated_at: z.string().optional(),
  error_message: z.string().optional().nullable(),
});

/**
 * POST /api/webhooks/midtrans-iris
 * Menerima notifikasi status pencairan Midtrans Iris dan memverifikasi
 * header `X-Iris-Signature` dengan SHA-512 timingSafeEqual.
 */
export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  const cfg = getMidtransIrisConfig();
  const signature = request.headers.get("x-iris-signature") ?? "";

  if (cfg?.merchantKey) {
    const valid = verifyIrisWebhookSignature({
      rawBody,
      signatureHeader: signature,
      merchantKey: cfg.merchantKey,
    });

    if (!valid) {
      return NextResponse.json(
        { ok: false, error: "Signature X-Iris-Signature tidak valid." },
        { status: 401 }
      );
    }
  } else if (process.env.DATABASE_URL?.trim()) {
    return NextResponse.json(
      {
        ok: false,
        error:
          "MIDTRANS_IRIS_MERCHANT_KEY wajib dikonfigurasi sebelum menerima webhook Iris live.",
      },
      { status: 401 }
    );
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawBody);
  } catch {
    return NextResponse.json(
      { ok: false, error: "Payload webhook Midtrans Iris bukan JSON valid." },
      { status: 400 }
    );
  }

  const parsed = irisWebhookSchema.safeParse(parsedJson);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error:
          parsed.error.issues[0]?.message ??
          "Struktur payload webhook Iris tidak valid.",
      },
      { status: 400 }
    );
  }

  return NextResponse.json(
    {
      ok: true,
      mode: cfg ? (cfg.isProduction ? "iris_production" : "iris_sandbox") : "local_simulation",
      referenceNo: parsed.data.reference_no,
      status: parsed.data.status,
      requiresManualFollowUp: parsed.data.status === "failed",
      message:
        parsed.data.status === "failed"
          ? `Payout Iris ${parsed.data.reference_no} gagal. Tandai untuk pengecekan rekening kreator.`
          : `Notifikasi payout Iris ${parsed.data.reference_no} (${parsed.data.status}) diterima.`,
    },
    { status: 200 }
  );
}
