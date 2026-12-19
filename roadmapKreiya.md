# Roadmap Pembangunan Platform KREIYA

> Marketplace komisi seni *human-made* Indonesia berorientasi komersial (*for-profit*) dengan *milestone escrow* Midtrans dan lisensi legal UU Hak Cipta No. 28 Tahun 2014.
> Pilar brand: **Progressive • Equality • Traditional**.
> Website inti (MVP transaksi) dibangun dalam **8 minggu pertama** (Bulan 1 sampai 2). **Bulan ke-3** menyelesaikan seluruh halaman komersial (Showcase, B2B 12%, Dashboard Unit Economics & Pajak, kesiapan Midtrans Iris) agar website 100% siap pakai sebelum rekrutmen. **Bulan ke-4** dipakai untuk aktivasi layanan live, closed beta kreator & pembeli, dan peluncuran publik.
> Satu sprint = 1 minggu, dan setiap sprint harus selesai dengan sesuatu yang bisa didemokan.

Dokumen acuan: [docs/adr-001-tahap-0.md](docs/adr-001-tahap-0.md) · [DESIGN.md](DESIGN.md) · [implementation.md](implementation.md)

---

## Ringkasan Arsitektur & Model Bisnis MVP

| Lapisan | Pilihan Terkunci (ADR-001) |
| :--- | :--- |
| **App** | Next.js 16 (App Router, `proxy.ts`) + React 19 + TypeScript — Modular Monolith berbasis Route Groups (`(marketing)`, `(auth)`, `(marketplace)`, `(studio)`, `(curator)`) dengan logika bisnis di `src/lib/services/` |
| **UI & Tema** | Tailwind CSS v4 + Radix Primitives / shadcn kustom — **Apple Liquid Glass** (khusus *Navigation/Control Layer*) dipadukan *Content Layer* solid *Lontar* & *Malam* (Dual Theme + aksen *Soga* & *Tarum*) |
| **Database & Auth** | Supabase (PostgreSQL, Auth Google/Discord, Realtime) + Prisma ORM |
| **Storage** | Cloudflare R2: bucket `public` untuk WebP ber-watermark (`X-Robots-Tag: noai, noimageai`), bucket `private` untuk bukti proses (TTL 30 hari, sesuai UU PDP) |
| **Pembayaran** | **Midtrans** (Snap: QRIS, VA, e-wallet; payout manual admin di MVP lalu Midtrans Iris saat volume tumbuh) |
| **Monetisasi & Pajak** | **Hybrid Margin-First** (Fee kreator 5% + Buyer Service Fee 3% min. Rp3.000 + MDR Midtrans pass-through ke pembeli + upsell Kreator Pro & B2B 12%). Skema **Agent/Intermediary** dengan pemisahan ledger pass-through vs revenue agar omzet pajak hanya dihitung dari fee platform (bukan GMV) |
| **Validasi** | Zod di setiap Server Action dan API route (`src/lib/validators/`) |
| **Cron** | Vercel Cron atau Supabase `pg_cron` |
| **Notifikasi** | Email lewat Resend, Discord webhook |
| **Deploy** | Vercel, dengan DNS dan CDN di Cloudflare |

> [!IMPORTANT]
> Next.js versi ini punya *breaking changes* (termasuk `proxy.ts` menggantikan `middleware.ts`). Sebelum menulis kode, minta agent membaca panduan di `node_modules/next/dist/docs/` (lihat `AGENTS.md`).

---

## Panduan Pemilihan Model

Model yang tersedia tergantung paket Antigravity yang kamu pakai. Pilih model sesuai **jenis pekerjaan**, bukan sesuai minggunya.

| Kode | Jenis pekerjaan | Model utama | Alternatif | Level thinking |
| :---: | :--- | :--- | :--- | :---: |
| **A** | Perencanaan, arsitektur, skema DB, logika uang (escrow, ledger, state machine), keamanan, review kode | **Claude Opus 5.5** | Gemini 4 Neon | High / Extra |
| **B** | Pekerjaan biasa & harian: fitur *full-stack* rutin, CRUD, seed data, cron, rename, perbaikan lint, dokumentasi | **Orchestrator** (planner Gemini 4 Neon atau Gemini 4 Carbon, executor Gemini 4 Hydrogen) | Gemini 4 Hydrogen (standalone) | Medium |
| **C** | Implementasi UI dari `DESIGN.md`, komponen, styling, responsif, aksesibilitas | **Gemini 4 Carbon** | Gemini 4 Neon | Medium |
| **D** | Debugging sulit (race condition, webhook gagal, bug realtime) | **Gemini 4 Neon** | Claude Opus 5.5 | High / Extra |

> [!WARNING]
> **Jangan pakai generator gambar AI (Nano Banana) untuk karya seni, avatar, atau portofolio.** Itu bertentangan dengan identitas *human-made* Kreiya. Generator gambar hanya boleh dipakai untuk diagram teknis atau wireframe kasar internal. Gunakan monogram, placeholder jujur, atau karya asli kreator yang sudah memberi izin.

> [!TIP]
> - Gemini 4 Hydrogen tersedia di semua paket, jadi pakai sebagai cadangan kalau model lain tidak tersedia.
> - Untuk tugas besar, mulai dengan `/plan` agar rencana dibuat dulu sebelum menulis kode.
> - Untuk keputusan desain yang masih abu-abu, pakai `/grill-me`.
> - Untuk sprint panjang yang ingin dikerjakan sampai tuntas, pakai `/goal`.

---

## Tahap 0 — Reset Proyek (Selesai)

- [x] Inisialisasi Git, arsipkan prototipe lama ke branch `archive/prototype-v0`, dan bersihkan `src/` di `main` menjadi skeleton Modular Monolith Next.js 16 (tetap menyimpan `DESIGN.md`, `implementation.md`, `docs/`, dan `prisma/schema.prisma` sebagai referensi)
- [x] Pastikan seluruh kode aktif dan dokumen bersih dari nama lama TARAKA dan konsisten memakai **Kreiya**
- [x] Tetapkan keputusan teknis & komersial di [docs/adr-001-tahap-0.md](docs/adr-001-tahap-0.md): Midtrans, Hybrid Margin-First + efisiensi pajak agent-model, Liquid Glass + Nusantara Dual Theme (Tailwind v4 + Radix/shadcn), dan struktur Route Groups
- [x] Buat `AGENTS.md`, lifecycle hooks (`.agents/hooks.json`), dan workspace skills khusus Kreiya

**Model:** A untuk keputusan arsitektur, B untuk rename dan bersih-bersih.
**Demo:** repo bersih dengan branch `archive/prototype-v0`, skeleton Modular Monolith di `main`, dan dokumen acuan konsisten memakai nama Kreiya.

---

## Bulan 1 — Fondasi & Desain

### Minggu 1: Setup & Sistem Desain (Liquid Glass + Nusantara)
- [x] Finalisasi sistem desain Kreiya di `DESIGN.md`: wordmark, dual theme *Lontar* & *Malam*, aksen *Soga* & *Tarum*, tipografi `Fraunces` / `Plus Jakarta Sans` / `JetBrains Mono`, serta komponen *Liquid Glass* khusus *Navigation/Control Layer* (`src/components/glass/`) dan *Content Layer* solid (`src/components/ui/`)
- [x] Setup UI dasar (Model C): Tailwind CSS v4 (`@theme`), Radix Primitives kustom, toggle Light/Dark (*Lontar*/*Malam*) persisten, fallback *Reduce Transparency*, dan peningkatan **Liquid Glass UI Modal Window** (iOS 26 inspired: tepi refraktif spekular, kilau kaustik interaktif mengikuti kursor, `.kreiya-liquid-modal` & `.kreiya-glass-well` di `src/app/globals.css`, `StudioDialog.tsx`, `LiquidGlassPanel.tsx`)
- [x] Wireframe 6 halaman inti: dokumentasi di [docs/wireframes-minggu-1.md](docs/wireframes-minggu-1.md) + *scaffold* rute interaktif Liquid Glass untuk Beranda (`/`), Explore (`/explore`), Profil kreator (`/kreator/[handle]`), Form brief (`/brief/[serviceId]`), Workspace order (`/orders/[id]`), dan Studio (`/studio`)
- [x] Setup tooling repo (Model B): ESLint (`eslint.config.mjs`) & Prettier (`.prettierrc`, `.prettierignore`, skrip `npm run lint` & `npm run format` di `package.json`)
- [ ] Siapkan akun: Supabase, Cloudflare (R2 + DNS), sandbox Midtrans, domain

> [!NOTE]
> **Catatan Handoff untuk Antigravity (Akhir Minggu 1):**
> Seluruh pekerjaan kode Minggu 1 sudah selesai dan terverifikasi (`npm run typecheck`, `npm run lint`, `npm run build`). Tersisa penyiapan akun eksternal (Supabase, Cloudflare R2, Midtrans Sandbox, Vercel staging) secara manual oleh pemilik proyek. Saat melanjutkan di Antigravity, langsung mulai dari **Minggu 2: Database & Auth** (audit/sinkronisasi `prisma/schema.prisma` ke Supabase, seed data, Auth Google/Discord, dan `src/proxy.ts`).

**Model:** C untuk design token Liquid Glass dan komponen dasar, B untuk konfigurasi tooling.
**Demo:** halaman awal dengan floating Liquid Glass navbar, modal window Liquid Glass, toggle Lontar/Malam, dan navigasi 6 halaman wireframe inti siap di-deploy ke domain staging.

### Minggu 2: Database & Auth
- [x] `schema.prisma`: `users`, `artist_profiles` (tanpa kolom `wallet_balance`), `categories`, `services`, `orders`, `order_status_history`, `milestones`, `ledger_entries` (pemisahan akun pass-through vs platform revenue sesuai ADR-001), `licenses`, `messages`, `reports` + singleton `src/lib/db/prisma.ts`
- [ ] Migrasi ke Supabase (`npm run db:migrate`), lalu seed data (`npm run db:seed` — skrip `prisma/seed.ts` sudah siap: 7 kategori termasuk *Motif Nusantara* & 5 kreator demo, tinggal dijalankan setelah `DATABASE_URL` & `DIRECT_URL` Supabase diisi di `.env.local`)
- [x] Login Google/Discord (`/login`, `/auth/callback`) dan onboarding pilih role Kreator/Pembeli (`/onboarding` + Server Action tervalidasi Zod di `src/lib/validators/auth.ts` & `src/lib/services/auth.ts`)
- [x] `src/proxy.ts` (Next.js 16) untuk penyegaran sesi Supabase SSR dan proteksi route per role (`/studio`, `/curator`, `/orders`, `/onboarding`)

> [!IMPORTANT]
> **Catatan Handoff untuk Antigravity (Akhir Minggu 2 — Lihat `progressGeminiapp.md`):**
> - Seluruh **pekerjaan kode Minggu 1 & Minggu 2** sudah selesai dan terverifikasi (`prisma validate`, `typecheck`, `lint`, `npx next build --webpack`).
> - Seluruh **langkah manual pemilik proyek** (pembuatan akun Supabase, Cloudflare R2, Midtrans Sandbox, pengisian `.env.local`, eksekusi `npm run db:migrate` & `npm run db:seed`, serta deploy Vercel staging) **BELUM DILAKUKAN** dan akan dikerjakan pemilik proyek nanti.
> - **Jangan** jalankan `db:migrate` / `db:seed` atau mengasumsikan layanan eksternal sudah terhubung sebelum pemilik proyek mengonfirmasi. Pertahankan *graceful fallback* lokal saat melanjutkan pengerjaan kode **Minggu 3: Profil Kreator & Layanan**.

**Model:** A untuk desain skema dan relasi ledger, B untuk alur auth, onboarding, dan seed data.
**Demo:** pengguna bisa login dan masuk dashboard sesuai role.

### Minggu 3: Profil Kreator & Layanan
- [x] Halaman `/@username` (rewrite di `next.config.ts` → `/kreator/[handle]` + header `X-Robots-Tag: noai, noimageai`): header, bio, badge *Kreiya-Verified*, tab **Komisi** dan **Portofolio** (`CreatorProfileView.tsx`, `src/lib/services/service.ts`)
- [x] Studio (`/studio`): CRUD layanan lengkap (`StudioWorkbench.tsx`, Server Actions `src/app/(studio)/studio/actions.ts`, validasi Zod `src/lib/validators/service.ts`) — harga, slot `OPEN`/`WAITLIST`/`FULL`, estimasi hari, jumlah revisi, multiplier lisensi
- [x] Upload portofolio ke Cloudflare R2 lewat *presigned URL* (`src/lib/storage/r2.ts`, `src/app/api/storage/presign/route.ts` — *graceful fallback* sampai kredensial R2 diisi di `.env.local`)
- [x] Konversi WebP dan watermark dengan `sharp` (`src/lib/storage/watermark.ts`, `src/app/api/storage/portfolio/route.ts` + header `X-Robots-Tag: noai, noimageai`)

**Model:** B untuk Studio, CRUD, dan upload R2, C untuk halaman profil.
**Demo:** kreator bisa membuat etalase lengkap (CRUD layanan + proses WebP watermark lokal; simpan permanen aktif begitu Supabase & R2 diisi di `.env.local`).

### Minggu 4: Eksplorasi & Beranda
- [x] `/explore` dengan floating Liquid Glass filter dock (kategori, harga, status slot, lisensi, verified, urutan) + pagination serta state kosong, memuat, dan error (`ExploreCatalog.tsx`, `src/lib/services/explore.ts`)
- [x] Landing page & halaman `/ketentuan`: hero, showcase kreator, penjelasan escrow, skema biaya transparan **Hybrid Margin-First** (5% kreator + 3% min. Rp3.000 pembeli + MDR pass-through), lisensi, dan *Proof of Process* (`src/app/(marketing)/ketentuan/page.tsx`)
- [x] Draf Syarat & Ketentuan (posisi hukum *Agent/Intermediary*) serta template lisensi Personal (`+Rp0`), Komersial (`+Rp250.000`), dan Eksklusif (`+Rp1.200.000`) sesuai UU Hak Cipta No. 28/2014 ([docs/legal/ketentuan-dan-lisensi-draft.md](docs/legal/ketentuan-dan-lisensi-draft.md) — wajib ditinjau konsultan hukum/pajak sebelum transaksi uang sungguhan)

**Model:** C untuk landing dan explore, A untuk logika query filter dan draf klausul legal/lisensi.
**Demo:** pengunjung bisa menjelajah katalog dengan filter lengkap + pagination, melihat profil `/@username`, serta membaca skema biaya dan klausul lisensi.

---

## Bulan 2 — Inti Transaksi

### Minggu 5: Brief & State Machine Order
- [x] Form brief terstruktur dan wizard lisensi (`/brief/[serviceId]`, `BriefWizard.tsx`, `actions.ts`, validasi Zod `src/lib/validators/order.ts`) dengan kalkulasi harga **Hybrid Margin-First** (`src/lib/services/pricing.ts`: harga dasar + lisensi + Buyer Service Fee 3% min. Rp3.000 + estimasi MDR Midtrans; potongan 5% di sisi kreator ditampilkan transparan)
- [x] Fungsi `transitionOrder(orderId, event)` di `src/lib/services/order.ts` lengkap dengan tabel transisi state machine dan pencatatan riwayat status (`order_status_history`)
- [x] Kreator bisa menerima atau menolak brief di `/studio` (tab **Antrean Brief**, `order-actions.ts`), dengan penguncian slot atomik `SELECT ... FOR UPDATE` dalam transaksi Prisma

```
BRIEF_SUBMITTED → ACCEPTED → FUNDED → IN_PROGRESS
  → Milestone 1 (Sketsa, watermark)  SUBMITTED → APPROVED → release X%  (kunci anti-ghosting)
  → Milestone 2 (Lineart & Warna)    SUBMITTED → APPROVED → release Y%
  → Milestone 3 (Final + Proof)      SUBMITTED → APPROVED → COMPLETED → release sisa − 5% creator fee
Cabang: DISPUTED, CANCELLED (refund untuk porsi yang belum dikerjakan)
```

**Model:** A untuk state machine dan penguncian slot (bagian paling kritis), C untuk wizard UI.
**Demo:** order berjalan dari brief sampai diterima (simulasi lokal aktif penuh; persistensi & `SELECT ... FOR UPDATE` live aktif begitu Supabase terhubung).

### Minggu 6: Pembayaran Midtrans & Escrow
- [x] Checkout **Midtrans Snap** (QRIS / VA / e-wallet) dengan rincian *pass-through* MDR (`src/lib/payment/midtrans.ts`, `src/lib/validators/payment.ts`, `/api/payments/midtrans/checkout`)
- [x] Webhook `/api/webhooks/midtrans`: verifikasi *SHA-512 signature* (`timingSafeEqual`) dan idempotensi (`idempotencyKey` unik), lalu `ledger_entries` mencatat `ESCROW_HOLD`, `BUYER_SERVICE_FEE`, dan `PG_MDR_PASSTHROUGH` secara terpisah (`src/lib/services/ledger.ts`)
- [x] Halaman invoice dan status pembayaran (`/orders/[id]/invoice`, `InvoiceCheckoutView.tsx`, dilengkapi simulator pembayaran & uji retry webhook duplikat lokal saat Supabase/Midtrans dikesampingkan)

> [!CAUTION]
> Menahan dana milik pihak lain diatur oleh Bank Indonesia, dan pemisahan omzet fee vs GMV perlu selaras dengan pembukuan pajak. Gunakan mekanisme settlement Midtrans yang sesuai dan konsultasikan struktur badan usaha (mis. PT Perorangan/CV) serta pajak PPh Final UMKM 0,5% (PP 55/2022) dengan konsultan pajak sebelum menerima uang sungguhan.

**Model:** A untuk webhook, idempotensi, dan ledger. D jika webhook bermasalah.
**Demo:** bayar di sandbox Midtrans, lalu order otomatis menjadi `FUNDED`.

### Minggu 7: Workspace Milestone & Chat
- [x] `/orders/[id]`: timeline pada permukaan solid, upload milestone dengan watermark, tombol approve atau minta revisi (`OrderWorkspaceView.tsx`, `/api/orders/[id]/milestones`, kuota `maxRevisions`, dan penguncian anti-ghosting M1)
- [x] Upload bukti proses (tahapan sketsa, timelapse, atau file kerja) ke bucket private (`uploadProofBufferToR2`, `/api/storage/proof`, TTL 30 hari UU PDP + checksum SHA-256)
- [x] Ledger `CREATOR_RELEASE` per milestone dan `CREATOR_PLATFORM_FEE` 5%. Saldo kreator dan laporan omzet platform selalu dihitung dari `ledger_entries` (`computeMilestoneReleaseSchedule`, `buildMilestoneReleaseEntries`, `computeWorkspaceLedgerSummary`)
- [x] Chat realtime (Supabase Realtime) dan notifikasi email (`OrderChatPanel.tsx`, `/api/orders/[id]/messages`, `src/lib/notifications/email.ts` via Resend + fallback lokal)

**Model:** B untuk workspace order, A untuk pencatatan ledger, D untuk bug realtime.
**Demo:** satu order berjalan penuh dari awal sampai `COMPLETED`.

### Minggu 8: Lisensi PDF, Kurator & Finishing
- [x] Generate PDF sertifikat lisensi yang berisi hash SHA-256 karya final (`src/lib/license/pdf.ts`, `src/lib/services/license.ts`, `/api/orders/[id]/license/pdf`, tombol unduh di `OrderWorkspaceView.tsx`)
- [x] Panel kurator: antrean verifikasi badge, laporan indikasi AI, dan sengketa (`/curator`, `CuratorWorkbench.tsx`, `src/lib/services/curator.ts`, `/api/curator/actions`)
- [x] Cron: auto-approve milestone setelah 7 hari dan penanda order telat (`src/lib/services/cron.ts`, `/api/cron/orders`, `vercel.json`)
- [x] Penarikan dana (manual oleh admin dulu, Midtrans Iris menyusul) (`RECORD_PAYOUT` append-only `PAYOUT DEBIT` dengan kunci `FOR UPDATE` di `src/lib/services/curator.ts`)
- [x] Hardening: rate limit (`src/lib/security/rate-limit.ts`), validasi Zod, skrip RLS Supabase (`docs/supabase-rls-policies.sql`), header `X-Robots-Tag: noai, noimageai`, lifecycle rule R2 30 hari (`docs/r2-lifecycle-uu-pdp.json`)
- [x] Review keamanan, audit kontras Dual Theme (termasuk *Reduce Transparency*), dan audit aksesibilitas menyeluruh sebelum rilis (`verify-minggu8.ts`, `typecheck`, `lint`, `next build --webpack`, nol aset AI & nol sisa `TARAKA`)

**Model:** B untuk PDF, panel kurator, dan cron, A untuk review keamanan akhir.
**Demo:** **MVP rilis di domain resmi.**

---

## Bulan 3 — Kelengkapan Halaman Komersial (Website 100% Ready)

> Seluruh halaman website komersial dan perangkat analitik dibangun tuntas di Bulan 3 (dengan *graceful fallback* lokal) agar website siap 100% sebelum masuk tahap rekrutmen kreator dan aktivasi transaksi live di Bulan 4.

### Minggu 9: Halaman Kampanye *Kreiya Showcase* & Paket *Kreator Pro*
- [x] Halaman `/showcase`: galeri sorotan kreator terverifikasi non-AI dan pengumuman **Kreiya Creative Challenge** beserta form pendaftaran peserta (`ShowcaseHubView.tsx`, `/api/showcase/challenge`, validasi Zod + rate limiter + notifikasi Resend / fallback lokal)
- [x] Halaman `/pro`: rincian transparan paket langganan **Kreator Pro** (Studio Gratis vs Pro, toggle bulanan/tahunan, alur pengajuan/waitlist `/api/pro/waitlist` yang terhubung ke akun `PRO_SUBSCRIPTION` di ledger)

**Model:** C untuk desain halaman kampanye & pricing transparan, B untuk form, validator Zod, dan integrasi navigasi.
**Demo:** pengunjung dapat menjelajahi `/showcase`, mendaftar Creative Challenge, dan meninjau paket `/pro`.

### Minggu 10: Portal *B2B Managed Commission* (Margin 12%)
- [x] Halaman `/b2b`: form kebutuhan proyek UMKM, agensi, atau korporasi (jumlah aset 1–50, cakupan lisensi komersial/eksklusif, target tenggat, opsi NDA) dengan kalkulator estimasi biaya + margin kelola **12%** (`B2B_MARGIN`, `B2BManagedPortalView.tsx`, `src/lib/services/b2b-data.ts`)
- [x] Service `src/lib/services/b2b.ts`, validator `src/lib/validators/b2b.ts`, endpoint rate-limited `/api/b2b/inquiries`, dan tab antrean tindak lanjut proyek B2B (`TRIAGE_B2B`) di Panel Kurator/Admin (`/curator`)

**Model:** B untuk halaman dan form B2B, A untuk kalkulasi margin 12% & pemisahan pencatatan `B2B_MARGIN`.
**Demo:** klien UMKM/korporasi mengirim permintaan proyek B2B dan langsung muncul di antrean pencocokan kurator.

### Minggu 11: Dashboard Unit Economics & Laporan Pajak Agent-Model
- [x] Halaman `/curator/analytics`: metrik langsung dari agregasi `ledger_entries` (GMV escrow, *Net Platform Revenue* / omzet kena pajak, estimasi PPh Final UMKM 0,5% PP 55/2022, pemantauan ambang PKP Rp4,8M, *net take rate* di luar MDR, dan performa order — `src/lib/services/analytics.ts`, `UnitEconomicsView.tsx`, `force-dynamic` + proteksi peran `CURATOR`/`ADMIN`)
- [x] Endpoint ekspor CSV laporan pembukuan pajak Agent-Model (`/api/curator/tax-report.csv`, UTF-8 BOM + proteksi CSV formula injection + rate limiter) yang memisahkan akun pass-through (non-omzet) dari akun pendapatan platform (omzet pajak)

**Model:** A untuk query agregasi metrik keuangan & skema laporan pajak, B untuk halaman analitik dan ekspor CSV.
**Demo:** admin membuka `/curator/analytics` dan mengunduh file CSV pembukuan pajak siap serah ke konsultan pajak.

### Minggu 12: Adapter Payout *Midtrans Iris*, Optimasi Mobile & Audit Website Siap Rilis
- [x] Adapter payout otomatis **Midtrans Iris** (`src/lib/payment/iris.ts`, `src/lib/payment/iris-banks.ts`, webhook `X-Iris-Signature` `/api/webhooks/midtrans-iris`, serta pilihan kanal Manual vs Midtrans Iris di Panel Kurator dengan fallback otomatis ke transfer manual admin)
- [x] Optimasi performa mobile, konsistensi navigasi seluruh halaman (`/`, `/explore`, `/showcase`, `/b2b`, `/pro`, `/studio`, `/orders/[id]`, `/curator`, `/curator/analytics`, `/ketentuan`), serta audit akhir `kreiya-sprint-verify` dan `antislop` (30 rute terbangun bersih, 0 galat typecheck/lint, 0 `TARAKA`/`PKM-K`, 0 aset AI)

**Model:** A untuk adapter payout Midtrans Iris & audit keamanan, C untuk polesan mobile & aksesibilitas.
**Demo:** **Website Kreiya 100% lengkap seluruh halaman dan siap aktivasi layanan live.**

---

## Bulan 4 — Aktivasi Live, Closed Beta & Peluncuran Komersial

> **Paket Kesiapan Bulan 4 (Pre-Activation) sudah tersedia di repo:** model Prisma + RLS untuk `b2b_inquiries`, `challenge_submissions`, dan `pro_waitlist_entries`; endpoint `/api/health`; skrip `npm run env:check`; runbook [docs/panduan-aktivasi-live-bulan-4.md](docs/panduan-aktivasi-live-bulan-4.md); serta kit operasional [docs/bulan-4-closed-beta-kit.md](docs/bulan-4-closed-beta-kit.md).

| Minggu | Kegiatan | Model |
| :--- | :--- | :--- |
| 13 | Aktivasi akun & infrastruktur live (Supabase migrate/seed/RLS, Cloudflare R2 + TTL 30 hari, Midtrans Sandbox -> Production, Resend, `CRON_SECRET`, domain `.id`) & tinjauan konsultan hukum/pajak | B untuk konfigurasi & smoke test live, A untuk review keamanan produksi |
| 14 | Rekrut dan verifikasi 30–50 kreator awal di produksi, workshop singkat HKI dan lisensi UU No. 28/2014 | B untuk materi dan email undangan |
| 15 | Closed Beta bersama 100 pembeli awal, pantau transaksi nyata, perbaiki bug harian, kumpulkan feedback | D untuk bug sulit, B untuk perbaikan harian |
| 16 | Peluncuran publik penuh, aktifkan kampanye *Kreiya Creative Challenge*, aktifkan payout Midtrans Iris, serta audit unit economics & pembukuan pajak perdana | A untuk audit unit economics/pajak, B untuk penyesuaian operasional |

**Target Closed Beta (Minggu 14–15):** 30 kreator terverifikasi · 50 transaksi sukses · rata-rata waktu pengerjaan ≤ 14 hari · kepuasan ≥ 4.0/5.0  
**Target Peluncuran Komersial (Minggu 16+):** 50+ kreator terverifikasi non-AI · 3 mitra UMKM + 1 korporasi · *net take rate* ≥ 8% di luar MDR · retensi ≥ 60%

---

## Skill, Plugin & Agent Harness Proyek

Proyek ini dilengkapi *agent harness* lokal agar setiap sesi pengembangan konsisten mengikuti aturan Kreiya:

- **Project Rules (`AGENTS.md`):** Aturan Next.js 16, standar brand Kreiya, larangan aset AI, spesifikasi Liquid Glass + Nusantara di `DESIGN.md`, serta aturan keamanan Midtrans escrow, pemisahan ledger pajak, dan validasi Zod.
- **Lifecycle Hooks (`.agents/hooks.json`):**
  - `SessionStart`: menyuntikkan pengingat konteks proyek Kreiya di awal sesi.
  - `PreToolUse`: memblokir perintah destruktif (seperti `prisma migrate reset`, `DROP TABLE`, `force push` ke `main`) dan meminta konfirmasi jika ada perubahan `.env` atau sisa kata `TARAKA` di `src/` atau `prisma/`.
- **Workspace Skills (`.agents/skills/`):**
  - `kreiya-escrow-ledger`: panduan *state machine* order, penguncian slot (`SELECT ... FOR UPDATE`), verifikasi webhook Midtrans, dan pemisahan `ledger_entries` pass-through vs revenue.
  - `kreiya-proof-and-license`: alur upload dual-bucket Cloudflare R2 (`sharp` WebP + watermark, TTL 30 hari UU PDP, `X-Robots-Tag: noai, noimageai`) dan sertifikat PDF lisensi dengan hash `SHA-256`.
  - `kreiya-sprint-verify`: checklist verifikasi akhir sprint (`typecheck`, `build`, bebas nama TARAKA, bebas aset AI, validasi Zod, dan audit aksesibilitas).
- **Skill & Plugin Terpasang:**
  - `antislop`, `antislop-ui`, `antislop-human`, `antislop-layoutmobile`, `antislop-copywriting` untuk menjaga kualitas UI Liquid Glass tanpa slop, kontras WCAG AA, tata letak mobile, dan copywriting.
  - `chrome-devtools` (`a11y-debugging`, `debug-optimize-lcp`, `cookie-debugging`) untuk debugging browser, performa LCP, dan aksesibilitas.
  - **Supabase** & **Cloudflare** plugin sudah terpasang untuk Postgres/Auth/Realtime dan R2/DNS/CDN.
  - **Vercel** (`vercel-plugin`): sudah terpasang dalam status nonaktif; aktifkan di Plugins Manager saat mulai setup deploy.

---

## Prioritas Jika Waktu Mepet

1. **Wajib:** auth, layanan dan slot, order dan milestone, pembayaran escrow Midtrans (Hybrid Margin-First + MDR pass-through), watermark
2. **Penting:** PDF lisensi, chat, panel kurator, cron auto-approve
3. **Bisa ditunda:** payout otomatis Midtrans Iris, paket Kreator Pro, portal B2B, notifikasi WhatsApp, PWA

## Ditunda ke Fase 2

- Paket langganan **Kreator Pro** (featured slot, custom domain, priority curator)
- Backend terpisah (NestJS) & Redis jika skala menuntut
- API deteksi AI otomatis (Hive / Sightengine)
- Parser metadata layer `.PSD` / `.CLIP` / `.SAI` / `.PROCREATE` (di MVP bukti proses diperiksa manual oleh kurator)
- Skema royalti berkelanjutan & toko aset digital
- Portal B2B penuh dengan faktur pajak otomatis (ketika mendekati/masuk status PKP)

## Perkiraan Biaya Operasional

| Layanan | Biaya/bulan |
| :--- | :--- |
| Vercel (Hobby/Pro) | Rp0 – Rp320 rb |
| Supabase (Free/Pro) | Rp0 – Rp400 rb |
| Cloudflare R2 | ≈ Rp0 (skala kecil) |
| Resend (Free) | Rp0 |
| Domain `.id` | ≈ Rp20 rb (dibagi per bulan) |
| **Total** | **± Rp0 – Rp500 rb** |

*Biaya transaksi Midtrans (MDR QRIS ±0,7%, VA ±Rp4.000) diteruskan ke pembeli saat checkout (`PG_MDR_PASSTHROUGH`) sehingga tidak memotong margin bersih platform.*
