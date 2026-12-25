import {
  CreatorPayoutStatus,
  LedgerAccountType,
  LedgerDirection,
  Prisma,
  type CreatorPayout,
} from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { sendOrderLifecycleEmail } from "@/lib/notifications/email";
import { createMidtransIrisPayout, isMidtransIrisConfigured } from "@/lib/payment/iris";
import type { CuratorMutationResult } from "@/lib/services/curator";
import { getCreatorLedgerBalance } from "@/lib/services/ledger";
import type { CuratorActionInput } from "@/lib/validators/curator";
import type { IrisWebhookPayload } from "@/lib/validators/payment";

type RecordPayoutInput = Extract<CuratorActionInput, { action: "RECORD_PAYOUT" }>;

const AWAITING_IRIS: CreatorPayoutStatus[] = [
  CreatorPayoutStatus.REQUESTED,
  CreatorPayoutStatus.UNCONFIRMED,
];

function formatIdr(amount: number): string {
  return `Rp${amount.toLocaleString("id-ID")}`;
}

function conflict(error: string) {
  return { ok: false as const, httpStatus: 409 as const, error };
}

/** Menandai payout gagal dan mengembalikan saldo lewat baris pembalikan append-only. */
async function failPayout(
  tx: Prisma.TransactionClient,
  payout: CreatorPayout,
  reason: string
) {
  await tx.creatorPayout.update({
    where: { id: payout.id },
    data: { status: CreatorPayoutStatus.FAILED, failureReason: reason },
  });
  await tx.ledgerEntry.create({
    data: {
      userId: payout.userId,
      accountType: LedgerAccountType.PAYOUT,
      direction: LedgerDirection.CREDIT,
      amount: payout.amount,
      idempotencyKey: `payout:reversal:${payout.id}`,
      pgTransactionId: payout.referenceNo,
      description: `Pembalikan payout Midtrans Iris yang gagal; saldo kreator dikembalikan. Alasan: ${reason}`,
      metadata: { taxCategory: "PASS_THROUGH", payoutId: payout.id },
    },
  });
}

async function lockPayout(tx: Prisma.TransactionClient, id: string) {
  await tx.$queryRaw(
    Prisma.sql`SELECT id FROM creator_payouts WHERE id = ${id} FOR UPDATE`
  );
  return tx.creatorPayout.findUniqueOrThrow({ where: { id } });
}

/**
 * Mencatat penarikan dana kreator.
 * - Manual: satu transaksi, langsung PAYOUT DEBIT.
 * - Iris: PAYOUT DEBIT + `creator_payouts` di-commit DULU, baru API Iris dipanggil di luar
 *   transaksi. Penolakan pasti dibalik; hasil yang tidak jelas tetap menahan saldo
 *   (UNCONFIRMED) dan aman diulang dengan referensi yang sama (X-Idempotency-Key sama).
 */
export async function recordCreatorPayout(params: {
  curatorUserId: string;
  input: RecordPayoutInput;
}): Promise<CuratorMutationResult> {
  const { input, curatorUserId } = params;
  const isIris = input.payoutChannel === "MIDTRANS_IRIS";
  const accountDigits = input.beneficiaryAccount.replace(/[^0-9]/g, "");
  const lastFour = accountDigits.slice(-4);

  if (isIris && !isMidtransIrisConfigured()) {
    return conflict(
      "Midtrans Iris belum dikonfigurasi. Pilih Transfer Manual Admin setelah dana benar-benar ditransfer."
    );
  }

  const prepared = await prisma.$transaction(async (tx) => {
    const lockedUsers = await tx.$queryRaw<
      Array<{ id: string; full_name: string; email: string }>
    >(
      Prisma.sql`SELECT id, full_name, email FROM users WHERE id = ${input.creatorUserId} FOR UPDATE`
    );
    const user = lockedUsers[0];
    if (!user) {
      return {
        ok: false as const,
        httpStatus: 404 as const,
        error: "Akun kreator tidak ditemukan.",
      };
    }

    const { availableBalance } = await getCreatorLedgerBalance(user.id, tx);
    const safeRef = input.bankReference.toUpperCase().replace(/[^A-Z0-9_-]/g, "");
    const idempotencyKey = `payout:manual:${user.id}:${safeRef}`;
    const base = { ok: true as const, user, idempotencyKey };

    const existing = await tx.ledgerEntry.findUnique({
      where: { idempotencyKey },
      select: { amount: true },
    });
    if (existing) {
      const payout = await tx.creatorPayout.findUnique({
        where: { idempotencyKey },
      });
      if (payout?.status === CreatorPayoutStatus.FAILED) {
        return conflict(
          `Payout ${input.bankReference} sudah gagal dan saldonya dikembalikan. Gunakan nomor referensi baru.`
        );
      }
      if (payout && AWAITING_IRIS.includes(payout.status)) {
        if (
          !isIris ||
          Number(payout.amount) !== input.amountIdr ||
          payout.beneficiaryBank !== input.beneficiaryBank ||
          payout.beneficiaryLastFour !== lastFour
        ) {
          return conflict(
            `Payout ${input.bankReference} masih menunggu kepastian Iris. Ulangi dengan nominal dan rekening yang sama persis.`
          );
        }
        return {
          ...base,
          step: "send" as const,
          isRetry: true,
          payoutId: payout.id,
          remainingBalance: availableBalance,
        };
      }
      if (Number(existing.amount) !== input.amountIdr) {
        return conflict(
          `Referensi ${input.bankReference} sudah dipakai untuk payout ${formatIdr(Number(existing.amount))}. Gunakan nomor referensi baru.`
        );
      }
      return {
        ...base,
        step: "duplicate" as const,
        remainingBalance: availableBalance,
      };
    }

    if (input.amountIdr > availableBalance) {
      return conflict(
        `Nominal penarikan (${formatIdr(input.amountIdr)}) melebihi saldo kreator tersedia di ledger (${formatIdr(availableBalance)}).`
      );
    }

    const payout = isIris
      ? await tx.creatorPayout.create({
          data: {
            userId: user.id,
            amount: input.amountIdr,
            idempotencyKey,
            beneficiaryBank: input.beneficiaryBank ?? "",
            beneficiaryLastFour: lastFour,
            requestedById: curatorUserId,
          },
        })
      : null;

    await tx.ledgerEntry.create({
      data: {
        userId: user.id,
        accountType: LedgerAccountType.PAYOUT,
        direction: LedgerDirection.DEBIT,
        amount: input.amountIdr,
        currency: "IDR",
        idempotencyKey,
        pgTransactionId: input.bankReference,
        description:
          `Penarikan dana (${isIris ? "Midtrans Iris" : "Transfer Manual Admin"}) ke rekening kreator (Ref: ${input.bankReference}). ${input.note}`.trim(),
        metadata: {
          taxCategory: "PASS_THROUGH",
          processedById: curatorUserId,
          channel: input.payoutChannel,
          beneficiaryBank: input.beneficiaryBank ?? null,
          payoutId: payout?.id ?? null,
        },
      },
    });

    const remainingBalance = availableBalance - input.amountIdr;
    return payout
      ? {
          ...base,
          step: "send" as const,
          isRetry: false,
          payoutId: payout.id,
          remainingBalance,
        }
      : { ...base, step: "recorded" as const, remainingBalance };
  });

  if (!prepared.ok) return prepared;

  const succeed = (message: string): CuratorMutationResult => ({
    ok: true,
    mode: "live_db",
    message,
    data: {
      creatorUserId: input.creatorUserId,
      amountIdr: input.amountIdr,
      remainingBalance: prepared.remainingBalance,
      idempotencyKey: prepared.idempotencyKey,
    },
  });

  if (prepared.step === "duplicate") {
    return succeed(
      `Referensi payout ${input.bankReference} sudah tercatat sebelumnya (idempoten).`
    );
  }

  if (prepared.step === "send") {
    const iris = await createMidtransIrisPayout({
      beneficiaryName: input.beneficiaryName,
      beneficiaryAccount: input.beneficiaryAccount,
      beneficiaryBank: input.beneficiaryBank!,
      beneficiaryEmail: prepared.user.email,
      amountIdr: input.amountIdr,
      notes: input.note || `Payout Kreiya ${input.bankReference}`,
      idempotencyKey: prepared.idempotencyKey,
    });

    // Pada percobaan ulang, penolakan bisa berarti permintaan pertama sudah diterima Iris
    const rejected =
      !iris.ok && !prepared.isRetry && (!iris.configured || iris.definitive);
    const irisError = iris.ok ? null : iris.configured ? iris.error : iris.message;

    await prisma.$transaction(async (tx) => {
      const payout = await lockPayout(tx, prepared.payoutId);
      if (!AWAITING_IRIS.includes(payout.status)) return;
      if (iris.ok) {
        await tx.creatorPayout.update({
          where: { id: payout.id },
          data: {
            status: CreatorPayoutStatus.QUEUED,
            referenceNo: iris.referenceNo,
            failureReason: null,
          },
        });
      } else if (rejected) {
        await failPayout(tx, payout, irisError ?? "Ditolak Iris");
      } else {
        await tx.creatorPayout.update({
          where: { id: payout.id },
          data: {
            status: CreatorPayoutStatus.UNCONFIRMED,
            failureReason: irisError,
          },
        });
      }
    });

    if (rejected) {
      return conflict(
        `Iris menolak payout: ${irisError} Saldo kreator sudah dikembalikan.`
      );
    }
    if (!iris.ok) {
      return conflict(
        `Status payout ${input.bankReference} belum pasti (${irisError}) Saldo tetap ditahan. Cek portal Iris, lalu ulangi dengan referensi yang sama.`
      );
    }
  }

  await sendOrderLifecycleEmail({
    to: prepared.user.email,
    recipientName: prepared.user.full_name,
    invoiceNumber: input.bankReference,
    event: "PAYOUT_UPDATE",
    summary: isIris
      ? `Penarikan dana sebesar ${formatIdr(input.amountIdr)} sedang diproses ke rekeningmu (Ref: ${input.bankReference}).`
      : `Penarikan dana sebesar ${formatIdr(input.amountIdr)} telah ditransfer (Ref: ${input.bankReference}).`,
    actionUrl: "/studio",
  });

  return succeed(
    isIris
      ? `Payout Iris ${formatIdr(input.amountIdr)} masuk antrean dan tercatat di ledger (Ref: ${input.bankReference}).`
      : `Payout manual ${formatIdr(input.amountIdr)} tercatat di ledger (Ref: ${input.bankReference}).`
  );
}

export type IrisWebhookResult =
  | { ok: true; requiresManualFollowUp: boolean; message: string }
  | { ok: false; httpStatus: 404 | 409; error: string };

/** Menyimpan status pencairan dari webhook Iris yang sudah lolos verifikasi signature. */
export async function processIrisPayoutNotification(
  payload: IrisWebhookPayload
): Promise<IrisWebhookResult> {
  return prisma.$transaction(async (tx): Promise<IrisWebhookResult> => {
    const ref = await tx.creatorPayout.findUnique({
      where: { referenceNo: payload.reference_no },
      select: { id: true },
    });
    if (!ref) {
      return {
        ok: false,
        httpStatus: 404,
        error: `Payout Iris ${payload.reference_no} tidak ditemukan.`,
      };
    }

    const payout = await lockPayout(tx, ref.id);
    if (Number(payload.amount) !== Number(payout.amount)) {
      return conflict("Nominal webhook Iris tidak cocok dengan payout tercatat.");
    }

    if (payload.status === "failed" || payload.status === "rejected") {
      if (payout.status !== CreatorPayoutStatus.FAILED) {
        await failPayout(
          tx,
          payout,
          payload.error_message || `Status Iris: ${payload.status}`
        );
      }
      return {
        ok: true,
        requiresManualFollowUp: true,
        message: `Payout ${payload.reference_no} gagal; saldo kreator dikembalikan di ledger.`,
      };
    }

    if (payload.status === "completed") {
      if (payout.status === CreatorPayoutStatus.FAILED) {
        const note = `Iris melaporkan completed setelah payout dibalik (${payload.reference_no}). Periksa manual.`;
        await tx.creatorPayout.update({
          where: { id: payout.id },
          data: { failureReason: note },
        });
        return { ok: true, requiresManualFollowUp: true, message: note };
      }
      await tx.creatorPayout.update({
        where: { id: payout.id },
        data: { status: CreatorPayoutStatus.COMPLETED, failureReason: null },
      });
    }

    return {
      ok: true,
      requiresManualFollowUp: false,
      message: `Payout ${payload.reference_no} berstatus ${payload.status}.`,
    };
  });
}
