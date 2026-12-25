import { UserRole } from "@prisma/client";
import { getAppUserByAuthId } from "@/lib/services/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type OrderViewerRole = "BUYER" | "ARTIST" | "CURATOR";

/** Menentukan hak akses pengunjung pada order live; `null` = tidak berhak melihat. */
export function getOrderViewerRole(
  appUser: { id: string; role: UserRole } | null,
  order: { buyerUserId: string; creatorUserId: string }
): OrderViewerRole | null {
  if (!appUser) return null;
  if (appUser.id === order.buyerUserId) return "BUYER";
  if (appUser.id === order.creatorUserId) return "ARTIST";
  if (appUser.role === UserRole.CURATOR || appUser.role === UserRole.ADMIN) {
    return "CURATOR";
  }
  return null;
}

/** Profil Kreiya dari sesi Supabase saat ini, atau `null` bila belum masuk. */
export async function getSessionAppUser() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user ? getAppUserByAuthId(user.id) : null;
}
