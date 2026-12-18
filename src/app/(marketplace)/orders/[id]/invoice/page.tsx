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
      badge={`MINGGU 6 · /orders/${invoice.invoiceNumber}/invoice`}
      title={`Invoice Pembayaran ${invoice.invoiceNumber}`}
      subtitle="Checkout Midtrans Snap (QRIS, Virtual Account, e-wallet) dengan pemisahan akun titipan escrow dan omzet fee platform sesuai ADR-001."
    >
      <InvoiceCheckoutView initialInvoice={invoice} />
    </WireframeShell>
  );
}
