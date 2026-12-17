import React from "react";
import { ExploreCatalog } from "@/components/explore/ExploreCatalog";
import { WireframeShell } from "@/components/glass/WireframeShell";
import { getInitialExploreServices } from "@/lib/services/explore";

export default async function ExplorePage() {
  const { items, isLiveDb } = await getInitialExploreServices();

  return (
    <WireframeShell
      activeRoute="explore"
      badge="MINGGU 4 · /explore"
      title="Eksplorasi Katalog Komisi"
      subtitle="Saring layanan komisi buatan tangan manusia berdasarkan kategori (termasuk Motif Nusantara), batas harga, status slot, dan cakupan lisensi UU HC No. 28/2014."
    >
      <ExploreCatalog initialItems={items} isLiveDb={isLiveDb} />
    </WireframeShell>
  );
}
