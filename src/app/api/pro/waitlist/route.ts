import { NextResponse, type NextRequest } from "next/server";
import {
  checkRateLimit,
  getClientIdentifier,
  rateLimitExceededResponse,
} from "@/lib/security/rate-limit";
import { submitKreatorProInterest } from "@/lib/services/showcase";
import { proInterestSchema } from "@/lib/validators/commercial";

export async function POST(request: NextRequest) {
  const ip = getClientIdentifier(request);
  const limit = checkRateLimit(`pro-waitlist:${ip}`, {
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
      { ok: false, error: "Format JSON permintaan Kreator Pro tidak valid." },
      { status: 400 }
    );
  }

  const parsed = proInterestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error:
          parsed.error.issues[0]?.message ??
          "Data permintaan Kreator Pro tidak valid.",
      },
      { status: 400 }
    );
  }

  try {
    const result = await submitKreatorProInterest(parsed.data);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    console.error("submitKreatorProInterest gagal", error);
    return NextResponse.json(
      {
        ok: false,
        error: "Data belum tersimpan karena gangguan sistem. Coba lagi sebentar lagi.",
      },
      { status: 500 }
    );
  }
}
