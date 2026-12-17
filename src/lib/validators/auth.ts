import { z } from "zod";

export const onboardingRoleSchema = z.enum(["BUYER", "ARTIST"]);

export const onboardingSchema = z.object({
  role: onboardingRoleSchema,
  fullName: z
    .string()
    .trim()
    .min(2, "Nama lengkap minimal 2 karakter.")
    .max(80, "Nama lengkap maksimal 80 karakter."),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .transform((val) => val.replace(/^@/, ""))
    .pipe(
      z
        .string()
        .min(3, "Handle minimal 3 karakter.")
        .max(20, "Handle maksimal 20 karakter.")
        .regex(
          /^[a-z0-9._]+$/,
          "Handle hanya boleh berisi huruf kecil, angka, titik, atau garis bawah."
        )
    ),
  bio: z
    .string()
    .trim()
    .max(300, "Bio maksimal 300 karakter.")
    .optional()
    .or(z.literal("")),
  culturalSpecialty: z
    .string()
    .trim()
    .max(120, "Spesialisasi maksimal 120 karakter.")
    .optional()
    .or(z.literal("")),
});

export type OnboardingInput = z.infer<typeof onboardingSchema>;
