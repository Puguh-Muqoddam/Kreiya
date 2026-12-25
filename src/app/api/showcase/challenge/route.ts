import { NextResponse, type NextRequest } from "next/server";
import {
  checkRateLimit,
  getClientIdentifier,
  rateLimitExceededResponse,
} from "@/lib/security/rate-limit";
import { registerCreativeChallenge } from "@/lib/services/showcase";
import { challengeRegistrationSchema } from "@/lib/validators/commercial";

export async function POST(request: NextRequest) {
  const ip = getClientIdentifier(request);
  const limit = checkRateLimit(`showcase-challenge:${ip}`, {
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
      { ok: false, error: "Format JSON pendaftaran tidak valid." },
      { status: 400 }
    );
  }

  const parsed = challengeRegistrationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error:
          parsed.error.issues[0]?.message ??
          "Data pendaftaran tantangan belum lengkap.",
      },
      { status: 400 }
    );
  }

  try {
    const result = await registerCreativeChallenge(parsed.data);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    console.error("registerCreativeChallenge gagal", error);
    return NextResponse.json(
      {
        ok: false,
        error: "Data belum tersimpan karena gangguan sistem. Coba lagi sebentar lagi.",
      },
      { status: 500 }
    );
  }
}
