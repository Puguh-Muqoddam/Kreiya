"use client";

import React, { useState } from "react";
import Link from "next/link";
import type {
  OrderStatus,
  ReportReason,
  ReportStatus,
  VerificationStatus,
} from "@prisma/client";
import { Button } from "@/components/ui/Button";
import { StatusSeal } from "@/components/ui/StatusSeal";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import {
  SUPPORTED_IRIS_BANKS,
  type IrisBankCode,
} from "@/lib/payment/iris-banks";
import {
  B2B_ORG_LABELS,
  type B2BInquiryDTO,
  type B2BInquiryStatus,
} from "@/lib/services/b2b-data";
import type {
  CreatorPayoutQueueItem,
  CuratorWorkbenchDTO,
  DisputeQueueItem,
  ReportQueueItem,
  VerificationQueueItem,
} from "@/lib/services/curator";

type CuratorTab = "verifikasi" | "laporan" | "sengketa" | "payout" | "b2b";

const REPORT_REASON_LABELS: Record<ReportReason, string> = {
  SUSPECTED_AI_GENERATION: "Indikasi Generative AI",
  COPYRIGHT_INFRINGEMENT: "Pelanggaran Hak Cipta",
  GHOSTING_OR_DELAY: "Keterlambatan / Ghosting",
  PAYMENT_DISPUTE: "Sengketa Pembayaran",
  OTHER: "Lainnya",
};

function formatIdr(amount: number): string {
  return `Rp${Math.round(amount).toLocaleString("id-ID")}`;
}

export function CuratorWorkbench({
  initialData,
}: {
  initialData: CuratorWorkbenchDTO;
}) {
  const [activeTab, setActiveTab] = useState<CuratorTab>("verifikasi");
  const [verifications, setVerifications] = useState<VerificationQueueItem[]>(
    initialData.verificationQueue
  );
  const [reports, setReports] = useState<ReportQueueItem[]>(
    initialData.reportQueue
  );
  const [disputes, setDisputes] = useState<DisputeQueueItem[]>(
    initialData.disputeQueue
  );
  const [payouts, setPayouts] = useState<CreatorPayoutQueueItem[]>(
    initialData.payoutQueue
  );
  const [b2bQueue, setB2BQueue] = useState<B2BInquiryDTO[]>(
    initialData.b2bQueue
  );

  const [noteInputs, setNoteInputs] = useState<Record<string, string>>({});
  const [b2bHandleInputs, setB2BHandleInputs] = useState<
    Record<string, string>
  >({});
  const [payoutForm, setPayoutForm] = useState<
    Record<
      string,
      {
        amount: string;
        ref: string;
        note: string;
        channel: "MANUAL_ADMIN_TRANSFER" | "MIDTRANS_IRIS";
        bank: IrisBankCode;
        account: string;
        beneficiaryName: string;
      }
    >
  >({});

  const [busyId, setBusyId] = useState<string | null>(null);
  const [banner, setBanner] = useState<{
    tone: "success" | "error" | "info";
    text: string;
  } | null>(null);

  const pendingVerificationCount = verifications.filter(
    (v) => v.verificationStatus === "PENDING" || v.verificationStatus === "UNVERIFIED"
  ).length;
  const openReportCount = reports.filter(
    (r) => r.status === "OPEN" || r.status === "UNDER_REVIEW"
  ).length;
  const openDisputeCount = disputes.filter((d) => d.status === "DISPUTED").length;
  const openB2BCount = b2bQueue.filter((b) => b.status !== "CLOSED").length;

  const postCuratorAction = async (payload: Record<string, unknown>) => {
    const res = await fetch("/api/curator/actions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      throw new Error(data.error || "Gagal memproses aksi kurator.");
    }
    return data as {
      ok: true;
      message: string;
      data: Record<string, unknown>;
    };
  };

  const handleVerifyArtist = async (
    item: VerificationQueueItem,
    decision: "APPROVE" | "REJECT" | "SUSPEND"
  ) => {
    const note =
      (noteInputs[item.artistProfileId] ?? "").trim() ||
      (decision === "APPROVE"
        ? "Bukti proses lapisan kerja terverifikasi 100% human-made."
        : "Perlu melampirkan bukti proses tahapan sketsa yang lebih jelas.");

    setBusyId(`verify-${item.artistProfileId}`);
    setBanner(null);

    try {
      const res = await postCuratorAction({
        action: "VERIFY_ARTIST",
        artistProfileId: item.artistProfileId,
        decision,
        note,
      });

      const nextStatus = (res.data.verificationStatus ??
        (decision === "APPROVE"
          ? "KREIYA_VERIFIED"
          : decision === "SUSPEND"
            ? "SUSPENDED"
            : "UNVERIFIED")) as VerificationStatus;
      const serial = (res.data.badgeSerialNumber as string | null) ?? null;

      setVerifications((prev) =>
        prev.map((v) =>
          v.artistProfileId === item.artistProfileId
            ? {
                ...v,
                verificationStatus: nextStatus,
                badgeSerialNumber: serial ?? v.badgeSerialNumber,
              }
            : v
        )
      );
      setBanner({ tone: "success", text: res.message });
    } catch (err) {
      setBanner({
        tone: "error",
        text: err instanceof Error ? err.message : "Gagal memverifikasi kreator.",
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleResolveReport = async (
    item: ReportQueueItem,
    decision: "RESOLVED" | "DISMISSED"
  ) => {
    const resolutionNote =
      (noteInputs[item.id] ?? "").trim() ||
      (decision === "RESOLVED"
        ? "Kurator menindaklanjuti laporan dan meminta pemeriksaan bukti proses kreator."
        : "Bukti proses terverifikasi manusia, laporan ditutup tanpa pelanggaran.");

    setBusyId(`report-${item.id}`);
    setBanner(null);

    try {
      const res = await postCuratorAction({
        action: "RESOLVE_REPORT",
        reportId: item.id,
        decision,
        resolutionNote,
      });

      setReports((prev) =>
        prev.map((r) =>
          r.id === item.id
            ? {
                ...r,
                status: decision as ReportStatus,
                resolutionNote,
              }
            : r
        )
      );
      setBanner({ tone: "success", text: res.message });
    } catch (err) {
      setBanner({
        tone: "error",
        text: err instanceof Error ? err.message : "Gagal menyelesaikan laporan.",
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleResolveDispute = async (
    item: DisputeQueueItem,
    decision: "RESOLVE_COMPLETE" | "RESOLVE_CANCEL"
  ) => {
    const resolutionNote =
      (noteInputs[item.orderId] ?? "").trim() ||
      (decision === "RESOLVE_CANCEL"
        ? "Sengketa diselesaikan dengan refund parsial porsi milestone yang belum disetujui (menghormati anti-ghosting M1)."
        : "Sengketa diselesaikan dengan penyelesaian order dan pencairan sisa hak kreator.");

    setBusyId(`dispute-${item.orderId}`);
    setBanner(null);

    try {
      const res = await postCuratorAction({
        action: "RESOLVE_DISPUTE",
        orderId: item.orderId,
        decision,
        resolutionNote,
      });

      const nextStatus = (res.data.status ??
        (decision === "RESOLVE_CANCEL" ? "CANCELLED" : "COMPLETED")) as OrderStatus;

      setDisputes((prev) =>
        prev.map((d) =>
          d.orderId === item.orderId
            ? { ...d, status: nextStatus, disputeSummary: resolutionNote }
            : d
        )
      );
      setBanner({ tone: "success", text: res.message });
    } catch (err) {
      setBanner({
        tone: "error",
        text: err instanceof Error ? err.message : "Gagal menyelesaikan sengketa.",
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleRecordPayout = async (item: CreatorPayoutQueueItem) => {
    const form = payoutForm[item.creatorUserId] ?? {
      amount: String(Math.min(item.availableBalance, 250_000)),
      ref: `TRF-BCA-${new Date().getFullYear()}-001`,
      note: "Transfer manual admin MVP",
      channel: "MANUAL_ADMIN_TRANSFER" as const,
      bank: "bca" as IrisBankCode,
      account: "",
      beneficiaryName: item.creatorName.replace(/\s*\(.*\)$/, ""),
    };

    const parsedAmount = Number(form.amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setBanner({ tone: "error", text: "Nominal penarikan tidak valid." });
      return;
    }
    if (parsedAmount > item.availableBalance) {
      setBanner({
        tone: "error",
        text: `Nominal melebihi saldo kreator tersedia (${formatIdr(item.availableBalance)}).`,
      });
      return;
    }

    setBusyId(`payout-${item.creatorUserId}`);
    setBanner(null);

    try {
      const res = await postCuratorAction({
        action: "RECORD_PAYOUT",
        creatorUserId: item.creatorUserId,
        amountIdr: Math.round(parsedAmount),
        payoutChannel: form.channel,
        bankReference: form.ref.trim(),
        beneficiaryBank: form.channel === "MIDTRANS_IRIS" ? form.bank : undefined,
        beneficiaryAccount:
          form.channel === "MIDTRANS_IRIS" ? form.account.trim() : "",
        beneficiaryName:
          form.channel === "MIDTRANS_IRIS" ? form.beneficiaryName.trim() : "",
        note: form.note.trim(),
      });

      setPayouts((prev) =>
        prev.map((p) =>
          p.creatorUserId === item.creatorUserId
            ? {
                ...p,
                totalPaidOut: p.totalPaidOut + Math.round(parsedAmount),
                availableBalance: Math.max(
                  0,
                  p.availableBalance - Math.round(parsedAmount)
                ),
              }
            : p
        )
      );
      setBanner({ tone: "success", text: res.message });
    } catch (err) {
      setBanner({
        tone: "error",
        text: err instanceof Error ? err.message : "Gagal mencatat payout.",
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleTriageB2B = async (
    item: B2BInquiryDTO,
    status: Exclude<B2BInquiryStatus, "NEW_INQUIRY">
  ) => {
    const assignedCreatorHandle =
      (b2bHandleInputs[item.id] ?? item.assignedCreatorHandle ?? "").trim();
    const curatorNote =
      (noteInputs[item.id] ?? "").trim() ||
      (status === "MATCHING_CREATOR"
        ? `Kreator @${assignedCreatorHandle || "arasati"} diajukan untuk pencocokan brief B2B.`
        : status === "QUOTED"
          ? "Penawaran kontrak resmi + rincian margin kelola 12% sudah dikirim ke klien."
          : "Proyek B2B ditutup setelah kontrak selesai atau dibatalkan klien.");

    setBusyId(`b2b-${item.id}`);
    setBanner(null);

    try {
      const res = await postCuratorAction({
        action: "TRIAGE_B2B",
        inquiryId: item.id,
        status,
        assignedCreatorHandle,
        curatorNote,
      });

      setB2BQueue((prev) =>
        prev.map((row) =>
          row.id === item.id
            ? {
                ...row,
                status,
                assignedCreatorHandle:
                  assignedCreatorHandle.replace(/^@+/, "") ||
                  row.assignedCreatorHandle,
                curatorNote,
              }
            : row
        )
      );
      setBanner({ tone: "success", text: res.message });
    } catch (err) {
      setBanner({
        tone: "error",
        text: err instanceof Error ? err.message : "Gagal memperbarui proyek B2B.",
      });
    } finally {
      setBusyId(null);
    }
  };

  const tabs: Array<{ id: CuratorTab; label: string; count: number }> = [
    { id: "verifikasi", label: "Verifikasi Badge", count: pendingVerificationCount },
    { id: "laporan", label: "Laporan AI & HKI", count: openReportCount },
    { id: "sengketa", label: "Mediasi Sengketa", count: openDisputeCount },
    { id: "payout", label: "Payout & Pajak", count: payouts.length },
    { id: "b2b", label: "Proyek B2B (12%)", count: openB2BCount },
  ];

  return (
    <div className="flex flex-col gap-5">
      {/* Ringkasan KPI & Mode Operasional */}
      <SurfaceCard className="p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <StatusSeal
              tone={initialData.isLiveDb ? "verified" : "escrow"}
              label={
                initialData.isLiveDb
                  ? "Database Live Terhubung"
                  : "Mode Simulasi Kurator Lokal"
              }
            />
            <span className="kreiya-glass-control rounded-glass-bar px-3 py-1 font-mono text-xs font-semibold text-ink-muted">
              Omzet Pajak Kreiya: {formatIdr(initialData.taxSummary.platformTaxableRevenue)}
            </span>
            <span className="kreiya-glass-control rounded-glass-bar px-3 py-1 font-mono text-xs font-semibold text-tarum">
              Escrow Aktif (Pass-Through):{" "}
              {formatIdr(initialData.taxSummary.activeEscrowLiability)}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/curator/analytics"
              className="kreiya-glossy-soga inline-flex min-h-11 items-center rounded-control px-4 text-xs font-semibold text-soga-ink no-underline"
            >
              Analitik &amp; Laporan Pajak CSV
            </Link>
            <Link
              href="/orders/KRY-2026-001"
              className="kreiya-glass-control inline-flex min-h-11 items-center rounded-control px-4 text-xs font-semibold text-ink no-underline hover:bg-subtle/80"
            >
              Contoh Workspace Order
            </Link>
          </div>
        </div>

        {/* Tab Navigasi Kurator */}
        <div
          role="tablist"
          aria-label="Antrean kerja kurator Kreiya"
          className="mt-4 flex flex-wrap gap-2 border-t border-hairline pt-4"
        >
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={[
                  "inline-flex min-h-11 items-center gap-2 rounded-glass-bar px-4 text-xs font-bold transition-colors",
                  active
                    ? "kreiya-glossy-soga text-soga-ink"
                    : "kreiya-glass-control text-ink hover:bg-subtle/80",
                ].join(" ")}
              >
                <span>{tab.label}</span>
                <span className="rounded-full bg-canvas/20 px-2 py-0.5 font-mono text-[11px]">
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>
      </SurfaceCard>

      {banner ? (
        <p
          role={banner.tone === "error" ? "alert" : "status"}
          className={[
            "m-0 rounded-card border p-4 text-xs font-semibold",
            banner.tone === "error"
              ? "border-error bg-error-bg text-error"
              : banner.tone === "success"
                ? "border-verified bg-verified-bg text-verified"
                : "border-tarum bg-surface text-tarum",
          ].join(" ")}
        >
          {banner.text}
        </p>
      ) : null}

      {/* TAB 1: VERIFIKASI BADGE KREIYA-VERIFIED */}
      {activeTab === "verifikasi" ? (
        <section aria-label="Antrean verifikasi kreator" className="flex flex-col gap-4">
          {verifications.length === 0 ? (
            <SurfaceCard className="p-6 text-center text-sm text-ink-muted">
              Tidak ada pengajuan verifikasi badge yang menunggu saat ini.
            </SurfaceCard>
          ) : (
            verifications.map((item) => {
              const isVerified = item.verificationStatus === "KREIYA_VERIFIED";
              return (
                <SurfaceCard key={item.artistProfileId} className="p-4 sm:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="m-0 font-serif text-lg font-bold text-ink">
                          {item.fullName}
                        </h2>
                        <span className="font-mono text-xs text-ink-muted">
                          @{item.handle}
                        </span>
                      </div>
                      <p className="mt-1 mb-0 text-xs font-semibold text-soga">
                        Spesialisasi: {item.culturalSpecialty}
                      </p>
                      <p className="mt-1.5 mb-0 max-w-2xl text-xs leading-relaxed text-ink-muted">
                        {item.bio}
                      </p>
                    </div>
                    <StatusSeal
                      tone={
                        isVerified
                          ? "verified"
                          : item.verificationStatus === "SUSPENDED"
                            ? "error"
                            : "waitlist"
                      }
                      label={
                        isVerified && item.badgeSerialNumber
                          ? `TERVERIFIKASI · ${item.badgeSerialNumber}`
                          : item.verificationStatus
                      }
                    />
                  </div>

                  <div className="kreiya-glass-well mt-3 rounded-xl p-3 font-mono text-[11px] text-ink-muted">
                    Sampel Proof of Process (Privat R2):{" "}
                    <span className="break-all text-ink">{item.sampleProofKey}</span>
                  </div>

                  {!isVerified ? (
                    <div className="mt-4 flex flex-col gap-3">
                      <div>
                        <label
                          htmlFor={`verify-note-${item.artistProfileId}`}
                          className="block text-[11px] font-semibold text-ink-muted"
                        >
                          Catatan Pemeriksaan Kurator
                        </label>
                        <input
                          id={`verify-note-${item.artistProfileId}`}
                          type="text"
                          value={noteInputs[item.artistProfileId] ?? ""}
                          onChange={(e) =>
                            setNoteInputs((prev) => ({
                              ...prev,
                              [item.artistProfileId]: e.target.value,
                            }))
                          }
                          placeholder="Contoh: Layer sketsa & timelapse konsisten 100% human-made."
                          className="mt-1 min-h-11 w-full rounded-control border border-strong bg-surface px-3 text-xs text-ink focus:border-soga focus:outline-none"
                        />
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Button
                          variant="primary"
                          size="md"
                          disabled={busyId !== null}
                          onClick={() => void handleVerifyArtist(item, "APPROVE")}
                        >
                          Terbitkan Badge Kreiya-Verified
                        </Button>
                        <Button
                          variant="secondary"
                          size="md"
                          disabled={busyId !== null}
                          onClick={() => void handleVerifyArtist(item, "REJECT")}
                        >
                          Minta Bukti Tambahan
                        </Button>
                        <Button
                          variant="ghost"
                          size="md"
                          disabled={busyId !== null}
                          onClick={() => void handleVerifyArtist(item, "SUSPEND")}
                        >
                          Tangguhkan Akun
                        </Button>
                      </div>
                    </div>
                  ) : null}
                </SurfaceCard>
              );
            })
          )}
        </section>
      ) : null}

      {/* TAB 2: LAPORAN INDIKASI AI & HKI */}
      {activeTab === "laporan" ? (
        <section aria-label="Antrean laporan indikasi AI dan HKI" className="flex flex-col gap-4">
          {reports.length === 0 ? (
            <SurfaceCard className="p-6 text-center text-sm text-ink-muted">
              Tidak ada laporan indikasi AI atau pelanggaran HKI terbuka.
            </SurfaceCard>
          ) : (
            reports.map((rep) => {
              const isClosed =
                rep.status === "RESOLVED" || rep.status === "DISMISSED";
              return (
                <SurfaceCard key={rep.id} className="p-4 sm:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <span className="font-mono text-[11px] font-bold text-error uppercase">
                        {REPORT_REASON_LABELS[rep.reason]}
                      </span>
                      <h2 className="mt-0.5 mb-0 font-serif text-base font-bold text-ink">
                        {rep.invoiceNumber
                          ? `Laporan Order ${rep.invoiceNumber}`
                          : `Laporan #${rep.id}`}
                      </h2>
                      <p className="mt-1 mb-0 text-xs text-ink-muted">
                        Pelapor: {rep.reporterName} · {rep.createdAtLabel}
                      </p>
                    </div>
                    <StatusSeal
                      tone={isClosed ? "verified" : "error"}
                      label={rep.status}
                    />
                  </div>

                  <p className="mt-3 mb-0 rounded-xl border border-hairline bg-canvas p-3 text-xs leading-relaxed text-ink">
                    {rep.details}
                  </p>

                  {rep.resolutionNote ? (
                    <p className="mt-2.5 mb-0 text-xs font-semibold text-verified">
                      Keputusan kurator: {rep.resolutionNote}
                    </p>
                  ) : null}

                  {!isClosed ? (
                    <div className="mt-4 flex flex-col gap-3">
                      <div>
                        <label
                          htmlFor={`report-note-${rep.id}`}
                          className="block text-[11px] font-semibold text-ink-muted"
                        >
                          Catatan Resolusi Kurator
                        </label>
                        <input
                          id={`report-note-${rep.id}`}
                          type="text"
                          value={noteInputs[rep.id] ?? ""}
                          onChange={(e) =>
                            setNoteInputs((prev) => ({
                              ...prev,
                              [rep.id]: e.target.value,
                            }))
                          }
                          placeholder="Tuliskan hasil verifikasi file kerja / keputusan sanksi..."
                          className="mt-1 min-h-11 w-full rounded-control border border-strong bg-surface px-3 text-xs text-ink focus:border-soga focus:outline-none"
                        />
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Button
                          variant="primary"
                          size="md"
                          disabled={busyId !== null}
                          onClick={() => void handleResolveReport(rep, "RESOLVED")}
                        >
                          Tindaklanjuti &amp; Selesaikan (RESOLVED)
                        </Button>
                        <Button
                          variant="secondary"
                          size="md"
                          disabled={busyId !== null}
                          onClick={() => void handleResolveReport(rep, "DISMISSED")}
                        >
                          Tolak Laporan (DISMISSED)
                        </Button>
                      </div>
                    </div>
                  ) : null}
                </SurfaceCard>
              );
            })
          )}
        </section>
      ) : null}

      {/* TAB 3: MEDIASI SENGKETA ESCROW */}
      {activeTab === "sengketa" ? (
        <section aria-label="Antrean mediasi sengketa escrow" className="flex flex-col gap-4">
          {disputes.length === 0 ? (
            <SurfaceCard className="p-6 text-center text-sm text-ink-muted">
              Tidak ada order dalam status sengketa (`DISPUTED`).
            </SurfaceCard>
          ) : (
            disputes.map((d) => {
              const isOpen = d.status === "DISPUTED";
              return (
                <SurfaceCard key={d.orderId} className="p-4 sm:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="m-0 font-serif text-lg font-bold text-ink">
                        Sengketa {d.invoiceNumber}
                      </h2>
                      <p className="mt-0.5 mb-0 text-xs text-ink-muted">
                        {d.serviceTitle} · Kreator{" "}
                        <span className="font-mono text-ink">
                          @{d.creatorHandle}
                        </span>{" "}
                        · Pembeli {d.buyerName}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {d.antiGhostingLocked ? (
                        <StatusSeal
                          tone="escrow"
                          label="M1 Anti-Ghosting Terkunci"
                        />
                      ) : null}
                      <StatusSeal
                        tone={isOpen ? "error" : "verified"}
                        label={d.status}
                      />
                    </div>
                  </div>

                  <p className="mt-3 mb-0 rounded-xl border border-hairline bg-canvas p-3 text-xs leading-relaxed text-ink">
                    {d.disputeSummary}
                  </p>

                  <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                    <div className="kreiya-glass-well rounded-xl p-3 text-xs">
                      <span className="block text-[11px] text-ink-muted">
                        Nilai Komisi + Lisensi
                      </span>
                      <span className="font-mono font-bold text-ink">
                        {formatIdr(d.subtotalCommission)}
                      </span>
                    </div>
                    <div className="kreiya-glass-well rounded-xl p-3 text-xs">
                      <span className="block text-[11px] text-ink-muted">
                        Porsi Refund Sah (Belum Disetujui)
                      </span>
                      <span className="font-mono font-bold text-error">
                        {formatIdr(d.refundableUnapprovedAmount)}
                      </span>
                    </div>
                    <div className="kreiya-glass-well rounded-xl p-3 text-xs">
                      <span className="block text-[11px] text-ink-muted">
                        Sisa Hak Kreator (Jika Complete)
                      </span>
                      <span className="font-mono font-bold text-verified">
                        {formatIdr(d.remainingCreatorNetAmount)}
                      </span>
                    </div>
                  </div>

                  {isOpen ? (
                    <div className="mt-4 flex flex-col gap-3">
                      <div>
                        <label
                          htmlFor={`dispute-note-${d.orderId}`}
                          className="block text-[11px] font-semibold text-ink-muted"
                        >
                          Berita Acara Keputusan Mediasi
                        </label>
                        <input
                          id={`dispute-note-${d.orderId}`}
                          type="text"
                          value={noteInputs[d.orderId] ?? ""}
                          onChange={(e) =>
                            setNoteInputs((prev) => ({
                              ...prev,
                              [d.orderId]: e.target.value,
                            }))
                          }
                          placeholder="Tuliskan dasar keputusan mediasi untuk audit order_status_history..."
                          className="mt-1 min-h-11 w-full rounded-control border border-strong bg-surface px-3 text-xs text-ink focus:border-soga focus:outline-none"
                        />
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Button
                          variant="primary"
                          size="md"
                          disabled={busyId !== null}
                          onClick={() =>
                            void handleResolveDispute(d, "RESOLVE_CANCEL")
                          }
                        >
                          Batalkan &amp; Refund Sisa ({formatIdr(d.refundableUnapprovedAmount)})
                        </Button>
                        <Button
                          variant="tarum"
                          size="md"
                          disabled={busyId !== null}
                          onClick={() =>
                            void handleResolveDispute(d, "RESOLVE_COMPLETE")
                          }
                        >
                          Selesaikan ke Kreator ({formatIdr(d.remainingCreatorNetAmount)})
                        </Button>
                      </div>
                    </div>
                  ) : null}
                </SurfaceCard>
              );
            })
          )}
        </section>
      ) : null}

      {/* TAB 4: PAYOUT MANUAL ADMIN & PEMBUKUAN PAJAK AGENT-MODEL */}
      {activeTab === "payout" ? (
        <section
          aria-label="Penarikan dana manual dan ringkasan pajak"
          className="grid grid-cols-1 gap-5 lg:grid-cols-12"
        >
          <div className="flex flex-col gap-4 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="m-0 font-serif text-lg font-bold text-ink">
                Penarikan Dana Kreator (Manual / Midtrans Iris)
              </h2>
              <span className="font-mono text-[11px] text-tarum">
                {initialData.isIrisConfigured
                  ? "Midtrans Iris Terhubung"
                  : "Iris belum aktif, pakai transfer manual"}
              </span>
            </div>
            {payouts.length === 0 ? (
              <SurfaceCard className="p-6 text-center text-sm text-ink-muted">
                Belum ada kreator dengan saldo cair di ledger.
              </SurfaceCard>
            ) : (
              payouts.map((p) => {
                const form = payoutForm[p.creatorUserId] ?? {
                  amount: String(Math.min(p.availableBalance, 250_000)),
                  ref: `TRF-BCA-${new Date().getFullYear()}-001`,
                  note: "Transfer manual admin MVP",
                  channel: "MANUAL_ADMIN_TRANSFER" as const,
                  bank: "bca" as IrisBankCode,
                  account: "",
                  beneficiaryName: p.creatorName.replace(/\s*\(.*\)$/, ""),
                };
                return (
                  <SurfaceCard key={p.creatorUserId} className="p-4 sm:p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="m-0 text-sm font-bold text-ink">
                          {p.creatorName}
                        </h3>
                        <span className="font-mono text-xs text-ink-muted">
                          @{p.creatorHandle}
                        </span>
                      </div>
                      <span className="font-mono text-base font-bold text-verified">
                        Saldo Tersedia: {formatIdr(p.availableBalance)}
                      </span>
                    </div>

                    <div className="mt-2 flex flex-wrap gap-4 font-mono text-[11px] text-ink-muted">
                      <span>Total Cair: {formatIdr(p.totalReleased)}</span>
                      <span>Total Ditarik: {formatIdr(p.totalPaidOut)}</span>
                    </div>

                    {p.availableBalance >= 50_000 ? (
                      <div className="mt-4 grid grid-cols-1 gap-3 rounded-xl border border-hairline bg-canvas p-3.5 sm:grid-cols-2">
                        <div className="sm:col-span-2">
                          <label
                            htmlFor={`payout-channel-${p.creatorUserId}`}
                            className="block text-[11px] font-semibold text-ink-muted"
                          >
                            Kanal Pencairan Dana
                          </label>
                          <select
                            id={`payout-channel-${p.creatorUserId}`}
                            value={form.channel}
                            onChange={(e) =>
                              setPayoutForm((prev) => ({
                                ...prev,
                                [p.creatorUserId]: {
                                  ...form,
                                  channel: e.target.value as
                                    | "MANUAL_ADMIN_TRANSFER"
                                    | "MIDTRANS_IRIS",
                                },
                              }))
                            }
                            className="mt-1 min-h-11 w-full rounded-control border border-strong bg-surface px-3 text-xs font-semibold text-ink"
                          >
                            <option value="MANUAL_ADMIN_TRANSFER">
                              Transfer Manual Admin (Catat Referensi Bank)
                            </option>
                            <option
                              value="MIDTRANS_IRIS"
                              disabled={
                                initialData.isLiveDb && !initialData.isIrisConfigured
                              }
                            >
                              Midtrans Iris Otomatis
                            </option>
                          </select>
                        </div>

                        <div>
                          <label
                            htmlFor={`payout-amt-${p.creatorUserId}`}
                            className="block text-[11px] font-semibold text-ink-muted"
                          >
                            Nominal Transfer (IDR, min. 50.000)
                          </label>
                          <input
                            id={`payout-amt-${p.creatorUserId}`}
                            type="number"
                            min={50000}
                            max={p.availableBalance}
                            value={form.amount}
                            onChange={(e) =>
                              setPayoutForm((prev) => ({
                                ...prev,
                                [p.creatorUserId]: {
                                  ...form,
                                  amount: e.target.value,
                                },
                              }))
                            }
                            className="mt-1 min-h-11 w-full rounded-control border border-strong bg-surface px-3 font-mono text-xs text-ink"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor={`payout-ref-${p.creatorUserId}`}
                            className="block text-[11px] font-semibold text-ink-muted"
                          >
                            No. Referensi / Idempotency Ref
                          </label>
                          <input
                            id={`payout-ref-${p.creatorUserId}`}
                            type="text"
                            value={form.ref}
                            onChange={(e) =>
                              setPayoutForm((prev) => ({
                                ...prev,
                                [p.creatorUserId]: {
                                  ...form,
                                  ref: e.target.value,
                                },
                              }))
                            }
                            className="mt-1 min-h-11 w-full rounded-control border border-strong bg-surface px-3 font-mono text-xs text-ink"
                          />
                        </div>

                        {form.channel === "MIDTRANS_IRIS" ? (
                          <>
                            <div>
                              <label
                                htmlFor={`payout-bank-${p.creatorUserId}`}
                                className="block text-[11px] font-semibold text-ink-muted"
                              >
                                Bank / E-Wallet Tujuan (Iris)
                              </label>
                              <select
                                id={`payout-bank-${p.creatorUserId}`}
                                value={form.bank}
                                onChange={(e) =>
                                  setPayoutForm((prev) => ({
                                    ...prev,
                                    [p.creatorUserId]: {
                                      ...form,
                                      bank: e.target.value as IrisBankCode,
                                    },
                                  }))
                                }
                                className="mt-1 min-h-11 w-full rounded-control border border-strong bg-surface px-3 text-xs text-ink"
                              >
                                {SUPPORTED_IRIS_BANKS.map((b) => (
                                  <option key={b.code} value={b.code}>
                                    {b.label}
                                  </option>
                                ))}
                              </select>
                            </div>
                            <div>
                              <label
                                htmlFor={`payout-acc-${p.creatorUserId}`}
                                className="block text-[11px] font-semibold text-ink-muted"
                              >
                                Nomor Rekening / HP E-Wallet
                              </label>
                              <input
                                id={`payout-acc-${p.creatorUserId}`}
                                type="text"
                                value={form.account}
                                onChange={(e) =>
                                  setPayoutForm((prev) => ({
                                    ...prev,
                                    [p.creatorUserId]: {
                                      ...form,
                                      account: e.target.value,
                                    },
                                  }))
                                }
                                placeholder="Contoh: 1234567890"
                                className="mt-1 min-h-11 w-full rounded-control border border-strong bg-surface px-3 font-mono text-xs text-ink"
                              />
                            </div>
                            <div className="sm:col-span-2">
                              <label
                                htmlFor={`payout-name-${p.creatorUserId}`}
                                className="block text-[11px] font-semibold text-ink-muted"
                              >
                                Nama Pemilik Rekening Penerima
                              </label>
                              <input
                                id={`payout-name-${p.creatorUserId}`}
                                type="text"
                                value={form.beneficiaryName}
                                onChange={(e) =>
                                  setPayoutForm((prev) => ({
                                    ...prev,
                                    [p.creatorUserId]: {
                                      ...form,
                                      beneficiaryName: e.target.value,
                                    },
                                  }))
                                }
                                className="mt-1 min-h-11 w-full rounded-control border border-strong bg-surface px-3 text-xs text-ink"
                              />
                            </div>
                          </>
                        ) : null}

                        <div className="sm:col-span-2">
                          <Button
                            variant="primary"
                            size="md"
                            disabled={busyId !== null}
                            onClick={() => void handleRecordPayout(p)}
                          >
                            {busyId === `payout-${p.creatorUserId}`
                              ? "Memproses PAYOUT..."
                              : form.channel === "MIDTRANS_IRIS"
                                ? "Kirim via Midtrans Iris & Catat Ledger"
                                : "Catat Payout Manual ke Ledger"}
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <p className="mt-3 mb-0 text-xs text-ink-muted">
                        Saldo di bawah ambang penarikan minimal Rp50.000.
                      </p>
                    )}
                  </SurfaceCard>
                );
              })
            )}
          </div>

          {/* Ringkasan Pembukuan Pajak Agent-Model */}
          <div className="lg:col-span-5">
            <SurfaceCard className="p-4 sm:p-5">
              <h2 className="m-0 font-serif text-lg font-bold text-ink">
                Pembukuan Pajak Agent-Model (ADR-001)
              </h2>
              <p className="mt-1 mb-4 text-xs text-ink-muted">
                Pemisahan ketat antara kewajiban dana titipan (bukan omzet
                pajak) dan omzet bersih platform Kreiya (dasar PPh Final UMKM
                0,5% PP 55/2022).
              </p>

              <dl className="m-0 flex flex-col gap-2.5 text-xs">
                <div className="flex justify-between gap-2">
                  <dt className="text-ink-muted">Total ESCROW_HOLD (Titipan)</dt>
                  <dd className="m-0 font-mono font-semibold text-ink">
                    {formatIdr(initialData.taxSummary.escrowHoldTotal)}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-ink-muted">Total CREATOR_RELEASE</dt>
                  <dd className="m-0 font-mono font-semibold text-ink">
                    {formatIdr(initialData.taxSummary.creatorReleaseTotal)}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-ink-muted">Total REFUND</dt>
                  <dd className="m-0 font-mono font-semibold text-ink">
                    {formatIdr(initialData.taxSummary.refundTotal)}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-ink-muted">PG_MDR_PASSTHROUGH</dt>
                  <dd className="m-0 font-mono font-semibold text-tarum">
                    {formatIdr(initialData.taxSummary.pgMdrPassThroughTotal)}
                  </dd>
                </div>
                <div className="flex justify-between gap-2 border-t border-hairline pt-2.5">
                  <dt className="font-bold text-ink">
                    Kewajiban Escrow Aktif (Pass-Through)
                  </dt>
                  <dd className="m-0 font-mono font-bold text-tarum">
                    {formatIdr(initialData.taxSummary.activeEscrowLiability)}
                  </dd>
                </div>
                <div className="flex justify-between gap-2 border-t border-strong pt-2.5">
                  <dt className="font-bold text-soga">
                    Omzet Kena Pajak Kreiya (Platform Revenue)
                  </dt>
                  <dd className="m-0 font-mono text-sm font-bold text-soga">
                    {formatIdr(initialData.taxSummary.platformTaxableRevenue)}
                  </dd>
                </div>
              </dl>
            </SurfaceCard>
          </div>
        </section>
      ) : null}

      {/* TAB 5: ANTREAN PROYEK B2B MANAGED COMMISSION (MARGIN 12%) */}
      {activeTab === "b2b" ? (
        <section
          aria-label="Antrean pencocokan proyek B2B"
          className="flex flex-col gap-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="m-0 font-serif text-lg font-bold text-ink">
              Antrean Pencocokan Proyek B2B (Margin 12% · B2B_MARGIN)
            </h2>
            <Link
              href="/b2b"
              className="kreiya-glass-control inline-flex min-h-11 items-center rounded-control px-4 text-xs font-semibold text-ink no-underline hover:bg-subtle/80"
            >
              Buka Formulir B2B
            </Link>
          </div>

          {b2bQueue.length === 0 ? (
            <SurfaceCard className="p-6 text-center text-sm text-ink-muted">
              Belum ada pengajuan proyek B2B yang masuk.
            </SurfaceCard>
          ) : (
            b2bQueue.map((item) => {
              const isClosed = item.status === "CLOSED";
              return (
                <SurfaceCard key={item.id} className="p-4 sm:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-tarum">
                          {item.ticketNumber}
                        </span>
                        <span className="text-xs text-ink-muted">
                          {B2B_ORG_LABELS[item.organizationType]}
                          {item.needNda ? " · Wajib NDA" : ""}
                        </span>
                      </div>
                      <h3 className="mt-1 mb-0 font-serif text-base font-bold text-ink">
                        {item.organizationName}
                      </h3>
                      <p className="mt-0.5 mb-0 text-xs text-ink-muted">
                        PIC: {item.contactName} · {item.assetCount} aset{" "}
                        {item.assetLabel} · Tenggat {item.targetDeadlineDays}{" "}
                        hari kerja
                      </p>
                    </div>
                    <StatusSeal
                      tone={
                        isClosed
                          ? "verified"
                          : item.status === "QUOTED"
                            ? "escrow"
                            : "waitlist"
                      }
                      label={item.status}
                    />
                  </div>

                  <p className="mt-3 mb-0 rounded-control border border-hairline bg-canvas p-3 text-xs leading-relaxed text-ink">
                    {item.projectBrief}
                  </p>

                  <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                    <div className="kreiya-glass-well rounded-xl p-3 text-xs">
                      <span className="block text-[11px] text-ink-muted">
                        Dana Hak Kreator (Escrow)
                      </span>
                      <span className="font-mono font-bold text-ink">
                        {formatIdr(item.creatorEscrowPoolIdr)}
                      </span>
                    </div>
                    <div className="kreiya-glass-well rounded-xl p-3 text-xs">
                      <span className="block text-[11px] text-ink-muted">
                        Margin Kelola 12% (B2B_MARGIN)
                      </span>
                      <span className="font-mono font-bold text-soga">
                        +{formatIdr(item.b2bManagedMarginIdr)}
                      </span>
                    </div>
                    <div className="kreiya-glass-well rounded-xl p-3 text-xs">
                      <span className="block text-[11px] text-ink-muted">
                        Estimasi Total Kontrak
                      </span>
                      <span className="font-mono font-bold text-tarum">
                        {formatIdr(item.estimatedTotalContractIdr)}
                      </span>
                    </div>
                  </div>

                  {item.assignedCreatorHandle || item.curatorNote ? (
                    <p className="mt-3 mb-0 text-xs text-verified">
                      {item.assignedCreatorHandle ? (
                        <>
                          Kreator ditugaskan:{" "}
                          <strong className="font-mono">
                            @{item.assignedCreatorHandle}
                          </strong>{" "}
                          ·{" "}
                        </>
                      ) : null}
                      {item.curatorNote}
                    </p>
                  ) : null}

                  {!isClosed ? (
                    <div className="mt-4 flex flex-col gap-3">
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div>
                          <label
                            htmlFor={`b2b-handle-${item.id}`}
                            className="block text-[11px] font-semibold text-ink-muted"
                          >
                            Handle Kreator Cocok (opsional)
                          </label>
                          <input
                            id={`b2b-handle-${item.id}`}
                            type="text"
                            value={
                              b2bHandleInputs[item.id] ??
                              item.assignedCreatorHandle ??
                              ""
                            }
                            onChange={(e) =>
                              setB2BHandleInputs((prev) => ({
                                ...prev,
                                [item.id]: e.target.value,
                              }))
                            }
                            placeholder="@arasati"
                            className="mt-1 min-h-11 w-full rounded-control border border-strong bg-surface px-3 font-mono text-xs text-ink"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor={`b2b-note-${item.id}`}
                            className="block text-[11px] font-semibold text-ink-muted"
                          >
                            Catatan Pencocokan / Penawaran
                          </label>
                          <input
                            id={`b2b-note-${item.id}`}
                            type="text"
                            value={noteInputs[item.id] ?? ""}
                            onChange={(e) =>
                              setNoteInputs((prev) => ({
                                ...prev,
                                [item.id]: e.target.value,
                              }))
                            }
                            placeholder="Contoh: Sudah konfirmasi slot @kala.kriya dan kirim proposal."
                            className="mt-1 min-h-11 w-full rounded-control border border-strong bg-surface px-3 text-xs text-ink"
                          />
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <Button
                          variant="primary"
                          size="md"
                          disabled={busyId !== null}
                          onClick={() =>
                            void handleTriageB2B(item, "MATCHING_CREATOR")
                          }
                        >
                          Tandai Pencocokan Kreator
                        </Button>
                        <Button
                          variant="tarum"
                          size="md"
                          disabled={busyId !== null}
                          onClick={() => void handleTriageB2B(item, "QUOTED")}
                        >
                          Penawaran Terkirim (QUOTED)
                        </Button>
                        <Button
                          variant="secondary"
                          size="md"
                          disabled={busyId !== null}
                          onClick={() => void handleTriageB2B(item, "CLOSED")}
                        >
                          Tutup Proyek
                        </Button>
                      </div>
                    </div>
                  ) : null}
                </SurfaceCard>
              );
            })
          )}
        </section>
      ) : null}
    </div>
  );
}
