import { OrderStatus } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import {
  buildProofKeyPrefix,
  getPrivateObjectSize,
  isR2Configured,
} from "@/lib/storage/r2";
import { MAX_PROOF_BYTES } from "@/lib/validators/proof";

type ProofCheck =
  | { ok: true; invoiceNumber: string; keyPrefix: string }
  | { ok: false; httpStatus: 400 | 403 | 404 | 409 | 503; error: string };

/** Hanya kreator pemilik order berjalan yang boleh mengunggah atau melampirkan bukti proses. */
export async function authorizeProofUpload(params: {
  orderIdOrInvoice: string;
  actorUserId: string;
}): Promise<ProofCheck> {
  if (!isR2Configured()) {
    return {
      ok: false,
      httpStatus: 503,
      error: "Penyimpanan bukti proses belum tersedia. Coba lagi nanti.",
    };
  }
  const order = await prisma.order.findFirst({
    where: {
      OR: [{ id: params.orderIdOrInvoice }, { invoiceNumber: params.orderIdOrInvoice }],
    },
    select: {
      invoiceNumber: true,
      status: true,
      artist: { select: { user: { select: { id: true, username: true } } } },
    },
  });
  if (!order) {
    return { ok: false, httpStatus: 404, error: "Order tidak ditemukan." };
  }
  if (order.artist.user.id !== params.actorUserId) {
    return {
      ok: false,
      httpStatus: 403,
      error: "Hanya kreator pemilik order yang dapat melampirkan bukti proses.",
    };
  }
  if (order.status !== OrderStatus.FUNDED && order.status !== OrderStatus.IN_PROGRESS) {
    return {
      ok: false,
      httpStatus: 409,
      error: `Bukti proses hanya dapat dilampirkan saat order berjalan (status saat ini: ${order.status}).`,
    };
  }
  return {
    ok: true,
    invoiceNumber: order.invoiceNumber,
    keyPrefix: buildProofKeyPrefix(order.invoiceNumber, order.artist.user.username),
  };
}

/**
 * Karena file diunggah langsung dari browser ke R2, server memeriksa ulang bahwa
 * objeknya memang milik order ini, benar-benar ada, dan ukurannya wajar.
 */
export async function verifyUploadedProof(params: {
  orderIdOrInvoice: string;
  actorUserId: string;
  objectKey: string;
}): Promise<ProofCheck> {
  const access = await authorizeProofUpload(params);
  if (!access.ok) return access;

  if (!params.objectKey.startsWith(access.keyPrefix)) {
    return {
      ok: false,
      httpStatus: 400,
      error: "Bukti proses tidak berasal dari order ini.",
    };
  }
  const size = await getPrivateObjectSize(params.objectKey);
  if (size === null || size <= 0 || size > MAX_PROOF_BYTES) {
    return {
      ok: false,
      httpStatus: 400,
      error: "File bukti proses tidak ditemukan atau tidak valid. Unggah ulang.",
    };
  }
  return access;
}
