# Log Progres & Handoff Kreiya (`progressGeminiapp.md`)

- **Tanggal Pembaruan:** 18 Desember 2026
- **Posisi Roadmap:**
  - **Bulan 1 (Minggu 1–4):** Seluruh kode & dokumentasi tuntas.
  - **Bulan 2 — Minggu 5 (Brief & State Machine Order):** `3/3` selesai di kode + hardening keamanan (IDOR, FK `changedById`, row lock `orders FOR UPDATE`).
  - **Bulan 2 — Minggu 6 (Pembayaran Midtrans & Escrow):** `3/3` selesai di kode (dengan *graceful fallback* lokal saat Supabase & Midtrans dikesampingkan) — helper Snap + verifikasi SHA-512 (`src/lib/payment/midtrans.ts`), append-only ledger & webhook idempoten (`src/lib/services/ledger.ts`, `/api/webhooks/midtrans`, `/api/payments/midtrans/checkout`), serta halaman invoice `/orders/[id]/invoice`.
  - **Bulan 2 — Minggu 7 (Workspace Milestone & Chat):** `4/4` selesai di kode (dengan *graceful fallback* lokal) — workspace interaktif `/orders/[id]` (`OrderWorkspaceView.tsx`, `OrderChatPanel.tsx`), rilis ledger milestone tanpa selisih pembulatan (`CREATOR_RELEASE` + `CREATOR_PLATFORM_FEE` 5%), unggah Proof of Process bucket privat R2 (`/api/storage/proof`, TTL 30 hari UU PDP + SHA-256), chat Supabase Realtime (`/api/orders/[id]/messages`), dan notifikasi email Resend (`src/lib/notifications/email.ts`).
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
- [ ] **[Minggu 2] Migrasi & Seed Database Live** *(BELUM — menunggu `.env.local`)*: Jalankan `npm run db:migrate` dan `npm run db:seed`.
- [ ] **[Minggu 1 & 3] Akun & Bucket Cloudflare R2** *(BELUM)*: Buat bucket `kreiya-public` (portofolio ber-watermark) dan `kreiya-private-proof` (aturan *lifecycle* hapus otomatis 30 hari sesuai UU PDP), lalu isi `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_PUBLIC_BUCKET`, `R2_PRIVATE_BUCKET`, dan `NEXT_PUBLIC_R2_PUBLIC_URL` di `.env.local`.
- [ ] **[Minggu 1 & 6] Akun Midtrans Sandbox** *(BELUM)*: Daftar akun Sandbox dan isi `MIDTRANS_IS_PRODUCTION="false"`, `MIDTRANS_SERVER_KEY`, serta `NEXT_PUBLIC_MIDTRANS_CLIENT_KEY` di `.env.local`.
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

---

## 3. Arah Lanjutan Aman untuk Antigravity (Minggu 8)

Tanpa perlu koneksi akun live Supabase/R2/Midtrans/Resend terlebih dahulu (pertahankan *graceful fallback* lokal), pekerjaan kode berikutnya adalah **Minggu 8: Lisensi PDF, Kurator & Finishing**:
1. Generator PDF Sertifikat Lisensi HKI (UU No. 28 Tahun 2014) yang mencetak ID invoice, identitas kreator & pembeli, tingkat lisensi, klausul hak moral abadi, timestamp penerbitan, serta sidik jari kriptografi `SHA-256` karya final (`/api/orders/[id]/license/pdf` + tombol unduh di `/orders/[id]` saat `COMPLETED`).
2. Upgrade panel `/curator` menjadi workbench kurator interaktif: antrean verifikasi badge `Kreiya-Verified` (termasuk review bukti proses), laporan indikasi AI (`Report`), serta penyelesaian sengketa (`DISPUTED` -> `COMPLETED` / `CANCELLED` dengan ledger `REFUND` parsial).
3. Endpoint cron aman (dengan `CRON_SECRET`) untuk auto-approve milestone setelah 7 hari tanpa respons pembeli dan penanda order mendekati/melewati tenggat (`dueDate`), plus pencatatan penarikan dana (`PAYOUT` debit di `ledger_entries`, manual admin dulu sebelum Midtrans Iris).
4. Hardening akhir: rate limiting ringan pada endpoint sensitif, skrip/panduan RLS Supabase (`docs/supabase-rls-policies.sql`), audit kontras Dual Theme & `prefers-reduced-transparency`, serta verifikasi checklist penuh `kreiya-sprint-verify`.
