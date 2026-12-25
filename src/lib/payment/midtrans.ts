import crypto from "node:crypto";
import type { PaymentMethodEstimate } from "@/lib/validators/order";

export interface MidtransConfig {
  isProduction: boolean;
  serverKey: string;
  clientKey: string;
  snapApiUrl: string;
  snapScriptUrl: string;
}

export interface MidtransSnapItemDetail {
  id: string;
  name: string;
  price: number;
  quantity: number;
}

export interface MidtransSnapRequestPayload {
  transaction_details: {
    order_id: string;
    gross_amount: number;
  };
  item_details: MidtransSnapItemDetail[];
  enabled_payments: string[];
  customer_details: {
    first_name: string;
    email: string;
  };
  callbacks?: {
    finish: string;
  };
}

export type CreateSnapResult =
  | {
      ok: true;
      configured: true;
      mode: "sandbox" | "production";
      token: string;
      redirectUrl: string;
      snapScriptUrl: string;
      clientKey: string;
      payload: MidtransSnapRequestPayload;
    }
  | {
      ok: false;
      configured: false;
      mode: "local_simulation";
      message: string;
      payload: MidtransSnapRequestPayload;
    }
  | {
      ok: false;
      configured: true;
      mode: "sandbox" | "production";
      message: string;
      payload: MidtransSnapRequestPayload;
    };

export function getMidtransConfig(): MidtransConfig | null {
  const serverKey = process.env.MIDTRANS_SERVER_KEY?.trim();
  const clientKey = process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY?.trim() ?? "";

  if (!serverKey) {
    return null;
  }

  const isProduction = process.env.MIDTRANS_IS_PRODUCTION === "true";

  return {
    isProduction,
    serverKey,
    clientKey,
    snapApiUrl: isProduction
      ? "https://app.midtrans.com/snap/v1/transactions"
      : "https://app.sandbox.midtrans.com/snap/v1/transactions",
    snapScriptUrl: isProduction
      ? "https://app.midtrans.com/snap/snap.js"
      : "https://app.sandbox.midtrans.com/snap/snap.js",
  };
}

export function isMidtransConfigured(): boolean {
  return getMidtransConfig() !== null;
}

/**
 * Menghitung signature SHA-512 resmi Midtrans:
 * SHA512(order_id + status_code + gross_amount + SERVER_KEY)
 */
export function computeMidtransSignature(params: {
  orderId: string;
  statusCode: string;
  grossAmount: string;
  serverKey: string;
}): string {
  const raw = `${params.orderId}${params.statusCode}${params.grossAmount}${params.serverKey}`;
  return crypto.createHash("sha512").update(raw, "utf8").digest("hex");
}

/**
 * Verifikasi SHA-512 signature webhook Midtrans secara constant-time (anti timing attack).
 */
export function verifyMidtransSignature(params: {
  orderId: string;
  statusCode: string;
  grossAmount: string;
  signatureKey: string;
  serverKey: string;
}): boolean {
  if (!/^[a-fA-F0-9]{128}$/.test(params.signatureKey)) {
    return false;
  }

  const expectedHex = computeMidtransSignature({
    orderId: params.orderId,
    statusCode: params.statusCode,
    grossAmount: params.grossAmount,
    serverKey: params.serverKey,
  });

  const expectedBuf = Buffer.from(expectedHex, "hex");
  const receivedBuf = Buffer.from(params.signatureKey.toLowerCase(), "hex");

  if (expectedBuf.length !== receivedBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuf, receivedBuf);
}

function mapEnabledPayments(method: PaymentMethodEstimate): string[] {
  if (method === "VIRTUAL_ACCOUNT") {
    return ["bca_va", "bni_va", "bri_va", "echannel", "permata_va", "cimb_va"];
  }
  if (method === "EWALLET") {
    return ["gopay", "shopeepay"];
  }
  return ["other_qris", "gopay"];
}

function truncateItemName(name: string): string {
  return name.trim().slice(0, 50);
}

/**
 * Menyusun payload Snap Midtrans sesuai model Hybrid Margin-First (ADR-001):
 * - Item 1: Komisi + Lisensi (ESCROW_HOLD pass-through)
 * - Item 2: Biaya Layanan Pembeli 3% min Rp3.000 (BUYER_SERVICE_FEE)
 * - Item 3: Biaya Metode Pembayaran Midtrans (PG_MDR_PASSTHROUGH)
 */
export function buildMidtransSnapPayload(params: {
  midtransOrderId: string;
  serviceTitle: string;
  licenseLabel: string;
  subtotalCommission: number;
  buyerServiceFee: number;
  pgMdrFee: number;
  paymentMethod: PaymentMethodEstimate;
  buyerName: string;
  buyerEmail: string;
  finishUrl?: string;
}): MidtransSnapRequestPayload {
  const commissionPrice = Math.max(0, Math.round(params.subtotalCommission));
  const serviceFeePrice = Math.max(0, Math.round(params.buyerServiceFee));
  const mdrPrice = Math.max(0, Math.round(params.pgMdrFee));

  const itemDetails: MidtransSnapItemDetail[] = [
    {
      id: "ESCROW-COMMISSION",
      name: truncateItemName(`${params.serviceTitle} (${params.licenseLabel})`),
      price: commissionPrice,
      quantity: 1,
    },
    {
      id: "BUYER-SERVICE-FEE",
      name: "Biaya Layanan Pembeli Kreiya (3%)",
      price: serviceFeePrice,
      quantity: 1,
    },
  ];

  if (mdrPrice > 0) {
    itemDetails.push({
      id: "PG-MDR-PASSTHROUGH",
      name: truncateItemName(`Biaya Pembayaran Midtrans (${params.paymentMethod})`),
      price: mdrPrice,
      quantity: 1,
    });
  }

  const grossAmount = itemDetails.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  return {
    transaction_details: {
      order_id: params.midtransOrderId,
      gross_amount: grossAmount,
    },
    item_details: itemDetails,
    enabled_payments: mapEnabledPayments(params.paymentMethod),
    customer_details: {
      first_name: params.buyerName.slice(0, 60) || "Pembeli Kreiya",
      email: params.buyerEmail || "pembeli@kreiya.local",
    },
    ...(params.finishUrl
      ? {
          callbacks: {
            finish: params.finishUrl,
          },
        }
      : {}),
  };
}

export async function createMidtransSnapTransaction(
  payload: MidtransSnapRequestPayload
): Promise<CreateSnapResult> {
  const cfg = getMidtransConfig();

  if (!cfg) {
    return {
      ok: false,
      configured: false,
      mode: "local_simulation",
      message:
        "Kredensial MIDTRANS_SERVER_KEY belum diisi di .env.local. Payload Snap siap dipakai pada mode simulasi lokal.",
      payload,
    };
  }

  const authHeader = Buffer.from(`${cfg.serverKey}:`, "utf8").toString("base64");

  try {
    const res = await fetch(cfg.snapApiUrl, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: `Basic ${authHeader}`,
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(20_000),
    });

    const json = (await res.json().catch(() => null)) as
      | { token?: string; redirect_url?: string; error_messages?: string[] }
      | null;

    if (!res.ok || !json?.token || !json?.redirect_url) {
      return {
        ok: false,
        configured: true,
        mode: cfg.isProduction ? "production" : "sandbox",
        message:
          json?.error_messages?.[0] ??
          `Midtrans Snap gagal membuat transaksi (HTTP ${res.status}).`,
        payload,
      };
    }

    return {
      ok: true,
      configured: true,
      mode: cfg.isProduction ? "production" : "sandbox",
      token: json.token,
      redirectUrl: json.redirect_url,
      snapScriptUrl: cfg.snapScriptUrl,
      clientKey: cfg.clientKey,
      payload,
    };
  } catch {
    return {
      ok: false,
      configured: true,
      mode: cfg.isProduction ? "production" : "sandbox",
      message: "Tidak dapat terhubung ke API Midtrans Snap saat ini.",
      payload,
    };
  }
}
