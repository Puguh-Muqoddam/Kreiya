import React from "react";
import Link from "next/link";
import { UserRole } from "@prisma/client";
import { UnitEconomicsView } from "@/components/curator/UnitEconomicsView";
import { WireframeShell } from "@/components/glass/WireframeShell";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import { getUnitEconomicsReport } from "@/lib/services/analytics";
import { getAppUserByAuthId } from "@/lib/services/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function CuratorAnalyticsPage() {
  const report = await getUnitEconomicsReport();

  if (report.isLiveDb) {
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
          badge="AKSES TERBATAS"
          title="Analitik Keuangan Khusus Admin & Kurator"
          subtitle="Laporan unit economics dan pembukuan pajak hanya dapat diakses oleh akun berizin CURATOR atau ADMIN."
        >
          <SurfaceCard className="p-6">
            <p className="m-0 text-sm text-ink-muted">
              Silakan masuk menggunakan akun kurator atau admin untuk melihat
              agregasi ledger dan mengunduh laporan pajak CSV.
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <Link
                href="/login"
                className="kreiya-glossy-soga inline-flex min-h-11 items-center rounded-control px-5 text-xs font-semibold text-soga-ink no-underline"
              >
                Masuk
              </Link>
              <Link
                href="/"
                className="kreiya-glass-control inline-flex min-h-11 items-center rounded-control px-5 text-xs font-semibold text-ink no-underline"
              >
                Kembali ke Beranda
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
      badge="UNIT ECONOMICS & PAJAK AGENT-MODEL"
      title="Analitik Keuangan & Laporan Pajak Kreiya"
      subtitle="Pantau GMV escrow, omzet kena pajak Kreiya (PPh Final UMKM 0,5% PP 55/2022), ambang PKP Rp4,8M, net take rate di luar MDR, dan ekspor pembukuan CSV."
    >
      <UnitEconomicsView report={report} />
    </WireframeShell>
  );
}
