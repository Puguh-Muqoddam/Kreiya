# Log Progres & Handoff Kreiya (`progressGeminiapp.md`)

- **Tanggal Pembaruan:** 19 Desember 2026
- **Posisi Roadmap:**
  - **Bulan 1 (Minggu 1–4):** Seluruh kode & dokumentasi tuntas + pembersihan UI (`unslop`) dan kesiapan build Vercel (`postinstall: prisma generate`).
  - **Bulan 2 (Minggu 5–8):** Seluruh kode inti transaksi, Midtrans escrow, workspace milestone + Proof of Process, chat realtime, PDF lisensi `SHA-256`, panel kurator, payout manual, cron 7 hari, dan hardening tuntas.
  - **Bulan 3 (Minggu 9–12 — Kelengkapan Halaman Komersial):** **100% selesai di kode** (`/showcase`, `/pro`, `/b2b`, `/curator/analytics` + ekspor CSV pajak, adapter & webhook Midtrans Iris, serta audit akhir).
  - **Paket Kesiapan Bulan 4 (Pre-Activation):** **Selesai di kode & dokumen** (persistensi Prisma + RLS untuk `b2b_inquiries`, `challenge_submissions`, `pro_waitlist_entries`; endpoint `/api/health`; skrip `npm run env:check`; pembaruan `.env.example`; panduan aktivasi live `docs/panduan-aktivasi-live-bulan-4.md`; dan kit operasional Closed Beta `docs/bulan-4-closed-beta-kit.md`). Tinggal mengisi kredensial live saat pemilik proyek siap.
- **Acuan Utama:** [roadmapKreiya.md](./roadmapKreiya.md) · [DESIGN.md](./DESIGN.md) · [AGENTS.md](./AGENTS.md) · [docs/adr-001-tahap-0.md](./docs/adr-001-tahap-0.md)

---

> [!IMPORTANT]
> **PERHATIAN UNTUK ANTIGRAVITY — SELURUH LANGKAH MANUAL PEMILIK PROYEK BELUM DILAKUKAN**
>
> Pemilik proyek akan mengerjakan seluruh langkah manual (pembuatan akun eksternal, pengisian `.env.local`, eksekusi migrasi/seed live, serta tinjauan legal/pajak) **nanti secara terpisah**. Agar tidak terjadi error atau perubahan yang mengacak kode yang sudah stabil:
> 1. **JANGAN** menjalankan `npm run db:migrate`, `npm run db:push`, atau `npm run db:seed` sebelum pemilik proyek mengonfirmasi `.env.local` dan akun Supabase sudah siap.
> 2. **JANGAN** mengasumsikan kredensial Supabase, Cloudflare R2, atau Midtrans Sandbox sudah terpasang di environment lokal. Pertahankan pola *graceful fallback* (seperti di `src/proxy.ts`, `src/lib/supabase/*`, `src/lib/services/*`, dan `src/lib/storage/r2.ts`) agar seluruh halaman tetap bisa dibuka dan lolos build tanpa `.env.local`.
> 3. **JANGAN** mengubah ulang UI Liquid Glass Modal Window (`.kreiya-liquid-modal`, `StudioDialog.tsx`, `LiquidGlassPanel.tsx`) atau merusak rute Bulan 1–2 yang sudah terverifikasi.
> 4. Untuk verifikasi build lokal di Windows (folder OneDrive), gunakan `npx next build --webpack` (karena Turbopack gagal membuat NTFS junction point untuk `@prisma/client` di dalam OneDrive; di Vercel Linux `next build` tetap normal).
> 5. Selalu konfirmasi terlebih dahulu kepada pemilik proyek sebelum masuk ke langkah yang membutuhkan koneksi live (migrasi DB, upload R2 nyata, atau webhook Midtrans live).

---

## 1. Status Langkah Manual Pemilik Proyek (SEMUA BELUM DILAKUKAN)

Daftar di bawah ini **belum dikerjakan** dan akan dilengkapi pemilik proyek secara manual nanti:

- [ ] **[Minggu 1–2] Akun & Kredensial Supabase** *(BELUM)*: Buat project Supabase, aktifkan OAuth Google & Discord (redirect `/auth/callback`), lalu isi `DATABASE_URL`, `DIRECT_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, dan `SUPABASE_SERVICE_ROLE_KEY` di `.env.local`.
- [ ] **[Minggu 2 & 8] Migrasi, Seed & RLS Database Live** *(BELUM — menunggu `.env.local`)*: Jalankan `npm run db:migrate`, `npm run db:seed`, lalu terapkan kebijakan RLS & Realtime dari `docs/supabase-rls-policies.sql` di Supabase SQL Editor.
- [ ] **[Minggu 1, 3 & 8] Akun & Bucket Cloudflare R2** *(BELUM)*: Buat bucket `kreiya-public` (portofolio ber-watermark) dan `kreiya-private-proof` (terapkan aturan *lifecycle* 30 hari dari `docs/r2-lifecycle-uu-pdp.json`), lalu isi `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_PUBLIC_BUCKET`, `R2_PRIVATE_BUCKET`, dan `NEXT_PUBLIC_R2_PUBLIC_URL` di `.env.local`.
- [ ] **[Minggu 1, 6 & 12] Akun Midtrans Sandbox + Iris** *(BELUM)*: Daftar akun Sandbox dan isi `MIDTRANS_IS_PRODUCTION="false"`, `MIDTRANS_SERVER_KEY`, `NEXT_PUBLIC_MIDTRANS_CLIENT_KEY`, serta (opsional untuk payout otomatis) `MIDTRANS_IRIS_CREATOR_API_KEY` dan `MIDTRANS_IRIS_MERCHANT_KEY` di `.env.local`.
- [ ] **[Minggu 7–8] Resend & Cron Secret** *(BELUM)*: Isi `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, dan `CRON_SECRET` di `.env.local` serta Environment Variables Vercel agar notifikasi email dan jadwal cron harian (`vercel.json` -> `/api/cron/orders`) aktif.
- [ ] **[Minggu 1] Deploy Staging Vercel & Domain** *(BELUM)*: Hubungkan repo Git ke Vercel untuk demo publik (`NEXT_PUBLIC_APP_URL`).
- [ ] **[Minggu 4] Tinjauan Konsultan Hukum & Pajak** *(BELUM — wajib sebelum transaksi uang sungguhan)*: Review `docs/legal/ketentuan-dan-lisensi-draft.md` (posisi *Agent/Intermediary*, klausul UU HC No. 28/2014, dan skema pajak PP 55/2022).

---

## 2. Pekerjaan Kode & Dokumentasi yang Sudah Selesai (Terverifikasi)

- **Minggu 1:** Token & komponen Liquid Glass Modal Window (`globals.css`, `StudioDialog.tsx`, `LiquidGlassPanel.tsx`, `GlassNavBar.tsx`, `SurfaceCard.tsx`, `KreiyaMarketplaceHome.tsx`), `docs/wireframes-minggu-1.md`, `WireframeShell.tsx`, 6 rute inti, serta tooling ESLint + Prettier.
- **Minggu 2:** `prisma/schema.prisma` (append-only `ledger_entries` pemisah pass-through vs platform revenue), `prisma/seed.ts`, `src/lib/db/prisma.ts`, Supabase SSR Auth (`client.ts`, `server.ts`), validasi Zod `src/lib/validators/auth.ts`, `src/lib/services/auth.ts`, `/login`, `/auth/callback`, `/onboarding` + `actions.ts`, dan `src/proxy.ts`.
- **Minggu 3:** Rewrite `/@:handle` → `/kreator/:handle` + header `X-Robots-Tag: noai, noimageai` di `next.config.ts`, `CreatorProfileView.tsx`, `src/lib/services/service.ts`, CRUD `/studio` (`StudioWorkbench.tsx`, `actions.ts`, `src/lib/validators/service.ts`), R2 presigned URL (`r2.ts`, `/api/storage/presign`), dan `sharp` WebP watermark (`watermark.ts`, `/api/storage/portfolio`).
- **Minggu 4:** Katalog `/explore` dengan floating Liquid Glass filter dock + pagination + state *loading/empty/error* (`ExploreCatalog.tsx`, `src/lib/services/explore.ts`), halaman `/ketentuan`, draf legal `docs/legal/ketentuan-dan-lisensi-draft.md`, serta tautan navigasi di `GlassNavBar.tsx`.
- **Minggu 5:** Validasi Zod `src/lib/validators/order.ts`, kalkulator **Hybrid Margin-First** `src/lib/services/pricing.ts`, state machine `transitionOrder(orderId, event)` + penguncian slot atomik `SELECT ... FOR UPDATE` + `order_status_history` di `src/lib/services/order.ts`, Form Brief & Wizard Lisensi `BriefWizard.tsx` (`/brief/[serviceId]` + `actions.ts`), dan tab **Antrean Brief Masuk** (Terima/Tolak) di `StudioWorkbench.tsx` + `src/app/(studio)/studio/order-actions.ts`.
- **Minggu 6:** Validasi Zod `src/lib/validators/payment.ts`, helper Midtrans Snap + verifikasi SHA-512 `timingSafeEqual` (`src/lib/payment/midtrans.ts`), service append-only ledger (`src/lib/services/ledger.ts`), endpoint `/api/payments/midtrans/checkout` dan `/api/webhooks/midtrans`, serta halaman invoice `/orders/[id]/invoice` (`InvoiceCheckoutView.tsx`) dengan simulator sandbox lokal & uji retry idempoten.
- **Minggu 7:** Validasi Zod `src/lib/validators/milestone.ts`, pembagian rilis milestone 0-drift (`computeMilestoneReleaseSchedule`, `buildMilestoneReleaseEntries`) dan koreksi `activeEscrowLiability` di `src/lib/services/ledger.ts`, layanan milestone & agregasi saldo `src/lib/services/milestone.ts`, chat service `src/lib/services/chat.ts`, notifikasi Resend `src/lib/notifications/email.ts`, unggah Proof of Process bucket privat R2 (`uploadProofBufferToR2`, `/api/storage/proof`, TTL 30 hari UU PDP + SHA-256), API `/api/orders/[id]/milestones` & `/api/orders/[id]/messages`, serta workspace interaktif `/orders/[id]` (`OrderWorkspaceView.tsx`, `OrderChatPanel.tsx`) dengan gerbang privasi live DB dan toggle simulasi lokal Kreator/Pembeli.
- **Minggu 8:** Generator PDF 1.4 Sertifikat Lisensi HKI tanpa dependensi eksternal (`src/lib/license/pdf.ts`, `src/lib/services/license.ts`, `/api/orders/[id]/license/pdf`) dengan sidik jari `SHA-256` & klausul UU HC No. 28/2014 + tombol unduh di `/orders/[id]`; Panel Kurator penuh (`/curator`, `CuratorWorkbench.tsx`, `src/lib/services/curator.ts`, `src/lib/validators/curator.ts`, `/api/curator/actions`) mencakup verifikasi badge `Kreiya-Verified`, laporan indikasi AI, mediasi sengketa (refund parsial menghormati anti-ghosting M1), payout manual `PAYOUT DEBIT`, dan ringkasan pembukuan pajak Agent-Model; Cron harian auto-approve 7 hari & penanda keterlambatan (`src/lib/services/cron.ts`, `/api/cron/orders`, `vercel.json`); serta hardening akhir (`src/lib/security/rate-limit.ts`, `docs/supabase-rls-policies.sql`, `docs/r2-lifecycle-uu-pdp.json`).

- **Minggu 9:** Validator Zod `src/lib/validators/commercial.ts`, data & layanan `src/lib/services/showcase-data.ts` + `src/lib/services/showcase.ts`, endpoint rate-limited `/api/showcase/challenge` & `/api/pro/waitlist`, halaman `/showcase` (`ShowcaseHubView.tsx`) dengan sorotan kreator non-AI & pendaftaran *Kreiya Creative Challenge*, halaman `/pro` (`KreatorProView.tsx`) dengan perbandingan 2 paket (Gratis vs Pro) & form akses awal `PRO_SUBSCRIPTION`, serta tautan navigasi terpadu di `GlassNavBar`, `WireframeShell`, dan footer.
- **Minggu 10:** Kalkulator & preset B2B margin 12% (`src/lib/services/b2b-data.ts`, `calculateB2BManagedEstimate`), validator Zod `src/lib/validators/b2b.ts`, layanan `src/lib/services/b2b.ts`, endpoint rate-limited `/api/b2b/inquiries`, halaman portal `/b2b` (`B2BManagedPortalView.tsx`), tab antrean tindak lanjut **Proyek B2B (12%)** (`TRIAGE_B2B`) di Panel Kurator (`CuratorWorkbench.tsx`, `/api/curator/actions`), serta tautan `/b2b` di navigasi utama.
- **Minggu 11:** Layanan agregasi Unit Economics & pembukuan pajak Agent-Model (`src/lib/services/analytics.ts`, `computeUnitEconomicsFromLedger`, `buildAgentModelTaxCsv`, `sanitizeCsvCell`), endpoint rate-limited & role-protected `/api/curator/tax-report.csv` (UTF-8 BOM + proteksi CSV formula injection), serta dashboard `/curator/analytics` (`UnitEconomicsView.tsx`, `force-dynamic`, pemantauan PPh Final 0,5% PP 55/2022 & ambang PKP Rp4,8M, net take rate di luar MDR, filter jurnal ledger).
- **Minggu 12:** Adapter payout **Midtrans Iris** (`src/lib/payment/iris.ts`, `src/lib/payment/iris-banks.ts`), endpoint webhook `X-Iris-Signature` SHA-512 `/api/webhooks/midtrans-iris`, pemilih kanal Manual vs Midtrans Iris di Panel Kurator (`CuratorWorkbench.tsx`, `src/lib/services/curator.ts`), penyempurnaan navigasi mobile `WireframeShell.tsx`, serta audit penuh `kreiya-sprint-verify`.
- **Paket Kesiapan Bulan 4 (Pre-Activation):** Penambahan model Prisma `B2BInquiry`, `ChallengeSubmission`, dan `ProWaitlistEntry` (`prisma/schema.prisma`) beserta kebijakan RLS kurator-only (`docs/supabase-rls-policies.sql`) dan wiring Prisma + *graceful fallback* di `src/lib/services/b2b.ts`, `src/lib/services/showcase.ts`, dan `src/lib/services/curator.ts`; endpoint kesiapan `/api/health` (`src/lib/config/readiness.ts`), skrip `npm run env:check` (`scripts/check-env.ts`), kelengkapan `.env.example`, panduan aktivasi live `docs/panduan-aktivasi-live-bulan-4.md`, serta kit operasional Closed Beta `docs/bulan-4-closed-beta-kit.md`.

- **Perbaikan pra-aktivasi (25 Desember 2026):** mediasi & laporan order (`dispute.ts`, `/api/orders/[id]/reports`, `OrderIssuePanel.tsx`); penjaga status pada persetujuan milestone; sesi pembayaran `payment_attempts` (`checkout.ts`) dengan antrean refund manual; payout Iris dua tahap + pembalikan ledger (`payout.ts`, `creator_payouts`); otorisasi invoice (`order-access.ts`); data contoh hanya dipakai bila `DATABASE_URL` kosong; unggah bukti proses langsung ke R2 (`docs/r2-cors.json`). Tes alur uang: `npm test` (Postgres in-memory, tanpa kredensial).

---

## 3. Arah Lanjutan untuk Pemilik Proyek (Bulan 4: Aktivasi Live, Closed Beta & Peluncuran Komersial)

Seluruh kode website Kreiya (**Minggu 1 sampai Minggu 12**) beserta **Paket Kesiapan Bulan 4** telah tuntas 100%, terverifikasi, dan berjalan mulus dalam mode pratinjau/simulasi di Vercel. Saat pemilik proyek siap memulai **Bulan 4 (Minggu 13–16)**:
1. **Minggu 13 (Aktivasi Live):** Ikuti runbook [docs/panduan-aktivasi-live-bulan-4.md](./docs/panduan-aktivasi-live-bulan-4.md), jalankan `npm run env:check -- --strict`, cek `/api/health`, lalu tinjau draf legal bersama konsultan hukum/pajak.
2. **Minggu 14–15 (Closed Beta):** Gunakan kit operasional [docs/bulan-4-closed-beta-kit.md](./docs/bulan-4-closed-beta-kit.md) untuk merekrut & memverifikasi 30–50 kreator awal serta menjalankan transaksi nyata bersama 100 pembeli awal.
3. **Minggu 16 (Peluncuran Komersial):** Buka kampanye *Kreiya Creative Challenge*, terima klien B2B 12% perdana, aktifkan Kreator Pro & Midtrans Iris, dan ekspor laporan pajak Agent-Model dari `/curator/analytics`.
