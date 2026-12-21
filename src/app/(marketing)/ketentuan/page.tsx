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
      <header className="sticky top-0 z-30 px-3 pt-3 sm:px-6">
        <GlassBar
          as="nav"
          aria-label="Navigasi ketentuan dan lisensi"
          rounded="sheet"
          className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-4 py-2"
        >
          <Link
            href="/"
            className="inline-flex min-h-11 items-center gap-2 text-ink no-underline"
          >
            <span
              aria-hidden="true"
              className="kreiya-glossy-soga inline-flex h-7 w-7 items-center justify-center rounded-lg font-serif text-sm font-bold text-soga-ink"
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
              className="kreiya-glass-control inline-flex min-h-11 items-center rounded-control px-3.5 text-xs font-semibold text-ink no-underline"
            >
              Eksplorasi
            </Link>
            <ThemeToggle />
          </div>
        </GlassBar>
      </header>

      <main
        id="konten-utama"
        className="mx-auto max-w-5xl px-3 pt-8 pb-16 sm:px-6"
      >
        <h1 className="m-0 font-serif text-2xl font-bold tracking-tight text-ink sm:text-4xl">
          Biaya, Escrow &amp; Ketentuan Lisensi
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-ink-muted">
          Ringkasan biaya transaksi, perlindungan dana escrow, aturan karya
          buatan tangan, dan cakupan lisensi hak cipta di Kreiya.
        </p>

        {/* 1. Skema Biaya Transparan */}
        <section className="mt-8">
          <h2 className="m-0 font-serif text-xl font-bold text-ink">
            1. Rincian Biaya Transparan
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
            <SurfaceCard className="p-5">
              <StatusSeal tone="open" label="SISI KREATOR" />
              <p className="mt-3 mb-1 font-mono text-2xl font-bold text-ink">
                5%
              </p>
              <p className="m-0 text-xs leading-relaxed text-ink-muted">
                Biaya platform dipotong otomatis saat dana milestone cair.
                Kreator menerima <strong>95% bersih</strong> dari nilai komisi
                dan lisensi.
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
                Biaya layanan pembeli untuk perlindungan escrow bertahap,
                verifikasi karya buatan tangan, dan sertifikat lisensi PDF.
              </p>
            </SurfaceCard>

            <SurfaceCard className="p-5">
              <StatusSeal tone="verified" label="KANAL PEMBAYARAN" />
              <p className="mt-3 mb-1 font-mono text-2xl font-bold text-ink">
                Sesuai Metode
              </p>
              <p className="m-0 text-xs leading-relaxed text-ink-muted">
                Biaya transaksi QRIS, Virtual Account, atau e-wallet ditampilkan
                jujur dan terpisah sebelum kamu membayar.
              </p>
            </SurfaceCard>
          </div>
        </section>

        {/* 2. Perlindungan Escrow & Karya Asli */}
        <section className="mt-9">
          <h2 className="m-0 font-serif text-xl font-bold text-ink">
            2. Perlindungan Escrow &amp; Karya Buatan Tangan
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            <SurfaceCard className="p-5 text-sm">
              <h3 className="m-0 font-serif text-base font-bold text-ink">
                Dana Ditahan Aman Sampai Tahapan Disetujui
              </h3>
              <p className="mt-2 mb-0 text-xs leading-relaxed text-ink-muted">
                Transaksi berlangsung antara Kreator dan Pembeli dengan Kreiya
                sebagai pengelola escrow. Dana hak kreator selalu dipisahkan
                dari biaya layanan platform dan cair bertahap mengikuti
                persetujuan milestone.
              </p>
            </SurfaceCard>

            <SurfaceCard className="p-5 text-sm">
              <h3 className="m-0 font-serif text-base font-bold text-ink">
                100% Human-Made &amp; Privasi Bukti Proses
              </h3>
              <p className="mt-2 mb-0 text-xs leading-relaxed text-ink-muted">
                Generative AI dilarang untuk menghasilkan karya komisi di
                Kreiya. File bukti proses (sketsa, timelapse, atau struktur
                layer) disimpan secara privat dan{" "}
                <strong>otomatis dihapus maksimal 30 hari</strong>.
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
            className="kreiya-glass-control inline-flex min-h-11 items-center rounded-control px-5 text-xs font-semibold text-ink no-underline"
          >
            Kembali ke Beranda
          </Link>
          <Link
            href="/explore"
            className="kreiya-glossy-soga inline-flex min-h-11 items-center rounded-control px-5 text-xs font-semibold text-soga-ink no-underline"
          >
            Buka Katalog Komisi
          </Link>
        </div>
      </main>
    </div>
  );
}
