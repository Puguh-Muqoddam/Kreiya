# Kreiya (Progressive • Equality • Traditional)

> **Marketplace Komisi Seni Human-Made Indonesia & Ekosistem Lisensi Legal**

---

## Ringkasan Proyek

**Kreiya** adalah platform komersial (*for-profit*) marketplace komisi karya seni digital dan tradisional buatan tangan manusia (*100% Human-Made*). Kreiya memadukan alur slot komisi terstruktur ala **[VGen.co](https://vgen.co/)** dan kemudahan pembayaran lokal ala **[Commis.id](https://commis.id/)**, dilengkapi verifikasi proses kreatif non-AI (*Proof of Process*), *milestone escrow* **Midtrans**, dan sertifikat lisensi hukum berbasis **UU Hak Cipta No. 28 Tahun 2014**.

- **Roadmap Pembangunan (8 Minggu MVP + Beta & Launch):** [roadmapKreiya.md](roadmapKreiya.md)
- **Keputusan Arsitektur, Profit & Pajak (Tahap 0):** [docs/adr-001-tahap-0.md](docs/adr-001-tahap-0.md)
- **Panduan Desain (Liquid Glass + Nusantara):** [DESIGN.md](DESIGN.md)
- **Blueprint Modul Inti:** [implementation.md](implementation.md)
- **Referensi Skema Database:** [prisma/schema.prisma](prisma/schema.prisma)

---

## Arsitektur & Standar Utama

- **Stack Aplikasi:** Next.js 16 (App Router, `proxy.ts`), React 19, TypeScript, Tailwind CSS v4, Radix Primitives / shadcn kustom.
- **Sistem Desain:** **Apple Liquid Glass** khusus pada *Navigation & Floating Control Layer* (`src/components/glass/`) dipadukan *Content Layer* solid *Lontar* & *Malam* (`src/components/ui/`, Dual Theme + aksen *Soga* & *Tarum*) agar warna karya tetap akurat dan kontras selalu memenuhi WCAG AA.
- **Database, Auth & Storage:** Supabase (PostgreSQL, Auth Google/Discord, Realtime) + Prisma ORM, serta Cloudflare R2 (`public` WebP ber-watermark + `X-Robots-Tag: noai, noimageai`; `private` bukti proses TTL 30 hari sesuai UU PDP).
- **Pembayaran & Monetisasi (Hybrid Margin-First):** Midtrans Snap (QRIS, VA, e-wallet) dengan fee kreator **5%** + Buyer Service Fee **3% (min. Rp3.000)** + MDR *pass-through* ke pembeli, serta pemisahan `ledger_entries` *pass-through* vs *platform revenue* (*Agent Model*).

---

## Struktur Folder (Modular Monolith)

```text
src/
├── app/
│   ├── (marketing)/          # Landing, harga, info B2B, legal
│   ├── (auth)/               # Login Google/Discord, onboarding role
│   ├── (marketplace)/        # /explore, /@username, brief, /orders/[id]
│   ├── (studio)/             # Dashboard kreator, layanan, slot, dompet
│   ├── (curator)/            # Panel kurator verifikasi & sengketa
│   └── api/webhooks/midtrans/# Webhook Midtrans (SHA-512 + idempoten)
├── components/
│   ├── ui/                   # Komponen Content Layer solid
│   └── glass/                # Komponen Navigation/Control Liquid Glass
└── lib/
    ├── db/                   # Prisma client & helper transaksi
    ├── services/             # Logika bisnis (orders, escrow, ledger, lisensi)
    ├── validators/           # Skema validasi Zod
    ├── payment/              # Integrasi Midtrans Snap
    └── storage/              # Cloudflare R2 & watermark sharp
```

---

## Menjalankan Proyek Secara Lokal

```bash
npm install
npm run dev
```

Jalankan tes alur uang (Postgres in-memory, tanpa kredensial) dengan `npm test`.

Buka `http://localhost:3000` di peramban. Prototipe awal sebelum pembangunan ulang diarsipkan utuh pada branch Git `archive/prototype-v0`.
