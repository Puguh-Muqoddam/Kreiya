import React from "react";
import { notFound } from "next/navigation";
import { WireframeShell } from "@/components/glass/WireframeShell";
import { InvoiceCheckoutView } from "@/components/order/InvoiceCheckoutView";
import { OrderAccessDenied } from "@/components/order/OrderAccessDenied";
import { getOrderInvoiceSummary, toClientOrderInvoice } from "@/lib/services/ledger";
import { getOrderViewerRole, getSessionAppUser } from "@/lib/services/order-access";

interface OrderInvoicePageProps {
  params: Promise<{ id: string }>;
}

export default async function OrderInvoicePage({
  params,
}: OrderInvoicePageProps) {
  const { id } = await params;
  const invoice = await getOrderInvoiceSummary(decodeURIComponent(id));
  if (!invoice) notFound();

  if (invoice.isLiveDb && !getOrderViewerRole(await getSessionAppUser(), invoice)) {
    return (
      <OrderAccessDenied
        title="Invoice Bersifat Privat"
        subtitle="Hanya pembeli, kreator terkait, atau kurator bertugas yang dapat membuka invoice ini."
      />
    );
  }

  return (
    <WireframeShell
      activeRoute="orders"
      badge={invoice.invoiceNumber}
      title={`Invoice ${invoice.invoiceNumber}`}
      subtitle="Pilih metode pembayaran yang paling nyaman. Dana ditahan aman di escrow sampai tahapan karya kamu setujui."
    >
      <InvoiceCheckoutView initialInvoice={toClientOrderInvoice(invoice)} />
    </WireframeShell>
  );
}
