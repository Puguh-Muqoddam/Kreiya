import React from "react";
import { notFound } from "next/navigation";
import { BriefWizard } from "@/components/brief/BriefWizard";
import { WireframeShell } from "@/components/glass/WireframeShell";
import { getServiceForBrief } from "@/lib/services/order";

interface BriefPageProps {
  params: Promise<{ serviceId: string }>;
}

export default async function BriefPage({ params }: BriefPageProps) {
  const { serviceId } = await params;
  const service = await getServiceForBrief(serviceId);
  if (!service) notFound();

  return (
    <WireframeShell
      activeRoute="brief"
      badge="FORM BRIEF"
      title="Form Brief & Pilih Lisensi"
      subtitle="Lengkapi detail proyek dan pilih cakupan lisensi sebelum mengirim permintaan ke kreator."
    >
      <BriefWizard service={service} />
    </WireframeShell>
  );
}
