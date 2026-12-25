import { z } from "zod";

export const MAX_PROOF_BYTES = 25 * 1024 * 1024;

export const requestProofUploadSchema = z.object({
  orderInvoice: z
    .string()
    .trim()
    .min(3, "Nomor invoice order wajib diisi.")
    .max(64, "Nomor invoice terlalu panjang."),
  filename: z
    .string()
    .trim()
    .max(255, "Nama file terlalu panjang.")
    .regex(
      /\.(psd|clip|sai|sai2|procreate|mp4|webm|png|jpe?g|webp)$/i,
      "Format bukti proses harus .psd, .clip, .sai, .procreate, .mp4, .webm, .png, .jpg, atau .webp."
    ),
  byteLength: z
    .number()
    .int()
    .positive("File bukti proses kosong.")
    .max(MAX_PROOF_BYTES, "Ukuran file bukti proses maksimal 25 MB."),
});
