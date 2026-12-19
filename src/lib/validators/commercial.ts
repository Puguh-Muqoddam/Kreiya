import { z } from "zod";

const handleSchema = z
  .string()
  .trim()
  .transform((v) => v.replace(/^@+/, "").toLowerCase())
  .refine(
    (v) => /^[a-z0-9._]{3,20}$/.test(v),
    "Handle kreator harus 3 sampai 20 karakter (huruf kecil, angka, titik, atau garis bawah)."
  );

const optionalSafeUrlSchema = z
  .string()
  .trim()
  .max(400, "Tautan portofolio terlalu panjang.")
  .refine(
    (val) =>
      val === "" ||
      val.startsWith("/") ||
      val.startsWith("https://") ||
      val.startsWith("http://"),
    "Tautan portofolio harus diawali https://, http://, atau path lokal /."
  );

export const challengeTrackEnum = z.enum([
  "NUSANTARA_KONTEMPORER",
  "KARAKTER_ORISINAL",
  "CERITA_VISUAL",
]);

export const challengeRegistrationSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Nama lengkap atau nama pena minimal 2 karakter.")
    .max(80, "Nama maksimal 80 karakter."),
  creatorHandle: handleSchema,
  email: z.string().trim().email("Alamat email tidak valid."),
  themeTrack: challengeTrackEnum,
  portfolioUrl: optionalSafeUrlSchema.optional().default(""),
  conceptSummary: z
    .string()
    .trim()
    .min(15, "Jelaskan konsep karyamu secara singkat (minimal 15 karakter).")
    .max(500, "Ringkasan konsep maksimal 500 karakter."),
  humanMadeConfirmed: z
    .boolean()
    .refine(
      (val) => val === true,
      "Kamu wajib menyetujui komitmen karya 100% human-made dan kesediaan melampirkan bukti proses."
    ),
});

export const proBillingCycleEnum = z.enum(["MONTHLY", "ANNUAL"]);

export const proFeatureEnum = z.enum([
  "FEATURED_SLOT",
  "CUSTOM_DOMAIN",
  "PRIORITY_CURATOR",
  "PORTFOLIO_ANALYTICS",
]);

export const proInterestSchema = z.object({
  creatorHandle: handleSchema,
  email: z.string().trim().email("Alamat email tidak valid."),
  billingCycle: proBillingCycleEnum,
  monthlyCommissionVolume: z.enum(["1_3", "4_8", "9_PLUS"]),
  desiredFeatures: z
    .array(proFeatureEnum)
    .min(1, "Pilih minimal satu fitur Kreator Pro yang paling kamu butuhkan."),
});

export type ChallengeTrack = z.infer<typeof challengeTrackEnum>;
export type ChallengeRegistrationInput = z.infer<
  typeof challengeRegistrationSchema
>;
export type ProBillingCycle = z.infer<typeof proBillingCycleEnum>;
export type ProFeatureKey = z.infer<typeof proFeatureEnum>;
export type ProInterestInput = z.infer<typeof proInterestSchema>;
