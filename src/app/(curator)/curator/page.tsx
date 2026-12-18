import React from "react";
import Link from "next/link";
import { UserRole } from "@prisma/client";
import { CuratorWorkbench } from "@/components/curator/CuratorWorkbench";
import { WireframeShell } from "@/components/glass/WireframeShell";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import { getAppUserByAuthId } from "@/lib/services/auth";
import { getCuratorWorkbenchData } from "@/lib/services/curator";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function CuratorPage() {
  const data = await getCuratorWorkbenchData();

  // Otorisasi otoritatif terhadap Prisma users.role saat database live aktif
  if (data.isLiveDb) {
    let authorized = false;
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        try {
          const appUser = await getAppUserByAuthId(user.id);
          if (
            appUser &&
            (appUser.role === UserRole.CURATOR ||
              appUser.role === UserRole.ADMIN)
          ) {
            authorized = true;
          }
        } catch {
          authorized = false;
        }
      }
    }

    if (!authorized) {
      return (
        <WireframeShell
          activeRoute="curator"
          badge="AKSES KHUSUS KURATOR"
          title="Panel Kurator Terbatas"
          subtitle="Halaman ini hanya dapat diakses oleh akun berizin CURATOR atau ADMIN yang terverifikasi di database Kreiya."
        >
          <SurfaceCard className="p-6">
            <p className="m-0 text-sm text-ink-muted">
              Masuk menggunakan akun kurator bertugas untuk mengelola verifikasi
              badge, laporan indikasi AI, sengketa escrow, dan pencatatan
              penarikan dana manual.
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <Link
                href="/login"
                className="kreiya-glossy-soga inline-flex min-h-11 items-center rounded-glass-bar px-5 text-xs font-bold text-soga-ink no-underline"
              >
                Masuk sebagai Kurator
              </Link>
              <Link
                href="/explore"
                className="kreiya-glass-control inline-flex min-h-11 items-center rounded-glass-bar px-5 text-xs font-bold text-ink no-underline"
              >
                Kembali ke Eksplorasi
              </Link>
            </div>
          </SurfaceCard>
        </WireframeShell>
      );
    }
  }

  return (
    <WireframeShell
      activeRoute="curator"
      badge="PANEL KURATOR · INTEGRITAS HUMAN-MADE"
      title="Meja Kerja Kurator & Admin Kreiya"
      subtitle="Kelola verifikasi badge Kreiya-Verified, tinjau laporan indikasi AI, mediasi sengketa escrow, dan catat penarikan dana manual berbasis append-only ledger."
    >
      <CuratorWorkbench initialData={data} />
    </WireframeShell>
  );
}
