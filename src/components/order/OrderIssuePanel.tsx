"use client";

import React, { useState } from "react";
import type { OrderStatus } from "@prisma/client";
import { Button } from "@/components/ui/Button";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import type { OrderReportReason } from "@/lib/validators/report";

const REASON_LABELS: Record<OrderReportReason, string> = {
  GHOSTING_OR_DELAY: "Tidak ada kabar atau terlambat",
  PAYMENT_DISPUTE: "Masalah pembayaran atau refund",
  SUSPECTED_AI_GENERATION: "Dugaan karya buatan AI",
  COPYRIGHT_INFRINGEMENT: "Pelanggaran hak cipta",
  OTHER: "Masalah lain",
};

const FIELD_CLASS =
  "mt-1 w-full rounded-control border border-strong bg-surface px-3 py-2 text-xs text-ink focus:border-soga";

export function OrderIssuePanel({
  invoiceNumber,
  orderStatus,
  onDisputeOpened,
}: {
  invoiceNumber: string;
  orderStatus: OrderStatus;
  onDisputeOpened: (note: string) => void;
}) {
  const [reason, setReason] = useState<OrderReportReason>("GHOSTING_OR_DELAY");
  const [details, setDetails] = useState("");
  const [wantsMediation, setWantsMediation] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  const canMediate = orderStatus === "FUNDED" || orderStatus === "IN_PROGRESS";
  const openDispute = canMediate && wantsMediation;

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch(
        `/api/orders/${encodeURIComponent(invoiceNumber)}/reports`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ reason, details, openDispute }),
        }
      );
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setNotice({ ok: false, text: data.error || "Laporan gagal dikirim." });
        return;
      }
      setNotice({ ok: true, text: data.message });
      setDetails("");
      if (openDispute) onDisputeOpened(data.message);
    } catch {
      setNotice({
        ok: false,
        text: "Laporan belum terkirim. Periksa koneksi lalu coba lagi.",
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <SurfaceCard className="p-4 sm:p-5">
      <h2 className="text-ink m-0 font-serif text-base font-bold">
        Ada masalah dengan pesanan?
      </h2>
      <p className="text-ink-muted mt-1 mb-0 text-xs">
        {orderStatus === "DISPUTED"
          ? "Kurator sedang meninjau pesanan ini. Dana yang belum cair ditahan sampai ada keputusan."
          : "Kurator Kreiya akan membaca laporanmu bersama riwayat pesanan ini."}
      </p>

      {orderStatus !== "DISPUTED" ? (
        <details className="mt-3">
          <summary className="text-soga flex min-h-11 cursor-pointer items-center text-xs font-bold">
            Laporkan ke kurator
          </summary>
          <form onSubmit={handleSubmit} className="mt-2 flex flex-col gap-3">
            <div>
              <label
                htmlFor="issue-reason"
                className="text-ink-muted block text-[11px] font-semibold"
              >
                Jenis masalah
              </label>
              <select
                id="issue-reason"
                value={reason}
                onChange={(e) => setReason(e.target.value as OrderReportReason)}
                className={`${FIELD_CLASS} min-h-11`}
              >
                {Object.entries(REASON_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="issue-details"
                className="text-ink-muted block text-[11px] font-semibold"
              >
                Apa yang terjadi? (minimal 20 karakter)
              </label>
              <textarea
                id="issue-details"
                rows={4}
                required
                minLength={20}
                maxLength={1500}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                className={FIELD_CLASS}
              />
            </div>
            {canMediate ? (
              <label className="text-ink flex min-h-11 items-start gap-2.5 text-xs">
                <input
                  type="checkbox"
                  checked={wantsMediation}
                  onChange={(e) => setWantsMediation(e.target.checked)}
                  className="accent-soga mt-0.5 h-4 w-4"
                />
                <span>
                  Buka mediasi dan tahan dana yang belum cair. Pengerjaan berhenti
                  sampai kurator memutuskan.
                </span>
              </label>
            ) : null}
            <Button type="submit" variant="secondary" disabled={busy}>
              {busy ? "Mengirim..." : openDispute ? "Buka Mediasi" : "Kirim Laporan"}
            </Button>
          </form>
        </details>
      ) : null}

      {notice ? (
        <p
          role={notice.ok ? "status" : "alert"}
          className={[
            "rounded-control mt-3 mb-0 border p-3 text-xs font-semibold",
            notice.ok
              ? "border-verified bg-verified-bg text-verified"
              : "border-error bg-error-bg text-error",
          ].join(" ")}
        >
          {notice.text}
        </p>
      ) : null}
    </SurfaceCard>
  );
}
