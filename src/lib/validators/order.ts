import { z } from "zod";

export const licenseTierSchema = z.enum([
  "PERSONAL",
  "COMMERCIAL_STD",
  "EXCLUSIVE_BUYOUT",
]);

export const paymentMethodEstimateSchema = z.enum([
  "QRIS",
  "VIRTUAL_ACCOUNT",
  "EWALLET",
]);

export const createBriefSchema = z.object({
  serviceId: z.string().min(1, "ID layanan wajib ada."),
  projectTitle: z
    .string()
    .trim()
    .min(5, "Judul proyek minimal 5 karakter.")
    .max(120, "Judul proyek maksimal 120 karakter."),
  characterSummary: z
    .string()
    .trim()
    .min(20, "Deskripsi brief minimal 20 karakter agar kreator memahami kebutuhanmu.")
    .max(2500, "Deskripsi brief maksimal 2.500 karakter."),
  usageContext: z
    .string()
    .trim()
    .min(5, "Jelaskan rencana penggunaan karya (mis. foto profil, VTuber, kemasan UMKM).")
    .max(300, "Rencana penggunaan maksimal 300 karakter."),
  referenceNotes: z
    .string()
    .trim()
    .max(800, "Catatan referensi maksimal 800 karakter.")
    .optional()
    .or(z.literal("")),
  preferredDeadlineDays: z.coerce
    .number()
    .int()
    .min(3, "Tenggat minimal 3 hari.")
    .max(120, "Tenggat maksimal 120 hari."),
  licenseType: licenseTierSchema.default("PERSONAL"),
  paymentMethod: paymentMethodEstimateSchema.default("QRIS"),
  agreeHumanMadePolicy: z.literal("on", {
    message:
      "Kamu harus menyetujui kebijakan karya 100% Human-Made dan ketentuan lisensi Kreiya.",
  }),
});

export const orderEventSchema = z.enum([
  "ACCEPT_BRIEF",
  "REJECT_BRIEF",
  "MARK_FUNDED",
  "START_WORK",
  "COMPLETE_ORDER",
  "OPEN_DISPUTE",
  "RESOLVE_COMPLETE",
  "RESOLVE_CANCEL",
  "CANCEL",
]);

export const orderTransitionSchema = z.object({
  orderId: z.string().min(1, "ID order wajib diisi."),
  event: orderEventSchema,
  note: z.string().trim().max(400).optional(),
});

export type CreateBriefInput = z.infer<typeof createBriefSchema>;
export type OrderEvent = z.infer<typeof orderEventSchema>;
export type LicenseTier = z.infer<typeof licenseTierSchema>;
export type PaymentMethodEstimate = z.infer<typeof paymentMethodEstimateSchema>;
