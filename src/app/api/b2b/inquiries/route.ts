import { NextResponse, type NextRequest } from "next/server";
import {
  checkRateLimit,
  getClientIdentifier,
  rateLimitExceededResponse,
} from "@/lib/security/rate-limit";
import { createB2BManagedInquiry } from "@/lib/services/b2b";
import { createB2BInquirySchema } from "@/lib/validators/b2b";

export async function POST(request: NextRequest) {
  const ip = getClientIdentifier(request);
  const limit = checkRateLimit(`b2b-inquiry:${ip}`, {
    limit: 10,
    windowMs: 60_000,
  });
  if (!limit.allowed) {
    return rateLimitExceededResponse(limit);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Payload JSON permintaan B2B tidak valid." },
      { status: 400 }
    );
  }

  const parsed = createB2BInquirySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error:
          parsed.error.issues[0]?.message ??
          "Data pengajuan proyek B2B belum lengkap.",
      },
      { status: 400 }
    );
  }

  try {
    const result = await createB2BManagedInquiry(parsed.data);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    console.error("createB2BManagedInquiry gagal", error);
    return NextResponse.json(
      {
        ok: false,
        error: "Data belum tersimpan karena gangguan sistem. Coba lagi sebentar lagi.",
      },
      { status: 500 }
    );
  }
}
