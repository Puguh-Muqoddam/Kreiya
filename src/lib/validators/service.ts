import { z } from "zod";

export const slotStatusSchema = z.enum(["OPEN", "WAITLIST", "FULL"]);

export const serviceFormSchema = z.object({
  id: z.string().optional(),
  title: z
    .string()
    .trim()
    .min(5, "Judul layanan minimal 5 karakter.")
    .max(100, "Judul layanan maksimal 100 karakter."),
  description: z
    .string()
    .trim()
    .min(15, "Deskripsi layanan minimal 15 karakter.")
    .max(1200, "Deskripsi maksimal 1.200 karakter."),
  categorySlug: z
    .string()
    .trim()
    .min(2, "Pilih kategori layanan."),
  basePrice: z.coerce
    .number()
    .int("Harga dasar harus berupa bilangan bulat Rupiah.")
    .min(50_000, "Harga dasar minimal Rp50.000.")
    .max(50_000_000, "Harga dasar maksimal Rp50.000.000."),
  slotStatus: slotStatusSchema.default("OPEN"),
  maxSlots: z.coerce
    .number()
    .int()
    .min(1, "Minimal 1 slot.")
    .max(20, "Maksimal 20 slot."),
  deliveryDaysEstimate: z.coerce
    .number()
    .int()
    .min(1, "Estimasi pengerjaan minimal 1 hari.")
    .max(90, "Estimasi pengerjaan maksimal 90 hari."),
  maxRevisions: z.coerce
    .number()
    .int()
    .min(0, "Minimal 0 revisi.")
    .max(10, "Maksimal 10 revisi."),
  commercialExtra: z.coerce
    .number()
    .int()
    .min(0)
    .max(20_000_000)
    .default(250_000),
  exclusiveExtra: z.coerce
    .number()
    .int()
    .min(0)
    .max(50_000_000)
    .default(1_200_000),
  tags: z
    .string()
    .optional()
    .transform((raw) =>
      raw
        ? raw
            .split(",")
            .map((t) => t.trim().toLowerCase().replace(/^#/, ""))
            .filter(Boolean)
            .slice(0, 6)
        : []
    ),
});

export const slotToggleSchema = z.object({
  serviceId: z.string().min(1),
  slotStatus: slotStatusSchema,
});

export const presignPortfolioSchema = z.object({
  filename: z
    .string()
    .trim()
    .min(1, "Nama file wajib diisi.")
    .max(180, "Nama file terlalu panjang."),
  contentType: z.enum(["image/jpeg", "image/png", "image/webp"], {
    message: "Format portofolio hanya mendukung JPEG, PNG, atau WebP.",
  }),
  fileSizeBytes: z.coerce
    .number()
    .int()
    .min(1, "Ukuran file tidak valid.")
    .max(10 * 1024 * 1024, "Ukuran file maksimal 10 MB."),
  bucketTarget: z.enum(["public", "private"]).default("public"),
});

export type ServiceFormInput = z.infer<typeof serviceFormSchema>;
export type PresignPortfolioInput = z.infer<typeof presignPortfolioSchema>;
