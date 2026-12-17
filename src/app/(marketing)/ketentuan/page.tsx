import React from "react";
import Link from "next/link";
import { GlassBar } from "@/components/glass/GlassBar";
import { StatusSeal } from "@/components/ui/StatusSeal";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import { ThemeToggle } from "@/components/ui/ThemeToggle";

const LICENSE_TIERS = [
  {
    name: "Lisensi Personal",
    price: "+IDR 0 (Termasuk Harga Dasar)",
    scope:
      "Koleksi pribadi, foto profil non-komersial, wallpaper, dan hadiah personal tanpa penjualan ulang.",
    restriction:
      "Tidak untuk monetisasi kanal, merchandise, iklan, atau pelatihan dataset AI.",
  },
  {
    name: "Lisensi Komersial Standar",
    price: "+IDR 250.000",
    scope:
      "Monetisasi kanal kreator/VTuber, aset stream, promosi digital, dan kemasan produk UMKM dengan atribusi kreator.",
    restriction:
      "Non-eksklusif; tidak boleh disublisensikan ke pihak ketiga atau dipakai melatih AI.",
  },
  {
    name: "Lisensi Eksklusif (Buyout)",
    price: "+IDR 1.200.000",
    scope:
      "Hak penggunaan ekonomi eksklusif bagi Pembeli/UMKM/korporasi. Karya tidak dijual ulang ke pihak lain.",
    restriction:
      "Hak moral pencipta tetap melekat abadi pada Kreator sesuai UU Hak Cipta No. 28/2014.",
  },
];

export default function KetentuanPage() {
  return (
    <div className="relative min-h-dvh overflow-x-clip text-ink">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      >
        <div
          className="kreiya-ambient-orb absolute -top-24 -left-24 h-[24rem] w-[24rem] rounded-full opacity-30 blur-[110px]"
          style={{ background: "var(--accent-soga)" }}
        />
        <div
          className="kreiya-ambient-orb absolute top-1/3 -right-24 h-[22rem] w-[22rem] rounded-full opacity-25 blur-[115px]"
          style={{ background: "var(--core-tarum)", animationDelay: "-6s" }}
        />
      </div>

      <header className="sticky top-0 z-30 px-3 pt-3 sm:px-6">
        <GlassBar
          as="nav"
          aria-label="Navigasi ketentuan dan lisensi"
          rounded="pill"
          className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-4 py-2"
        >
          <Link
            href="/"
            className="inline-flex min-h-11 items-center gap-2 text-ink no-underline"
          >
            <span
              aria-hidden="true"
              className="kreiya-glossy-soga inline-flex h-7 w-7 items-center justify-center rounded-full font-serif text-sm font-bold text-soga-ink"
            >
              K
            </span>
            <span className="font-serif text-lg font-bold tracking-tight">
              Kreiya
            </span>
          </Link>

          <div className="flex items-center gap-2">
            <Link
              href="/explore"
              className="kreiya-glass-control inline-flex min-h-10 items-center rounded-glass-bar px-3.5 text-xs font-bold text-ink no-underline"
            >
              Eksplorasi
            </Link>
            <ThemeToggle className="rounded-glass-bar" />
          </div>
        </GlassBar>
      </header>

      <main
        id="konten-utama"
        className="mx-auto max-w-5xl px-3 pt-8 pb-16 sm:px-6"
      >
        <span className="kreiya-glass-control mb-2 inline-flex items-center gap-1.5 rounded-glass-bar px-3 py-1 font-mono text-[11px] font-bold tracking-wide text-tarum">
          <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-soga" />
          TRANSPARANSI BIAYA, HKI &amp; AGENT MODEL
        </span>
        <h1 className="m-0 font-serif text-2xl font-bold tracking-tight text-ink sm:text-4xl">
          Ketentuan Platform, Skema Biaya &amp; Lisensi HKI
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-ink-muted">
          Rincian transparan mengenai posisi hukum Kreiya sebagai perantara
          marketplace, biaya Hybrid Margin-First, standar Proof of Process, dan
          template lisensi mengacu UU Hak Cipta No. 28 Tahun 2014.
        </p>

        {/* Disclaimer Draf Awal */}
        <SurfaceCard className="mt-6 border-soga/40 p-4 text-xs text-ink-muted">
          <strong className="text-ink">Catatan Draf MVP:</strong> Dokumen ini
          merupakan draf awal produk untuk pengujian platform dan bukan nasihat
          hukum/perpajakan resmi. Seluruh klausul wajib ditinjau konsultan hukum
          dan pajak sebelum transaksi komersial uang sungguhan dibuka.
        </SurfaceCard>

        {/* 1. Skema Biaya Hybrid Margin-First */}
        <section className="mt-8">
          <h2 className="m-0 font-serif text-xl font-bold text-ink">
            1. Skema Biaya Transparan (Hybrid Margin-First)
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
            <SurfaceCard className="p-5">
              <StatusSeal tone="open" label="SISI KREATOR" />
              <p className="mt-3 mb-1 font-mono text-2xl font-bold text-ink">
                5%
              </p>
              <p className="m-0 text-xs leading-relaxed text-ink-muted">
                <strong>Creator Platform Fee</strong> dipotong otomatis saat
                pencairan milestone/final. Kreator menerima 95% bersih dari
                nilai komisi + lisensi.
              </p>
            </SurfaceCard>

            <SurfaceCard className="p-5">
              <StatusSeal tone="escrow" label="SISI PEMBELI" />
              <p className="mt-3 mb-1 font-mono text-2xl font-bold text-ink">
                3%{" "}
                <span className="text-xs font-normal text-ink-muted">
                  (min. Rp3.000)
                </span>
              </p>
              <p className="m-0 text-xs leading-relaxed text-ink-muted">
                <strong>Buyer Service Fee</strong> untuk proteksi milestone
                escrow, verifikasi human-made, dan penerbitan kontrak lisensi
                digital SHA-256.
              </p>
            </SurfaceCard>

            <SurfaceCard className="p-5">
              <StatusSeal tone="verified" label="MIDTRANS PASS-THROUGH" />
              <p className="mt-3 mb-1 font-mono text-2xl font-bold text-ink">
                Sesuai Metode
              </p>
              <p className="m-0 text-xs leading-relaxed text-ink-muted">
                Biaya transaksi Midtrans (QRIS, Virtual Account, e-wallet)
                ditampilkan terpisah saat checkout (
                <code className="font-mono">PG_MDR_PASSTHROUGH</code>).
              </p>
            </SurfaceCard>
          </div>
        </section>

        {/* 2. Posisi Hukum Agent / Intermediary */}
        <section className="mt-9">
          <h2 className="m-0 font-serif text-xl font-bold text-ink">
            2. Posisi Hukum Perantara (Agent / Intermediary) &amp; Proof of
            Process
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            <SurfaceCard className="p-5 text-sm">
              <h3 className="m-0 font-serif text-base font-bold text-ink">
                Pemisahan Dana Titipan vs Pendapatan Platform
              </h3>
              <p className="mt-2 mb-0 text-xs leading-relaxed text-ink-muted">
                Transaksi jasa komisi berlangsung langsung antara Kreator dan
                Pembeli. Kreiya bertindak sebagai perantara platform dan
                pengelola escrow, sehingga dana hak kreator dicatat sebagai akun
                titipan (<code className="font-mono">ESCROW_HOLD</code>,{" "}
                <code className="font-mono">CREATOR_RELEASE</code>) terpisah
                dari pendapatan fee platform di{" "}
                <code className="font-mono">ledger_entries</code>.
              </p>
            </SurfaceCard>

            <SurfaceCard className="p-5 text-sm">
              <h3 className="m-0 font-serif text-base font-bold text-ink">
                Standar 100% Human-Made &amp; Privasi UU PDP
              </h3>
              <p className="mt-2 mb-0 text-xs leading-relaxed text-ink-muted">
                Generative AI dilarang untuk menghasilkan karya komisi di
                Kreiya. File bukti proses (sketsa, timelapse, atau struktur
                layer) disimpan di bucket privat terenkripsi dan{" "}
                <strong>dihapus otomatis maksimal 30 hari</strong> sesuai UU
                PDP No. 27 Tahun 2022.
              </p>
            </SurfaceCard>
          </div>
        </section>

        {/* 3. Template Lisensi UU Hak Cipta No. 28/2014 */}
        <section className="mt-9">
          <h2 className="m-0 font-serif text-xl font-bold text-ink">
            3. Template Cakupan Lisensi (UU Hak Cipta No. 28 Tahun 2014)
          </h2>
          <div className="mt-4 flex flex-col gap-3">
            {LICENSE_TIERS.map((tier) => (
              <SurfaceCard key={tier.name} className="p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="m-0 font-serif text-base font-bold text-ink">
                    {tier.name}
                  </h3>
                  <span className="kreiya-glass-control rounded-glass-bar px-3 py-1 font-mono text-xs font-bold text-soga">
                    {tier.price}
                  </span>
                </div>
                <p className="mt-2 mb-1 text-xs leading-relaxed text-ink">
                  <strong>Cakupan:</strong> {tier.scope}
                </p>
                <p className="m-0 text-xs leading-relaxed text-ink-muted">
                  <strong>Batasan:</strong> {tier.restriction}
                </p>
              </SurfaceCard>
            ))}
          </div>
        </section>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-hairline pt-6">
          <Link
            href="/"
            className="kreiya-glass-control inline-flex min-h-11 items-center rounded-glass-bar px-5 text-xs font-bold text-ink no-underline"
          >
            ← Kembali ke Beranda
          </Link>
          <Link
            href="/explore"
            className="kreiya-glossy-soga inline-flex min-h-11 items-center rounded-glass-bar px-5 text-xs font-bold text-soga-ink no-underline"
          >
            Jelajahi Katalog Komisi →
          </Link>
        </div>
      </main>
    </div>
  );
}
