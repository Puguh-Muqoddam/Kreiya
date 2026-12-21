import React from "react";
import { WireframeShell } from "@/components/glass/WireframeShell";
import { KreatorProView } from "@/components/pro/KreatorProView";

export default function KreatorProPage() {
  return (
    <WireframeShell
      activeRoute="pro"
      badge="KREATOR PRO"
      title="Kreator Pro untuk Studio Berkembang"
      subtitle="Sorotan di katalog, prioritas verifikasi, domain khusus, dan ringkasan performa untuk studiomu."
    >
      <KreatorProView />
    </WireframeShell>
  );
}
