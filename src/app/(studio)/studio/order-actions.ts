"use server";

import { OrderStatus } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { getNextOrderStatus, transitionOrder } from "@/lib/services/order";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { orderTransitionSchema } from "@/lib/validators/order";

export interface DecideBriefResult {
  ok: boolean;
  persistedToDb: boolean;
  nextStatus?: OrderStatus;
  message: string;
}

export async function decideBriefAction(params: {
  orderId: string;
  currentStatus: OrderStatus;
  event: "ACCEPT_BRIEF" | "REJECT_BRIEF";
  note?: string;
}): Promise<DecideBriefResult> {
  const parsed = orderTransitionSchema.safeParse({
    orderId: params.orderId,
    event: params.event,
    note: params.note,
  });

  if (!parsed.success) {
    return {
      ok: false,
      persistedToDb: false,
      message: "Parameter transisi order tidak valid.",
    };
  }

  const nextStatus = getNextOrderStatus(params.currentStatus, parsed.data.event);
  if (!nextStatus) {
    return {
      ok: false,
      persistedToDb: false,
      message: `Aksi ${parsed.data.event} tidak diizinkan dari status ${params.currentStatus}.`,
    };
  }

  const supabase = await createSupabaseServerClient();
  if (!process.env.DATABASE_URL || !supabase) {
    return {
      ok: true,
      persistedToDb: false,
      nextStatus,
      message:
        parsed.data.event === "ACCEPT_BRIEF"
          ? "Brief diterima (simulasi lokal: status BRIEF_SUBMITTED → ACCEPTED, slot dikunci)."
          : "Brief ditolak (simulasi lokal: status BRIEF_SUBMITTED → CANCELLED).",
    };
  }

  const {
    data: { user: authUser },
  } = await supabase.auth.getUser();

  if (!authUser) {
    return {
      ok: false,
      persistedToDb: false,
      message: "Silakan masuk sebagai Kreator terlebih dahulu.",
    };
  }

  try {
    const appUser = await prisma.user.findUnique({
      where: { authUserId: authUser.id },
      include: { artistProfile: true },
    });

    if (!appUser?.artistProfile) {
      return {
        ok: false,
        persistedToDb: false,
        message: "Profil Kreator tidak ditemukan. Selesaikan onboarding terlebih dahulu.",
      };
    }

    const result = await transitionOrder(parsed.data.orderId, parsed.data.event, {
      changedById: appUser.id,
      expectedArtistId: appUser.artistProfile.id,
      note:
        parsed.data.note ??
        (parsed.data.event === "ACCEPT_BRIEF"
          ? "Kreator menerima brief dan mengunci 1 slot layanan."
          : "Kreator menolak brief."),
    });

    if (!result.ok) {
      return {
        ok: false,
        persistedToDb: false,
        message: result.error,
      };
    }

    return {
      ok: true,
      persistedToDb: true,
      nextStatus: result.toStatus,
      message: `Order berhasil berpindah dari ${result.fromStatus} ke ${result.toStatus}.`,
    };
  } catch {
    return {
      ok: false,
      persistedToDb: false,
      message: "Gagal memperbarui status order. Pastikan migrasi database sudah dijalankan.",
    };
  }
}
