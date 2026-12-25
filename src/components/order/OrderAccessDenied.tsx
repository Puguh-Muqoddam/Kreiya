import React from "react";
import Link from "next/link";
import { WireframeShell } from "@/components/glass/WireframeShell";
import { SurfaceCard } from "@/components/ui/SurfaceCard";

export function OrderAccessDenied({
  title,
  subtitle,
}: {
  title: string;
  subtitle: string;
}) {
  return (
    <WireframeShell
      activeRoute="orders"
      badge="AKSES TERBATAS"
      title={title}
      subtitle={subtitle}
    >
      <SurfaceCard className="p-6">
        <p className="text-ink-muted m-0 text-sm">
          Silakan masuk menggunakan akun yang terkait dengan order ini.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link
            href="/login"
            className="kreiya-glossy-soga rounded-glass-bar text-soga-ink inline-flex min-h-11 items-center px-5 text-xs font-bold no-underline"
          >
            Masuk ke Kreiya
          </Link>
          <Link
            href="/explore"
            className="kreiya-glass-control rounded-glass-bar text-ink inline-flex min-h-11 items-center px-5 text-xs font-bold no-underline"
          >
            Kembali ke Eksplorasi
          </Link>
        </div>
      </SurfaceCard>
    </WireframeShell>
  );
}
