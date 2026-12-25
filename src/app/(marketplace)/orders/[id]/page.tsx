import React from "react";
import { notFound } from "next/navigation";
import { WireframeShell } from "@/components/glass/WireframeShell";
import {
  OrderWorkspaceView,
  type ClientOrderWorkspaceDTO,
} from "@/components/order/OrderWorkspaceView";
import { OrderAccessDenied } from "@/components/order/OrderAccessDenied";
import { getOrderWorkspace } from "@/lib/services/milestone";
import { getOrderViewerRole, getSessionAppUser } from "@/lib/services/order-access";

interface OrderWorkspacePageProps {
  params: Promise<{ id: string }>;
}

export default async function OrderWorkspacePage({
  params,
}: OrderWorkspacePageProps) {
  const { id } = await params;
  const workspace = await getOrderWorkspace(id);

  if (!workspace) notFound();

  // Pada database live, hanya pembeli, kreator terkait, kurator, atau admin yang boleh masuk.
  let initialRole: "BUYER" | "ARTIST" = "ARTIST";
  if (workspace.isLiveDb) {
    const viewer = getOrderViewerRole(await getSessionAppUser(), workspace);
    if (!viewer) {
      return (
        <OrderAccessDenied
          title="Workspace Order Bersifat Privat"
          subtitle="Hanya pembeli, kreator terkait, atau kurator bertugas yang dapat membuka detail milestone dan percakapan order ini."
        />
      );
    }
    initialRole = viewer === "ARTIST" ? "ARTIST" : "BUYER";
  }

  // Jangan kirim alamat email PII ke client component props
  const {
    creatorEmail: _creatorEmail,
    buyerEmail: _buyerEmail,
    ...clientWorkspace
  } = workspace;
  void _creatorEmail;
  void _buyerEmail;

  const safeWorkspace: ClientOrderWorkspaceDTO = clientWorkspace;

  return (
    <WireframeShell
      activeRoute="orders"
      badge={safeWorkspace.invoiceNumber}
      title={`Workspace Order ${safeWorkspace.invoiceNumber}`}
      subtitle="Pantau tahapan progres, tinjau pratinjau karya, unduh sertifikat lisensi, dan diskusikan revisi di satu ruang."
    >
      <OrderWorkspaceView
        initialWorkspace={safeWorkspace}
        initialRole={initialRole}
      />
    </WireframeShell>
  );
}
