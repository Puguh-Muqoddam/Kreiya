import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getAppUserByAuthId } from "@/lib/services/auth";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next");

  const supabase = await createSupabaseServerClient();
  if (!supabase || !code) {
    return NextResponse.redirect(`${origin}/login`);
  }

  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    return NextResponse.redirect(`${origin}/login?error=oauth_callback_failed`);
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.redirect(`${origin}/login`);
  }

  try {
    const appUser = await getAppUserByAuthId(user.id);
    if (!appUser || !appUser.onboardingCompleted) {
      return NextResponse.redirect(`${origin}/onboarding`);
    }

    if (
      next &&
      next.startsWith("/") &&
      !next.startsWith("//") &&
      !next.includes("\\")
    ) {
      return NextResponse.redirect(`${origin}${next}`);
    }

    const destination = appUser.role === "ARTIST" ? "/studio" : "/explore";
    return NextResponse.redirect(`${origin}${destination}`);
  } catch {
    return NextResponse.redirect(`${origin}/onboarding`);
  }
}
