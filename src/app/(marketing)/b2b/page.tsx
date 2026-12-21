import React from "react";
import { B2BManagedPortalView } from "@/components/b2b/B2BManagedPortalView";
import { WireframeShell } from "@/components/glass/WireframeShell";

export default function B2BPage() {
  return (
    <WireframeShell
      activeRoute="b2b"
      badge="LAYANAN B2B"
      title="Komisi Terkelola untuk UMKM, Agensi & Korporasi"
      subtitle="Ajukan kebutuhan aset visual buatan tangan dengan pencocokan kreator terkurasi, jadwal terpantau, dan lisensi resmi."
    >
      <B2BManagedPortalView />
    </WireframeShell>
  );
}
