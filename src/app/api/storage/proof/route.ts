import { NextResponse, type NextRequest } from "next/server";
import {
  checkRateLimit,
  getClientIdentifier,
  rateLimitExceededResponse,
} from "@/lib/security/rate-limit";
import { getSessionAppUser } from "@/lib/services/order-access";
import { authorizeProofUpload } from "@/lib/services/proof";
import { createPresignedProofUpload } from "@/lib/storage/r2";
import { requestProofUploadSchema } from "@/lib/validators/proof";

const PRIVATE_HEADERS = {
  "X-Robots-Tag": "noai, noimageai",
  "Cache-Control": "private, no-store",
};

function fail(error: string, status: number) {
  return NextResponse.json({ ok: false, error }, { status, headers: PRIVATE_HEADERS });
}

/**
 * POST /api/storage/proof
 * Menerbitkan URL unggah sementara; browser mengirim file langsung ke bucket privat R2
 * sehingga tidak terkena batas body Vercel Functions (~4,5 MB).
 */
export async function POST(request: NextRequest) {
  const limit = checkRateLimit(`proof-upload:${getClientIdentifier(request)}`, {
    limit: 12,
    windowMs: 60_000,
  });
  if (!limit.allowed) {
    return rateLimitExceededResponse(limit);
  }

  const parsed = requestProofUploadSchema.safeParse(
    await request.json().catch(() => null)
  );
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Data unggahan tidak valid.", 400);
  }

  let invoiceNumber = parsed.data.orderInvoice;
  let ownerHandle = "arasati";

  if (process.env.DATABASE_URL?.trim()) {
    const appUser = await getSessionAppUser();
    if (!appUser) {
      return fail("Silakan masuk untuk mengunggah bukti proses.", 401);
    }
    const access = await authorizeProofUpload({
      orderIdOrInvoice: invoiceNumber,
      actorUserId: appUser.id,
    });
    if (!access.ok) return fail(access.error, access.httpStatus);
    invoiceNumber = access.invoiceNumber;
    ownerHandle = appUser.username;
  }

  const upload = await createPresignedProofUpload({
    orderInvoice: invoiceNumber,
    ownerHandle,
    originalFilename: parsed.data.filename,
    byteLength: parsed.data.byteLength,
    // Tanpa database tidak ada pemilik order yang bisa diverifikasi, jadi jangan buka R2
    simulate: !process.env.DATABASE_URL?.trim(),
  });

  return NextResponse.json(
    { ok: true, ...upload },
    { status: 200, headers: PRIVATE_HEADERS }
  );
}
