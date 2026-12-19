import React from "react";
import { B2BManagedPortalView } from "@/components/b2b/B2BManagedPortalView";
import { WireframeShell } from "@/components/glass/WireframeShell";

export default function B2BPage() {
  return (
    <WireframeShell
      activeRoute="b2b"
      badge="B2B MANAGED COMMISSION · MARGIN 12%"
      title="Komisi Terkelola untuk UMKM, Agensi & Korporasi"
      subtitle="Ajukan kebutuhan aset visual human-made dalam skala proyek dengan pencocokan kreator terkurasi, lisensi komersial/eksklusif UU HC No. 28/2014, dan transparansi margin kelola 12%."
    >
      <B2BManagedPortalView />
    </WireframeShell>
  );
}
