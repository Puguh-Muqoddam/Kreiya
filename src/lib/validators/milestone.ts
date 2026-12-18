import { z } from "zod";

const safeOptionalUrlSchema = z
  .string()
  .trim()
  .max(500, "URL lampiran terlalu panjang.")
  .refine(
    (val) =>
      val === "" ||
      val.startsWith("/") ||
      val.startsWith("https://") ||
      val.startsWith("http://"),
    "URL harus diawali https://, http://, atau path lokal /."
  );

export const submitMilestoneSchema = z
  .object({
    orderId: z.string().trim().min(1, "ID order wajib diisi."),
    milestoneId: z.string().trim().min(1, "ID milestone wajib diisi."),
    sequenceOrder: z.coerce.number().int().min(1).max(3),
    previewWatermarkedUrl: safeOptionalUrlSchema.optional().default(""),
    proofOfProcessKey: z
      .string()
      .trim()
      .max(300, "Kunci objek bukti proses terlalu panjang.")
      .optional()
      .default(""),
    note: z
      .string()
      .trim()
      .min(3, "Tambahkan catatan singkat progres minimal 3 karakter.")
      .max(600, "Catatan progres maksimal 600 karakter."),
  })
  .superRefine((data, ctx) => {
    if (data.sequenceOrder === 3 && !data.proofOfProcessKey) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["proofOfProcessKey"],
        message:
          "Milestone 3 (Final) wajib melampirkan bukti proses (Proof of Process) di bucket privat R2 sebelum dikirim.",
      });
    }
  });

export const reviewMilestoneSchema = z
  .object({
    orderId: z.string().trim().min(1, "ID order wajib diisi."),
    milestoneId: z.string().trim().min(1, "ID milestone wajib diisi."),
    sequenceOrder: z.coerce.number().int().min(1).max(3),
    decision: z.enum(["APPROVE", "REQUEST_REVISION"]),
    revisionNote: z
      .string()
      .trim()
      .max(600, "Catatan revisi maksimal 600 karakter.")
      .optional()
      .default(""),
  })
  .superRefine((data, ctx) => {
    if (
      data.decision === "REQUEST_REVISION" &&
      data.revisionNote.trim().length < 5
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["revisionNote"],
        message:
          "Tuliskan arahan revisi minimal 5 karakter agar kreator dapat memperbaikinya dengan jelas.",
      });
    }
  });

export const milestoneActionPayloadSchema = z.discriminatedUnion("action", [
  submitMilestoneSchema.extend({
    action: z.literal("SUBMIT"),
  }),
  reviewMilestoneSchema.extend({
    action: z.literal("REVIEW"),
  }),
]);

export const sendMessageSchema = z.object({
  orderId: z.string().trim().min(1, "ID order wajib diisi."),
  body: z
    .string()
    .trim()
    .min(1, "Pesan tidak boleh kosong.")
    .max(1500, "Pesan maksimal 1.500 karakter."),
  attachmentUrl: safeOptionalUrlSchema.optional().nullable(),
  senderRoleHint: z.enum(["BUYER", "ARTIST"]).optional(),
});

export type SubmitMilestoneInput = z.infer<typeof submitMilestoneSchema>;
export type ReviewMilestoneInput = z.infer<typeof reviewMilestoneSchema>;
export type MilestoneActionPayload = z.infer<typeof milestoneActionPayloadSchema>;
export type SendMessageInput = z.infer<typeof sendMessageSchema>;
