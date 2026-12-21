import crypto from "node:crypto";
import { prisma } from "@/lib/db/prisma";
import { sendOrderLifecycleEmail } from "@/lib/notifications/email";
import {
  B2B_ASSET_PRESETS,
  calculateB2BManagedEstimate,
  DEMO_B2B_INQUIRIES,
  type B2BAssetType,
  type B2BInquiryDTO,
  type B2BInquiryStatus,
  type B2BLicenseTier,
  type B2BOrganizationType,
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

function formatCreatedLabel(date: Date): string {
  return date.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function mapDbB2BInquiryToDTO(row: {
  id: string;
  ticketNumber: string;
  organizationName: string;
  organizationType: string;
  contactName: string;
  assetType: string;
  assetCount: number;
  licenseType: string;
  targetDeadlineDays: number;
  needNda: boolean;
  projectBrief: string;
  creatorEscrowPoolIdr: unknown;
  b2bManagedMarginIdr: unknown;
  estimatedTotalContractIdr: unknown;
  status: string;
  assignedCreatorHandle: string | null;
  curatorNote: string | null;
  createdAt: Date;
}): B2BInquiryDTO {
  const assetType = row.assetType as B2BAssetType;
  const licenseType: B2BLicenseTier =
    row.licenseType === "EXCLUSIVE_BUYOUT"
      ? "EXCLUSIVE_BUYOUT"
      : "COMMERCIAL_STD";

  return {
    id: row.id,
    ticketNumber: row.ticketNumber,
    organizationName: row.organizationName,
    organizationType: row.organizationType as B2BOrganizationType,
    contactName: row.contactName,
    assetType,
    assetLabel: B2B_ASSET_PRESETS[assetType]?.label ?? row.assetType,
    assetCount: row.assetCount,
    licenseType,
    targetDeadlineDays: row.targetDeadlineDays,
    needNda: row.needNda,
    projectBrief: row.projectBrief,
    creatorEscrowPoolIdr: Math.round(Number(row.creatorEscrowPoolIdr)),
    b2bManagedMarginIdr: Math.round(Number(row.b2bManagedMarginIdr)),
    estimatedTotalContractIdr: Math.round(
      Number(row.estimatedTotalContractIdr)
    ),
    status: row.status as B2BInquiryStatus,
    assignedCreatorHandle: row.assignedCreatorHandle,
    curatorNote: row.curatorNote,
    createdAtLabel: formatCreatedLabel(row.createdAt),
  };
}

export function listB2BInquiries(): B2BInquiryDTO[] {
  return [...getInMemoryB2BStore()];
}

export async function listB2BInquiriesLive(): Promise<B2BInquiryDTO[]> {
  if (process.env.DATABASE_URL?.trim()) {
    try {
      const rows = await prisma.b2BInquiry.findMany({
        orderBy: { createdAt: "desc" },
        take: 40,
      });
      return rows.map(mapDbB2BInquiryToDTO);
    } catch {
      // Fallback ke antrean lokal bila DB belum dimigrasi
    }
  }
  return listB2BInquiries();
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

  let created: B2BInquiryDTO = {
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

  let persistenceMode: "live_db" | "local_preview" = "local_preview";

  if (process.env.DATABASE_URL?.trim()) {
    try {
      const dbRow = await prisma.b2BInquiry.create({
        data: {
          ticketNumber,
          organizationName: input.organizationName,
          organizationType: input.organizationType,
          contactName: input.contactName,
          contactEmail: input.contactEmail,
          contactPhone: input.contactPhone || null,
          assetType: input.assetType,
          assetCount: estimate.assetCount,
          licenseType: input.licenseType,
          targetDeadlineDays: input.targetDeadlineDays,
          needNda: input.needNda,
          projectBrief: input.projectBrief,
          creatorEscrowPoolIdr: estimate.creatorEscrowPoolIdr,
          b2bManagedMarginIdr: estimate.b2bManagedMarginIdr,
          estimatedTotalContractIdr: estimate.estimatedTotalContractIdr,
          status: "NEW_INQUIRY",
        },
      });
      created = mapDbB2BInquiryToDTO(dbRow);
      persistenceMode = "live_db";
    } catch {
      const store = getInMemoryB2BStore();
      store.unshift(created);
    }
  } else {
    const store = getInMemoryB2BStore();
    store.unshift(created);
  }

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
    persistenceMode,
    emailMode: emailRes.mode,
    message: `Permintaan proyek B2B tercatat (${ticketNumber}). Estimasi biaya pengelolaan proyek 12%: Rp${estimate.b2bManagedMarginIdr.toLocaleString("id-ID")}.`,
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

export async function triageB2BInquiryLive(params: {
  inquiryId: string;
  status: B2BInquiryStatus;
  assignedCreatorHandle?: string;
  curatorNote: string;
}) {
  if (process.env.DATABASE_URL?.trim()) {
    try {
      const existing = await prisma.b2BInquiry.findFirst({
        where: {
          OR: [
            { id: params.inquiryId },
            { ticketNumber: params.inquiryId },
          ],
        },
      });

      if (!existing) {
        return {
          ok: false as const,
          error: "Permintaan proyek B2B tidak ditemukan di database.",
        };
      }

      const normalizedHandle =
        params.assignedCreatorHandle?.trim().replace(/^@+/, "") ||
        existing.assignedCreatorHandle;

      const updated = await prisma.b2BInquiry.update({
        where: { id: existing.id },
        data: {
          status: params.status,
          assignedCreatorHandle: normalizedHandle,
          curatorNote: params.curatorNote,
        },
      });

      return {
        ok: true as const,
        inquiry: mapDbB2BInquiryToDTO(updated),
        message: `Status proyek ${updated.ticketNumber} diperbarui menjadi ${params.status}.`,
      };
    } catch {
      // Fallback ke store lokal bila tabel belum dimigrasi
    }
  }

  return triageB2BInquiryLocal(params);
}
