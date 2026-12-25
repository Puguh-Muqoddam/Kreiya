"use client";

import React, { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import type { MilestoneStatus, OrderStatus } from "@prisma/client";
import { OrderChatPanel } from "@/components/order/OrderChatPanel";
import { OrderIssuePanel } from "@/components/order/OrderIssuePanel";
import { Button } from "@/components/ui/Button";
import { StatusSeal } from "@/components/ui/StatusSeal";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import { computeWorkspaceLedgerSummary } from "@/lib/services/ledger-accounts";
import type {
  OrderWorkspaceDTO,
  WorkspaceHistoryDTO,
  WorkspaceLedgerRowDTO,
  WorkspaceMessageDTO,
  WorkspaceMilestoneDTO,
} from "@/lib/services/milestone";

import { sha256Hex, shrinkImageForUpload } from "@/lib/storage/client-upload";
import { MAX_PROOF_BYTES } from "@/lib/validators/proof";

export type ClientOrderWorkspaceDTO = Omit<
  OrderWorkspaceDTO,
  "creatorEmail" | "buyerEmail"
>;

interface OrderWorkspaceViewProps {
  initialWorkspace: ClientOrderWorkspaceDTO;
  initialRole: "BUYER" | "ARTIST";
}

function formatIdr(amount: number): string {
  return `Rp${Math.round(amount).toLocaleString("id-ID")}`;
}

function formatShortDate(iso: string | null): string {
  if (!iso) return "-";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function getMilestoneBadge(status: MilestoneStatus): {
  label: string;
  className: string;
} {
  switch (status) {
    case "APPROVED":
      return {
        label: "DISETUJUI · CAIR",
        className: "border-verified/40 bg-verified-bg text-verified",
      };
    case "SUBMITTED":
      return {
        label: "MENUNGGU TINJAUAN",
        className: "border-soga/40 bg-surface text-soga",
      };
    case "REVISION_REQUESTED":
      return {
        label: "PERLU REVISI",
        className: "border-error/40 bg-error-bg text-error",
      };
    default:
      return {
        label: "MENUNGGU KREATOR",
        className: "border-hairline bg-canvas text-ink-muted",
      };
  }
}

function getOrderStatusSeal(status: OrderStatus): {
  tone: "verified" | "escrow" | "error" | "waitlist";
  label: string;
} {
  switch (status) {
    case "COMPLETED":
      return { tone: "verified", label: "COMPLETED · KOMISI SELESAI" };
    case "IN_PROGRESS":
      return { tone: "escrow", label: "IN PROGRESS · ESCROW AKTIF" };
    case "FUNDED":
      return { tone: "escrow", label: "FUNDED · ESCROW MIDTRANS" };
    case "DISPUTED":
      return { tone: "error", label: "DISPUTED · TINJAUAN KURATOR" };
    default:
      return { tone: "waitlist", label: status };
  }
}

/**
 * Ilustrasi skematik lapisan wireframe SVG murni (tanpa aset Generative AI)
 * untuk pratinjau progres milestone di mode simulasi lokal.
 */
function WireframeLayerPreview({
  sequenceOrder,
  creatorHandle,
  objectKey,
}: {
  sequenceOrder: number;
  creatorHandle: string;
  objectKey: string | null;
}) {
  const stageLabel =
    sequenceOrder === 1
      ? "Lapisan Sketsa Kasar (Watermark)"
      : sequenceOrder === 2
        ? "Lapisan Lineart & Warna Dasar"
        : "Lapisan Final Render + Proof of Process";

  return (
    <div className="mt-3 overflow-hidden rounded-xl border border-hairline bg-canvas p-3">
      <svg
        viewBox="0 0 420 128"
        role="img"
        aria-label={`Skema pratinjau ber-watermark ${stageLabel}`}
        className="h-28 w-full rounded-lg border border-hairline bg-surface"
      >
        <defs>
          <pattern
            id={`wm-grid-${sequenceOrder}`}
            width="140"
            height="48"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(-18)"
          >
            <text
              x="6"
              y="26"
              fontSize="9"
              fontWeight="700"
              fill="currentColor"
              fillOpacity="0.16"
            >
              {`KREIYA · @${creatorHandle} · NO-AI`}
            </text>
          </pattern>
        </defs>
        <rect
          width="420"
          height="128"
          fill={`url(#wm-grid-${sequenceOrder})`}
          className="text-ink"
        />
        <g
          fill="none"
          stroke="currentColor"
          strokeWidth="1.2"
          className="text-soga"
          opacity="0.65"
        >
          <rect x="20" y="20" width="96" height="88" rx="10" />
          <circle cx="68" cy="52" r="16" />
          <path d="M40 94 C44 76, 92 76, 96 94" />
        </g>
        <g
          fill="none"
          stroke="currentColor"
          strokeWidth="1.1"
          className="text-tarum"
          opacity="0.7"
        >
          <rect x="134" y="24" width="124" height="14" rx="4" />
          <rect x="134" y="48" width="94" height="10" rx="4" />
          <rect x="134" y="68" width="150" height="10" rx="4" />
          <rect x="134" y="88" width="110" height="12" rx="6" />
        </g>
        <text
          x="398"
          y="112"
          textAnchor="end"
          fontSize="10"
          fontFamily="monospace"
          fill="currentColor"
          className="text-ink-muted"
        >
          {`WebP · X-Robots-Tag: noai`}
        </text>
      </svg>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-ink-muted">
        <span className="font-semibold text-ink">{stageLabel}</span>
        {objectKey ? (
          <span className="max-w-full truncate font-mono text-[10px]">
            {objectKey}
          </span>
        ) : null}
      </div>
    </div>
  );
}

export function OrderWorkspaceView({
  initialWorkspace,
  initialRole,
}: OrderWorkspaceViewProps) {
  const [activeRole, setActiveRole] = useState<"BUYER" | "ARTIST">(initialRole);
  const [orderStatus, setOrderStatus] = useState<OrderStatus>(
    initialWorkspace.status
  );
  const [milestones, setMilestones] = useState<WorkspaceMilestoneDTO[]>(
    initialWorkspace.milestones
  );
  const [ledgerEntries, setLedgerEntries] = useState<WorkspaceLedgerRowDTO[]>(
    initialWorkspace.ledgerEntries
  );
  const [messages, setMessages] = useState<WorkspaceMessageDTO[]>(
    initialWorkspace.messages
  );
  const [history, setHistory] = useState<WorkspaceHistoryDTO[]>(
    initialWorkspace.history
  );
  const [usedRevisions, setUsedRevisions] = useState<number>(
    initialWorkspace.usedRevisions
  );
  const [antiGhostingLocked, setAntiGhostingLocked] = useState<boolean>(
    initialWorkspace.antiGhostingLocked
  );
  const [proofSha256Preview, setProofSha256Preview] = useState<string | null>(
    initialWorkspace.sha256ArtworkHash
  );

  // State form per milestone
  const [noteByMilestone, setNoteByMilestone] = useState<Record<number, string>>(
    {
      1: "Sketsa kasar komposisi karakter dan arah pencahayaan hangat sudah siap ditinjau.",
      2: "Lineart bersih dan palet warna dasar hangat sudah disesuaikan dengan brief.",
      3: "Final render resolusi penuh selesai beserta bukti proses lapisan kerja (Proof of Process).",
    }
  );
  const [revisionNoteByMilestone, setRevisionNoteByMilestone] = useState<
    Record<number, string>
  >({});
  const [uploadedPreviewByMilestone, setUploadedPreviewByMilestone] = useState<
    Record<number, string>
  >({});
  const [uploadedProofKey, setUploadedProofKey] = useState<string>("");
  const [uploadedProofExpiresAt, setUploadedProofExpiresAt] = useState<
    string | null
  >(null);

  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [banner, setBanner] = useState<{
    tone: "info" | "success" | "error";
    text: string;
  } | null>(null);
  const [lastEmailSubject, setLastEmailSubject] = useState<string | null>(null);

  const ledgerSummary = useMemo(
    () => computeWorkspaceLedgerSummary(ledgerEntries),
    [ledgerEntries]
  );

  const appendMessageUnique = useCallback((msg: WorkspaceMessageDTO) => {
    setMessages((prev) =>
      prev.some((existing) => existing.id === msg.id) ? prev : [...prev, msg]
    );
  }, []);

  const handleUploadPreview = async (
    sequenceOrder: number,
    file: File | null
  ) => {
    if (!file) return;
    setBusyKey(`preview-${sequenceOrder}`);
    setBanner(null);

    try {
      const formData = new FormData();
      formData.set("file", await shrinkImageForUpload(file));
      formData.set(
        "title",
        `${initialWorkspace.invoiceNumber}-milestone-${sequenceOrder}`
      );

      const res = await fetch("/api/storage/portfolio", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();

      if (!res.ok || !data.ok) {
        setBanner({
          tone: "error",
          text: data.error || "Gagal memproses pratinjau ber-watermark.",
        });
        return;
      }

      const previewRef: string =
        data.publicUrl || `/${data.objectKey || `preview-m${sequenceOrder}.webp`}`;
      setUploadedPreviewByMilestone((prev) => ({
        ...prev,
        [sequenceOrder]: previewRef,
      }));
      setBanner({
        tone: "success",
        text: `${data.message} (${data.width}x${data.height}px, WebP ber-watermark).`,
      });
    } catch {
      setBanner({
        tone: "error",
        text: "Gagal mengunggah pratinjau ber-watermark.",
      });
    } finally {
      setBusyKey(null);
    }
  };

  const handleUploadProof = async (file: File | null) => {
    if (!file) return;
    if (file.size > MAX_PROOF_BYTES) {
      setBanner({
        tone: "error",
        text: "Ukuran file bukti proses maksimal 25 MB.",
      });
      return;
    }
    setBusyKey("proof-upload");
    setBanner(null);

    try {
      const res = await fetch("/api/storage/proof", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderInvoice: initialWorkspace.invoiceNumber,
          filename: file.name,
          byteLength: file.size,
        }),
      });
      const data = await res.json();

      if (!res.ok || !data.ok) {
        setBanner({
          tone: "error",
          text: data.error || "Gagal mengunggah bukti proses.",
        });
        return;
      }

      // File dikirim langsung ke bucket privat; uploadUrl kosong hanya pada mode simulasi
      if (data.uploadUrl) {
        const put = await fetch(data.uploadUrl, { method: "PUT", body: file });
        if (!put.ok) {
          setBanner({
            tone: "error",
            text: "Penyimpanan menolak file bukti proses. Coba unggah lagi.",
          });
          return;
        }
      }

      setUploadedProofKey(data.objectKey);
      setUploadedProofExpiresAt(data.proofExpiresAt ?? null);
      setProofSha256Preview(await sha256Hex(file));
      setBanner({
        tone: "success",
        text: `Bukti proses berhasil diunggah (akan dihapus otomatis pada ${formatShortDate(data.proofExpiresAt)}).`,
      });
    } catch {
      setBanner({
        tone: "error",
        text: "Bukti proses belum terunggah. Periksa koneksi lalu coba lagi.",
      });
    } finally {
      setBusyKey(null);
    }
  };

  const handleAttachDemoProof = () => {
    const expiry = new Date(
      Date.now() + 30 * 24 * 60 * 60 * 1000
    ).toISOString();
    const demoKey = `proof-of-process/${initialWorkspace.invoiceNumber.toLowerCase()}/${initialWorkspace.creatorHandle}/timelapse-dan-layer.clip`;
    setUploadedProofKey(demoKey);
    setUploadedProofExpiresAt(expiry);
    setProofSha256Preview(
      "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"
    );
    setBanner({
      tone: "info",
      text: "Bukti proses contoh berhasil dilampirkan (berbatas simpan otomatis 30 hari).",
    });
  };

  const handleSubmitMilestone = async (milestone: WorkspaceMilestoneDTO) => {
    const seq = milestone.sequenceOrder;
    const note = (noteByMilestone[seq] ?? "").trim();
    const previewUrl =
      uploadedPreviewByMilestone[seq] ||
      milestone.previewWatermarkedUrl ||
      `/portfolio/${initialWorkspace.creatorHandle}/${initialWorkspace.invoiceNumber.toLowerCase()}-m${seq}-watermarked.webp`;
    const proofKey =
      seq === 3 ? uploadedProofKey || milestone.proofOfProcessKey || "" : "";

    if (seq === 3 && !proofKey) {
      setBanner({
        tone: "error",
        text: "Milestone 3 (Final) wajib melampirkan bukti proses (Proof of Process) terlebih dahulu.",
      });
      return;
    }

    setBusyKey(`submit-${seq}`);
    setBanner(null);

    try {
      const res = await fetch(
        `/api/orders/${encodeURIComponent(initialWorkspace.invoiceNumber)}/milestones`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "SUBMIT",
            orderId: initialWorkspace.invoiceNumber,
            milestoneId: milestone.id,
            sequenceOrder: seq,
            previewWatermarkedUrl: previewUrl,
            proofOfProcessKey: proofKey,
            note,
          }),
        }
      );

      const data = await res.json();
      if (!res.ok || !data.ok) {
        setBanner({
          tone: "error",
          text: data.error || "Gagal mengirim milestone.",
        });
        return;
      }

      setOrderStatus(data.orderStatus as OrderStatus);
      setMilestones((prev) =>
        prev.map((m) =>
          m.sequenceOrder === seq
            ? {
                ...m,
                status: "SUBMITTED",
                previewWatermarkedUrl: previewUrl,
                proofOfProcessKey: proofKey || m.proofOfProcessKey,
                proofExpiresAt:
                  data.proofExpiresAt ||
                  uploadedProofExpiresAt ||
                  m.proofExpiresAt,
                latestNote: note,
              }
            : m
        )
      );
      setHistory((prev) => [
        ...prev,
        {
          id: `hist-sub-${seq}-${Date.now()}`,
          fromStatus: orderStatus,
          toStatus: data.orderStatus as OrderStatus,
          note: `Kreator mengirim ${milestone.title}.`,
          createdAtLabel: new Date().toLocaleTimeString("id-ID", {
            hour: "2-digit",
            minute: "2-digit",
          }),
        },
      ]);
      if (data.emailNotification?.subject) {
        setLastEmailSubject(
          `${data.emailNotification.subject} (${data.emailNotification.mode})`
        );
      }
      setBanner({
        tone: "success",
        text: data.message,
      });
    } catch {
      setBanner({
        tone: "error",
        text: "Terjadi gangguan jaringan saat mengirim milestone.",
      });
    } finally {
      setBusyKey(null);
    }
  };

  const handleReviewMilestone = async (
    milestone: WorkspaceMilestoneDTO,
    decision: "APPROVE" | "REQUEST_REVISION"
  ) => {
    const seq = milestone.sequenceOrder;
    const revNote = (revisionNoteByMilestone[seq] ?? "").trim();

    if (decision === "REQUEST_REVISION") {
      if (usedRevisions >= initialWorkspace.maxRevisions) {
        setBanner({
          tone: "error",
          text: `Kuota revisi (maksimal ${initialWorkspace.maxRevisions} kali) sudah habis terpakai.`,
        });
        return;
      }
      if (revNote.length < 5) {
        setBanner({
          tone: "error",
          text: "Tuliskan catatan revisi minimal 5 karakter sebelum mengirim permintaan revisi.",
        });
        return;
      }
    }

    setBusyKey(`${decision}-${seq}`);
    setBanner(null);

    try {
      const res = await fetch(
        `/api/orders/${encodeURIComponent(initialWorkspace.invoiceNumber)}/milestones`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "REVIEW",
            orderId: initialWorkspace.invoiceNumber,
            milestoneId: milestone.id,
            sequenceOrder: seq,
            decision,
            revisionNote: revNote,
          }),
        }
      );

      const data = await res.json();
      if (!res.ok || !data.ok) {
        setBanner({
          tone: "error",
          text: data.error || "Gagal memproses tinjauan milestone.",
        });
        return;
      }

      if (decision === "REQUEST_REVISION") {
        setUsedRevisions((prev) =>
          typeof data.usedRevisions === "number" ? data.usedRevisions : prev + 1
        );
        setMilestones((prev) =>
          prev.map((m) =>
            m.sequenceOrder === seq
              ? { ...m, status: "REVISION_REQUESTED", latestNote: revNote }
              : m
          )
        );
        setRevisionNoteByMilestone((prev) => ({ ...prev, [seq]: "" }));
        appendMessageUnique({
          id: `rev-msg-${seq}-${Date.now()}`,
          senderId: initialWorkspace.buyerUserId,
          senderName: initialWorkspace.buyerName,
          senderRole: "BUYER",
          body: `[Permintaan Revisi M${seq}] ${revNote}`,
          attachmentUrl: null,
          createdAtIso: new Date().toISOString(),
          createdAtLabel: new Date().toLocaleTimeString("id-ID", {
            hour: "2-digit",
            minute: "2-digit",
          }),
        });
      } else {
        setOrderStatus(data.orderStatus as OrderStatus);
        if (seq === 1 || data.antiGhostingLocked) {
          setAntiGhostingLocked(true);
        }
        setMilestones((prev) =>
          prev.map((m) =>
            m.sequenceOrder === seq
              ? {
                  ...m,
                  status: "APPROVED",
                  approvedAt: new Date().toISOString(),
                }
              : m
          )
        );

        if (Array.isArray(data.recordedEntries)) {
          setLedgerEntries((prev) => {
            const keys = new Set(prev.map((r) => r.idempotencyKey));
            const fresh = (
              data.recordedEntries as WorkspaceLedgerRowDTO[]
            ).filter((r) => !keys.has(r.idempotencyKey));
            return [...prev, ...fresh];
          });
        }
      }

      setHistory((prev) => [
        ...prev,
        {
          id: `hist-rev-${seq}-${Date.now()}`,
          fromStatus: orderStatus,
          toStatus: (data.orderStatus as OrderStatus) || orderStatus,
          note: data.message,
          createdAtLabel: new Date().toLocaleTimeString("id-ID", {
            hour: "2-digit",
            minute: "2-digit",
          }),
        },
      ]);

      if (data.emailNotification?.subject) {
        setLastEmailSubject(
          `${data.emailNotification.subject} (${data.emailNotification.mode})`
        );
      }

      setBanner({
        tone: "success",
        text: data.message,
      });
    } catch {
      setBanner({
        tone: "error",
        text: "Terjadi gangguan jaringan saat memproses tinjauan milestone.",
      });
    } finally {
      setBusyKey(null);
    }
  };

  const isOrderActive = orderStatus === "FUNDED" || orderStatus === "IN_PROGRESS";
  const orderSeal = getOrderStatusSeal(orderStatus);

  return (
    <div className="flex flex-col gap-5">
      {/* Bar Ringkasan Order & Pemilih Perspektif Simulasi */}
      <SurfaceCard className="p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <StatusSeal tone={orderSeal.tone} label={orderSeal.label} />
            <StatusSeal
              tone="verified"
              label={`Lisensi ${initialWorkspace.licenseLabel}`}
            />
            {antiGhostingLocked ? (
              <StatusSeal
                tone="escrow"
                label="Anti-Ghosting Terkunci (M1 Disetujui)"
              />
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="kreiya-glass-control rounded-glass-bar px-3 py-1.5 font-mono text-xs font-semibold text-ink-muted">
              Revisi: {usedRevisions}/{initialWorkspace.maxRevisions}
            </span>
            <Link
              href={`/orders/${initialWorkspace.invoiceNumber}/invoice`}
              className="kreiya-glass-control inline-flex min-h-11 items-center rounded-control px-4 text-xs font-bold text-ink no-underline hover:bg-subtle/80"
            >
              Lihat Invoice
            </Link>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-hairline pt-3.5">
          <div className="min-w-0">
            <p className="m-0 text-sm font-bold text-ink">
              {initialWorkspace.projectTitle}
            </p>
            <p className="mt-0.5 mb-0 text-xs text-ink-muted">
              Layanan: {initialWorkspace.serviceTitle} · Kreator{" "}
              <span className="font-mono text-ink">
                @{initialWorkspace.creatorHandle}
              </span>{" "}
              · Pembeli {initialWorkspace.buyerName}
            </p>
          </div>

          {/* Toggle Perspektif Pratinjau (hanya muncul saat mode pratinjau) */}
          {!initialWorkspace.isLiveDb ? (
            <div
              role="group"
              aria-label="Pilih sudut pandang pratinjau"
              className="flex flex-wrap items-center gap-1.5"
            >
              <span className="mr-1 text-[11px] font-semibold text-ink-muted">
                Pratinjau sebagai:
              </span>
              <button
                type="button"
                onClick={() => setActiveRole("ARTIST")}
                aria-pressed={activeRole === "ARTIST"}
                className={[
                  "min-h-11 rounded-control px-3.5 text-xs font-bold transition-colors",
                  activeRole === "ARTIST"
                    ? "kreiya-glossy-soga text-soga-ink"
                    : "kreiya-glass-control text-ink hover:bg-subtle/80",
                ].join(" ")}
              >
                Kreator
              </button>
              <button
                type="button"
                onClick={() => setActiveRole("BUYER")}
                aria-pressed={activeRole === "BUYER"}
                className={[
                  "min-h-11 rounded-control px-3.5 text-xs font-bold transition-colors",
                  activeRole === "BUYER"
                    ? "kreiya-glossy-soga text-soga-ink"
                    : "kreiya-glass-control text-ink hover:bg-subtle/80",
                ].join(" ")}
              >
                Pembeli
              </button>
            </div>
          ) : null}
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

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Kolom Kiri (7 kolom): Timeline 3 Milestone di Permukaan Solid */}
        <section
          aria-labelledby="milestone-timeline-heading"
          className="flex flex-col gap-4 lg:col-span-7"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2
              id="milestone-timeline-heading"
              className="m-0 font-serif text-xl font-bold text-ink"
            >
              Timeline Milestone Escrow (30% · 30% · 40%)
            </h2>
            <span className="font-mono text-xs text-ink-muted">
              Komisi + Lisensi: {formatIdr(initialWorkspace.subtotalCommission)}
            </span>
          </div>

          {milestones.map((m) => {
            const prevApproved =
              m.sequenceOrder === 1 ||
              milestones.some(
                (other) =>
                  other.sequenceOrder === m.sequenceOrder - 1 &&
                  other.status === "APPROVED"
              );
            const badge = getMilestoneBadge(m.status);
            const canCreatorSubmit =
              activeRole === "ARTIST" &&
              prevApproved &&
              (m.status === "PENDING" || m.status === "REVISION_REQUESTED") &&
              isOrderActive;
            const canBuyerReview =
              activeRole === "BUYER" && m.status === "SUBMITTED" && isOrderActive;
            const previewRef =
              uploadedPreviewByMilestone[m.sequenceOrder] ||
              m.previewWatermarkedUrl;
            const effectiveProofKey =
              m.sequenceOrder === 3
                ? uploadedProofKey || m.proofOfProcessKey
                : m.proofOfProcessKey;
            const effectiveProofExpiry =
              m.sequenceOrder === 3
                ? uploadedProofExpiresAt || m.proofExpiresAt
                : m.proofExpiresAt;

            return (
              <SurfaceCard key={m.id} className="p-4 sm:p-5">
                <div className="flex items-start gap-3.5">
                  <span
                    aria-hidden="true"
                    className={[
                      "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-mono text-xs font-bold",
                      m.status === "APPROVED"
                        ? "bg-verified text-soga-ink"
                        : prevApproved
                          ? "kreiya-glossy-soga text-soga-ink"
                          : "border border-hairline bg-canvas text-ink-muted",
                    ].join(" ")}
                  >
                    0{m.sequenceOrder}
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="m-0 text-sm font-bold text-ink">
                        {m.title}
                      </h3>
                      <span
                        className={[
                          "rounded-glass-bar border px-2.5 py-0.5 font-mono text-[11px] font-bold",
                          badge.className,
                        ].join(" ")}
                      >
                        {badge.label}
                      </span>
                    </div>

                    {/* Rincian Rilis Ledger Milestone */}
                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 font-mono text-[11px] text-ink-muted">
                      <span>Porsi: {m.releasePercentage}%</span>
                      <span>
                        Cair ke Kreator:{" "}
                        <strong className="text-ink">
                          {formatIdr(m.creatorNetRelease)}
                        </strong>
                      </span>
                      <span>
                        Fee Platform 5%: {formatIdr(m.creatorPlatformFee)}
                      </span>
                    </div>

                    {m.latestNote ? (
                      <p className="mt-2 mb-0 rounded-lg border border-hairline bg-canvas px-3 py-2 text-xs text-ink">
                        <strong className="text-ink-muted">Catatan: </strong>
                        {m.latestNote}
                      </p>
                    ) : null}

                    {/* Pratinjau Ber-Watermark */}
                    {previewRef || m.status !== "PENDING" ? (
                      <WireframeLayerPreview
                        sequenceOrder={m.sequenceOrder}
                        creatorHandle={initialWorkspace.creatorHandle}
                        objectKey={previewRef}
                      />
                    ) : null}

                    {/* Info Bukti Proses Privat untuk Milestone 3 */}
                    {m.sequenceOrder === 3 && effectiveProofKey ? (
                      <div className="mt-3 rounded-xl border border-verified/30 bg-verified-bg/60 p-3 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-bold text-verified">
                            Bukti Proses Terlampir (Privat)
                          </span>
                          <span className="font-mono text-[11px] text-ink-muted">
                            Dihapus otomatis:{" "}
                            {formatShortDate(effectiveProofExpiry)}
                          </span>
                        </div>
                      </div>
                    ) : null}

                    {!prevApproved && m.status === "PENDING" ? (
                      <p className="mt-2.5 mb-0 text-xs text-ink-muted">
                        Terkunci sampai Milestone {m.sequenceOrder - 1} disetujui
                        oleh pembeli.
                      </p>
                    ) : null}

                    {/* Panel Aksi Kreator */}
                    {canCreatorSubmit ? (
                      <div className="mt-4 flex flex-col gap-3 rounded-xl border border-hairline bg-canvas p-3.5">
                        <p className="m-0 text-xs font-bold text-ink">
                          Panel Kirim Progres Kreator
                        </p>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <div>
                            <label
                              htmlFor={`preview-upload-${m.sequenceOrder}`}
                              className="block text-[11px] font-semibold text-ink-muted"
                            >
                              Unggah Pratinjau (WebP + Watermark Otomatis)
                            </label>
                            <input
                              id={`preview-upload-${m.sequenceOrder}`}
                              type="file"
                              accept="image/png,image/jpeg,image/webp"
                              disabled={busyKey !== null}
                              onChange={(e) =>
                                void handleUploadPreview(
                                  m.sequenceOrder,
                                  e.target.files?.[0] ?? null
                                )
                              }
                              className="mt-1 block w-full text-xs text-ink file:mr-2 file:min-h-9 file:rounded-glass-bar file:border file:border-strong file:bg-surface file:px-3 file:text-xs file:font-semibold file:text-ink"
                            />
                          </div>

                          {m.sequenceOrder === 3 ? (
                            <div>
                              <label
                                htmlFor="proof-upload-m3"
                                className="block text-[11px] font-semibold text-ink-muted"
                              >
                                Bukti Proses Wajib (.psd/.clip/.procreate/.mp4)
                              </label>
                              <input
                                id="proof-upload-m3"
                                type="file"
                                accept=".psd,.clip,.sai,.sai2,.procreate,.mp4,.webm,.png,.jpg,.jpeg,.webp"
                                disabled={busyKey !== null}
                                onChange={(e) =>
                                  void handleUploadProof(
                                    e.target.files?.[0] ?? null
                                  )
                                }
                                className="mt-1 block w-full text-xs text-ink file:mr-2 file:min-h-9 file:rounded-glass-bar file:border file:border-strong file:bg-surface file:px-3 file:text-xs file:font-semibold file:text-ink"
                              />
                              {!initialWorkspace.isLiveDb &&
                              !effectiveProofKey ? (
                                <button
                                  type="button"
                                  onClick={handleAttachDemoProof}
                                  className="mt-2 min-h-11 rounded-control border border-tarum/40 bg-surface px-3 text-[11px] font-semibold text-tarum hover:bg-subtle/70"
                                >
                                  Lampirkan Contoh Bukti Proses
                                </button>
                              ) : null}
                            </div>
                          ) : null}
                        </div>

                        <div>
                          <label
                            htmlFor={`note-m${m.sequenceOrder}`}
                            className="block text-[11px] font-semibold text-ink-muted"
                          >
                            Catatan Progres untuk Pembeli
                          </label>
                          <textarea
                            id={`note-m${m.sequenceOrder}`}
                            rows={2}
                            value={noteByMilestone[m.sequenceOrder] ?? ""}
                            onChange={(e) =>
                              setNoteByMilestone((prev) => ({
                                ...prev,
                                [m.sequenceOrder]: e.target.value,
                              }))
                            }
                            className="mt-1 w-full rounded-control border border-strong bg-surface px-3 py-2 text-xs text-ink focus:border-soga focus:outline-none"
                          />
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <Button
                            variant="primary"
                            size="md"
                            disabled={
                              busyKey !== null ||
                              (m.sequenceOrder === 3 && !effectiveProofKey)
                            }
                            onClick={() => void handleSubmitMilestone(m)}
                          >
                            {busyKey === `submit-${m.sequenceOrder}`
                              ? "Mengirim Milestone..."
                              : `Kirim Milestone ${m.sequenceOrder} ke Pembeli`}
                          </Button>
                          {m.sequenceOrder === 3 && !effectiveProofKey ? (
                            <span className="text-[11px] font-semibold text-error">
                              Unggah bukti proses dulu untuk membuka tombol kirim.
                            </span>
                          ) : null}
                        </div>
                      </div>
                    ) : null}

                    {/* Panel Tinjauan Pembeli */}
                    {canBuyerReview ? (
                      <div className="mt-4 flex flex-col gap-3 rounded-xl border border-soga/30 bg-canvas p-3.5">
                        <p className="m-0 text-xs font-bold text-ink">
                          Tinjauan Pembeli: Setujui atau Minta Revisi
                        </p>
                        <p className="m-0 text-[11px] text-ink-muted">
                          {m.sequenceOrder === 1
                            ? "Menyetujui Milestone 1 akan mencairkan 30% dana ke kreator dan mengunci pembatalan sepihak."
                            : m.sequenceOrder === 3
                              ? "Menyetujui Milestone 3 menyelesaikan pesanan, mencairkan sisa 40% dana kreator, dan menerbitkan sertifikat lisensi PDF."
                              : "Menyetujui Milestone 2 akan mencairkan 30% dana ke kreator."}
                        </p>

                        <div>
                          <label
                            htmlFor={`rev-m${m.sequenceOrder}`}
                            className="block text-[11px] font-semibold text-ink-muted"
                          >
                            Arahan Revisi (isi hanya jika ingin meminta perbaikan,
                            sisa kuota{" "}
                            {Math.max(
                              0,
                              initialWorkspace.maxRevisions - usedRevisions
                            )}
                            /{initialWorkspace.maxRevisions})
                          </label>
                          <textarea
                            id={`rev-m${m.sequenceOrder}`}
                            rows={2}
                            value={revisionNoteByMilestone[m.sequenceOrder] ?? ""}
                            onChange={(e) =>
                              setRevisionNoteByMilestone((prev) => ({
                                ...prev,
                                [m.sequenceOrder]: e.target.value,
                              }))
                            }
                            placeholder="Contoh: Tolong hangatkan sedikit warna selendang di bahu kanan."
                            className="mt-1 w-full rounded-control border border-strong bg-surface px-3 py-2 text-xs text-ink placeholder:text-ink-muted focus:border-soga focus:outline-none"
                          />
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5">
                          <Button
                            variant="primary"
                            size="md"
                            disabled={busyKey !== null}
                            onClick={() =>
                              void handleReviewMilestone(m, "APPROVE")
                            }
                          >
                            {busyKey === `APPROVE-${m.sequenceOrder}`
                              ? "Memproses Persetujuan..."
                              : `Setujui Milestone ${m.sequenceOrder} (Cair ${formatIdr(m.creatorNetRelease)})`}
                          </Button>
                          <Button
                            variant="secondary"
                            size="md"
                            disabled={
                              busyKey !== null ||
                              usedRevisions >= initialWorkspace.maxRevisions
                            }
                            onClick={() =>
                              void handleReviewMilestone(m, "REQUEST_REVISION")
                            }
                          >
                            {usedRevisions >= initialWorkspace.maxRevisions
                              ? "Kuota Revisi Habis"
                              : "Minta Revisi"}
                          </Button>
                        </div>
                      </div>
                    ) : null}

                    {m.status === "SUBMITTED" && activeRole === "ARTIST" ? (
                      <p className="mt-2.5 mb-0 text-xs text-tarum">
                        Menunggu persetujuan pembeli.{" "}
                        {!initialWorkspace.isLiveDb
                          ? "Beralih ke Tampilan Pembeli di atas untuk menyetujui atau menguji revisi."
                          : ""}
                      </p>
                    ) : null}

                    {m.status === "APPROVED" && m.approvedAt ? (
                      <p className="mt-2.5 mb-0 font-mono text-[11px] text-verified">
                        Disetujui pada {formatShortDate(m.approvedAt)} · Dana{" "}
                        {formatIdr(m.creatorNetRelease)} cair ke kreator.
                      </p>
                    ) : null}
                  </div>
                </div>
              </SurfaceCard>
            );
          })}

          {/* Riwayat Aktivitas Pesanan */}
          <SurfaceCard className="p-4 sm:p-5">
            <h2 className="m-0 font-serif text-base font-bold text-ink">
              Riwayat Aktivitas Pesanan
            </h2>
            <ol className="m-0 mt-3 flex list-none flex-col gap-2 p-0">
              {history.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-wrap items-baseline justify-between gap-2 rounded-lg border border-hairline bg-canvas px-3 py-2 text-xs"
                >
                  <span className="text-ink">
                    <strong className="font-mono text-[11px] text-soga">
                      {item.toStatus}
                    </strong>{" "}
                    · {item.note}
                  </span>
                  <span className="font-mono text-[10px] text-ink-muted">
                    {item.createdAtLabel}
                  </span>
                </li>
              ))}
            </ol>
          </SurfaceCard>
        </section>

        {/* Kolom Kanan (5 kolom): Ringkasan Dana Escrow, Sertifikat Lisensi, Chat */}
        <aside className="flex flex-col gap-5 lg:col-span-5">
          {/* Ringkasan Dana Escrow */}
          <SurfaceCard className="p-4 sm:p-5">
            <h2 className="m-0 font-serif text-lg font-bold text-ink">
              Ringkasan Dana Escrow
            </h2>
            <p className="mt-1 mb-3 text-xs text-ink-muted">
              Dana dicairkan otomatis ke saldo kreator setiap kali kamu
              menyetujui tahapan milestone.
            </p>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div className="kreiya-glass-well rounded-xl p-3">
                <span className="block text-[11px] text-ink-muted">
                  Masih Ditahan di Escrow
                </span>
                <span className="mt-0.5 block font-mono text-sm font-bold text-ink">
                  {formatIdr(ledgerSummary.remainingEscrowBalance)}
                </span>
              </div>
              <div className="kreiya-glass-well rounded-xl p-3">
                <span className="block text-[11px] text-ink-muted">
                  Sudah Cair ke Kreator
                </span>
                <span className="mt-0.5 block font-mono text-sm font-bold text-verified">
                  {formatIdr(ledgerSummary.creatorReleasedTotal)}
                </span>
              </div>
            </div>

            {ledgerEntries.length > 0 ? (
              <ul className="m-0 mt-3.5 flex max-h-48 list-none flex-col gap-2 overflow-y-auto p-0 pr-1">
                {ledgerEntries.map((row) => {
                  const friendlyLabel =
                    row.accountType === "ESCROW_HOLD"
                      ? "Dana Masuk Escrow"
                      : row.accountType === "CREATOR_RELEASE"
                        ? "Dana Cair ke Kreator"
                        : row.accountType === "CREATOR_PLATFORM_FEE"
                          ? "Biaya Platform Kreator (5%)"
                          : row.accountType === "BUYER_SERVICE_FEE"
                            ? "Biaya Layanan Pembeli"
                            : row.accountType === "PG_MDR_PASSTHROUGH"
                              ? "Biaya Metode Pembayaran"
                              : row.accountType === "REFUND"
                                ? "Pengembalian Dana"
                                : "Catatan Transaksi";
                  return (
                    <li
                      key={row.idempotencyKey}
                      className="rounded-lg border border-hairline bg-canvas p-2.5 text-[11px]"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-ink">
                          {friendlyLabel}
                        </span>
                        <span className="font-mono font-bold text-verified">
                          {formatIdr(row.amount)}
                        </span>
                      </div>
                      <span className="mt-0.5 block font-mono text-[10px] text-ink-muted">
                        {row.createdAtLabel}
                      </span>
                    </li>
                  );
                })}
              </ul>
            ) : null}
          </SurfaceCard>

          {/* Status Sertifikat Lisensi */}
          <SurfaceCard className="p-4 sm:p-5">
            <h2 className="m-0 font-serif text-base font-bold text-ink">
              Sertifikat Lisensi Hak Cipta
            </h2>
            <p className="mt-1 mb-0 text-xs text-ink-muted">
              {orderStatus === "COMPLETED"
                ? "Pesanan selesai. Unduh sertifikat lisensi PDF resmi sesuai UU Hak Cipta No. 28/2014."
                : "Sertifikat lisensi PDF resmi tersedia otomatis setelah Milestone 3 disetujui."}
            </p>
            <div className="kreiya-glass-well mt-3 rounded-xl p-3 font-mono text-[11px] text-ink">
              <div>Cakupan: {initialWorkspace.licenseLabel}</div>
              <div className="mt-1 break-all text-ink-muted">
                Kode keaslian:{" "}
                {proofSha256Preview
                  ? `${proofSha256Preview.slice(0, 24)}...`
                  : "Terbit saat karya final selesai"}
              </div>
            </div>
            {orderStatus === "COMPLETED" ? (
              <div className="mt-3">
                <a
                  href={`/api/orders/${encodeURIComponent(initialWorkspace.invoiceNumber)}/license/pdf${proofSha256Preview ? `?sha256=${encodeURIComponent(proofSha256Preview)}` : ""}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="kreiya-glossy-soga inline-flex min-h-11 w-full items-center justify-center rounded-control px-4 text-xs font-bold text-soga-ink no-underline"
                >
                  Unduh Sertifikat Lisensi (PDF)
                </a>
              </div>
            ) : null}
            {lastEmailSubject ? (
              <p className="mt-2.5 mb-0 text-[11px] text-ink-muted">
                Notifikasi terakhir:{" "}
                <span className="font-semibold text-ink">{lastEmailSubject}</span>
              </p>
            ) : null}
          </SurfaceCard>

          <OrderIssuePanel
            invoiceNumber={initialWorkspace.invoiceNumber}
            orderStatus={orderStatus}
            onDisputeOpened={(note) => {
              setHistory((prev) => [
                ...prev,
                {
                  id: `hist-dispute-${Date.now()}`,
                  fromStatus: orderStatus,
                  toStatus: "DISPUTED",
                  note,
                  createdAtLabel: new Date().toLocaleTimeString("id-ID", {
                    hour: "2-digit",
                    minute: "2-digit",
                  }),
                },
              ]);
              setOrderStatus("DISPUTED");
            }}
          />

          {/* Chat Order Realtime */}
          <OrderChatPanel
            orderId={initialWorkspace.orderId}
            invoiceNumber={initialWorkspace.invoiceNumber}
            creatorUserId={initialWorkspace.creatorUserId}
            creatorName={initialWorkspace.creatorName}
            buyerName={initialWorkspace.buyerName}
            activeRole={activeRole}
            isSupabaseRealtimeReady={initialWorkspace.isSupabaseRealtimeReady}
            messages={messages}
            onMessageAppended={appendMessageUnique}
          />
        </aside>
      </div>
    </div>
  );
}
