import React from "react";
import { BriefWizard } from "@/components/brief/BriefWizard";
import { WireframeShell } from "@/components/glass/WireframeShell";
import { getServiceForBrief } from "@/lib/services/order";

interface BriefPageProps {
  params: Promise<{ serviceId: string }>;
}

export default async function BriefPage({ params }: BriefPageProps) {
  const { serviceId } = await params;
  const service = await getServiceForBrief(serviceId);

  return (
    <WireframeShell
      activeRoute="brief"
      badge={`MINGGU 5 · /brief/${service.id}`}
      title="Form Brief & Wizard Lisensi"
      subtitle="Ajukan brief komisi terstruktur dengan kalkulasi transparan Hybrid Margin-First (harga dasar + lisensi + Buyer Service Fee 3% min. Rp3.000 + estimasi MDR Midtrans)."
    >
      <BriefWizard service={service} />
    </WireframeShell>
  );
}
