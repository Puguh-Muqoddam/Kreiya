import React from "react";
import { ExploreCatalog } from "@/components/explore/ExploreCatalog";
import { WireframeShell } from "@/components/glass/WireframeShell";
import { getInitialExploreServices } from "@/lib/services/explore";

// Katalog live harus dibaca per permintaan, bukan dibekukan saat build
export const dynamic = "force-dynamic";

export default async function ExplorePage() {
  const { items, isLiveDb } = await getInitialExploreServices();

  return (
    <WireframeShell
      activeRoute="explore"
      badge="KATALOG KOMISI"
      title="Eksplorasi Katalog Komisi"
      subtitle="Cari layanan karya buatan tangan berdasarkan kategori, batas harga, status slot, dan jenis lisensi."
    >
      <ExploreCatalog initialItems={items} isLiveDb={isLiveDb} />
    </WireframeShell>
  );
}
