# Kreiya

Marketplace komisi seni buatan tangan manusia (*100% Human-Made*) Indonesia dengan pembayaran escrow bertahap **Midtrans** dan sertifikat lisensi berbasis **UU Hak Cipta No. 28 Tahun 2014**.

## Fitur Utama

- **Katalog & Etalase Kreator:** Eksplorasi karya (`/explore`), sorotan kreator & tantangan (`/showcase`), profil publik `/@handle` dengan perlindungan `X-Robots-Tag: noai, noimageai`, serta pengelolaan layanan di `/studio`.
- **Alur Komisi & Escrow Bertahap:** Form brief terstruktur (`/brief/[serviceId]`), invoice Midtrans (`/orders/[id]/invoice`), workspace 3 milestone 30/30/40 (`/orders/[id]`), pesan pesanan, pelaporan sengketa, dan sertifikat lisensi PDF (`SHA-256`).
- **Perlindungan Privasi & Anti-AI:** Portofolio dioptimalkan ke WebP ber-watermark, bukti proses diunggah ke penyimpanan privat dengan batas retensi 30 hari, serta pemblokiran crawler AI di `robots.txt`.
- **Portal B2B, Kreator Pro & Kurator:** Pengajuan proyek UMKM/korporasi (`/b2b`), paket langganan opsional (`/pro`), panel kurator (`/curator`), dan analitik pembukuan pajak (`/curator/analytics`).

## Stack Teknologi

- **App:** Next.js 16 (App Router, `src/proxy.ts`), React 19, TypeScript, Tailwind CSS v4, Radix Primitives
- **Database & Auth:** Supabase (PostgreSQL, Auth Google/Discord, Realtime) + Prisma 7 (`prisma/schema.prisma`, `prisma.config.ts`)
- **Storage:** Cloudflare R2 (dual-bucket publik ber-watermark & privat bukti proses) + `sharp`
- **Payment & Email:** Midtrans Snap & Iris, Resend

## Menjalankan Secara Lokal

1. Salin `.env.example` menjadi `.env.local` dan lengkapi kredensial saat siap menghubungkan layanan live (tanpa `.env.local`, seluruh halaman tetap berjalan dalam mode pratinjau).
2. Instal dependensi dan jalankan server pengembangan:

```bash
npm install
npm run dev
```

3. Perintah berguna:
   - `npm test` : menjalankan tes alur uang & akses (Postgres in-memory, tanpa kredensial)
   - `npm run env:check` : memeriksa kelengkapan variabel environment
   - `npm run typecheck` : pemeriksaan tipe TypeScript
   - `npm run lint` : pemeriksaan ESLint
   - `npm run build` : build produksi
   - `npm run db:migrate` & `npm run db:seed` : migrasi dan data awal database setelah Supabase terhubung
