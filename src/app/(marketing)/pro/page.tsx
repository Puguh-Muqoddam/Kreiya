import React from "react";
import { WireframeShell } from "@/components/glass/WireframeShell";
import { KreatorProView } from "@/components/pro/KreatorProView";

export default function KreatorProPage() {
  return (
    <WireframeShell
      activeRoute="pro"
      badge="LANGGANAN OPSIONAL · PRO_SUBSCRIPTION"
      title="Kreator Pro untuk Studio Berkembang"
      subtitle="Sorotan etalase, prioritas pemeriksaan kurator, domain khusus, dan analitik performa tanpa mengubah jaminan escrow maupun hak cipta kreator."
    >
      <KreatorProView />
    </WireframeShell>
  );
}
