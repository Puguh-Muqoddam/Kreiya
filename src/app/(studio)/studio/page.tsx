import React from "react";
import { WireframeShell } from "@/components/glass/WireframeShell";
import { StudioWorkbench } from "@/components/studio/StudioWorkbench";
import { getAppUserByAuthId } from "@/lib/services/auth";
import { getStudioIncomingBriefs } from "@/lib/services/order";
import { getStudioInitialServices } from "@/lib/services/service";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default async function StudioPage() {
  let appUserId: string | undefined;
  let artistProfileId: string | undefined;

  if (process.env.DATABASE_URL) {
    try {
      const supabase = await createSupabaseServerClient();
      const authUser = supabase
        ? (await supabase.auth.getUser()).data.user
        : null;
      if (authUser) {
        const appUser = await getAppUserByAuthId(authUser.id);
        appUserId = appUser?.id;
        artistProfileId = appUser?.artistProfile?.id;
      }
    } catch {
      // Tetap lanjut ke mode pratinjau lokal bila DB belum dimigrasi
    }
  }

  const { services, isLiveDb } = await getStudioInitialServices(appUserId);
  const initialBriefs = await getStudioIncomingBriefs(artistProfileId);

  return (
    <WireframeShell
      activeRoute="studio"
      badge="STUDIO KREATOR"
      title="Studio Kreator"
      subtitle="Kelola layanan komisi, tinjau brief yang masuk, dan unggah karya portofolio studiomu."
    >
      <StudioWorkbench
        initialServices={services}
        initialBriefs={initialBriefs}
        isLiveDb={isLiveDb}
      />
    </WireframeShell>
  );
}
