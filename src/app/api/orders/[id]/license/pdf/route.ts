import { NextResponse, type NextRequest } from "next/server";
import { generateLicenseCertificatePdf } from "@/lib/license/pdf";
import {
  checkRateLimit,
  getClientIdentifier,
  rateLimitExceededResponse,
} from "@/lib/security/rate-limit";
import { getAppUserByAuthId } from "@/lib/services/auth";
import { getOrIssueOrderLicense } from "@/lib/services/license";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const ip = getClientIdentifier(request);
  const limit = checkRateLimit(`license-pdf:${ip}`, {
    limit: 20,
    windowMs: 60_000,
  });
  if (!limit.allowed) {
    return rateLimitExceededResponse(limit);
  }

  const { id: routeOrderId } = await context.params;
  const shaOverride = request.nextUrl.searchParams.get("sha256");

  const hasLiveDb = Boolean(process.env.DATABASE_URL?.trim());
  let requesterUserId: string | undefined;
  let requesterRole:
    | "BUYER"
    | "ARTIST"
    | "B2B_CLIENT"
    | "CURATOR"
    | "ADMIN"
    | undefined;

  if (hasLiveDb) {
    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return NextResponse.json(
        { ok: false, error: "Supabase Auth diperlukan untuk mengunduh lisensi." },
        { status: 401 }
      );
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json(
        { ok: false, error: "Silakan masuk untuk mengunduh sertifikat lisensi." },
        { status: 401 }
      );
    }

    const appUser = await getAppUserByAuthId(user.id);
    if (!appUser) {
      return NextResponse.json(
        { ok: false, error: "Profil pengguna tidak ditemukan." },
        { status: 403 }
      );
    }

    requesterUserId = appUser.id;
    requesterRole = appUser.role;
  }

  const result = await getOrIssueOrderLicense({
    orderIdOrInvoice: routeOrderId,
    requesterUserId,
    requesterRole,
    artworkSha256Override: hasLiveDb ? null : shaOverride,
  });

  if (!result.ok) {
    return NextResponse.json(
      { ok: false, error: result.error },
      { status: result.httpStatus }
    );
  }

  const pdfBuffer = generateLicenseCertificatePdf(result.certificate);
  const safeFile = result.certificate.invoiceNumber.replace(/[^A-Za-z0-9-_]/g, "");

  return new NextResponse(new Uint8Array(pdfBuffer), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="Sertifikat-Lisensi-${safeFile}.pdf"`,
      "Content-Length": String(pdfBuffer.byteLength),
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noai, noimageai",
      "X-Kreiya-Certificate-Id": result.certificate.certificateId,
      "X-Kreiya-Artwork-SHA256": result.certificate.sha256ArtworkHash,
    },
  });
}
