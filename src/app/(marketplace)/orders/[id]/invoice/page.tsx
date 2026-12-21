import React from "react";
import { WireframeShell } from "@/components/glass/WireframeShell";
import { InvoiceCheckoutView } from "@/components/order/InvoiceCheckoutView";
import { getOrderInvoiceSummary } from "@/lib/services/ledger";

interface OrderInvoicePageProps {
  params: Promise<{ id: string }>;
}

export default async function OrderInvoicePage({
  params,
}: OrderInvoicePageProps) {
  const { id } = await params;
  const invoice = await getOrderInvoiceSummary(decodeURIComponent(id));

  return (
    <WireframeShell
      activeRoute="orders"
      badge={invoice.invoiceNumber}
      title={`Invoice ${invoice.invoiceNumber}`}
      subtitle="Pilih metode pembayaran yang paling nyaman. Dana ditahan aman di escrow sampai tahapan karya kamu setujui."
    >
      <InvoiceCheckoutView initialInvoice={invoice} />
    </WireframeShell>
  );
}
