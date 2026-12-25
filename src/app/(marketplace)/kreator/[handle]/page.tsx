import React from "react";
import { notFound } from "next/navigation";
import { CreatorProfileView } from "@/components/creator/CreatorProfileView";
import { WireframeShell } from "@/components/glass/WireframeShell";
import { getPublicCreatorProfile } from "@/lib/services/service";

interface CreatorProfilePageProps {
  params: Promise<{ handle: string }>;
}

export default async function CreatorProfilePage({
  params,
}: CreatorProfilePageProps) {
  const { handle } = await params;
  const profile = await getPublicCreatorProfile(handle);
  if (!profile) notFound();

  return (
    <WireframeShell
      activeRoute="kreator"
      badge={`/@${profile.handle}`}
      title={`Etalase Kreator @${profile.handle}`}
      subtitle="Daftar layanan komisi aktif dan portofolio karya buatan tangan."
    >
      <CreatorProfileView profile={profile} />
    </WireframeShell>
  );
}
