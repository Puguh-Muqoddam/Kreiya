import { NextResponse, type NextRequest } from "next/server";
import { UserRole } from "@prisma/client";
import {
  checkRateLimit,
  getClientIdentifier,
  rateLimitExceededResponse,
} from "@/lib/security/rate-limit";
import { getAppUserByAuthId } from "@/lib/services/auth";
import { triageB2BInquiryLocal } from "@/lib/services/b2b";
import {
  executeCuratorActionLive,
  generateBadgeSerialNumber,
} from "@/lib/services/curator";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { curatorActionSchema } from "@/lib/validators/curator";

export async function POST(request: NextRequest) {
  const ip = getClientIdentifier(request);
  const limit = checkRateLimit(`curator-actions:${ip}`, {
    limit: 30,
    windowMs: 60_000,
  });
  if (!limit.allowed) {
    return rateLimitExceededResponse(limit);
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Payload JSON aksi kurator tidak valid." },
      { status: 400 }
    );
  }

  const parsed = curatorActionSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error:
          parsed.error.issues[0]?.message ?? "Data aksi kurator tidak valid.",
      },
      { status: 400 }
    );
  }

  const input = parsed.data;
  const hasLiveDb = Boolean(process.env.DATABASE_URL?.trim());

  if (hasLiveDb) {
    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return NextResponse.json(
        { ok: false, error: "Supabase Auth diperlukan untuk aksi kurator live." },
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
        {
          ok: false,
          error: "Akses ditolak. Hanya akun berizin CURATOR atau ADMIN yang diperbolehkan.",
        },
        { status: 403 }
      );
    }

    const result = await executeCuratorActionLive({
      curatorUserId: appUser.id,
      input,
    });

    if (!result.ok) {
      return NextResponse.json(
        { ok: false, error: result.error },
        { status: result.httpStatus }
      );
    }

    return NextResponse.json(result, { status: 200 });
  }

  // Mode simulasi lokal saat Supabase dikesampingkan
  if (input.action === "VERIFY_ARTIST") {
    const serial =
      input.decision === "APPROVE" ? generateBadgeSerialNumber() : null;
    const status =
      input.decision === "APPROVE"
        ? "KREIYA_VERIFIED"
        : input.decision === "SUSPEND"
          ? "SUSPENDED"
          : "UNVERIFIED";

    return NextResponse.json(
      {
        ok: true,
        mode: "local_simulation",
        message:
          input.decision === "APPROVE"
            ? `Simulasi: Badge Kreiya-Verified (${serial}) diterbitkan untuk profil kreator.`
            : `Simulasi: Status verifikasi diperbarui menjadi ${status}.`,
        data: {
          artistProfileId: input.artistProfileId,
          verificationStatus: status,
          badgeSerialNumber: serial,
        },
      },
      { status: 200 }
    );
  }

  if (input.action === "RESOLVE_REPORT") {
    return NextResponse.json(
      {
        ok: true,
        mode: "local_simulation",
        message: `Simulasi: Laporan ditandai ${input.decision} dengan catatan kurator.`,
        data: {
          reportId: input.reportId,
          status: input.decision,
          resolutionNote: input.resolutionNote,
        },
      },
      { status: 200 }
    );
  }

  if (input.action === "RESOLVE_DISPUTE") {
    const nextStatus =
      input.decision === "RESOLVE_CANCEL" ? "CANCELLED" : "COMPLETED";
    return NextResponse.json(
      {
        ok: true,
        mode: "local_simulation",
        message:
          nextStatus === "CANCELLED"
            ? "Simulasi: Sengketa dibatalkan. Refund parsial (khusus porsi belum disetujui) dicatat ke ledger REFUND."
            : "Simulasi: Sengketa diselesaikan ke kreator (COMPLETED) dan sisa dana cair ke CREATOR_RELEASE.",
        data: {
          orderId: input.orderId,
          status: nextStatus,
        },
      },
      { status: 200 }
    );
  }

  if (input.action === "TRIAGE_B2B") {
    const res = triageB2BInquiryLocal({
      inquiryId: input.inquiryId,
      status: input.status,
      assignedCreatorHandle: input.assignedCreatorHandle,
      curatorNote: input.curatorNote,
    });
    if (!res.ok) {
      return NextResponse.json(
        { ok: false, error: res.error },
        { status: 404 }
      );
    }
    return NextResponse.json(
      {
        ok: true,
        mode: "local_simulation",
        message: res.message,
        data: {
          inquiryId: res.inquiry.id,
          status: res.inquiry.status,
          assignedCreatorHandle: res.inquiry.assignedCreatorHandle,
        },
      },
      { status: 200 }
    );
  }

  const safeRef = input.bankReference.toUpperCase().replace(/[^A-Z0-9_-]/g, "");
  const channelLabel =
    input.payoutChannel === "MIDTRANS_IRIS"
      ? `Midtrans Iris (simulasi ke ${input.beneficiaryBank?.toUpperCase() ?? "BANK"})`
      : "Transfer Manual Admin";

  return NextResponse.json(
    {
      ok: true,
      mode: "local_simulation",
      message: `Simulasi: Payout ${channelLabel} sebesar Rp${input.amountIdr.toLocaleString("id-ID")} dicatat sebagai PAYOUT DEBIT (Ref: ${input.bankReference}).`,
      data: {
        creatorUserId: input.creatorUserId,
        amountIdr: input.amountIdr,
        payoutChannel: input.payoutChannel,
        idempotencyKey: `payout:manual:${input.creatorUserId}:${safeRef}`,
      },
    },
    { status: 200 }
  );
}
