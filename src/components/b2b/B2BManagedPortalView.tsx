"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { LiquidGlassPanel } from "@/components/glass/LiquidGlassPanel";
import { Button } from "@/components/ui/Button";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import {
  B2B_ASSET_PRESETS,
  B2B_LICENSE_META,
  B2B_ORG_LABELS,
  calculateB2BManagedEstimate,
  type B2BAssetType,
  type B2BLicenseTier,
  type B2BOrganizationType,
} from "@/lib/services/b2b-data";

function formatIdr(amount: number): string {
  return `Rp${Math.round(amount).toLocaleString("id-ID")}`;
}

export function B2BManagedPortalView() {
  const [organizationName, setOrganizationName] = useState("");
  const [organizationType, setOrganizationType] =
    useState<B2BOrganizationType>("UMKM");
  const [contactName, setContactName] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [assetType, setAssetType] = useState<B2BAssetType>("PACKAGING_ART");
  const [assetCount, setAssetCount] = useState<number>(3);
  const [licenseType, setLicenseType] =
    useState<B2BLicenseTier>("COMMERCIAL_STD");
  const [targetDeadlineDays, setTargetDeadlineDays] = useState<number>(21);
  const [needNda, setNeedNda] = useState(false);
  const [projectBrief, setProjectBrief] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    tone: "success" | "error";
    text: string;
    ticketNumber?: string;
  } | null>(null);

  const estimate = useMemo(
    () =>
      calculateB2BManagedEstimate({
        assetType,
        assetCount,
        licenseType,
      }),
    [assetType, assetCount, licenseType]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/b2b/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organizationName,
          organizationType,
          contactName,
          contactEmail,
          contactPhone,
          assetType,
          assetCount,
          licenseType,
          targetDeadlineDays,
          needNda,
          projectBrief,
        }),
      });
      const data = await res.json();

      if (!res.ok || !data.ok) {
        setFeedback({
          tone: "error",
          text: data.error || "Gagal mengirim permintaan proyek B2B.",
        });
        return;
      }

      setFeedback({
        tone: "success",
        text: data.message,
        ticketNumber: data.inquiry?.ticketNumber,
      });
      setOrganizationName("");
      setContactName("");
      setContactEmail("");
      setContactPhone("");
      setProjectBrief("");
    } catch {
      setFeedback({
        tone: "error",
        text: "Terjadi gangguan jaringan saat mengirim permintaan B2B.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
      {/* Kolom Kiri (7 kolom): Formulir Kebutuhan Proyek B2B */}
      <SurfaceCard className="p-5 sm:p-6 lg:col-span-7">
        <h2 className="m-0 font-serif text-xl font-bold text-ink">
          Formulir kebutuhan proyek B2B
        </h2>
        <p className="mt-1 mb-5 text-xs leading-relaxed text-ink-muted">
          Tim kurator Kreiya akan mencocokkan kreator terverifikasi human-made
          yang sesuai gaya brand, mengelola jadwal milestone, dan menyiapkan
          kontrak lisensi komersial atau eksklusif untuk tim kamu.
        </p>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="b2b-org-name"
                className="block text-xs font-semibold text-ink"
              >
                Nama UMKM, agensi, atau perusahaan
              </label>
              <input
                id="b2b-org-name"
                type="text"
                required
                value={organizationName}
                onChange={(e) => setOrganizationName(e.target.value)}
                placeholder="Contoh: Kopi Loka Roastery"
                className="mt-1 min-h-11 w-full rounded-control border border-strong bg-surface px-3 text-sm text-ink placeholder:text-ink-muted focus:border-soga focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="b2b-org-type"
                className="block text-xs font-semibold text-ink"
              >
                Jenis organisasi
              </label>
              <select
                id="b2b-org-type"
                value={organizationType}
                onChange={(e) =>
                  setOrganizationType(e.target.value as B2BOrganizationType)
                }
                className="mt-1 min-h-11 w-full rounded-control border border-strong bg-surface px-3 text-sm text-ink focus:border-soga focus:outline-none"
              >
                {(
                  Object.keys(B2B_ORG_LABELS) as B2BOrganizationType[]
                ).map((key) => (
                  <option key={key} value={key}>
                    {B2B_ORG_LABELS[key]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="b2b-contact-name"
                className="block text-xs font-semibold text-ink"
              >
                Nama penanggung jawab
              </label>
              <input
                id="b2b-contact-name"
                type="text"
                required
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                placeholder="Nama lengkap"
                className="mt-1 min-h-11 w-full rounded-control border border-strong bg-surface px-3 text-sm text-ink placeholder:text-ink-muted focus:border-soga focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="b2b-contact-email"
                className="block text-xs font-semibold text-ink"
              >
                Email kerja
              </label>
              <input
                id="b2b-contact-email"
                type="email"
                required
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                placeholder="nama@perusahaan.id"
                className="mt-1 min-h-11 w-full rounded-control border border-strong bg-surface px-3 text-sm text-ink placeholder:text-ink-muted focus:border-soga focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="b2b-contact-phone"
                className="block text-xs font-semibold text-ink"
              >
                WhatsApp / telepon (opsional)
              </label>
              <input
                id="b2b-contact-phone"
                type="tel"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                placeholder="0812xxxxxxxx"
                className="mt-1 min-h-11 w-full rounded-control border border-strong bg-surface px-3 font-mono text-sm text-ink placeholder:text-ink-muted focus:border-soga focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label
                htmlFor="b2b-asset-type"
                className="block text-xs font-semibold text-ink"
              >
                Jenis aset karya yang dibutuhkan
              </label>
              <select
                id="b2b-asset-type"
                value={assetType}
                onChange={(e) => setAssetType(e.target.value as B2BAssetType)}
                className="mt-1 min-h-11 w-full rounded-control border border-strong bg-surface px-3 text-sm text-ink focus:border-soga focus:outline-none"
              >
                {(Object.keys(B2B_ASSET_PRESETS) as B2BAssetType[]).map(
                  (key) => (
                    <option key={key} value={key}>
                      {B2B_ASSET_PRESETS[key].label} (mulai{" "}
                      {formatIdr(B2B_ASSET_PRESETS[key].baseUnitIdr)}/aset)
                    </option>
                  )
                )}
              </select>
              <p className="mt-1 mb-0 text-[11px] text-ink-muted">
                {B2B_ASSET_PRESETS[assetType].specNote}
              </p>
            </div>

            <div>
              <label
                htmlFor="b2b-asset-count"
                className="block text-xs font-semibold text-ink"
              >
                Jumlah aset (1 sampai 50)
              </label>
              <input
                id="b2b-asset-count"
                type="number"
                min={1}
                max={50}
                value={assetCount}
                onChange={(e) =>
                  setAssetCount(
                    Math.max(1, Math.min(50, Number(e.target.value) || 1))
                  )
                }
                className="mt-1 min-h-11 w-full rounded-control border border-strong bg-surface px-3 font-mono text-sm text-ink focus:border-soga focus:outline-none"
              />
            </div>
          </div>

          <fieldset className="m-0 border-0 p-0">
            <legend className="mb-2 text-xs font-semibold text-ink">
              Tingkat lisensi per aset (UU Hak Cipta No. 28 Tahun 2014)
            </legend>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {(Object.keys(B2B_LICENSE_META) as B2BLicenseTier[]).map(
                (key) => {
                  const meta = B2B_LICENSE_META[key];
                  const selected = licenseType === key;
                  return (
                    <label
                      key={key}
                      className={[
                        "flex min-h-14 flex-col justify-between rounded-control border p-3 text-xs",
                        selected
                          ? "border-soga bg-surface"
                          : "border-hairline bg-canvas",
                      ].join(" ")}
                    >
                      <span className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-2 font-bold text-ink">
                          <input
                            type="radio"
                            name="b2b-license"
                            value={key}
                            checked={selected}
                            onChange={() => setLicenseType(key)}
                            className="h-4 w-4 accent-soga"
                          />
                          <span>{meta.label}</span>
                        </span>
                        <span className="font-mono font-bold text-soga">
                          +{formatIdr(meta.extraPerAssetIdr)}
                        </span>
                      </span>
                      <span className="mt-1.5 pl-6 text-[11px] leading-relaxed text-ink-muted">
                        {meta.note}
                      </span>
                    </label>
                  );
                }
              )}
            </div>
          </fieldset>

          <div className="grid grid-cols-1 items-end gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="b2b-deadline"
                className="block text-xs font-semibold text-ink"
              >
                Target tenggat pengerjaan (hari kerja)
              </label>
              <input
                id="b2b-deadline"
                type="number"
                min={7}
                max={120}
                value={targetDeadlineDays}
                onChange={(e) =>
                  setTargetDeadlineDays(
                    Math.max(7, Math.min(120, Number(e.target.value) || 14))
                  )
                }
                className="mt-1 min-h-11 w-full rounded-control border border-strong bg-surface px-3 font-mono text-sm text-ink focus:border-soga focus:outline-none"
              />
            </div>

            <label className="flex min-h-11 items-center gap-2.5 rounded-control border border-hairline bg-canvas px-3 text-xs text-ink">
              <input
                type="checkbox"
                checked={needNda}
                onChange={(e) => setNeedNda(e.target.checked)}
                className="h-4 w-4 shrink-0 accent-soga"
              />
              <span>Butuh perjanjian kerahasiaan (NDA) sebelum publikasi</span>
            </label>
          </div>

          <div>
            <label
              htmlFor="b2b-brief"
              className="block text-xs font-semibold text-ink"
            >
              Ringkasan brief, gaya visual, dan rencana penggunaan
            </label>
            <textarea
              id="b2b-brief"
              rows={4}
              required
              value={projectBrief}
              onChange={(e) => setProjectBrief(e.target.value)}
              placeholder="Jelaskan kebutuhan gaya ilustrasi, media cetak/digital, referensi warna brand, dan jadwal rilis..."
              className="mt-1 w-full rounded-control border border-strong bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-soga focus:outline-none"
            />
          </div>

          {feedback ? (
            <div
              role={feedback.tone === "error" ? "alert" : "status"}
              className={[
                "rounded-control border p-3.5 text-xs font-semibold",
                feedback.tone === "error"
                  ? "border-error bg-error-bg text-error"
                  : "border-verified bg-verified-bg text-verified",
              ].join(" ")}
            >
              <p className="m-0">{feedback.text}</p>
              {feedback.ticketNumber ? (
                <p className="mt-1 mb-0 font-mono text-[11px] text-ink">
                  Nomor pengajuan B2B: {feedback.ticketNumber} · Pantau di{" "}
                  <Link href="/curator" className="text-tarum underline">
                    Panel Kurator
                  </Link>
                </p>
              ) : null}
            </div>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <span className="text-[11px] text-ink-muted">
              Pencocokan kreator dikurasi manual oleh tim Kreiya dalam 1x24 jam
              kerja.
            </span>
            <Button
              type="submit"
              variant="primary"
              size="md"
              disabled={isSubmitting}
            >
              {isSubmitting
                ? "Mengirim pengajuan B2B..."
                : "Kirim permintaan proyek B2B"}
            </Button>
          </div>
        </form>
      </SurfaceCard>

      {/* Kolom Kanan (5 kolom): Kalkulator Liquid Glass Margin 12% & Tata Kelola */}
      <aside className="flex flex-col gap-5 lg:col-span-5">
        <LiquidGlassPanel
          as="section"
          variant="panel"
          aria-label="Estimasi kontrak B2B Managed Commission"
          className="rounded-card p-5 sm:p-6"
        >
          <h2 className="m-0 font-serif text-lg font-bold text-ink">
            Estimasi kontrak &amp; margin kelola 12%
          </h2>
          <p className="mt-1 mb-4 text-xs text-ink-muted">
            Perhitungan otomatis memisahkan anggaran kreator (escrow titipan)
            dari biaya manajemen proyek Kreiya (`B2B_MARGIN`).
          </p>

          <dl className="m-0 flex flex-col gap-2.5 text-xs">
            <div className="flex justify-between gap-2">
              <dt className="text-ink-muted">
                Biaya karya ({estimate.assetCount} ×{" "}
                {formatIdr(estimate.unitBasePriceIdr)})
              </dt>
              <dd className="m-0 font-mono text-ink">
                {formatIdr(estimate.creatorBaseSubtotalIdr)}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-ink-muted">
                Lisensi {B2B_LICENSE_META[licenseType].label} (
                {estimate.assetCount} × {formatIdr(estimate.unitLicenseFeeIdr)})
              </dt>
              <dd className="m-0 font-mono text-ink">
                +{formatIdr(estimate.licenseSubtotalIdr)}
              </dd>
            </div>
            <div className="flex justify-between gap-2 border-t border-hairline pt-2.5">
              <dt className="font-semibold text-ink">
                Dana Hak Kreator (Pass-Through Escrow)
              </dt>
              <dd className="m-0 font-mono font-bold text-tarum">
                {formatIdr(estimate.creatorEscrowPoolIdr)}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="font-semibold text-ink">
                Margin Kelola B2B Kreiya (12% · B2B_MARGIN)
              </dt>
              <dd className="m-0 font-mono font-bold text-soga">
                +{formatIdr(estimate.b2bManagedMarginIdr)}
              </dd>
            </div>
            <div className="mt-1 flex items-baseline justify-between gap-2 border-t border-strong pt-3">
              <dt className="font-bold text-ink">Estimasi Total Kontrak</dt>
              <dd className="m-0 font-mono text-lg font-bold text-ink">
                {formatIdr(estimate.estimatedTotalContractIdr)}
              </dd>
            </div>
          </dl>

          <p className="mt-4 mb-0 rounded-control border border-hairline bg-canvas p-3 text-[11px] leading-relaxed text-ink-muted">
            Nilai final disesuaikan saat kurator menyepakati kompleksitas brief
            bersama kreator terpilih. Biaya kanal pembayaran Midtrans (MDR)
            dicatat terpisah sebagai{" "}
            <code className="font-mono text-ink">PG_MDR_PASSTHROUGH</code>.
          </p>
        </LiquidGlassPanel>

        <SurfaceCard className="p-5">
          <h2 className="m-0 font-serif text-base font-bold text-ink">
            Yang diterima klien B2B
          </h2>
          <ul className="m-0 mt-3 flex list-none flex-col gap-2 p-0 text-xs leading-relaxed text-ink-muted">
            <li className="rounded-control border border-hairline bg-canvas px-3 py-2">
              <strong className="text-ink">Kurasi kreator terverifikasi:</strong>{" "}
              Hanya kreator human-made dengan bukti proses yang lolos
              pemeriksaan kurator Kreiya.
            </li>
            <li className="rounded-control border border-hairline bg-canvas px-3 py-2">
              <strong className="text-ink">Kontrak HKI &amp; SHA-256:</strong>{" "}
              Setiap aset final terbit bersama sertifikat lisensi PDF UU HC No.
              28/2014 dan sidik jari SHA-256.
            </li>
            <li className="rounded-control border border-hairline bg-canvas px-3 py-2">
              <strong className="text-ink">Pembayaran bertahap aman:</strong>{" "}
              Dana dirilis mengikuti persetujuan sketsa, lineart/warna, dan
              final render tanpa risiko ghosting.
            </li>
          </ul>
        </SurfaceCard>
      </aside>
    </div>
  );
}
