# Log Progres & Handoff Kreiya (`progressGeminiapp.md`)

- **Tanggal Pembaruan:** 18 Desember 2026
- **Posisi Roadmap:**
  - **Bulan 1 (Minggu 1–4):** Seluruh kode & dokumentasi tuntas.
  - **Bulan 2 — Minggu 5 (Brief & State Machine Order):** `3/3` selesai di kode + hardening keamanan (IDOR, FK `changedById`, row lock `orders FOR UPDATE`).
  - **Bulan 2 — Minggu 6 (Pembayaran Midtrans & Escrow):** `3/3` selesai di kode (dengan *graceful fallback* lokal saat Supabase & Midtrans dikesampingkan) — helper Snap + verifikasi SHA-512 (`src/lib/payment/midtrans.ts`), append-only ledger & webhook idempoten (`src/lib/services/ledger.ts`, `/api/webhooks/midtrans`, `/api/payments/midtrans/checkout`), serta halaman invoice `/orders/[id]/invoice`.
  - **Bulan 2 — Minggu 7 (Workspace Milestone & Chat):** `4/4` selesai di kode (dengan *graceful fallback* lokal) — workspace interaktif `/orders/[id]` (`OrderWorkspaceView.tsx`, `OrderChatPanel.tsx`), rilis ledger milestone tanpa selisih pembulatan (`CREATOR_RELEASE` + `CREATOR_PLATFORM_FEE` 5%), unggah Proof of Process bucket privat R2 (`/api/storage/proof`, TTL 30 hari UU PDP + SHA-256), chat Supabase Realtime (`/api/orders/[id]/messages`), dan notifikasi email Resend (`src/lib/notifications/email.ts`).
  - **Bulan 2 — Minggu 8 (Lisensi PDF, Kurator & Finishing):** `6/6` selesai di kode (**100% kode MVP Bulan 1–2 tuntas**, siap aktivasi akun eksternal dan Closed Beta Bulan 3).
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
- [ ] **[Minggu 1 & 6] Akun Midtrans Sandbox** *(BELUM)*: Daftar akun Sandbox dan isi `MIDTRANS_IS_PRODUCTION="false"`, `MIDTRANS_SERVER_KEY`, serta `NEXT_PUBLIC_MIDTRANS_CLIENT_KEY` di `.env.local`.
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

---

## 3. Arah Lanjutan Aman untuk Antigravity (Aktivasi Live & Bulan 3 Closed Beta)

Seluruh kode MVP **Minggu 1 sampai Minggu 8** telah selesai, lolos tes unit, `typecheck`, `lint`, dan `next build --webpack`. Tahap berikutnya menunggu pemilik proyek menyelesaikan konfigurasi manual di Bagian 1:
1. Isi `.env.local` (Supabase, Cloudflare R2, Midtrans Sandbox, Resend, `CRON_SECRET`), jalankan `npm run db:migrate`, `npm run db:seed`, terapkan `docs/supabase-rls-policies.sql`, dan pasang lifecycle rule `docs/r2-lifecycle-uu-pdp.json`.
2. Deploy staging ke Vercel (`NEXT_PUBLIC_APP_URL`) dan uji end-to-end satu transaksi nyata pada Midtrans Sandbox (`Brief -> Accept -> Midtrans -> M1 -> M2 -> M3 + Proof -> PDF SHA-256 -> Payout Manual`).
3. Mulai **Bulan 3 (Closed Beta)** sesuai target `roadmapKreiya.md` (30–50 kreator terverifikasi, 100 pembeli awal, optimasi performa, dan persiapan Fase 2 seperti Midtrans Iris, Kreator Pro, serta portal B2B).
