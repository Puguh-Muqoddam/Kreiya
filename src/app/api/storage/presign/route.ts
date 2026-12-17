import { NextResponse, type NextRequest } from "next/server";
import { getAppUserByAuthId } from "@/lib/services/auth";
import { createPresignedUploadUrl, isR2Configured } from "@/lib/storage/r2";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { presignPortfolioSchema } from "@/lib/validators/service";

const ANTI_AI_HEADERS = {
  "X-Robots-Tag": "noai, noimageai",
};

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Payload JSON tidak valid." },
      { status: 400, headers: ANTI_AI_HEADERS }
    );
  }

  const parsed = presignPortfolioSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Validasi upload gagal.",
      },
      { status: 400, headers: ANTI_AI_HEADERS }
    );
  }

  let ownerHandle = "demo-kreator";
  const supabase = await createSupabaseServerClient();

  if (!supabase && isR2Configured()) {
    return NextResponse.json(
      {
        ok: false,
        error:
          "Supabase Auth wajib dikonfigurasi sebelum menerbitkan presigned URL ke R2 live.",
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
        { ok: false, error: "Silakan masuk terlebih dahulu untuk mengunggah." },
        { status: 401, headers: ANTI_AI_HEADERS }
      );
    }
    if (process.env.DATABASE_URL) {
      try {
        const appUser = await getAppUserByAuthId(user.id);
        if (appUser?.username) {
          ownerHandle = appUser.username;
        }
      } catch {
        ownerHandle = user.id.slice(0, 12);
      }
    } else {
      ownerHandle = user.id.slice(0, 12);
    }
  }

  const result = await createPresignedUploadUrl({
    ownerHandle,
    filename: parsed.data.filename,
    contentType: parsed.data.contentType,
    bucketTarget: parsed.data.bucketTarget,
  });

  if (!result.ok) {
    return NextResponse.json(
      {
        ok: false,
        configured: false,
        objectKey: result.objectKey,
        error: result.message,
      },
      { status: 503, headers: ANTI_AI_HEADERS }
    );
  }

  return NextResponse.json(result, { status: 200, headers: ANTI_AI_HEADERS });
}
