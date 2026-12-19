import React from "react";
import { WireframeShell } from "@/components/glass/WireframeShell";
import { ShowcaseHubView } from "@/components/showcase/ShowcaseHubView";

export default function ShowcasePage() {
  return (
    <WireframeShell
      activeRoute="showcase"
      badge="KURASI HUMAN-MADE"
      title="Kreiya Showcase & Creative Challenge"
      subtitle="Sorotan karya terverifikasi buatan tangan kreator Indonesia beserta pendaftaran ajang Kreiya Creative Challenge."
    >
      <ShowcaseHubView />
    </WireframeShell>
  );
}
