import crypto from "node:crypto";
import { sendOrderLifecycleEmail } from "@/lib/notifications/email";
import {
  CREATIVE_CHALLENGE_TRACKS,
  PRO_PRICING,
} from "@/lib/services/showcase-data";
import type {
  ChallengeRegistrationInput,
  ProInterestInput,
} from "@/lib/validators/commercial";

export * from "@/lib/services/showcase-data";

export async function registerCreativeChallenge(
  input: ChallengeRegistrationInput
) {
  const suffix = crypto.randomBytes(3).toString("hex").toUpperCase();
  const ticketId = `KRY-CHG-${new Date().getFullYear()}-${suffix}`;
  const trackMeta = CREATIVE_CHALLENGE_TRACKS.find(
    (t) => t.id === input.themeTrack
  );

  const emailRes = await sendOrderLifecycleEmail({
    to: input.email,
    recipientName: input.fullName,
    invoiceNumber: ticketId,
    event: "NEW_ORDER_MESSAGE",
    summary: `Pendaftaran Kreiya Creative Challenge (kategori ${trackMeta?.label ?? input.themeTrack}) atas nama @${input.creatorHandle} telah diterima. Simpan nomor tiket ${ticketId} untuk tahap pengunggahan karya dan bukti proses.`,
    actionUrl: "/showcase",
  });

  return {
    ok: true as const,
    ticketId,
    creatorHandle: input.creatorHandle,
    trackLabel: trackMeta?.label ?? input.themeTrack,
    emailMode: emailRes.mode,
    message: `Pendaftaran berhasil dicatat dengan tiket ${ticketId}. Hak cipta karya tetap sepenuhnya milik peserta (UU HC No. 28/2014).`,
  };
}

export async function submitKreatorProInterest(input: ProInterestInput) {
  const suffix = crypto.randomBytes(3).toString("hex").toUpperCase();
  const requestId = `KRY-PRO-${new Date().getFullYear()}-${suffix}`;
  const plan = PRO_PRICING[input.billingCycle];

  const emailRes = await sendOrderLifecycleEmail({
    to: input.email,
    recipientName: `@${input.creatorHandle}`,
    invoiceNumber: requestId,
    event: "NEW_ORDER_MESSAGE",
    summary: `Permintaan aktivasi Kreator Pro (${plan.billingLabel}) untuk @${input.creatorHandle} tercatat (${requestId}). Paket Pro akan dibuka bersamaan dengan aktivasi Midtrans produksi.`,
    actionUrl: "/pro",
  });

  return {
    ok: true as const,
    requestId,
    creatorHandle: input.creatorHandle,
    planSummary: plan.billingLabel,
    ledgerAccount: "PRO_SUBSCRIPTION" as const,
    emailMode: emailRes.mode,
    message: `Permintaan Kreator Pro (${plan.billingLabel}) untuk @${input.creatorHandle} tercatat dengan nomor ${requestId}.`,
  };
}
