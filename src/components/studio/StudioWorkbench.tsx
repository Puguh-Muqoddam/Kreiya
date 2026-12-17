"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import {
  saveServiceAction,
  toggleServiceSlotAction,
} from "@/app/(studio)/studio/actions";
import { decideBriefAction } from "@/app/(studio)/studio/order-actions";
import { Button } from "@/components/ui/Button";
import { InputField } from "@/components/ui/InputField";
import { StatusSeal } from "@/components/ui/StatusSeal";
import {
  StudioDialog,
  StudioDialogClose,
  StudioDialogContent,
} from "@/components/ui/StudioDialog";
import {
  StudioTabs,
  StudioTabsContent,
  StudioTabsList,
  StudioTabsTrigger,
} from "@/components/ui/StudioTabs";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import type { IncomingBriefDTO } from "@/lib/services/order";
import type { PublicServiceDTO } from "@/lib/services/service";

const CATEGORY_OPTIONS = [
  { slug: "ilustrasi-karakter", label: "Ilustrasi Karakter" },
  { slug: "avatar-2d-vtuber", label: "Avatar 2D & VTuber" },
  { slug: "emote-badge", label: "Emote + Badge" },
  { slug: "aset-stream-chibi", label: "Aset Stream & Chibi" },
  { slug: "splash-art-latar", label: "Splash Art & Latar" },
  { slug: "nusantara-heritage", label: "Motif Nusantara" },
  { slug: "sketsa-lineart", label: "Sketsa & Lineart" },
];

function formatIdr(amount: number): string {
  return `IDR ${Math.round(amount).toLocaleString("id-ID")}`;
}

export function StudioWorkbench({
  initialServices,
  initialBriefs,
  isLiveDb,
}: {
  initialServices: PublicServiceDTO[];
  initialBriefs: IncomingBriefDTO[];
  isLiveDb: boolean;
}) {
  const [services, setServices] = useState<PublicServiceDTO[]>(initialServices);
  const [briefs, setBriefs] = useState<IncomingBriefDTO[]>(initialBriefs);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<PublicServiceDTO | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [isPending, startTransition] = useTransition();

  // Portfolio upload state
  const [portfolioTitle, setPortfolioTitle] = useState("");
  const [portfolioFile, setPortfolioFile] = useState<File | null>(null);
  const [uploadResult, setUploadResult] = useState<{
    ok: boolean;
    message: string;
    detail?: string;
  } | null>(null);
  const [uploading, setUploading] = useState(false);

  const openCreateModal = () => {
    setEditing(null);
    setFieldErrors({});
    setModalOpen(true);
  };

  const openEditModal = (svc: PublicServiceDTO) => {
    setEditing(svc);
    setFieldErrors({});
    setModalOpen(true);
  };

  const handleSaveSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    if (editing) {
      formData.set("id", editing.id);
    }

    startTransition(async () => {
      const res = await saveServiceAction(formData);
      if (!res.ok) {
        setFieldErrors(res.fieldErrors ?? {});
        setNotice(res.message);
        return;
      }

      const categorySlug = String(formData.get("categorySlug"));
      const catLabel =
        CATEGORY_OPTIONS.find((c) => c.slug === categorySlug)?.label ??
        "Ilustrasi Karakter";

      const nextItem: PublicServiceDTO = {
        id: editing?.id ?? `local-${Date.now().toString(36)}`,
        slug: editing?.slug ?? `layanan-${Date.now().toString(36)}`,
        title: String(formData.get("title")),
        description: String(formData.get("description")),
        categorySlug,
        categoryName: catLabel,
        basePrice: Number(formData.get("basePrice")),
        slotStatus: (formData.get("slotStatus") as "OPEN" | "WAITLIST" | "FULL") || "OPEN",
        maxSlots: Number(formData.get("maxSlots")),
        activeSlots: editing?.activeSlots ?? 0,
        deliveryDaysEstimate: Number(formData.get("deliveryDaysEstimate")),
        maxRevisions: Number(formData.get("maxRevisions")),
        tags: String(formData.get("tags") ?? "")
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        commercialExtra: Number(formData.get("commercialExtra") ?? 250_000),
        exclusiveExtra: Number(formData.get("exclusiveExtra") ?? 1_200_000),
      };

      setServices((prev) =>
        editing
          ? prev.map((item) => (item.id === editing.id ? nextItem : item))
          : [nextItem, ...prev]
      );
      setFieldErrors({});
      setNotice(res.message);
      setModalOpen(false);
    });
  };

  const handleQuickStatus = (
    svc: PublicServiceDTO,
    nextStatus: "OPEN" | "WAITLIST" | "FULL"
  ) => {
    startTransition(async () => {
      const res = await toggleServiceSlotAction(svc.id, nextStatus);
      if (res.ok) {
        setServices((prev) =>
          prev.map((item) =>
            item.id === svc.id ? { ...item, slotStatus: nextStatus } : item
          )
        );
        setNotice(res.message);
      }
    });
  };

  const handleDeleteLocal = (id: string) => {
    setServices((prev) => prev.filter((item) => item.id !== id));
    setNotice("Layanan dihapus dari daftar etalase Studio.");
  };

  const handleBriefDecision = (
    brief: IncomingBriefDTO,
    event: "ACCEPT_BRIEF" | "REJECT_BRIEF"
  ) => {
    startTransition(async () => {
      const res = await decideBriefAction({
        orderId: brief.id,
        currentStatus: brief.status,
        event,
      });
      if (res.ok && res.nextStatus) {
        setBriefs((prev) =>
          prev.map((item) =>
            item.id === brief.id ? { ...item, status: res.nextStatus! } : item
          )
        );
      }
      setNotice(res.message);
    });
  };

  const handlePortfolioUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!portfolioFile) {
      setUploadResult({
        ok: false,
        message: "Pilih file gambar (JPEG, PNG, atau WebP maks. 10 MB) dulu.",
      });
      return;
    }

    setUploading(true);
    setUploadResult(null);

    try {
      const fd = new FormData();
      fd.append("file", portfolioFile);
      fd.append("title", portfolioTitle.trim() || portfolioFile.name);

      const response = await fetch("/api/storage/portfolio", {
        method: "POST",
        body: fd,
      });
      const data = await response.json();

      if (!response.ok || !data.ok) {
        setUploadResult({
          ok: false,
          message: data.error ?? "Gagal memproses unggahan portofolio.",
        });
      } else {
        const kbBefore = (data.originalBytes / 1024).toFixed(1);
        const kbAfter = (data.processedBytes / 1024).toFixed(1);
        setUploadResult({
          ok: true,
          message: data.message,
          detail: `WebP ${data.width}×${data.height}px · ${kbBefore} KB → ${kbAfter} KB · Key: ${data.objectKey}`,
        });
        setPortfolioTitle("");
        setPortfolioFile(null);
      }
    } catch {
      setUploadResult({
        ok: false,
        message: "Gagal menghubungi endpoint /api/storage/portfolio.",
      });
    } finally {
      setUploading(false);
    }
  };

  const openServicesCount = services.filter((s) => s.slotStatus === "OPEN").length;
  const totalOpenSlots = services.reduce(
    (sum, s) =>
      s.slotStatus === "OPEN" ? sum + Math.max(0, s.maxSlots - s.activeSlots) : sum,
    0
  );

  return (
    <div className="flex flex-col gap-6">
      {/* KPI Ledger Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <SurfaceCard className="p-4">
          <span className="block text-xs font-semibold text-ink-muted">
            Slot Tersedia
          </span>
          <span className="mt-1.5 block font-mono text-xl font-bold text-ink">
            {totalOpenSlots} Slot
          </span>
          <span className="mt-1 block text-[11px] text-tarum">
            {openServicesCount} layanan berstatus OPEN
          </span>
        </SurfaceCard>
        <SurfaceCard className="p-4">
          <span className="block text-xs font-semibold text-ink-muted">
            Total Layanan
          </span>
          <span className="mt-1.5 block font-mono text-xl font-bold text-ink">
            {services.length} Layanan
          </span>
          <span className="mt-1 block text-[11px] text-tarum">
            {isLiveDb ? "Tersinkron ke Supabase" : "Mode pratinjau lokal"}
          </span>
        </SurfaceCard>
        <SurfaceCard className="p-4">
          <span className="block text-xs font-semibold text-ink-muted">
            Dana di Escrow (ESCROW_HOLD)
          </span>
          <span className="mt-1.5 block font-mono text-xl font-bold text-ink">
            IDR 900.000
          </span>
          <span className="mt-1 block text-[11px] text-tarum">
            Agregasi ledger_entries (pass-through)
          </span>
        </SurfaceCard>
        <SurfaceCard className="p-4">
          <span className="block text-xs font-semibold text-ink-muted">
            Saldo Siap Cair
          </span>
          <span className="mt-1.5 block font-mono text-xl font-bold text-ink">
            IDR 427.500
          </span>
          <span className="mt-1 block text-[11px] text-tarum">
            Netto setelah 5% fee kreator
          </span>
        </SurfaceCard>
      </div>

      {notice ? (
        <p
          role="status"
          className="m-0 rounded-2xl border border-verified bg-verified-bg px-4 py-3 text-xs font-semibold text-verified"
        >
          {notice}
        </p>
      ) : null}

      <StudioTabs defaultValue="layanan">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <StudioTabsList aria-label="Menu Studio Kreator">
            <StudioTabsTrigger value="layanan">
              Layanan Komisi ({services.length})
            </StudioTabsTrigger>
            <StudioTabsTrigger value="briefs">
              Antrean Brief ({briefs.filter((b) => b.status === "BRIEF_SUBMITTED").length})
            </StudioTabsTrigger>
            <StudioTabsTrigger value="portofolio">
              Upload Portofolio (WebP + Watermark)
            </StudioTabsTrigger>
          </StudioTabsList>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/@arasati"
              className="kreiya-glass-control inline-flex min-h-11 items-center rounded-glass-bar px-4 text-xs font-bold text-ink no-underline hover:bg-subtle/80"
            >
              Lihat Profil /@arasati
            </Link>
            <Button
              variant="primary"
              onClick={openCreateModal}
              className="rounded-glass-bar"
            >
              + Tambah Layanan
            </Button>
          </div>
        </div>

        {/* TAB 1: CRUD Layanan */}
        <StudioTabsContent value="layanan">
          <div className="flex flex-col gap-3">
            {services.map((svc) => (
              <SurfaceCard key={svc.id} className="p-4 sm:p-5">
                <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="m-0 font-serif text-base font-bold text-ink sm:text-lg">
                        {svc.title}
                      </h2>
                      <StatusSeal
                        tone={
                          svc.slotStatus === "OPEN"
                            ? "open"
                            : svc.slotStatus === "WAITLIST"
                              ? "waitlist"
                              : "full"
                        }
                        label={`${svc.slotStatus} · ${svc.activeSlots}/${svc.maxSlots}`}
                      />
                      <span className="kreiya-glass-control rounded-glass-bar px-2.5 py-0.5 text-[11px] font-semibold text-ink-muted">
                        {svc.categoryName}
                      </span>
                    </div>
                    <p className="mt-1.5 mb-0 text-xs leading-relaxed text-ink-muted">
                      {svc.description}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-3 font-mono text-xs text-ink">
                      <span className="font-bold">
                        Dasar: {formatIdr(svc.basePrice)}
                      </span>
                      <span className="text-ink-muted">
                        Komersial +{formatIdr(svc.commercialExtra)}
                      </span>
                      <span className="text-ink-muted">
                        Eksklusif +{formatIdr(svc.exclusiveExtra)}
                      </span>
                      <span className="text-ink-muted">
                        · {svc.deliveryDaysEstimate} hari · {svc.maxRevisions}x
                        revisi
                      </span>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                    {(["OPEN", "WAITLIST", "FULL"] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        disabled={isPending}
                        onClick={() => handleQuickStatus(svc, st)}
                        className={[
                          "min-h-9 rounded-glass-bar px-3 font-mono text-[11px] font-bold transition-colors",
                          svc.slotStatus === st
                            ? "kreiya-glossy-soga text-soga-ink"
                            : "kreiya-glass-control text-ink-muted hover:text-ink",
                        ].join(" ")}
                      >
                        {st}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => openEditModal(svc)}
                      className="kreiya-glass-control min-h-9 rounded-glass-bar px-3 text-xs font-bold text-ink hover:bg-subtle/80"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteLocal(svc.id)}
                      className="kreiya-glass-control min-h-9 rounded-glass-bar px-3 text-xs font-bold text-error hover:bg-error-bg"
                    >
                      Hapus
                    </button>
                  </div>
                </div>
              </SurfaceCard>
            ))}
          </div>
        </StudioTabsContent>

        {/* TAB 2: Antrean Brief Masuk (Terima/Tolak dengan penguncian slot SELECT ... FOR UPDATE) */}
        <StudioTabsContent value="briefs">
          <div className="flex flex-col gap-3">
            {briefs.map((brief) => {
              const isPendingReview = brief.status === "BRIEF_SUBMITTED";
              return (
                <SurfaceCard key={brief.id} className="p-4 sm:p-5">
                  <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-tarum">
                          {brief.invoiceNumber}
                        </span>
                        <StatusSeal
                          tone={
                            brief.status === "ACCEPTED"
                              ? "verified"
                              : brief.status === "CANCELLED"
                                ? "full"
                                : "escrow"
                          }
                          label={brief.status}
                        />
                        <span className="text-xs text-ink-muted">
                          {brief.createdAtLabel}
                        </span>
                      </div>
                      <h3 className="mt-2 mb-0.5 font-serif text-base font-bold text-ink">
                        {brief.projectTitle}
                      </h3>
                      <p className="m-0 text-xs text-ink-muted">
                        Pemesan: <strong>{brief.buyerName}</strong> · Layanan:{" "}
                        {brief.serviceTitle} · Lisensi: {brief.licenseType}
                      </p>
                      <p className="mt-1.5 mb-0 font-mono text-xs text-ink">
                        Subtotal {formatIdr(brief.subtotalAmount)} · Potongan 5%: −
                        {formatIdr(brief.creatorPlatformFee)} · Netto kreator:{" "}
                        <strong className="text-verified">
                          {formatIdr(brief.subtotalAmount - brief.creatorPlatformFee)}
                        </strong>
                      </p>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      {isPendingReview ? (
                        <>
                          <Button
                            variant="primary"
                            disabled={isPending}
                            onClick={() =>
                              handleBriefDecision(brief, "ACCEPT_BRIEF")
                            }
                            className="rounded-glass-bar"
                          >
                            Terima &amp; Kunci Slot
                          </Button>
                          <Button
                            variant="secondary"
                            disabled={isPending}
                            onClick={() =>
                              handleBriefDecision(brief, "REJECT_BRIEF")
                            }
                            className="rounded-glass-bar text-error"
                          >
                            Tolak
                          </Button>
                        </>
                      ) : (
                        <Link
                          href={`/orders/${brief.invoiceNumber}`}
                          className="kreiya-glass-control inline-flex min-h-10 items-center rounded-glass-bar px-4 text-xs font-bold text-ink no-underline"
                        >
                          Buka Workspace Order →
                        </Link>
                      )}
                    </div>
                  </div>
                </SurfaceCard>
              );
            })}
          </div>
        </StudioTabsContent>

        {/* TAB 3: Upload Portofolio WebP + Watermark sharp -> Cloudflare R2 */}
        <StudioTabsContent value="portofolio">
          <SurfaceCard className="max-w-2xl p-5 sm:p-6">
            <h2 className="m-0 font-serif text-lg font-bold text-ink">
              Unggah Portofolio (Konversi WebP + Watermark Otomatis)
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-ink-muted">
              Gambar akan diubah ukurannya (maks. 1600px), dibersihkan metadata
              EXIF, diberi watermark diagonal Kreiya + @handle lewat{" "}
              <code className="font-mono">sharp</code>, lalu diunggah ke bucket
              publik Cloudflare R2 dengan header{" "}
              <code className="font-mono">X-Robots-Tag: noai, noimageai</code>.
            </p>

            <form
              onSubmit={handlePortfolioUpload}
              className="mt-4 flex flex-col gap-4"
            >
              <InputField
                id="portfolio-title"
                label="Judul karya portofolio"
                placeholder="Contoh: Ilustrasi Senja Nusantara"
                value={portfolioTitle}
                onChange={(e) => setPortfolioTitle(e.target.value)}
              />

              <div className="kreiya-glass-well rounded-2xl p-4">
                <label
                  htmlFor="portfolio-file"
                  className="mb-1.5 block text-xs font-bold text-ink"
                >
                  Pilih file gambar (JPEG, PNG, atau WebP · maks. 10 MB)
                </label>
                <input
                  id="portfolio-file"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) =>
                    setPortfolioFile(e.target.files?.[0] ?? null)
                  }
                  className="block w-full text-xs text-ink-muted file:mr-3 file:rounded-glass-bar file:border-0 file:bg-subtle file:px-3.5 file:py-2 file:text-xs file:font-bold file:text-ink"
                />
              </div>

              {uploadResult ? (
                <div
                  role="status"
                  className={[
                    "rounded-xl border p-3 text-xs font-semibold",
                    uploadResult.ok
                      ? "border-verified bg-verified-bg text-verified"
                      : "border-error bg-error-bg text-error",
                  ].join(" ")}
                >
                  <p className="m-0">{uploadResult.message}</p>
                  {uploadResult.detail ? (
                    <p className="mt-1 mb-0 font-mono text-[11px] opacity-90">
                      {uploadResult.detail}
                    </p>
                  ) : null}
                </div>
              ) : null}

              <div className="flex justify-end">
                <Button
                  type="submit"
                  variant="primary"
                  disabled={uploading}
                  className="rounded-glass-bar px-5"
                >
                  {uploading
                    ? "Memproses WebP & Watermark..."
                    : "Proses WebP & Unggah"}
                </Button>
              </div>
            </form>
          </SurfaceCard>
        </StudioTabsContent>
      </StudioTabs>

      {/* LIQUID GLASS MODAL WINDOW: Tambah / Edit Layanan */}
      <StudioDialog open={modalOpen} onOpenChange={setModalOpen}>
        <StudioDialogContent
          badge="CRUD LAYANAN · VALIDASI ZOD"
          size="lg"
          title={editing ? "Edit Layanan Komisi" : "Tambah Layanan Komisi Baru"}
          description="Atur harga dasar, kuota slot, estimasi pengerjaan, dan tambahan lisensi UU Hak Cipta No. 28/2014."
        >
          <form onSubmit={handleSaveSubmit} className="flex flex-col gap-3.5">
            <InputField
              id="svc-title"
              name="title"
              label="Judul layanan komisi"
              defaultValue={editing?.title ?? ""}
              placeholder="Contoh: Ilustrasi Karakter Render Penuh"
              error={fieldErrors.title}
            />

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="svc-category"
                  className="text-xs font-bold text-ink"
                >
                  Kategori
                </label>
                <select
                  id="svc-category"
                  name="categorySlug"
                  defaultValue={editing?.categorySlug ?? "ilustrasi-karakter"}
                  className="kreiya-glass-control min-h-11 rounded-control px-3 text-sm text-ink"
                >
                  {CATEGORY_OPTIONS.map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="svc-status"
                  className="text-xs font-bold text-ink"
                >
                  Status Slot Awal
                </label>
                <select
                  id="svc-status"
                  name="slotStatus"
                  defaultValue={editing?.slotStatus ?? "OPEN"}
                  className="kreiya-glass-control min-h-11 rounded-control px-3 text-sm text-ink"
                >
                  <option value="OPEN">OPEN</option>
                  <option value="WAITLIST">WAITLIST</option>
                  <option value="FULL">FULL</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <InputField
                id="svc-price"
                name="basePrice"
                type="number"
                label="Harga Dasar (Rp)"
                defaultValue={editing?.basePrice ?? 350_000}
                error={fieldErrors.basePrice}
              />
              <InputField
                id="svc-slots"
                name="maxSlots"
                type="number"
                label="Maks. Slot"
                defaultValue={editing?.maxSlots ?? 3}
                error={fieldErrors.maxSlots}
              />
              <InputField
                id="svc-days"
                name="deliveryDaysEstimate"
                type="number"
                label="Estimasi (Hari)"
                defaultValue={editing?.deliveryDaysEstimate ?? 7}
                error={fieldErrors.deliveryDaysEstimate}
              />
              <InputField
                id="svc-rev"
                name="maxRevisions"
                type="number"
                label="Kuota Revisi"
                defaultValue={editing?.maxRevisions ?? 2}
                error={fieldErrors.maxRevisions}
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <InputField
                id="svc-comm"
                name="commercialExtra"
                type="number"
                label="Tambahan Lisensi Komersial (Rp)"
                defaultValue={editing?.commercialExtra ?? 250_000}
              />
              <InputField
                id="svc-excl"
                name="exclusiveExtra"
                type="number"
                label="Tambahan Lisensi Eksklusif (Rp)"
                defaultValue={editing?.exclusiveExtra ?? 1_200_000}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="svc-desc"
                className="text-xs font-bold text-ink"
              >
                Deskripsi layanan &amp; cakupan pengerjaan
              </label>
              <textarea
                id="svc-desc"
                name="description"
                rows={3}
                defaultValue={editing?.description ?? ""}
                placeholder="Jelaskan gaya gambar, ukuran kanvas, apa yang termasuk/tidak termasuk, serta alur revisi."
                className="kreiya-glass-control rounded-control p-3 text-sm text-ink placeholder:text-ink-muted"
              />
              {fieldErrors.description ? (
                <span className="text-xs font-semibold text-error">
                  {fieldErrors.description}
                </span>
              ) : null}
            </div>

            <InputField
              id="svc-tags"
              name="tags"
              label="Tag pencarian (pisahkan koma)"
              defaultValue={editing?.tags.join(", ") ?? "oc, nusantara"}
              placeholder="oc, vtuber, nusantara"
            />

            <div className="mt-2 flex flex-wrap justify-end gap-2">
              <StudioDialogClose asChild>
                <Button variant="secondary" className="rounded-glass-bar px-5">
                  Batal
                </Button>
              </StudioDialogClose>
              <Button
                type="submit"
                variant="primary"
                disabled={isPending}
                className="rounded-glass-bar px-5"
              >
                {isPending ? "Menyimpan..." : "Simpan Layanan"}
              </Button>
            </div>
          </form>
        </StudioDialogContent>
      </StudioDialog>
    </div>
  );
}
