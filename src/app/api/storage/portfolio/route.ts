import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getAppUserByAuthId } from "@/lib/services/auth";
import { isR2Configured, uploadProtectedBufferToR2 } from "@/lib/storage/r2";
import { processPortfolioImageWithWatermark } from "@/lib/storage/watermark";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_BYTES = 10 * 1024 * 1024;
const ANTI_AI_HEADERS = {
  "X-Robots-Tag": "noai, noimageai",
};

const portfolioTitleSchema = z
  .string()
  .trim()
  .min(1, "Judul karya wajib diisi.")
  .max(120, "Judul karya maksimal 120 karakter.");

export async function POST(request: NextRequest) {
  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Format multipart/form-data tidak valid." },
      { status: 400, headers: ANTI_AI_HEADERS }
    );
  }

  const file = formData.get("file");
  const parsedTitle = portfolioTitleSchema.safeParse(
    String(formData.get("title") ?? "Karya Portofolio")
  );

  if (!parsedTitle.success) {
    return NextResponse.json(
      {
        ok: false,
        error: parsedTitle.error.issues[0]?.message ?? "Judul karya tidak valid.",
      },
      { status: 400, headers: ANTI_AI_HEADERS }
    );
  }

  if (!(file instanceof File)) {
    return NextResponse.json(
      { ok: false, error: "File gambar wajib dilampirkan." },
      { status: 400, headers: ANTI_AI_HEADERS }
    );
  }

  if (!ALLOWED_TYPES.has(file.type)) {
    return NextResponse.json(
      { ok: false, error: "Format gambar harus JPEG, PNG, atau WebP." },
      { status: 400, headers: ANTI_AI_HEADERS }
    );
  }

  if (file.size <= 0 || file.size > MAX_BYTES) {
    return NextResponse.json(
      { ok: false, error: "Ukuran file maksimal 10 MB." },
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
          "Supabase Auth wajib dikonfigurasi sebelum mengunggah ke Cloudflare R2 live.",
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
        { ok: false, error: "Autentikasi diperlukan untuk mengunggah portofolio." },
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
    const arrayBuffer = await file.arrayBuffer();
    const processed = await processPortfolioImageWithWatermark(
      Buffer.from(arrayBuffer),
      creatorHandle
    );

    const upload = await uploadProtectedBufferToR2({
      ownerHandle: creatorHandle,
      filenameBase: parsedTitle.data || file.name.replace(/\.[^.]+$/, ""),
      buffer: processed.buffer,
      contentType: processed.mimeType,
      bucketTarget: "public",
    });

    return NextResponse.json(
      {
        ok: true,
        r2Uploaded: upload.ok,
        objectKey: upload.objectKey,
        publicUrl: upload.publicUrl,
        format: processed.mimeType,
        width: processed.width,
        height: processed.height,
        originalBytes: file.size,
        processedBytes: processed.byteLength,
        message: upload.ok
          ? "Karya berhasil dikonversi ke WebP ber-watermark dan diunggah ke Cloudflare R2."
          : "Konversi WebP + watermark sharp berhasil (mode pratinjau lokal; isi kredensial R2 di .env.local untuk menyimpan permanen ke bucket publik).",
      },
      { status: 200, headers: ANTI_AI_HEADERS }
    );
  } catch {
    return NextResponse.json(
      {
        ok: false,
        error: "Gagal memproses gambar menjadi WebP ber-watermark.",
      },
      { status: 500, headers: ANTI_AI_HEADERS }
    );
  }
}
