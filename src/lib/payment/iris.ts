import crypto from "node:crypto";
import {
  SUPPORTED_IRIS_BANKS,
  type IrisBankCode,
} from "@/lib/payment/iris-banks";

export { SUPPORTED_IRIS_BANKS, type IrisBankCode };

export interface MidtransIrisConfig {
  isProduction: boolean;
  creatorApiKey: string;
  merchantKey: string;
  baseUrl: string;
}

export interface IrisPayoutRequest {
  beneficiaryName: string;
  beneficiaryAccount: string;
  beneficiaryBank: IrisBankCode;
  beneficiaryEmail: string;
  amountIdr: number;
  notes: string;
  idempotencyKey: string;
}

export interface IrisPayoutPayload {
  payouts: Array<{
    beneficiary_name: string;
    beneficiary_account: string;
    beneficiary_bank: IrisBankCode;
    beneficiary_email: string;
    amount: string;
    notes: string;
  }>;
}

export function getMidtransIrisConfig(): MidtransIrisConfig | null {
  const creatorApiKey = process.env.MIDTRANS_IRIS_CREATOR_API_KEY?.trim();
  if (!creatorApiKey) {
    return null;
  }

  const isProduction = process.env.MIDTRANS_IS_PRODUCTION === "true";
  const merchantKey = process.env.MIDTRANS_IRIS_MERCHANT_KEY?.trim() || "";
  const baseUrl = isProduction
    ? "https://app.midtrans.com/iris/api/v1"
    : "https://app.sandbox.midtrans.com/iris/api/v1";

  return {
    isProduction,
    creatorApiKey,
    merchantKey,
    baseUrl,
  };
}

export function isMidtransIrisConfigured(): boolean {
  return getMidtransIrisConfig() !== null;
}

export function buildIrisPayoutPayload(
  input: IrisPayoutRequest
): IrisPayoutPayload {
  const cleanNotes = input.notes
    .replace(/[^A-Za-z0-9 ._-]/g, " ")
    .trim()
    .slice(0, 100);

  return {
    payouts: [
      {
        beneficiary_name: input.beneficiaryName.trim().slice(0, 100),
        beneficiary_account: input.beneficiaryAccount
          .replace(/[^0-9]/g, "")
          .slice(0, 30),
        beneficiary_bank: input.beneficiaryBank,
        beneficiary_email: input.beneficiaryEmail.trim(),
        amount: String(Math.max(0, Math.round(input.amountIdr))),
        notes: cleanNotes || "Payout Kreiya",
      },
    ],
  };
}

export function computeIrisWebhookSignature(
  rawBody: string,
  merchantKey: string
): string {
  return crypto
    .createHash("sha512")
    .update(`${rawBody}${merchantKey}`)
    .digest("hex");
}

/**
 * Memverifikasi header `X-Iris-Signature` dari webhook Midtrans Iris
 * menggunakan `crypto.timingSafeEqual` agar aman dari timing attack.
 */
export function verifyIrisWebhookSignature(params: {
  rawBody: string;
  signatureHeader: string;
  merchantKey: string;
}): boolean {
  const expected = computeIrisWebhookSignature(
    params.rawBody,
    params.merchantKey
  );
  const a = Buffer.from(expected.toLowerCase(), "utf8");
  const b = Buffer.from(params.signatureHeader.trim().toLowerCase(), "utf8");

  if (a.length !== b.length) {
    return false;
  }

  return crypto.timingSafeEqual(a, b);
}

export type CreateIrisPayoutResult =
  | {
      ok: true;
      mode: "iris_sandbox" | "iris_production";
      referenceNo: string;
      status: string;
      payload: IrisPayoutPayload;
    }
  | {
      ok: false;
      configured: false;
      fallbackChannel: "MANUAL_ADMIN_TRANSFER";
      payload: IrisPayoutPayload;
      message: string;
    }
  | {
      ok: false;
      configured: true;
      /** true hanya bila Iris pasti menolak; false = uang mungkin tetap terkirim. */
      definitive: boolean;
      error: string;
      payload: IrisPayoutPayload;
    };

/**
 * Mengirim permintaan payout otomatis ke Midtrans Iris dengan header `X-Idempotency-Key`.
 * Dipanggil di luar transaksi database. Bila kredensial belum terpasang,
 * mengembalikan `configured: false` tanpa melempar galat.
 */
export async function createMidtransIrisPayout(
  input: IrisPayoutRequest
): Promise<CreateIrisPayoutResult> {
  const payload = buildIrisPayoutPayload(input);
  const cfg = getMidtransIrisConfig();

  if (!cfg) {
    return {
      ok: false,
      configured: false,
      fallbackChannel: "MANUAL_ADMIN_TRANSFER",
      payload,
      message:
        "Kredensial Midtrans Iris belum diisi di .env.local. Pilih kanal transfer manual admin.",
    };
  }

  const authHeader = Buffer.from(`${cfg.creatorApiKey}:`).toString("base64");

  try {
    const res = await fetch(`${cfg.baseUrl}/payouts`, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: `Basic ${authHeader}`,
        "X-Idempotency-Key": input.idempotencyKey,
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(20_000),
    });

    const data = (await res.json()) as {
      payouts?: Array<{ reference_no?: string; status?: string }>;
      error_message?: string;
    };

    const created = data.payouts?.[0];
    if (!res.ok || !created?.reference_no) {
      return {
        ok: false,
        configured: true,
        definitive: [400, 401, 403, 404, 422].includes(res.status),
        error:
          data.error_message ||
          `Midtrans Iris merespons HTTP ${res.status} saat membuat payout.`,
        payload,
      };
    }

    return {
      ok: true,
      mode: cfg.isProduction ? "iris_production" : "iris_sandbox",
      referenceNo: created.reference_no,
      status: created.status ?? "queued",
      payload,
    };
  } catch {
    return {
      ok: false,
      configured: true,
      definitive: false,
      error: "Gagal menghubungi API Midtrans Iris.",
      payload,
    };
  }
}
