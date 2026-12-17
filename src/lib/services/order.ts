import crypto from "node:crypto";
import { LicenseType, OrderStatus, Prisma, SlotStatus } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { calculateHybridPricing } from "@/lib/services/pricing";
import { getPublicCreatorProfile } from "@/lib/services/service";
import type { CreateBriefInput, OrderEvent } from "@/lib/validators/order";

export interface BriefServiceSummary {
  id: string;
  title: string;
  creatorHandle: string;
  creatorName: string;
  creatorVerified: boolean;
  basePrice: number;
  commercialExtra: number;
  exclusiveExtra: number;
  slotStatus: "OPEN" | "WAITLIST" | "FULL";
  maxSlots: number;
  activeSlots: number;
  deliveryDaysEstimate: number;
  maxRevisions: number;
  isLiveDb: boolean;
}

export interface IncomingBriefDTO {
  id: string;
  invoiceNumber: string;
  serviceId: string;
  serviceTitle: string;
  buyerName: string;
  projectTitle: string;
  licenseType: "PERSONAL" | "COMMERCIAL_STD" | "EXCLUSIVE_BUYOUT";
  subtotalAmount: number;
  buyerServiceFee: number;
  creatorPlatformFee: number;
  status: OrderStatus;
  createdAtLabel: string;
}

const TRANSITION_TABLE: Record<
  OrderStatus,
  Partial<Record<OrderEvent, OrderStatus>>
> = {
  BRIEF_SUBMITTED: {
    ACCEPT_BRIEF: OrderStatus.ACCEPTED,
    REJECT_BRIEF: OrderStatus.CANCELLED,
    CANCEL: OrderStatus.CANCELLED,
  },
  ACCEPTED: {
    MARK_FUNDED: OrderStatus.FUNDED,
    CANCEL: OrderStatus.CANCELLED,
  },
  FUNDED: {
    START_WORK: OrderStatus.IN_PROGRESS,
    OPEN_DISPUTE: OrderStatus.DISPUTED,
    CANCEL: OrderStatus.CANCELLED,
  },
  IN_PROGRESS: {
    COMPLETE_ORDER: OrderStatus.COMPLETED,
    OPEN_DISPUTE: OrderStatus.DISPUTED,
    CANCEL: OrderStatus.CANCELLED,
  },
  DISPUTED: {
    RESOLVE_COMPLETE: OrderStatus.COMPLETED,
    RESOLVE_CANCEL: OrderStatus.CANCELLED,
  },
  COMPLETED: {},
  CANCELLED: {},
};

const SLOT_HOLDING_STATUSES = new Set<OrderStatus>([
  OrderStatus.ACCEPTED,
  OrderStatus.FUNDED,
  OrderStatus.IN_PROGRESS,
  OrderStatus.DISPUTED,
]);

export function getNextOrderStatus(
  current: OrderStatus,
  event: OrderEvent
): OrderStatus | null {
  return TRANSITION_TABLE[current]?.[event] ?? null;
}

/**
 * State Machine Order resmi Kreiya (`transitionOrder`):
 * - Memvalidasi transisi status berdasarkan TRANSITION_TABLE.
 * - Pada event ACCEPT_BRIEF: mengunci baris `services` dengan `SELECT ... FOR UPDATE`,
 *   memeriksa kuota `active_slots < max_slots`, menaikkan `active_slots`, dan otomatis
 *   mengubah `slot_status` menjadi FULL bila penuh.
 * - Pada pembatalan dari status yang menahan slot: melepas kembali 1 slot secara aman.
 * - Mencatat setiap perpindahan status ke `order_status_history` (immutable audit trail).
 */
export async function transitionOrder(
  orderId: string,
  event: OrderEvent,
  options?: {
    changedById?: string | null;
    expectedArtistId?: string;
    note?: string;
  }
) {
  return prisma.$transaction(async (tx) => {
    // Kunci baris order terlebih dahulu agar dua request paralel tidak lolos race condition
    const lockedOrders = await tx.$queryRaw<
      Array<{
        id: string;
        invoice_number: string;
        status: OrderStatus;
        service_id: string;
        artist_id: string;
      }>
    >(
      Prisma.sql`SELECT id, invoice_number, status, service_id, artist_id FROM orders WHERE id = ${orderId} FOR UPDATE`
    );

    const orderRow = lockedOrders[0];
    if (!orderRow) {
      return {
        ok: false as const,
        error: "Order tidak ditemukan.",
      };
    }

    if (
      options?.expectedArtistId &&
      orderRow.artist_id !== options.expectedArtistId
    ) {
      return {
        ok: false as const,
        error: "Kamu tidak memiliki izin untuk mengubah status order ini.",
      };
    }

    const order = {
      id: orderRow.id,
      invoiceNumber: orderRow.invoice_number,
      status: orderRow.status,
      serviceId: orderRow.service_id,
    };

    const nextStatus = getNextOrderStatus(order.status, event);
    if (!nextStatus) {
      return {
        ok: false as const,
        error: `Transisi ${event} tidak diizinkan dari status ${order.status}.`,
      };
    }

    // Penguncian slot atomik menggunakan SELECT ... FOR UPDATE saat kreator menerima brief
    if (event === "ACCEPT_BRIEF") {
      const lockedRows = await tx.$queryRaw<
        Array<{
          id: string;
          max_slots: number;
          active_slots: number;
          slot_status: SlotStatus;
        }>
      >(
        Prisma.sql`SELECT id, max_slots, active_slots, slot_status FROM services WHERE id = ${order.serviceId} FOR UPDATE`
      );

      const svc = lockedRows[0];
      if (!svc) {
        return { ok: false as const, error: "Layanan terkait tidak ditemukan." };
      }

      if (svc.active_slots >= svc.max_slots) {
        return {
          ok: false as const,
          error:
            "Slot layanan sudah penuh. Naikkan kuota slot atau tunggu order lain selesai.",
        };
      }

      const nextActiveSlots = svc.active_slots + 1;
      const nextSlotStatus =
        nextActiveSlots >= svc.max_slots ? SlotStatus.FULL : svc.slot_status;

      await tx.service.update({
        where: { id: svc.id },
        data: {
          activeSlots: nextActiveSlots,
          slotStatus: nextSlotStatus,
        },
      });
    }

    // Lepas slot kembali bila order dibatalkan setelah slot sempat dikunci
    if (
      (nextStatus === OrderStatus.CANCELLED ||
        nextStatus === OrderStatus.COMPLETED) &&
      SLOT_HOLDING_STATUSES.has(order.status)
    ) {
      const lockedRows = await tx.$queryRaw<
        Array<{ id: string; max_slots: number; active_slots: number }>
      >(
        Prisma.sql`SELECT id, max_slots, active_slots FROM services WHERE id = ${order.serviceId} FOR UPDATE`
      );
      const svc = lockedRows[0];
      if (svc && svc.active_slots > 0) {
        const nextActive = svc.active_slots - 1;
        await tx.service.update({
          where: { id: svc.id },
          data: {
            activeSlots: nextActive,
            slotStatus:
              nextActive < svc.max_slots ? SlotStatus.OPEN : SlotStatus.FULL,
          },
        });
      }
    }

    const updatedOrder = await tx.order.update({
      where: { id: order.id },
      data: { status: nextStatus },
    });

    await tx.orderStatusHistory.create({
      data: {
        orderId: order.id,
        fromStatus: order.status,
        toStatus: nextStatus,
        changedById: options?.changedById ?? null,
        note: options?.note ?? `Event ${event} dieksekusi.`,
      },
    });

    return {
      ok: true as const,
      order: updatedOrder,
      fromStatus: order.status,
      toStatus: nextStatus,
    };
  });
}

export async function createCommissionBriefOrder(params: {
  buyerId: string;
  input: CreateBriefInput;
}) {
  const service = await prisma.service.findUnique({
    where: { id: params.input.serviceId },
    include: { artist: true },
  });

  if (!service || !service.isPublished) {
    return { ok: false as const, error: "Layanan komisi tidak ditemukan atau tidak aktif." };
  }

  if (service.artist.userId === params.buyerId) {
    return {
      ok: false as const,
      error: "Kreator tidak dapat mengajukan brief komisi pada layanannya sendiri.",
    };
  }

  const mult =
    (service.commercialMultipliers as Record<string, number> | null) ?? {};
  const pricing = calculateHybridPricing({
    basePrice: Number(service.basePrice),
    licenseType: params.input.licenseType,
    commercialExtra: Number(mult.commercial ?? 250_000),
    exclusiveExtra: Number(mult.exclusive ?? 1_200_000),
    paymentMethod: params.input.paymentMethod,
  });

  const randomSuffix = crypto.randomBytes(3).toString("hex").toUpperCase();
  const invoiceNumber = `KRY-${new Date().getFullYear()}-${Date.now()
    .toString(36)
    .toUpperCase()
    .slice(-5)}${randomSuffix}`;

  const order = await prisma.$transaction(async (tx) => {
    const created = await tx.order.create({
      data: {
        invoiceNumber,
        buyerId: params.buyerId,
        artistId: service.artistId,
        serviceId: service.id,
        status: OrderStatus.BRIEF_SUBMITTED,
        structuredBrief: {
          projectTitle: params.input.projectTitle,
          characterSummary: params.input.characterSummary,
          usageContext: params.input.usageContext,
          referenceNotes: params.input.referenceNotes ?? "",
          preferredDeadlineDays: params.input.preferredDeadlineDays,
          preferredPaymentMethod: params.input.paymentMethod,
        },
        subtotalAmount: pricing.basePrice,
        licenseFeeAmount: pricing.licenseFee,
        buyerServiceFee: pricing.buyerServiceFee,
        creatorPlatformFee: pricing.creatorPlatformFee,
        paymentGatewayFee: pricing.estimatedMdrFee,
        dueDate: new Date(
          Date.now() + params.input.preferredDeadlineDays * 24 * 60 * 60 * 1000
        ),
      },
    });

    await tx.orderStatusHistory.create({
      data: {
        orderId: created.id,
        fromStatus: null,
        toStatus: OrderStatus.BRIEF_SUBMITTED,
        changedById: params.buyerId,
        note: "Brief komisi diajukan oleh pembeli.",
      },
    });

    await tx.license.create({
      data: {
        orderId: created.id,
        licenseType: params.input.licenseType as LicenseType,
      },
    });

    await tx.milestone.createMany({
      data: [
        {
          orderId: created.id,
          sequenceOrder: 1,
          title: "Milestone 1 — Sketsa Kasar (Watermark)",
          releasePercentage: 30,
        },
        {
          orderId: created.id,
          sequenceOrder: 2,
          title: "Milestone 2 — Lineart & Warna Dasar",
          releasePercentage: 30,
        },
        {
          orderId: created.id,
          sequenceOrder: 3,
          title: "Milestone 3 — Final Render + Proof of Process",
          releasePercentage: 40,
        },
      ],
    });

    return created;
  });

  return {
    ok: true as const,
    order,
    pricing,
  };
}

export async function getServiceForBrief(
  serviceId: string
): Promise<BriefServiceSummary> {
  if (process.env.DATABASE_URL) {
    try {
      const svc = await prisma.service.findUnique({
        where: { id: serviceId },
        include: { artist: { include: { user: true } } },
      });
      if (svc) {
        const mult =
          (svc.commercialMultipliers as Record<string, number> | null) ?? {};
        return {
          id: svc.id,
          title: svc.title,
          creatorHandle: svc.artist.user.username,
          creatorName: svc.artist.user.fullName,
          creatorVerified:
            svc.artist.verificationStatus === "KREIYA_VERIFIED",
          basePrice: Number(svc.basePrice),
          commercialExtra: Number(mult.commercial ?? 250_000),
          exclusiveExtra: Number(mult.exclusive ?? 1_200_000),
          slotStatus: svc.slotStatus,
          maxSlots: svc.maxSlots,
          activeSlots: svc.activeSlots,
          deliveryDaysEstimate: svc.deliveryDaysEstimate,
          maxRevisions: svc.maxRevisions,
          isLiveDb: true,
        };
      }
    } catch {
      // Fallback ke data contoh lokal saat DB belum dimigrasi
    }
  }

  const demoProfile = await getPublicCreatorProfile("arasati");
  const matched =
    demoProfile.services.find((s) => s.id === serviceId) ??
    demoProfile.services[0];

  return {
    id: matched.id,
    title: matched.title,
    creatorHandle: demoProfile.handle,
    creatorName: demoProfile.fullName,
    creatorVerified: demoProfile.verified,
    basePrice: matched.basePrice,
    commercialExtra: matched.commercialExtra,
    exclusiveExtra: matched.exclusiveExtra,
    slotStatus: matched.slotStatus,
    maxSlots: matched.maxSlots,
    activeSlots: matched.activeSlots,
    deliveryDaysEstimate: matched.deliveryDaysEstimate,
    maxRevisions: matched.maxRevisions,
    isLiveDb: false,
  };
}

export async function getStudioIncomingBriefs(
  artistProfileId?: string
): Promise<IncomingBriefDTO[]> {
  if (process.env.DATABASE_URL && artistProfileId) {
    try {
      const orders = await prisma.order.findMany({
        where: { artistId: artistProfileId },
        include: {
          buyer: { select: { fullName: true } },
          service: { select: { title: true } },
          license: { select: { licenseType: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 25,
      });

      return orders.map((o) => {
        const brief = (o.structuredBrief as Record<string, unknown> | null) ?? {};
        return {
          id: o.id,
          invoiceNumber: o.invoiceNumber,
          serviceId: o.serviceId,
          serviceTitle: o.service.title,
          buyerName: o.buyer.fullName,
          projectTitle:
            typeof brief.projectTitle === "string"
              ? brief.projectTitle
              : o.service.title,
          licenseType: o.license?.licenseType ?? "PERSONAL",
          subtotalAmount: Number(o.subtotalAmount) + Number(o.licenseFeeAmount),
          buyerServiceFee: Number(o.buyerServiceFee),
          creatorPlatformFee: Number(o.creatorPlatformFee),
          status: o.status,
          createdAtLabel: o.createdAt.toLocaleDateString("id-ID", {
            day: "numeric",
            month: "short",
            year: "numeric",
          }),
        };
      });
    } catch {
      // Fallback ke data contoh lokal bila DB belum dimigrasi
    }
  }

  return getDemoIncomingBriefs();
}

export function getDemoIncomingBriefs(): IncomingBriefDTO[] {
  return [
    {
      id: "demo-order-001",
      invoiceNumber: "KRY-2026-001",
      serviceId: "k-01",
      serviceTitle: "Ilustrasi Karakter Render Penuh & Pencahayaan Hangat",
      buyerName: "Nadia Pratama (Contoh Pembeli)",
      projectTitle: "Potret Karakter OC Kebaya Modern Senja",
      licenseType: "COMMERCIAL_STD",
      subtotalAmount: 700_000,
      buyerServiceFee: 21_000,
      creatorPlatformFee: 35_000,
      status: OrderStatus.BRIEF_SUBMITTED,
      createdAtLabel: "Hari ini · Menunggu keputusan kreator",
    },
    {
      id: "demo-order-002",
      invoiceNumber: "KRY-2026-002",
      serviceId: "k-02",
      serviceTitle: "Bust-Up Potret Hangat & Studi Ekspresi",
      buyerName: "Bima Kusuma (Contoh Pembeli)",
      projectTitle: "Avatar Profil Komunitas Podcast Indie",
      licenseType: "PERSONAL",
      subtotalAmount: 250_000,
      buyerServiceFee: 7_500,
      creatorPlatformFee: 12_500,
      status: OrderStatus.BRIEF_SUBMITTED,
      createdAtLabel: "Kemarin · Menunggu keputusan kreator",
    },
  ];
}
