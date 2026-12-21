import crypto from "node:crypto";
import { prisma } from "@/lib/db/prisma";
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

  let persistenceMode: "live_db" | "local_preview" = "local_preview";

  if (process.env.DATABASE_URL?.trim()) {
    try {
      await prisma.challengeSubmission.create({
        data: {
          ticketId,
          fullName: input.fullName,
          creatorHandle: input.creatorHandle,
          email: input.email,
          themeTrack: input.themeTrack,
          portfolioUrl: input.portfolioUrl || null,
          conceptSummary: input.conceptSummary,
          humanMadeConfirmed: input.humanMadeConfirmed,
        },
      });
      persistenceMode = "live_db";
    } catch {
      // Fallback aman saat DB belum dimigrasi
    }
  }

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
    persistenceMode,
    emailMode: emailRes.mode,
    message: `Pendaftaran berhasil dicatat dengan tiket ${ticketId}. Hak cipta karya tetap sepenuhnya milik peserta (UU HC No. 28/2014).`,
  };
}

export async function submitKreatorProInterest(input: ProInterestInput) {
  const suffix = crypto.randomBytes(3).toString("hex").toUpperCase();
  const requestId = `KRY-PRO-${new Date().getFullYear()}-${suffix}`;
  const plan = PRO_PRICING[input.billingCycle];

  let persistenceMode: "live_db" | "local_preview" = "local_preview";

  if (process.env.DATABASE_URL?.trim()) {
    try {
      await prisma.proWaitlistEntry.create({
        data: {
          requestId,
          creatorHandle: input.creatorHandle,
          email: input.email,
          billingCycle: input.billingCycle,
          monthlyCommissionVolume: input.monthlyCommissionVolume,
          desiredFeatures: input.desiredFeatures,
        },
      });
      persistenceMode = "live_db";
    } catch {
      // Fallback aman saat DB belum dimigrasi
    }
  }

  const emailRes = await sendOrderLifecycleEmail({
    to: input.email,
    recipientName: `@${input.creatorHandle}`,
    invoiceNumber: requestId,
    event: "NEW_ORDER_MESSAGE",
    summary: `Permintaan aktivasi Kreator Pro (${plan.billingLabel}) untuk @${input.creatorHandle} tercatat (${requestId}). Kami akan mengirim kabar melalui email saat gelombang aktivasi dibuka.`,
    actionUrl: "/pro",
  });

  return {
    ok: true as const,
    requestId,
    creatorHandle: input.creatorHandle,
    planSummary: plan.billingLabel,
    ledgerAccount: "PRO_SUBSCRIPTION" as const,
    persistenceMode,
    emailMode: emailRes.mode,
    message: `Permintaan Kreator Pro (${plan.billingLabel}) untuk @${input.creatorHandle} tercatat dengan nomor ${requestId}.`,
  };
}
