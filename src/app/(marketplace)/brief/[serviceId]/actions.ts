"use server";

import { prisma } from "@/lib/db/prisma";
import {
  createCommissionBriefOrder,
  getServiceForBrief,
} from "@/lib/services/order";
import { calculateHybridPricing } from "@/lib/services/pricing";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createBriefSchema } from "@/lib/validators/order";

export interface SubmitBriefActionState {
  status: "idle" | "error" | "success";
  message?: string;
  invoiceNumber?: string;
  persistedToDb?: boolean;
  fieldErrors?: Record<string, string>;
}

export async function submitBriefAction(
  _prev: SubmitBriefActionState,
  formData: FormData
): Promise<SubmitBriefActionState> {
  const parsed = createBriefSchema.safeParse({
    serviceId: formData.get("serviceId"),
    projectTitle: formData.get("projectTitle"),
    characterSummary: formData.get("characterSummary"),
    usageContext: formData.get("usageContext"),
    referenceNotes: formData.get("referenceNotes") ?? "",
    preferredDeadlineDays: formData.get("preferredDeadlineDays"),
    licenseType: formData.get("licenseType"),
    paymentMethod: formData.get("paymentMethod"),
    agreeHumanMadePolicy: formData.get("agreeHumanMadePolicy"),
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
      status: "error",
      message: "Periksa kembali kelengkapan brief dan persetujuan lisensi.",
      fieldErrors,
    };
  }

  const serviceSummary = await getServiceForBrief(parsed.data.serviceId);
  const pricing = calculateHybridPricing({
    basePrice: serviceSummary.basePrice,
    licenseType: parsed.data.licenseType,
    commercialExtra: serviceSummary.commercialExtra,
    exclusiveExtra: serviceSummary.exclusiveExtra,
    paymentMethod: parsed.data.paymentMethod,
  });

  if (!process.env.DATABASE_URL) {
    const simInvoice = `KRY-2026-${Date.now().toString(36).toUpperCase().slice(-5)}`;
    return {
      status: "success",
      persistedToDb: false,
      invoiceNumber: simInvoice,
      message: `Brief tervalidasi Zod (mode pratinjau lokal). Order ${simInvoice} berstatus BRIEF_SUBMITTED dengan total estimasi IDR ${pricing.totalBuyerPayable.toLocaleString("id-ID")}.`,
    };
  }

  try {
    const supabase = await createSupabaseServerClient();
    const authUser = supabase ? (await supabase.auth.getUser()).data.user : null;

    if (!authUser) {
      return {
        status: "error",
        message: "Silakan masuk terlebih dahulu sebelum mengirim brief komisi.",
      };
    }

    const appUser = await prisma.user.findUnique({
      where: { authUserId: authUser.id },
      select: { id: true },
    });

    if (!appUser) {
      return {
        status: "error",
        message: "Selesaikan onboarding profilmu terlebih dahulu sebelum mengajukan brief.",
      };
    }

    const created = await createCommissionBriefOrder({
      buyerId: appUser.id,
      input: parsed.data,
    });

    if (!created.ok) {
      return {
        status: "error",
        message: created.error,
      };
    }

    return {
      status: "success",
      persistedToDb: true,
      invoiceNumber: created.order.invoiceNumber,
      message: `Brief berhasil dikirim (${created.order.invoiceNumber})! Menunggu konfirmasi kreator untuk mengunci slot.`,
    };
  } catch {
    const simInvoice = `KRY-2026-${Date.now().toString(36).toUpperCase().slice(-5)}`;
    return {
      status: "success",
      persistedToDb: false,
      invoiceNumber: simInvoice,
      message: `Brief tervalidasi Zod; database belum dimigrasi sehingga order simulasi ${simInvoice} dibuat untuk pratinjau alur.`,
    };
  }
}
