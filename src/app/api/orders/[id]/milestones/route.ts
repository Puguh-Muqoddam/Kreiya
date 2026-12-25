import { NextResponse, type NextRequest } from "next/server";
import { MilestoneStatus, OrderStatus } from "@prisma/client";
import { sendOrderLifecycleEmail } from "@/lib/notifications/email";
import {
  checkRateLimit,
  getClientIdentifier,
  rateLimitExceededResponse,
} from "@/lib/security/rate-limit";
import { getAppUserByAuthId } from "@/lib/services/auth";
import { buildMilestoneReleaseEntries } from "@/lib/services/ledger";
import {
  computeProofExpiryDate,
  buildLocalDemoWorkspace,
  reviewMilestoneDeliverable,
  submitMilestoneDeliverable,
} from "@/lib/services/milestone";
import { verifyUploadedProof } from "@/lib/services/proof";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { milestoneActionPayloadSchema } from "@/lib/validators/milestone";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const ip = getClientIdentifier(request);
  const limit = checkRateLimit(`order-milestones:${ip}`, {
    limit: 25,
    windowMs: 60_000,
  });
  if (!limit.allowed) {
    return rateLimitExceededResponse(limit);
  }

  const { id: routeOrderId } = await context.params;

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Payload JSON milestone tidak valid." },
      { status: 400 }
    );
  }

  const parsed = milestoneActionPayloadSchema.safeParse({
    ...(typeof rawBody === "object" && rawBody !== null ? rawBody : {}),
    orderId: routeOrderId,
  });

  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error:
          parsed.error.issues[0]?.message ?? "Data aksi milestone tidak valid.",
      },
      { status: 400 }
    );
  }

  const payload = parsed.data;
  const hasLiveDb = Boolean(process.env.DATABASE_URL?.trim());
  const supabase = await createSupabaseServerClient();

  if (hasLiveDb) {
    if (!supabase) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "Supabase Auth wajib dikonfigurasi untuk memproses aksi milestone pada database live.",
        },
        { status: 401 }
      );
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json(
        { ok: false, error: "Silakan masuk terlebih dahulu." },
        { status: 401 }
      );
    }

    const appUser = await getAppUserByAuthId(user.id);
    if (!appUser) {
      return NextResponse.json(
        { ok: false, error: "Profil pengguna belum lengkap." },
        { status: 403 }
      );
    }

    if (payload.action === "SUBMIT" && payload.proofOfProcessKey) {
      const proof = await verifyUploadedProof({
        orderIdOrInvoice: payload.orderId,
        actorUserId: appUser.id,
        objectKey: payload.proofOfProcessKey,
      });
      if (!proof.ok) {
        return NextResponse.json(
          { ok: false, error: proof.error },
          { status: proof.httpStatus }
        );
      }
    }

    const result =
      payload.action === "SUBMIT"
        ? await submitMilestoneDeliverable({
            actorUserId: appUser.id,
            input: payload,
          })
        : await reviewMilestoneDeliverable({
            actorUserId: appUser.id,
            input: payload,
          });

    if (!result.ok) {
      return NextResponse.json(
        { ok: false, error: result.error },
        { status: result.httpStatus }
      );
    }

    return NextResponse.json(result, { status: 200 });
  }

  // Mode simulasi lokal saat Supabase dikesampingkan:
  // tetap menjalankan validasi Zod, kalkulasi ledger murni, dan helper email lokal.
  const workspace = buildLocalDemoWorkspace(routeOrderId);
  const targetMilestone =
    workspace.milestones.find(
      (m) =>
        m.id === payload.milestoneId ||
        m.sequenceOrder === payload.sequenceOrder
    ) ?? workspace.milestones[payload.sequenceOrder - 1];

  if (!targetMilestone) {
    return NextResponse.json(
      { ok: false, error: "Milestone tidak ditemukan." },
      { status: 404 }
    );
  }

  if (payload.action === "SUBMIT") {
    const proofExpiresAt = payload.proofOfProcessKey
      ? computeProofExpiryDate().toISOString()
      : null;

    const emailRes = await sendOrderLifecycleEmail({
      to: workspace.buyerEmail,
      recipientName: workspace.buyerName,
      invoiceNumber: workspace.invoiceNumber,
      event: "MILESTONE_SUBMITTED",
      summary: `Kreator mengirim ${targetMilestone.title}. Catatan: ${payload.note}`,
    });

    return NextResponse.json(
      {
        ok: true,
        mode: "local_simulation",
        idempotent: false,
        orderStatus: OrderStatus.IN_PROGRESS,
        milestoneStatus: MilestoneStatus.SUBMITTED,
        proofExpiresAt,
        recordedEntries: [],
        emailNotification: {
          mode: emailRes.mode,
          subject: emailRes.subject,
        },
        message: `${targetMilestone.title} berhasil dikirim untuk ditinjau pembeli.`,
      },
      { status: 200 }
    );
  }

  if (payload.decision === "REQUEST_REVISION") {
    const emailRes = await sendOrderLifecycleEmail({
      to: workspace.creatorEmail,
      recipientName: workspace.creatorName,
      invoiceNumber: workspace.invoiceNumber,
      event: "MILESTONE_REVISION_REQUESTED",
      summary: `Pembeli meminta revisi untuk ${targetMilestone.title}: "${payload.revisionNote}"`,
    });

    return NextResponse.json(
      {
        ok: true,
        mode: "local_simulation",
        idempotent: false,
        orderStatus: OrderStatus.IN_PROGRESS,
        milestoneStatus: MilestoneStatus.REVISION_REQUESTED,
        recordedEntries: [],
        emailNotification: {
          mode: emailRes.mode,
          subject: emailRes.subject,
        },
        message: `Permintaan revisi untuk ${targetMilestone.title} terkirim ke kreator.`,
      },
      { status: 200 }
    );
  }

  const { entries } = buildMilestoneReleaseEntries({
    invoiceNumber: workspace.invoiceNumber,
    sequenceOrder: targetMilestone.sequenceOrder,
    milestoneTitle: targetMilestone.title,
    subtotalCommission: workspace.subtotalCommission,
    totalCreatorPlatformFee: workspace.creatorPlatformFee,
    milestones: workspace.milestones.map((m) => ({
      sequenceOrder: m.sequenceOrder,
      releasePercentage: m.releasePercentage,
    })),
  });

  const isFinal = targetMilestone.sequenceOrder === 3;
  const nextOrderStatus = isFinal
    ? OrderStatus.COMPLETED
    : OrderStatus.IN_PROGRESS;
  const nowLabel = new Date().toLocaleTimeString("id-ID");

  const emailRes = await sendOrderLifecycleEmail({
    to: workspace.creatorEmail,
    recipientName: workspace.creatorName,
    invoiceNumber: workspace.invoiceNumber,
    event: isFinal ? "ORDER_COMPLETED" : "MILESTONE_APPROVED",
    summary: isFinal
      ? `${targetMilestone.title} disetujui! Order selesai (COMPLETED) dan seluruh dana hak kreator telah cair ke ledger.`
      : `${targetMilestone.title} disetujui pembeli. Dana porsi milestone telah dicatat ke ledger.`,
  });

  return NextResponse.json(
    {
      ok: true,
      mode: "local_simulation",
      idempotent: false,
      orderStatus: nextOrderStatus,
      milestoneStatus: MilestoneStatus.APPROVED,
      antiGhostingLocked: targetMilestone.sequenceOrder >= 1,
      recordedEntries: entries.map((entry, idx) => ({
        id: `sim-rel-m${targetMilestone.sequenceOrder}-${idx}`,
        accountType: entry.accountType,
        direction: entry.direction,
        amount: entry.amount,
        idempotencyKey: entry.idempotencyKey,
        taxCategory: entry.taxCategory,
        description: entry.description,
        createdAtLabel: nowLabel,
      })),
      emailNotification: {
        mode: emailRes.mode,
        subject: emailRes.subject,
      },
      message: isFinal
        ? "Milestone 3 disetujui! Order selesai (COMPLETED), slot dilepas, dan hak bersih kreator cair ke ledger."
        : targetMilestone.sequenceOrder === 1
          ? "Milestone 1 disetujui! Pembatalan sepihak terkunci (anti-ghosting) dan pencairan tahap 1 dicatat di ledger."
          : `${targetMilestone.title} disetujui dan pencairan tahap ${targetMilestone.sequenceOrder} dicatat di ledger.`,
    },
    { status: 200 }
  );
}
