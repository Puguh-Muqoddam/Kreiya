"use server";

import { completeUserOnboarding } from "@/lib/services/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { onboardingSchema } from "@/lib/validators/auth";

export interface OnboardingActionState {
  status: "idle" | "error" | "success";
  message?: string;
  redirectTo?: string;
  fieldErrors?: Record<string, string>;
}

export async function submitOnboardingAction(
  _prevState: OnboardingActionState,
  formData: FormData
): Promise<OnboardingActionState> {
  const parsed = onboardingSchema.safeParse({
    role: formData.get("role"),
    fullName: formData.get("fullName"),
    username: formData.get("username"),
    bio: formData.get("bio") ?? "",
    culturalSpecialty: formData.get("culturalSpecialty") ?? "",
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
      message: "Periksa kembali data onboarding yang kamu isi.",
      fieldErrors,
    };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      status: "success",
      message: `Validasi Zod berhasil (mode pratinjau lokal). Role ${
        parsed.data.role === "ARTIST" ? "Kreator" : "Pembeli"
      } untuk @${parsed.data.username} siap disimpan begitu Supabase terhubung.`,
      redirectTo: parsed.data.role === "ARTIST" ? "/studio" : "/explore",
    };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || !user.email) {
    return {
      status: "error",
      message: "Sesi login tidak ditemukan. Silakan masuk terlebih dahulu.",
    };
  }

  const result = await completeUserOnboarding(
    {
      id: user.id,
      email: user.email,
      avatarUrl:
        typeof user.user_metadata?.avatar_url === "string"
          ? user.user_metadata.avatar_url
          : null,
    },
    parsed.data
  );

  if (!result.ok) {
    return {
      status: "error",
      message: result.error,
      fieldErrors: { username: result.error },
    };
  }

  await supabase.auth.updateUser({
    data: {
      role: parsed.data.role,
      username: parsed.data.username,
      onboarding_completed: true,
    },
  });

  return {
    status: "success",
    message: `Profil @${parsed.data.username} tersimpan! Mengarahkan ke ruang kerjamu...`,
    redirectTo: result.redirectTo,
  };
}
