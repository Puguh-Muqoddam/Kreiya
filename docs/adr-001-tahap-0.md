# ADR-001: Keputusan Arsitektur, Monetisasi Profit & Arah UI Kreiya (Tahap 0)

- **Status:** Diterima (Locked pada Tahap 0)
- **Konteks:** Pembangunan ulang platform **Kreiya** dari awal sebagai produk komersial berorientasi profit (*for-profit marketplace*), bukan lagi proyek akademik/PKM-K.

---

## 1. Orientasi Bisnis & Monetisasi (Hybrid Margin-First)

Tujuan utama arsitektur finansial Kreiya adalah menjaga **margin bersih (*net margin*) tetap tinggi** sambil tetap kompetitif dibanding VGen.co dan Commis.id bagi kreator lokal Indonesia.

| Sumber Pendapatan | Tarif / Skema | Keterangan Margin |
| :--- | :--- | :--- |
| **Creator Platform Fee** | **5%** dari nilai komisi + lisensi | Dipotong otomatis saat pencairan milestone/final (`CREATOR_PLATFORM_FEE`). |
| **Buyer Service Fee** | **3%** (minimum **Rp3.000** per order) | Ditambahkan transparan di rincian checkout pembeli (`BUYER_SERVICE_FEE`). Total net margin platform **8%+** per transaksi. |
| **Payment Gateway MDR** | **Pass-through ke pembeli** | Biaya Midtrans (QRIS ~0,7%, Virtual Account ~Rp4.000, e-wallet) ditampilkan sebagai biaya metode pembayaran (`PG_MDR_PASSTHROUGH`) sehingga tidak menggerus margin platform. |
| **Smart License Tiers** | Personal (`+Rp0`), Komersial (`+Rp250.000`), Eksklusif (`+Rp1.200.000`) | Menaikkan nilai rata-rata order (*AOV*) sekaligus basis fee 5% + 3%. |
| **Kreator Pro (Subscription)** | Langganan bulanan (Fase 2 / pasca-beta) | Slot *featured*, *custom domain* etalase, dan antrean kurasi prioritas (`PRO_SUBSCRIPTION`). |
| **B2B Managed Commission** | Margin **12%** | Kurasi dan pencocokan proyek komisi untuk UMKM, agensi, dan korporasi (`B2B_MARGIN`). |

---

## 2. Payment Gateway & Strategi Efisiensi Pajak Legal

### Pilihan Payment Gateway: **Midtrans**
- **Checkout:** Midtrans Snap (QRIS, Virtual Account bank lokal, e-wallet GoPay/ShopeePay/DANA) dengan verifikasi *signature* webhook dan idempotensi ketat.
- **Payout:** Penarikan dana kreator dimulai dengan proses verifikasi admin manual pada MVP, lalu ditingkatkan ke **Midtrans Iris** (payout otomatis) saat volume transaksi rutin stabil.

### Efisiensi Pajak & Kepatuhan Akuntansi (Agent / Intermediary Model)
Untuk menekan beban pajak secara **legal dan patuh regulasi Indonesia**, desain kontrak Terms of Service dan skema database wajib menerapkan pemisahan berikut sejak hari pertama:

1. **Status Perantara Marketplace (*Agent Model*):**
   - Syarat & Ketentuan Kreiya menegaskan bahwa transaksi jual-beli jasa komisi terjadi antara **Kreator** dan **Pembeli**, sementara Kreiya bertindak sebagai perantara platform dan pengelola pembayaran (*escrow intermediary*).
   - Dengan struktur ini, **hanya pendapatan fee platform Kreiya** (`CREATOR_PLATFORM_FEE`, `BUYER_SERVICE_FEE`, `PRO_SUBSCRIPTION`, `B2B_MARGIN`) yang diakui sebagai **omzet kena pajak Kreiya** — **bukan total GMV** (dana hak kreator adalah kewajiban titipan / *pass-through liability*).
2. **Pemisahan Akun di `ledger_entries` (Append-Only):**
   - **Akun Titipan / Pass-Through (Non-Omzet):** `ESCROW_HOLD`, `CREATOR_RELEASE`, `REFUND`, `PG_MDR_PASSTHROUGH`, `PAYOUT`.
   - **Akun Pendapatan Platform (Omzet Kreiya):** `CREATOR_PLATFORM_FEE`, `BUYER_SERVICE_FEE`, `PRO_SUBSCRIPTION`, `B2B_MARGIN`.
   - Saldo kreator, kewajiban escrow, dan laporan omzet pajak selalu dihitung dari agregasi `ledger_entries` tanpa mutasi kolom saldo langsung.
3. **Rezim Pajak Efisien Tahap Awal (PP 55/2022):**
   - Selama total **pendapatan bersih platform** (omzet fee, bukan GMV) masih di bawah **Rp4,8 miliar/tahun**, entitas usaha (misalnya PT Perorangan atau CV) berpotensi memanfaatkan **PPh Final UMKM 0,5%** sesuai batas waktu per jenis badan usaha dan tetap berstatus non-PKP sebelum melewati ambang wajib PKP (PPN).
4. **Catatan Kepatuhan Wajib Sebelum Live Uang Sungguhan:**
   - Konsultasikan pemilihan badan usaha (PT Perorangan vs CV), perjanjian *split/holding* settlement Midtrans terhadap regulasi Bank Indonesia, serta standar bukti potong/faktur dengan konsultan pajak atau akuntan sebelum membuka pembayaran produksi.

---

## 3. Arah Desain & Stack Frontend

- **Gaya Visual:** **Liquid Glass + Sentuhan Halus Nusantara** — mengadopsi prinsip resmi Apple [Adopting Liquid Glass](https://developer.apple.com/documentation/technologyoverviews/adopting-liquid-glass) (material kaca cair hanya pada *Navigation & Control Layer*, sedangkan *Content Layer* tetap solid *Lontar*/*Malam* agar warna karya seni akurat dan kontras WCAG AA terjaga), disintesis dengan kekuatan UX **VGen.co** dan **Commis.id**.
- **Tema:** **Dual Theme (Light Lontar & Dark Malam)** mengikuti preferensi sistem ditambah tombol toggle manual.
- **Stack Styling & Komponen:** **Tailwind CSS v4** + **Radix Primitives / shadcn kustom** yang seluruh permukaannya di-style ulang mengikuti token `DESIGN.md` (bukan tampilan bawaan shadcn).

---

## 4. Arsitektur Folder (Modular Monolith Next.js 16)

```text
src/
├── app/
│   ├── (marketing)/          # Landing page, harga, info B2B, legal/ketentuan
│   ├── (auth)/               # Login Google/Discord, onboarding pilih role
│   ├── (marketplace)/        # /explore, /@username, form brief, /orders/[id]
│   ├── (studio)/             # Dashboard kreator, CRUD layanan, slot, dompet/payout
│   ├── (curator)/            # Panel kurator: verifikasi human-made, laporan AI, sengketa
│   ├── api/
│   │   └── webhooks/midtrans/# Endpoint webhook Midtrans (signature + idempotensi)
│   ├── globals.css
│   └── layout.tsx
├── components/
│   ├── ui/                   # Komponen dasar solid (Content Layer — Radix/shadcn kustom)
│   └── glass/                # Komponen mengambang Liquid Glass (Navigation/Control Layer)
└── lib/
    ├── db/                   # Prisma client & helper transaksi DB
    ├── services/             # Seluruh logika bisnis (orders, escrow, ledger, licenses)
    ├── validators/           # Skema validasi Zod untuk Server Actions & API routes
    ├── payment/              # Integrasi Midtrans Snap & verifikasi signature
    └── storage/              # Cloudflare R2 (presigned URL, sharp watermark, TTL 30 hari)
```

- Proteksi route per role menggunakan konvensi Next.js 16 (`src/proxy.ts` sesuai panduan di `node_modules/next/dist/docs/01-app/01-getting-started/16-proxy.md`).
- Prototipe lama disimpan utuh pada branch Git `archive/prototype-v0` sebagai arsip referensi; pengembangan aktif berjalan bersih dari branch `main`.
