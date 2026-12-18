import { prisma } from "@/lib/db/prisma";
import { sendOrderLifecycleEmail } from "@/lib/notifications/email";
import type { WorkspaceMessageDTO } from "@/lib/services/milestone";
import type { SendMessageInput } from "@/lib/validators/milestone";

function formatMessageTime(date: Date): string {
  return date.toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export async function getOrderMessagesLive(
  orderIdOrInvoice: string,
  requesterUserId: string
): Promise<
  | { ok: true; orderId: string; messages: WorkspaceMessageDTO[] }
  | { ok: false; httpStatus: 403 | 404; error: string }
> {
  const order = await prisma.order.findFirst({
    where: {
      OR: [{ id: orderIdOrInvoice }, { invoiceNumber: orderIdOrInvoice }],
    },
    include: {
      artist: { select: { userId: true } },
      messages: {
        orderBy: { createdAt: "asc" },
        include: { sender: { select: { id: true, fullName: true } } },
      },
    },
  });

  if (!order) {
    return { ok: false, httpStatus: 404, error: "Order tidak ditemukan." };
  }

  const isParticipant =
    order.buyerId === requesterUserId ||
    order.artist.userId === requesterUserId;

  if (!isParticipant) {
    return {
      ok: false,
      httpStatus: 403,
      error: "Kamu tidak memiliki akses ke percakapan order ini.",
    };
  }

  return {
    ok: true,
    orderId: order.id,
    messages: order.messages.map((msg) => ({
      id: msg.id,
      senderId: msg.senderId,
      senderName: msg.sender.fullName,
      senderRole: msg.senderId === order.artist.userId ? "ARTIST" : "BUYER",
      body: msg.body,
      attachmentUrl: msg.attachmentUrl,
      createdAtIso: msg.createdAt.toISOString(),
      createdAtLabel: formatMessageTime(msg.createdAt),
    })),
  };
}

export async function sendOrderMessageLive(params: {
  senderUserId: string;
  input: SendMessageInput;
}): Promise<
  | {
      ok: true;
      message: WorkspaceMessageDTO;
      emailMode: "resend_live" | "local_log";
    }
  | { ok: false; httpStatus: 403 | 404; error: string }
> {
  const order = await prisma.order.findFirst({
    where: {
      OR: [
        { id: params.input.orderId },
        { invoiceNumber: params.input.orderId },
      ],
    },
    include: {
      buyer: { select: { id: true, fullName: true, email: true } },
      artist: {
        include: {
          user: { select: { id: true, fullName: true, email: true } },
        },
      },
    },
  });

  if (!order) {
    return { ok: false, httpStatus: 404, error: "Order tidak ditemukan." };
  }

  const isBuyer = order.buyer.id === params.senderUserId;
  const isArtist = order.artist.user.id === params.senderUserId;

  if (!isBuyer && !isArtist) {
    return {
      ok: false,
      httpStatus: 403,
      error: "Hanya pembeli atau kreator terkait yang dapat mengirim pesan di order ini.",
    };
  }

  const created = await prisma.message.create({
    data: {
      orderId: order.id,
      senderId: params.senderUserId,
      body: params.input.body,
      attachmentUrl: params.input.attachmentUrl || null,
    },
  });

  const recipient = isBuyer ? order.artist.user : order.buyer;
  const senderName = isBuyer ? order.buyer.fullName : order.artist.user.fullName;

  const emailRes = await sendOrderLifecycleEmail({
    to: recipient.email,
    recipientName: recipient.fullName,
    invoiceNumber: order.invoiceNumber,
    event: "NEW_ORDER_MESSAGE",
    summary: `${senderName} mengirim pesan baru: "${params.input.body.slice(0, 140)}"`,
  });

  return {
    ok: true,
    emailMode: emailRes.mode,
    message: {
      id: created.id,
      senderId: created.senderId,
      senderName,
      senderRole: isArtist ? "ARTIST" : "BUYER",
      body: created.body,
      attachmentUrl: created.attachmentUrl,
      createdAtIso: created.createdAt.toISOString(),
      createdAtLabel: formatMessageTime(created.createdAt),
    },
  };
}
