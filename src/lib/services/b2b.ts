import crypto from "node:crypto";
import { sendOrderLifecycleEmail } from "@/lib/notifications/email";
import {
  B2B_ASSET_PRESETS,
  calculateB2BManagedEstimate,
  DEMO_B2B_INQUIRIES,
  type B2BInquiryDTO,
  type B2BInquiryStatus,
} from "@/lib/services/b2b-data";
import type { CreateB2BInquiryInput } from "@/lib/validators/b2b";

export * from "@/lib/services/b2b-data";

const globalForB2B = globalThis as unknown as {
  kreiyaB2BInquiries?: B2BInquiryDTO[];
};

function getInMemoryB2BStore(): B2BInquiryDTO[] {
  if (!globalForB2B.kreiyaB2BInquiries) {
    globalForB2B.kreiyaB2BInquiries = DEMO_B2B_INQUIRIES.map((item) => ({
      ...item,
    }));
  }
  return globalForB2B.kreiyaB2BInquiries;
}

export function listB2BInquiries(): B2BInquiryDTO[] {
  return [...getInMemoryB2BStore()];
}

export async function createB2BManagedInquiry(input: CreateB2BInquiryInput) {
  const estimate = calculateB2BManagedEstimate({
    assetType: input.assetType,
    assetCount: input.assetCount,
    licenseType: input.licenseType,
  });

  const suffix = crypto.randomBytes(3).toString("hex").toUpperCase();
  const ticketNumber = `KRY-B2B-${new Date().getFullYear()}-${suffix}`;
  const now = new Date();

  const created: B2BInquiryDTO = {
    id: `b2b-${now.getTime()}-${suffix.toLowerCase()}`,
    ticketNumber,
    organizationName: input.organizationName,
    organizationType: input.organizationType,
    contactName: input.contactName,
    assetType: input.assetType,
    assetLabel: B2B_ASSET_PRESETS[input.assetType].label,
    assetCount: estimate.assetCount,
    licenseType: input.licenseType,
    targetDeadlineDays: input.targetDeadlineDays,
    needNda: input.needNda,
    projectBrief: input.projectBrief,
    creatorEscrowPoolIdr: estimate.creatorEscrowPoolIdr,
    b2bManagedMarginIdr: estimate.b2bManagedMarginIdr,
    estimatedTotalContractIdr: estimate.estimatedTotalContractIdr,
    status: "NEW_INQUIRY",
    assignedCreatorHandle: null,
    curatorNote: null,
    createdAtLabel: "Baru saja · Menunggu pencocokan kurator",
  };

  const store = getInMemoryB2BStore();
  store.unshift(created);

  const emailRes = await sendOrderLifecycleEmail({
    to: input.contactEmail,
    recipientName: input.contactName,
    invoiceNumber: ticketNumber,
    event: "NEW_ORDER_MESSAGE",
    summary: `Permintaan B2B Managed Commission untuk ${input.organizationName} (${estimate.assetCount} aset ${created.assetLabel}, estimasi kontrak Rp${estimate.estimatedTotalContractIdr.toLocaleString("id-ID")} termasuk margin kelola 12%) telah tercatat dengan nomor ${ticketNumber}. Tim kurator akan mencocokkan kreator terverifikasi dalam 1x24 jam kerja.`,
    actionUrl: "/b2b",
  });

  return {
    ok: true as const,
    inquiry: created,
    estimate,
    ledgerAccount: "B2B_MARGIN" as const,
    emailMode: emailRes.mode,
    message: `Permintaan B2B tercatat (${ticketNumber}). Estimasi margin kelola 12% (B2B_MARGIN): Rp${estimate.b2bManagedMarginIdr.toLocaleString("id-ID")}.`,
  };
}

export function triageB2BInquiryLocal(params: {
  inquiryId: string;
  status: B2BInquiryStatus;
  assignedCreatorHandle?: string;
  curatorNote: string;
}) {
  const store = getInMemoryB2BStore();
  const target = store.find(
    (item) =>
      item.id === params.inquiryId || item.ticketNumber === params.inquiryId
  );

  if (!target) {
    return {
      ok: false as const,
      error: "Permintaan proyek B2B tidak ditemukan.",
    };
  }

  target.status = params.status;
  target.assignedCreatorHandle =
    params.assignedCreatorHandle?.trim().replace(/^@+/, "") ||
    target.assignedCreatorHandle;
  target.curatorNote = params.curatorNote;

  return {
    ok: true as const,
    inquiry: target,
    message: `Status proyek ${target.ticketNumber} diperbarui menjadi ${params.status}.`,
  };
}
