import { OrderStatus, UserRole } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { computeArtworkSha256, type LicenseCertificateData } from "@/lib/license/pdf";
import { buildLocalDemoWorkspace } from "@/lib/services/milestone";
import { LICENSE_META } from "@/lib/services/pricing";
import type { LicenseTier } from "@/lib/validators/order";

export type IssueLicenseResult =
  | {
      ok: true;
      mode: "live_db" | "local_simulation";
      certificate: LicenseCertificateData;
    }
  | {
      ok: false;
      httpStatus: 403 | 404 | 409;
      error: string;
    };

const SHA256_HEX_REGEX = /^[a-f0-9]{64}$/i;

export async function getOrIssueOrderLicense(params: {
  orderIdOrInvoice: string;
  requesterUserId?: string;
  requesterRole?: UserRole;
  artworkSha256Override?: string | null;
}): Promise<IssueLicenseResult> {
  const hasLiveDb = Boolean(process.env.DATABASE_URL?.trim());

  if (hasLiveDb) {
    const order = await prisma.order.findFirst({
      where: {
        OR: [
          { id: params.orderIdOrInvoice },
          { invoiceNumber: params.orderIdOrInvoice },
        ],
      },
      include: {
        buyer: true,
        service: true,
        artist: { include: { user: true } },
        license: true,
        milestones: { orderBy: { sequenceOrder: "asc" } },
      },
    });

    if (!order) {
      return { ok: false, httpStatus: 404, error: "Order tidak ditemukan." };
    }

    const isPrivileged =
      params.requesterRole === UserRole.CURATOR ||
      params.requesterRole === UserRole.ADMIN;
    const isParticipant =
      params.requesterUserId === order.buyerId ||
      params.requesterUserId === order.artist.userId;

    if (!isParticipant && !isPrivileged) {
      return {
        ok: false,
        httpStatus: 403,
        error: "Kamu tidak memiliki izin mengunduh sertifikat lisensi order ini.",
      };
    }

    if (order.status !== OrderStatus.COMPLETED) {
      return {
        ok: false,
        httpStatus: 409,
        error:
          "Sertifikat lisensi PDF hanya dapat diterbitkan setelah Milestone 3 disetujui dan order berstatus COMPLETED.",
      };
    }

    const finalMilestone = order.milestones.find((m) => m.sequenceOrder === 3);
    const brief =
      (order.structuredBrief as Record<string, unknown> | null) ?? {};
    const projectTitle =
      typeof brief.projectTitle === "string" && brief.projectTitle.trim()
        ? brief.projectTitle
        : order.service.title;

    let sha256Hash = order.license?.sha256ArtworkHash ?? null;
    if (!sha256Hash) {
      if (
        params.artworkSha256Override &&
        SHA256_HEX_REGEX.test(params.artworkSha256Override)
      ) {
        sha256Hash = params.artworkSha256Override.toLowerCase();
      } else {
        // Fallback deterministik berbasis kunci objek final & identitas order bila byte objek privat belum diambil
        sha256Hash = computeArtworkSha256(
          `${order.id}|${order.invoiceNumber}|${finalMilestone?.proofOfProcessKey ?? "final-approved"}`
        );
      }

      const pdfPath = `/api/orders/${order.invoiceNumber}/license/pdf`;
      await prisma.license.upsert({
        where: { orderId: order.id },
        update: {
          sha256ArtworkHash: sha256Hash,
          contractPdfUrl: pdfPath,
        },
        create: {
          orderId: order.id,
          licenseType: order.license?.licenseType ?? "PERSONAL",
          sha256ArtworkHash: sha256Hash,
          contractPdfUrl: pdfPath,
        },
      });
    }

    const licenseType: LicenseTier =
      (order.license?.licenseType as LicenseTier | undefined) ?? "PERSONAL";
    const basePrice = Math.round(Number(order.subtotalAmount));
    const licenseFee = Math.round(Number(order.licenseFeeAmount));

    return {
      ok: true,
      mode: "live_db",
      certificate: {
        certificateId: `KRY-LIC-${order.invoiceNumber}`,
        invoiceNumber: order.invoiceNumber,
        orderId: order.id,
        issuedAtIso: (order.license?.updatedAt ?? new Date()).toISOString(),
        creatorFullName: order.artist.user.fullName,
        creatorHandle: order.artist.user.username,
        buyerFullName: order.buyer.fullName,
        projectTitle,
        serviceTitle: order.service.title,
        licenseType,
        licenseLabel: LICENSE_META[licenseType].label,
        subtotalCommissionIdr: basePrice + licenseFee,
        licenseFeeIdr: licenseFee,
        sha256ArtworkHash: sha256Hash,
        proofOfProcessKey: finalMilestone?.proofOfProcessKey ?? null,
      },
    };
  }

  // Mode simulasi lokal saat Supabase dikesampingkan
  const ws = buildLocalDemoWorkspace(params.orderIdOrInvoice);
  const sha256Hash =
    params.artworkSha256Override &&
    SHA256_HEX_REGEX.test(params.artworkSha256Override)
      ? params.artworkSha256Override.toLowerCase()
      : computeArtworkSha256(
          `${ws.invoiceNumber}|${ws.creatorHandle}|${ws.projectTitle}|final-artwork-v1`
        );

  return {
    ok: true,
    mode: "local_simulation",
    certificate: {
      certificateId: `KRY-LIC-${ws.invoiceNumber}`,
      invoiceNumber: ws.invoiceNumber,
      orderId: ws.orderId,
      issuedAtIso: new Date().toISOString(),
      creatorFullName: ws.creatorName,
      creatorHandle: ws.creatorHandle,
      buyerFullName: ws.buyerName,
      projectTitle: ws.projectTitle,
      serviceTitle: ws.serviceTitle,
      licenseType: ws.licenseType,
      licenseLabel: ws.licenseLabel,
      subtotalCommissionIdr: ws.subtotalCommission,
      licenseFeeIdr: ws.licenseFee,
      sha256ArtworkHash: sha256Hash,
      proofOfProcessKey: `proof-of-process/${ws.invoiceNumber.toLowerCase()}/${ws.creatorHandle}/timelapse-dan-layer.clip`,
    },
  };
}
