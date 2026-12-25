import { z } from "zod";

export const orderReportReasonSchema = z.enum([
  "SUSPECTED_AI_GENERATION",
  "COPYRIGHT_INFRINGEMENT",
  "GHOSTING_OR_DELAY",
  "PAYMENT_DISPUTE",
  "OTHER",
]);

export const createOrderReportSchema = z.object({
  orderId: z.string().trim().min(1, "ID order wajib diisi."),
  reason: orderReportReasonSchema,
  details: z
    .string()
    .trim()
    .min(20, "Ceritakan masalahnya minimal 20 karakter agar kurator bisa menilai.")
    .max(1500, "Penjelasan maksimal 1.500 karakter."),
  openDispute: z.boolean().default(false),
});

export type OrderReportReason = z.infer<typeof orderReportReasonSchema>;
export type CreateOrderReportInput = z.infer<typeof createOrderReportSchema>;
