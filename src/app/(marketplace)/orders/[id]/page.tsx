import React from "react";
import Link from "next/link";
import { WireframeShell } from "@/components/glass/WireframeShell";
import {
  OrderWorkspaceView,
  type ClientOrderWorkspaceDTO,
} from "@/components/order/OrderWorkspaceView";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import { getAppUserByAuthId } from "@/lib/services/auth";
import { getOrderWorkspace } from "@/lib/services/milestone";
import { createSupabaseServerClient } from "@/lib/supabase/server";

interface OrderWorkspacePageProps {
  params: Promise<{ id: string }>;
}

export default async function OrderWorkspacePage({
  params,
}: OrderWorkspacePageProps) {
  const { id } = await params;
  const workspace = await getOrderWorkspace(id);

  // Pada database live, wajib pastikan pengunjung adalah pembeli, kreator terkait, kurator, atau admin.
  let initialRole: "BUYER" | "ARTIST" = "ARTIST";
  if (workspace.isLiveDb) {
    let authorized = false;
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        try {
          const appUser = await getAppUserByAuthId(user.id);
          if (appUser) {
            if (appUser.id === workspace.buyerUserId) {
              initialRole = "BUYER";
              authorized = true;
            } else if (appUser.id === workspace.creatorUserId) {
              initialRole = "ARTIST";
              authorized = true;
            } else if (appUser.role === "CURATOR" || appUser.role === "ADMIN") {
              initialRole = "BUYER";
              authorized = true;
            }
          }
        } catch {
          authorized = false;
        }
      }
    }

    if (!authorized) {
      return (
        <WireframeShell
          activeRoute="orders"
          badge="AKSES TERBATAS"
          title="Workspace Order Bersifat Privat"
          subtitle="Hanya pembeli, kreator terkait, atau kurator bertugas yang dapat membuka detail milestone dan percakapan order ini."
        >
          <SurfaceCard className="p-6">
            <p className="m-0 text-sm text-ink-muted">
              Silakan masuk menggunakan akun yang terkait dengan order{" "}
              <span className="font-mono font-semibold text-ink">
                {workspace.invoiceNumber}
              </span>
              .
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <Link
                href="/login"
                className="kreiya-glossy-soga inline-flex min-h-11 items-center rounded-glass-bar px-5 text-xs font-bold text-soga-ink no-underline"
              >
                Masuk ke Kreiya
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

  // Jangan kirim alamat email PII ke client component props
  const {
    creatorEmail: _creatorEmail,
    buyerEmail: _buyerEmail,
    ...clientWorkspace
  } = workspace;
  void _creatorEmail;
  void _buyerEmail;

  const safeWorkspace: ClientOrderWorkspaceDTO = clientWorkspace;

  return (
    <WireframeShell
      activeRoute="orders"
      badge={`WORKSPACE MILESTONE · ${safeWorkspace.invoiceNumber}`}
      title={`Workspace Order ${safeWorkspace.invoiceNumber}`}
      subtitle="Kelola tahapan milestone escrow, unggah pratinjau ber-watermark dan bukti proses privat (UU PDP 30 hari), pantau pencairan ledger otomatis, serta chat order realtime."
    >
      <OrderWorkspaceView
        initialWorkspace={safeWorkspace}
        initialRole={initialRole}
      />
    </WireframeShell>
  );
}
