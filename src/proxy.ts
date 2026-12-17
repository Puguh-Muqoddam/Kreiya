import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

const AUTH_REQUIRED_PREFIXES = ["/studio", "/curator", "/orders", "/onboarding"];

function matchesPrefix(pathname: string, prefixes: string[]): boolean {
  return prefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

/**
 * Next.js 16 Proxy (`src/proxy.ts`).
 * - Menyegarkan sesi cookie Supabase Auth SSR.
 * - Proteksi optimistik rute ber-autentikasi & role sesuai ADR-001.
 *   Catatan keamanan:
 *   - Role istimewa (`CURATOR`, `ADMIN`) HANYA dipercaya dari `app_metadata.role`
 *     (server-managed), tidak pernah dari `user_metadata` yang bisa ditulis klien.
 *   - Otorisasi otoritatif tetap ditegakkan di Server Components/Actions terhadap Prisma `users.role`.
 * - Jika kredensial Supabase belum diisi (mode pratinjau lokal), permintaan diteruskan.
 */
export async function proxy(request: NextRequest) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    return NextResponse.next();
  }

  let response = NextResponse.next({
    request,
  });

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });
        response = NextResponse.next({
          request,
        });
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;

  if (!user && matchesPrefix(pathname, AUTH_REQUIRED_PREFIXES)) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (user) {
    const serverRole =
      typeof user.app_metadata?.role === "string"
        ? user.app_metadata.role
        : null;
    const onboardingDone =
      Boolean(serverRole) || user.user_metadata?.onboarding_completed === true;

    // Rute kurator wajib role server-managed (CURATOR atau ADMIN)
    if (pathname === "/curator" || pathname.startsWith("/curator/")) {
      if (serverRole !== "CURATOR" && serverRole !== "ADMIN") {
        return NextResponse.redirect(new URL("/explore", request.url));
      }
    }

    // Rute studio memerlukan onboarding selesai; verifikasi final ArtistProfile tetap di Server Action/Page
    if (pathname === "/studio" || pathname.startsWith("/studio/")) {
      if (!onboardingDone) {
        return NextResponse.redirect(new URL("/onboarding", request.url));
      }
      if (serverRole && serverRole !== "ARTIST" && serverRole !== "ADMIN") {
        return NextResponse.redirect(new URL("/explore", request.url));
      }
    }
  }

  return response;
}

export const config = {
  matcher: [
    "/studio/:path*",
    "/curator/:path*",
    "/orders/:path*",
    "/onboarding/:path*",
    "/login",
  ],
};
