import crypto from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { runDailyOrderMaintenanceCron } from "@/lib/services/cron";

function verifyCronSecret(request: NextRequest): boolean {
  const expected = process.env.CRON_SECRET?.trim();
  const hasLiveDb = Boolean(process.env.DATABASE_URL?.trim());

  if (!expected) {
    // Pada database live, CRON_SECRET wajib diisi agar endpoint tidak bisa dipicu publik
    return !hasLiveDb;
  }

  const authHeader = request.headers.get("authorization") ?? "";
  const token = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : "";

  const a = Buffer.from(token);
  const b = Buffer.from(expected);
  if (a.length !== b.length) {
    return false;
  }

  return crypto.timingSafeEqual(a, b);
}

async function handleCron(request: NextRequest) {
  if (!verifyCronSecret(request)) {
    return NextResponse.json(
      { ok: false, error: "Unauthorized cron invocation." },
      { status: 401 }
    );
  }

  try {
    const summary = await runDailyOrderMaintenanceCron();
    return NextResponse.json(summary, { status: 200 });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Gagal menjalankan job pemeliharaan order." },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  return handleCron(request);
}

export async function POST(request: NextRequest) {
  return handleCron(request);
}
