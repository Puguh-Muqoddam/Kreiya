import { NextResponse, type NextRequest } from "next/server";
import { sendOrderLifecycleEmail } from "@/lib/notifications/email";
import {
  checkRateLimit,
  getClientIdentifier,
  rateLimitExceededResponse,
} from "@/lib/security/rate-limit";
import { getAppUserByAuthId } from "@/lib/services/auth";
import { getOrderMessagesLive, sendOrderMessageLive } from "@/lib/services/chat";
import { buildLocalDemoWorkspace } from "@/lib/services/milestone";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { sendMessageSchema } from "@/lib/validators/milestone";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id: routeOrderId } = await context.params;
  const hasLiveDb = Boolean(process.env.DATABASE_URL?.trim());
  const supabase = await createSupabaseServerClient();

  if (hasLiveDb) {
    if (!supabase) {
      return NextResponse.json(
        { ok: false, error: "Autentikasi Supabase diperlukan." },
        { status: 401 }
      );
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json(
        { ok: false, error: "Silakan masuk untuk membaca chat order." },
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

    const res = await getOrderMessagesLive(routeOrderId, appUser.id);
    if (!res.ok) {
      return NextResponse.json(
        { ok: false, error: res.error },
        { status: res.httpStatus }
      );
    }

    return NextResponse.json(res, { status: 200 });
  }

  const workspace = buildLocalDemoWorkspace(routeOrderId);
  return NextResponse.json(
    {
      ok: true,
      mode: "local_simulation",
      orderId: workspace.orderId,
      messages: workspace.messages,
    },
    { status: 200 }
  );
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const ip = getClientIdentifier(request);
  const limit = checkRateLimit(`order-messages:${ip}`, {
    limit: 40,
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
      { ok: false, error: "Payload pesan JSON tidak valid." },
      { status: 400 }
    );
  }

  const parsed = sendMessageSchema.safeParse({
    ...(typeof rawBody === "object" && rawBody !== null ? rawBody : {}),
    orderId: routeOrderId,
  });

  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Pesan tidak valid.",
      },
      { status: 400 }
    );
  }

  const hasLiveDb = Boolean(process.env.DATABASE_URL?.trim());
  const supabase = await createSupabaseServerClient();

  if (hasLiveDb) {
    if (!supabase) {
      return NextResponse.json(
        { ok: false, error: "Autentikasi Supabase diperlukan." },
        { status: 401 }
      );
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json(
        { ok: false, error: "Silakan masuk untuk mengirim pesan." },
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

    const res = await sendOrderMessageLive({
      senderUserId: appUser.id,
      input: parsed.data,
    });

    if (!res.ok) {
      return NextResponse.json(
        { ok: false, error: res.error },
        { status: res.httpStatus }
      );
    }

    return NextResponse.json(res, { status: 200 });
  }

  // Mode simulasi lokal saat Supabase dikesampingkan
  const workspace = buildLocalDemoWorkspace(routeOrderId);
  const role = parsed.data.senderRoleHint ?? "BUYER";
  const now = new Date();

  const recipientEmail =
    role === "BUYER" ? workspace.creatorEmail : workspace.buyerEmail;
  const recipientName =
    role === "BUYER" ? workspace.creatorName : workspace.buyerName;
  const senderName =
    role === "BUYER" ? workspace.buyerName : workspace.creatorName;

  const emailRes = await sendOrderLifecycleEmail({
    to: recipientEmail,
    recipientName,
    invoiceNumber: workspace.invoiceNumber,
    event: "NEW_ORDER_MESSAGE",
    summary: `${senderName}: "${parsed.data.body.slice(0, 140)}"`,
  });

  return NextResponse.json(
    {
      ok: true,
      mode: "local_simulation",
      emailMode: emailRes.mode,
      message: {
        id: `sim-msg-${now.getTime()}`,
        senderId:
          role === "BUYER" ? workspace.buyerUserId : workspace.creatorUserId,
        senderName,
        senderRole: role,
        body: parsed.data.body,
        attachmentUrl: parsed.data.attachmentUrl || null,
        createdAtIso: now.toISOString(),
        createdAtLabel: now.toLocaleTimeString("id-ID", {
          hour: "2-digit",
          minute: "2-digit",
        }),
      },
    },
    { status: 200 }
  );
}
