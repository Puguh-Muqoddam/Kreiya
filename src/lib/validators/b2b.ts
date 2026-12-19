import { z } from "zod";

export const createB2BInquirySchema = z.object({
  organizationName: z
    .string()
    .trim()
    .min(2, "Nama perusahaan, UMKM, atau agensi minimal 2 karakter.")
    .max(100, "Nama organisasi maksimal 100 karakter."),
  organizationType: z.enum(["UMKM", "AGENSI", "KORPORASI", "INSTANSI"]),
  contactName: z
    .string()
    .trim()
    .min(2, "Nama penanggung jawab minimal 2 karakter.")
    .max(80, "Nama kontak maksimal 80 karakter."),
  contactEmail: z.string().trim().email("Alamat email kerja tidak valid."),
  contactPhone: z
    .string()
    .trim()
    .max(24, "Nomor WhatsApp/telepon terlalu panjang.")
    .optional()
    .default(""),
  assetType: z.enum([
    "BRAND_MASCOT",
    "PACKAGING_ART",
    "CAMPAIGN_KEY_VISUAL",
    "VTUBER_CORPORATE",
  ]),
  assetCount: z.coerce
    .number()
    .int("Jumlah aset harus bilangan bulat.")
    .min(1, "Minimal 1 aset.")
    .max(50, "Maksimal 50 aset per pengajuan awal."),
  licenseType: z.enum(["COMMERCIAL_STD", "EXCLUSIVE_BUYOUT"]),
  targetDeadlineDays: z.coerce
    .number()
    .int("Target tenggat harus dalam satuan hari.")
    .min(7, "Target tenggat minimal 7 hari kerja.")
    .max(120, "Target tenggat maksimal 120 hari kerja."),
  needNda: z.boolean().default(false),
  projectBrief: z
    .string()
    .trim()
    .min(20, "Jelaskan kebutuhan proyek minimal 20 karakter.")
    .max(1500, "Ringkasan proyek maksimal 1.500 karakter."),
});

export type CreateB2BInquiryInput = z.infer<typeof createB2BInquirySchema>;
