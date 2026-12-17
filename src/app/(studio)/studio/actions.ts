"use server";

import { prisma } from "@/lib/db/prisma";
import { upsertArtistService } from "@/lib/services/service";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { serviceFormSchema, slotToggleSchema } from "@/lib/validators/service";

export interface ServiceActionResult {
  ok: boolean;
  persistedToDb: boolean;
  message: string;
  fieldErrors?: Record<string, string>;
}

export async function saveServiceAction(
  formData: FormData
): Promise<ServiceActionResult> {
  const parsed = serviceFormSchema.safeParse({
    id: formData.get("id") || undefined,
    title: formData.get("title"),
    description: formData.get("description"),
    categorySlug: formData.get("categorySlug"),
    basePrice: formData.get("basePrice"),
    slotStatus: formData.get("slotStatus") || "OPEN",
    maxSlots: formData.get("maxSlots"),
    deliveryDaysEstimate: formData.get("deliveryDaysEstimate"),
    maxRevisions: formData.get("maxRevisions"),
    commercialExtra: formData.get("commercialExtra") ?? 250_000,
    exclusiveExtra: formData.get("exclusiveExtra") ?? 1_200_000,
    tags: formData.get("tags") ?? "",
  });

  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      if (!fieldErrors[key]) {
        fieldErrors[key] = issue.message;
      }
    }
    return {
      ok: false,
      persistedToDb: false,
      message: "Periksa kembali rincian layanan komisi.",
      fieldErrors,
    };
  }

  const supabase = await createSupabaseServerClient();
  if (!process.env.DATABASE_URL || !supabase) {
    return {
      ok: true,
      persistedToDb: false,
      message:
        "Validasi Zod lolos. Perubahan diterapkan di pratinjau lokal (hubungkan Supabase di .env.local untuk simpan permanen).",
    };
  }

  const {
    data: { user: authUser },
  } = await supabase.auth.getUser();

  if (!authUser) {
    return {
      ok: false,
      persistedToDb: false,
      message: "Silakan masuk sebagai Kreator terlebih dahulu untuk menyimpan layanan.",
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
        message:
          "Profil Kreator belum aktif. Selesaikan onboarding sebagai Kreator terlebih dahulu.",
      };
    }

    const saved = await upsertArtistService(
      appUser.artistProfile.id,
      parsed.data
    );

    if (!saved.ok) {
      return {
        ok: false,
        persistedToDb: false,
        message: saved.error,
      };
    }

    return {
      ok: true,
      persistedToDb: true,
      message: "Layanan komisi berhasil disimpan ke database.",
    };
  } catch {
    return {
      ok: false,
      persistedToDb: false,
      message:
        "Gagal menyimpan layanan ke database. Pastikan migrasi Prisma sudah dijalankan.",
    };
  }
}

export async function toggleServiceSlotAction(
  serviceId: string,
  slotStatus: "OPEN" | "WAITLIST" | "FULL"
): Promise<ServiceActionResult> {
  const parsed = slotToggleSchema.safeParse({ serviceId, slotStatus });
  if (!parsed.success) {
    return {
      ok: false,
      persistedToDb: false,
      message: "Status slot tidak valid.",
    };
  }

  const supabase = await createSupabaseServerClient();
  if (!process.env.DATABASE_URL || !supabase) {
    return {
      ok: true,
      persistedToDb: false,
      message: `Status slot diubah ke ${slotStatus} (mode pratinjau lokal).`,
    };
  }

  const {
    data: { user: authUser },
  } = await supabase.auth.getUser();

  if (!authUser) {
    return {
      ok: false,
      persistedToDb: false,
      message: "Silakan masuk sebagai Kreator untuk mengubah status slot.",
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
        message: "Profil Kreator tidak ditemukan.",
      };
    }

    const result = await prisma.service.updateMany({
      where: {
        id: parsed.data.serviceId,
        artistId: appUser.artistProfile.id,
      },
      data: { slotStatus: parsed.data.slotStatus },
    });

    if (result.count === 0) {
      return {
        ok: false,
        persistedToDb: false,
        message: "Layanan tidak ditemukan atau bukan milik akunmu.",
      };
    }

    return {
      ok: true,
      persistedToDb: true,
      message: `Status slot diperbarui menjadi ${slotStatus}.`,
    };
  } catch {
    return {
      ok: false,
      persistedToDb: false,
      message: "Gagal memperbarui status slot di database.",
    };
  }
}
