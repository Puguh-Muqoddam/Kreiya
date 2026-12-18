import crypto from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import {
  checkRateLimit,
  getClientIdentifier,
  rateLimitExceededResponse,
} from "@/lib/security/rate-limit";
import { getAppUserByAuthId } from "@/lib/services/auth";
import { isR2Configured, uploadProofBufferToR2 } from "@/lib/storage/r2";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const ALLOWED_PROOF_EXTENSIONS = new Set([
  ".psd",
  ".clip",
  ".sai",
  ".sai2",
  ".procreate",
  ".mp4",
  ".webm",
  ".png",
  ".jpg",
  ".jpeg",
  ".webp",
]);

const MAX_PROOF_BYTES = 25 * 1024 * 1024;
const ANTI_AI_HEADERS = {
  "X-Robots-Tag": "noai, noimageai",
  "Cache-Control": "private, no-store",
};

const proofMetaSchema = z.object({
  orderInvoice: z
    .string()
    .trim()
    .min(3, "Nomor invoice order wajib diisi.")
    .max(64, "Nomor invoice terlalu panjang."),
});

function extractExtension(filename: string): string {
  const idx = filename.lastIndexOf(".");
  if (idx < 0) return "";
  return filename.slice(idx).toLowerCase();
}

export async function POST(request: NextRequest) {
  const ip = getClientIdentifier(request);
  const limit = checkRateLimit(`proof-upload:${ip}`, {
    limit: 12,
    windowMs: 60_000,
  });
  if (!limit.allowed) {
    return rateLimitExceededResponse(limit);
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Format multipart/form-data tidak valid." },
      { status: 400, headers: ANTI_AI_HEADERS }
    );
  }

  const parsedMeta = proofMetaSchema.safeParse({
    orderInvoice: String(formData.get("orderInvoice") ?? ""),
  });

  if (!parsedMeta.success) {
    return NextResponse.json(
      {
        ok: false,
        error:
          parsedMeta.error.issues[0]?.message ??
          "Metadata invoice order tidak valid.",
      },
      { status: 400, headers: ANTI_AI_HEADERS }
    );
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json(
      { ok: false, error: "File bukti proses wajib dilampirkan." },
      { status: 400, headers: ANTI_AI_HEADERS }
    );
  }

  const ext = extractExtension(file.name);
  if (!ALLOWED_PROOF_EXTENSIONS.has(ext)) {
    return NextResponse.json(
      {
        ok: false,
        error:
          "Format bukti proses harus .psd, .clip, .sai, .procreate, .mp4, .webm, .png, .jpg, atau .webp.",
      },
      { status: 400, headers: ANTI_AI_HEADERS }
    );
  }

  if (file.size <= 0 || file.size > MAX_PROOF_BYTES) {
    return NextResponse.json(
      { ok: false, error: "Ukuran file bukti proses maksimal 25 MB." },
      { status: 400, headers: ANTI_AI_HEADERS }
    );
  }

  let creatorHandle = "arasati";
  const supabase = await createSupabaseServerClient();

  if (!supabase && isR2Configured()) {
    return NextResponse.json(
      {
        ok: false,
        error:
          "Supabase Auth wajib dikonfigurasi sebelum mengunggah bukti proses ke bucket privat R2 live.",
      },
      { status: 401, headers: ANTI_AI_HEADERS }
    );
  }

  if (supabase) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json(
        {
          ok: false,
          error: "Autentikasi diperlukan untuk mengunggah bukti proses.",
        },
        { status: 401, headers: ANTI_AI_HEADERS }
      );
    }
    if (process.env.DATABASE_URL) {
      try {
        const appUser = await getAppUserByAuthId(user.id);
        if (appUser?.username) {
          creatorHandle = appUser.username;
        }
      } catch {
        creatorHandle = user.id.slice(0, 12);
      }
    } else {
      creatorHandle = user.id.slice(0, 12);
    }
  }

  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const sha256Checksum = crypto
      .createHash("sha256")
      .update(buffer)
      .digest("hex");

    const upload = await uploadProofBufferToR2({
      orderInvoice: parsedMeta.data.orderInvoice,
      ownerHandle: creatorHandle,
      originalFilename: file.name,
      buffer,
      contentType: file.type || "application/octet-stream",
      retentionDays: 30,
    });

    return NextResponse.json(
      {
        ok: true,
        r2Uploaded: upload.ok,
        bucket: upload.bucket,
        objectKey: upload.objectKey,
        proofExpiresAt: upload.expiresAt.toISOString(),
        retentionDays: 30,
        byteLength: buffer.byteLength,
        sha256Checksum,
        message: upload.ok
          ? "Bukti proses berhasil diunggah ke bucket privat R2 dengan retensi otomatis 30 hari (UU PDP)."
          : "Validasi bukti proses & sidik jari SHA-256 berhasil (mode simulasi lokal; isi kredensial R2 di .env.local untuk penyimpanan privat nyata).",
      },
      { status: 200, headers: ANTI_AI_HEADERS }
    );
  } catch {
    return NextResponse.json(
      { ok: false, error: "Gagal memproses unggahan bukti proses." },
      { status: 500, headers: ANTI_AI_HEADERS }
    );
  }
}
