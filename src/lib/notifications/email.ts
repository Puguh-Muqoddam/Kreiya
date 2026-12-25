export type OrderEmailEvent =
  | "MILESTONE_SUBMITTED"
  | "MILESTONE_APPROVED"
  | "MILESTONE_REVISION_REQUESTED"
  | "ORDER_COMPLETED"
  | "NEW_ORDER_MESSAGE"
  | "DISPUTE_OPENED"
  | "PAYOUT_UPDATE";

export interface SendOrderEmailParams {
  to: string;
  recipientName: string;
  invoiceNumber: string;
  event: OrderEmailEvent;
  summary: string;
  actionUrl?: string;
}

export interface SendOrderEmailResult {
  ok: boolean;
  mode: "resend_live" | "local_log";
  messageId?: string;
  subject: string;
  preview: string;
}

const EVENT_SUBJECT_MAP: Record<OrderEmailEvent, string> = {
  MILESTONE_SUBMITTED: "Pratinjau milestone siap ditinjau",
  MILESTONE_APPROVED: "Milestone disetujui dan dana cair ke ledger",
  MILESTONE_REVISION_REQUESTED: "Permintaan revisi milestone diterima",
  ORDER_COMPLETED: "Komisi selesai dan siap penerbitan lisensi",
  NEW_ORDER_MESSAGE: "Pesan baru di workspace order",
  DISPUTE_OPENED: "Mediasi kurator dibuka",
  PAYOUT_UPDATE: "Pembaruan penarikan dana",
};

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Mengirim notifikasi email transaksi Kreiya via Resend REST API.
 * Bila `RESEND_API_KEY` belum diisi di `.env.local`, otomatis berjalan pada
 * mode `local_log` tanpa melempar galat agar simulasi lokal tetap mulus.
 */
export async function sendOrderLifecycleEmail(
  params: SendOrderEmailParams
): Promise<SendOrderEmailResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const fromEmail =
    process.env.RESEND_FROM_EMAIL?.trim() || "Kreiya <notifikasi@kreiya.id>";
  const appUrl = (
    process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"
  ).replace(/\/$/, "");
  const targetUrl = params.actionUrl
    ? `${appUrl}${params.actionUrl.startsWith("/") ? params.actionUrl : `/${params.actionUrl}`}`
    : `${appUrl}/orders/${params.invoiceNumber}`;

  const subject = `[Kreiya · ${params.invoiceNumber}] ${EVENT_SUBJECT_MAP[params.event]}`;
  const preview = `${params.recipientName}: ${params.summary}`;

  if (!apiKey) {
    return {
      ok: true,
      mode: "local_log",
      subject,
      preview,
    };
  }

  const html = `
    <div style="font-family: 'Plus Jakarta Sans', Arial, sans-serif; color: #1A1613; background: #F5EFE6; padding: 24px;">
      <div style="max-width: 560px; margin: 0 auto; background: #FAF6F0; border: 1px solid #DFD3C3; border-radius: 16px; padding: 24px;">
        <p style="font-size: 12px; letter-spacing: 0.08em; text-transform: uppercase; color: #7B4B2A; font-weight: 700; margin: 0 0 8px;">
          Kreiya · Pembaruan Order ${escapeHtml(params.invoiceNumber)}
        </p>
        <h1 style="font-size: 20px; margin: 0 0 12px; color: #1A1613;">
          ${escapeHtml(EVENT_SUBJECT_MAP[params.event])}
        </h1>
        <p style="font-size: 14px; line-height: 1.6; color: #4A3E35; margin: 0 0 16px;">
          Halo ${escapeHtml(params.recipientName)},<br /><br />
          ${escapeHtml(params.summary)}
        </p>
        <a href="${escapeHtml(targetUrl)}" style="display: inline-block; background: #7B4B2A; color: #FAF6F0; text-decoration: none; font-weight: 700; font-size: 13px; padding: 12px 20px; border-radius: 999px;">
          Buka Workspace Order
        </a>
        <p style="font-size: 11px; color: #75685D; margin: 20px 0 0;">
          Kreiya · Marketplace Komisi Seni Human-Made Indonesia
        </p>
      </div>
    </div>
  `;

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [params.to],
        subject,
        html,
      }),
    });

    if (!res.ok) {
      return {
        ok: false,
        mode: "resend_live",
        subject,
        preview: `Resend HTTP ${res.status}: ${preview}`,
      };
    }

    const body = (await res.json()) as { id?: string };
    return {
      ok: true,
      mode: "resend_live",
      messageId: body.id,
      subject,
      preview,
    };
  } catch {
    return {
      ok: false,
      mode: "resend_live",
      subject,
      preview: `Gagal menghubungi Resend: ${preview}`,
    };
  }
}
