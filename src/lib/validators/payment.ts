import { z } from "zod";
import { paymentMethodEstimateSchema } from "@/lib/validators/order";

export const createCheckoutSchema = z.object({
  orderId: z.string().trim().min(1, "ID order atau nomor invoice wajib diisi."),
  paymentMethod: paymentMethodEstimateSchema.default("QRIS"),
});

export const midtransTransactionStatusSchema = z.enum([
  "capture",
  "settlement",
  "pending",
  "deny",
  "cancel",
  "expire",
  "failure",
  "refund",
  "partial_refund",
  "chargeback",
  "partial_chargeback",
  "authorize",
]);

export const midtransFraudStatusSchema = z.enum([
  "accept",
  "challenge",
  "deny",
]);

export const midtransWebhookSchema = z.object({
  order_id: z.string().trim().min(1, "order_id Midtrans wajib ada."),
  transaction_id: z.string().trim().min(1, "transaction_id Midtrans wajib ada."),
  status_code: z.string().trim().min(1, "status_code Midtrans wajib ada."),
  gross_amount: z
    .string()
    .trim()
    .regex(/^\d+(?:\.\d{1,2})?$/, "Format gross_amount tidak valid."),
  transaction_status: midtransTransactionStatusSchema,
  fraud_status: midtransFraudStatusSchema.optional(),
  payment_type: z.string().trim().optional(),
  signature_key: z
    .string()
    .trim()
    .regex(/^[a-fA-F0-9]{128}$/, "signature_key harus berupa SHA-512 hex 128 karakter."),
  settlement_time: z.string().trim().optional(),
  transaction_time: z.string().trim().optional(),
  currency: z.string().trim().optional(),
});

export type CreateCheckoutInput = z.infer<typeof createCheckoutSchema>;
export type MidtransWebhookPayload = z.infer<typeof midtransWebhookSchema>;
