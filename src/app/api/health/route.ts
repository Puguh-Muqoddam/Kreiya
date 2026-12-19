import { NextResponse, type NextRequest } from "next/server";
import { evaluatePlatformReadiness } from "@/lib/config/readiness";
import { prisma } from "@/lib/db/prisma";
import {
  checkRateLimit,
  getClientIdentifier,
  rateLimitExceededResponse,
} from "@/lib/security/rate-limit";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const ip = getClientIdentifier(request);
  const limit = checkRateLimit(`health:${ip}`, {
    limit: 60,
    windowMs: 60_000,
  });
  if (!limit.allowed) {
    return rateLimitExceededResponse(limit);
  }

  const readiness = evaluatePlatformReadiness();
  let dbReachable: boolean | null = null;

  if (process.env.DATABASE_URL?.trim()) {
    try {
      await prisma.$queryRaw`SELECT 1`;
      dbReachable = true;
    } catch {
      dbReachable = false;
    }
  }

  return NextResponse.json(
    {
      ok: true,
      service: "kreiya-web",
      mode: readiness.overallMode,
      midtransEnvironment: readiness.midtransEnvironment,
      requiredReady: `${readiness.requiredReadyCount}/${readiness.requiredTotalCount}`,
      dbReachable,
      subsystems: readiness.subsystems.map((sub) => ({
        id: sub.id,
        label: sub.label,
        requiredForLaunch: sub.requiredForLaunch,
        configured: sub.configured,
        presentCount: sub.presentCount,
        totalCount: sub.totalCount,
        modeLabel: sub.modeLabel,
      })),
      timestamp: new Date().toISOString(),
    },
    {
      status: 200,
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    }
  );
}
