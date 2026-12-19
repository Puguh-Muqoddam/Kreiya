import { z } from "zod";

export const verifyArtistSchema = z.object({
  action: z.literal("VERIFY_ARTIST"),
  artistProfileId: z.string().trim().min(1, "ID profil kreator wajib diisi."),
  decision: z.enum(["APPROVE", "REJECT", "SUSPEND"]),
  note: z
    .string()
    .trim()
    .min(3, "Tambahkan catatan keputusan kurator minimal 3 karakter.")
    .max(500, "Catatan maksimal 500 karakter."),
});

export const resolveReportSchema = z.object({
  action: z.literal("RESOLVE_REPORT"),
  reportId: z.string().trim().min(1, "ID laporan wajib diisi."),
  decision: z.enum(["RESOLVED", "DISMISSED"]),
  resolutionNote: z
    .string()
    .trim()
    .min(5, "Catatan penyelesaian laporan minimal 5 karakter.")
    .max(600, "Catatan maksimal 600 karakter."),
});

export const resolveDisputeSchema = z.object({
  action: z.literal("RESOLVE_DISPUTE"),
  orderId: z.string().trim().min(1, "ID order sengketa wajib diisi."),
  decision: z.enum(["RESOLVE_COMPLETE", "RESOLVE_CANCEL"]),
  resolutionNote: z
    .string()
    .trim()
    .min(5, "Catatan keputusan mediasi minimal 5 karakter.")
    .max(600, "Catatan maksimal 600 karakter."),
});

export const recordManualPayoutSchema = z.object({
  action: z.literal("RECORD_PAYOUT"),
  creatorUserId: z.string().trim().min(1, "ID kreator wajib diisi."),
  amountIdr: z.coerce
    .number()
    .int("Nominal penarikan harus bilangan bulat Rupiah.")
    .min(50_000, "Minimal penarikan dana adalah Rp50.000.")
    .max(250_000_000, "Nominal penarikan melebihi batas satu transaksi."),
  bankReference: z
    .string()
    .trim()
    .min(4, "Nomor referensi transfer bank/e-wallet wajib diisi.")
    .max(80, "Nomor referensi maksimal 80 karakter."),
  note: z
    .string()
    .trim()
    .max(400, "Catatan maksimal 400 karakter.")
    .optional()
    .default(""),
});

export const triageB2BSchema = z.object({
  action: z.literal("TRIAGE_B2B"),
  inquiryId: z.string().trim().min(1, "ID pengajuan B2B wajib diisi."),
  status: z.enum(["MATCHING_CREATOR", "QUOTED", "CLOSED"]),
  assignedCreatorHandle: z
    .string()
    .trim()
    .max(40, "Handle kreator terlalu panjang.")
    .optional()
    .default(""),
  curatorNote: z
    .string()
    .trim()
    .min(5, "Tambahkan catatan pencocokan B2B minimal 5 karakter.")
    .max(500, "Catatan maksimal 500 karakter."),
});

export const curatorActionSchema = z.discriminatedUnion("action", [
  verifyArtistSchema,
  resolveReportSchema,
  resolveDisputeSchema,
  recordManualPayoutSchema,
  triageB2BSchema,
]);

export type CuratorActionInput = z.infer<typeof curatorActionSchema>;
