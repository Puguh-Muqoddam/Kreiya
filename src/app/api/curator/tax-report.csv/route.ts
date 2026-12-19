import { NextResponse, type NextRequest } from "next/server";
import { UserRole } from "@prisma/client";
import {
  checkRateLimit,
  getClientIdentifier,
  rateLimitExceededResponse,
} from "@/lib/security/rate-limit";
import {
  buildAgentModelTaxCsv,
  getUnitEconomicsReport,
} from "@/lib/services/analytics";
import { getAppUserByAuthId } from "@/lib/services/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const ip = getClientIdentifier(request);
  const limit = checkRateLimit(`tax-csv:${ip}`, {
    limit: 15,
    windowMs: 60_000,
  });
  if (!limit.allowed) {
    return rateLimitExceededResponse(limit);
  }

  const hasLiveDb = Boolean(process.env.DATABASE_URL?.trim());
  if (hasLiveDb) {
    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return NextResponse.json(
        { ok: false, error: "Supabase Auth diperlukan untuk mengunduh laporan pajak." },
        { status: 401 }
      );
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json(
        { ok: false, error: "Silakan masuk sebagai kurator atau admin." },
        { status: 401 }
      );
    }

    const appUser = await getAppUserByAuthId(user.id);
    if (
      !appUser ||
      (appUser.role !== UserRole.CURATOR && appUser.role !== UserRole.ADMIN)
    ) {
      return NextResponse.json(
        { ok: false, error: "Akses ditolak. Khusus CURATOR atau ADMIN." },
        { status: 403 }
      );
    }
  }

  const report = await getUnitEconomicsReport();
  const csv = buildAgentModelTaxCsv(report);
  const dateStamp = report.generatedAtIso.slice(0, 10);

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="Kreiya-Laporan-Pajak-Agent-Model-${dateStamp}.csv"`,
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex, noai, noimageai",
    },
  });
}
