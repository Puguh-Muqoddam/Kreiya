import React from "react";
import Link from "next/link";
import { WireframeShell } from "@/components/glass/WireframeShell";
import { StatusSeal } from "@/components/ui/StatusSeal";
import { SurfaceCard } from "@/components/ui/SurfaceCard";

interface OrderWorkspacePageProps {
  params: Promise<{ id: string }>;
}

const MILESTONES = [
  {
    step: "01",
    title: "Milestone 1 — Sketsa Kasar (Watermark)",
    status: "APPROVED",
    detail:
      "Disetujui pembeli. Pembatalan sepihak terkunci (anti-ghosting) dan tahap awal cair sesuai skema ledger.",
  },
  {
    step: "02",
    title: "Milestone 2 — Lineart & Warna Dasar",
    status: "IN_PROGRESS",
    detail:
      "Kreator sedang mengerjakan revisi warna (kuota revisi terpakai 1 dari 2).",
  },
  {
    step: "03",
    title: "Milestone 3 — Final Render + Proof of Process",
    status: "LOCKED",
    detail:
      "Menunggu unggahan karya final + bukti proses ke bucket privat R2 (TTL 30 hari UU PDP) untuk membuka unduhan & sertifikat SHA-256.",
  },
];

export default async function OrderWorkspaceWireframePage({
  params,
}: OrderWorkspacePageProps) {
  const { id } = await params;

  return (
    <WireframeShell
      activeRoute="orders"
      badge={`WIREFRAME MINGGU 1 · /orders/${id}`}
      title={`Workspace Order ${id}`}
      subtitle="Ruang kolaborasi milestone escrow (Sketsa → Lineart → Final + Proof of Process), kuota revisi, sertifikat lisensi SHA-256, dan chat order."
    >
      {/* Order Status Summary Bar */}
      <SurfaceCard className="mb-5 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <StatusSeal tone="escrow" label="FUNDED · ESCROW MIDTRANS" />
            <StatusSeal tone="verified" label="Lisensi Personal" />
            <span className="font-mono text-xs text-ink-muted">
              Kreator: @arasati
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-mono text-sm font-bold text-ink">
              Dana Ditahan: IDR 450.000
            </span>
            <Link
              href={`/orders/${id}/invoice`}
              className="kreiya-glossy-soga inline-flex min-h-11 items-center rounded-glass-bar px-4 text-xs font-bold text-soga-ink no-underline"
            >
              Buka Invoice &amp; Bayar Midtrans
            </Link>
          </div>
        </div>
      </SurfaceCard>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* Left: 3-Milestone Timeline */}
        <div className="flex flex-col gap-3 lg:col-span-2">
          <h2 className="m-0 font-serif text-lg font-bold text-ink">
            Timeline Milestone Escrow
          </h2>
          {MILESTONES.map((m) => (
            <SurfaceCard key={m.step} className="p-4">
              <div className="flex items-start gap-3.5">
                <span
                  aria-hidden="true"
                  className="kreiya-glossy-soga inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-mono text-xs font-bold text-soga-ink"
                >
                  {m.step}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="m-0 text-sm font-bold text-ink">{m.title}</h3>
                    <span className="kreiya-glass-control rounded-glass-bar px-2.5 py-0.5 font-mono text-[11px] font-bold text-tarum">
                      {m.status}
                    </span>
                  </div>
                  <p className="mt-1.5 mb-0 text-xs leading-relaxed text-ink-muted">
                    {m.detail}
                  </p>
                </div>
              </div>
            </SurfaceCard>
          ))}
        </div>

        {/* Right: License Contract & Chat Placeholder */}
        <div className="flex flex-col gap-4">
          <SurfaceCard className="p-4">
            <h2 className="m-0 font-serif text-base font-bold text-ink">
              Sertifikat Lisensi &amp; HKI
            </h2>
            <p className="mt-1 text-xs text-ink-muted">
              Kontrak PDF + hash <code className="font-mono">SHA-256</code>{" "}
              otomatis terbit saat Milestone 3 disetujui (Minggu 8).
            </p>
            <div className="kreiya-glass-well mt-3 rounded-xl p-3 font-mono text-[11px] text-ink-muted">
              Status Hash: Menunggu Final Render
            </div>
          </SurfaceCard>

          <SurfaceCard className="p-4">
            <h2 className="m-0 font-serif text-base font-bold text-ink">
              Chat Order Realtime
            </h2>
            <p className="mt-1 text-xs text-ink-muted">
              Terhubung ke Supabase Realtime &amp; notifikasi email Resend pada
              Minggu 7.
            </p>
            <Link
              href="/studio"
              className="kreiya-glass-control mt-3 inline-flex min-h-10 w-full items-center justify-center rounded-glass-bar px-4 text-xs font-bold text-ink no-underline hover:bg-subtle/80"
            >
              Lihat dari Sisi Studio Kreator
            </Link>
          </SurfaceCard>
        </div>
      </div>
    </WireframeShell>
  );
}
