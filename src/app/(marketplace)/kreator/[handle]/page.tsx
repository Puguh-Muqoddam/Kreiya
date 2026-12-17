import React from "react";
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

  return (
    <WireframeShell
      activeRoute="kreator"
      badge={`MINGGU 3 · /@${profile.handle}`}
      title={`Etalase Kreator @${profile.handle}`}
      subtitle="Halaman publik kreator dengan rewrite /@username, badge Kreiya-Verified (Human-Made), daftar layanan komisi, serta galeri portofolio ber-watermark."
    >
      <CreatorProfileView profile={profile} />
    </WireframeShell>
  );
}
