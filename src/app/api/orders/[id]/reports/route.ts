import { NextResponse, type NextRequest } from "next/server";
import {
  checkRateLimit,
  getClientIdentifier,
  rateLimitExceededResponse,
} from "@/lib/security/rate-limit";
import { reportOrderIssue } from "@/lib/services/dispute";
import { getSessionAppUser } from "@/lib/services/order-access";
import { createOrderReportSchema } from "@/lib/validators/report";

/** POST /api/orders/[id]/reports: laporan masalah order, opsional membuka mediasi. */
export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const limit = checkRateLimit(`order-reports:${getClientIdentifier(request)}`, {
    limit: 8,
    windowMs: 60_000,
  });
  if (!limit.allowed) {
    return rateLimitExceededResponse(limit);
  }

  const { id } = await context.params;
  const rawBody: unknown = await request.json().catch(() => null);
  const parsed = createOrderReportSchema.safeParse({
    ...(typeof rawBody === "object" && rawBody !== null ? rawBody : {}),
    orderId: id,
  });
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Laporan tidak valid.",
      },
      { status: 400 }
    );
  }

  if (!process.env.DATABASE_URL?.trim()) {
    return NextResponse.json({
      ok: true,
      mode: "local_simulation",
      orderStatus: parsed.data.openDispute ? "DISPUTED" : null,
      message: parsed.data.openDispute
        ? "Simulasi: mediasi dibuka dan dana yang belum cair ditahan."
        : "Simulasi: laporan terkirim ke kurator.",
    });
  }

  const appUser = await getSessionAppUser();
  if (!appUser) {
    return NextResponse.json(
      { ok: false, error: "Silakan masuk terlebih dahulu." },
      { status: 401 }
    );
  }

  const result = await reportOrderIssue({
    actorUserId: appUser.id,
    input: parsed.data,
  });
  return result.ok
    ? NextResponse.json(result)
    : NextResponse.json(
        { ok: false, error: result.error },
        { status: result.httpStatus }
      );
}
