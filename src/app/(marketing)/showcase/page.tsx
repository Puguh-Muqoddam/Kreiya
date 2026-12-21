import React from "react";
import { WireframeShell } from "@/components/glass/WireframeShell";
import { ShowcaseHubView } from "@/components/showcase/ShowcaseHubView";

export default function ShowcasePage() {
  return (
    <WireframeShell
      activeRoute="showcase"
      badge="KURASI KREATOR"
      title="Kreiya Showcase & Creative Challenge"
      subtitle="Karya pilihan kreator terverifikasi Indonesia beserta pendaftaran Kreiya Creative Challenge."
    >
      <ShowcaseHubView />
    </WireframeShell>
  );
}
