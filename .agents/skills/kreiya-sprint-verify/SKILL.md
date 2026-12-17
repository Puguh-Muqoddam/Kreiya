---
name: kreiya-sprint-verify
description: >-
  Use this skill at the end of every weekly sprint or before any Kreiya demo/release
  to run typecheck, production build, legacy TARAKA name checks, anti-AI asset checks,
  security/Zod validation reviews, and UI accessibility audits.
---

# Kreiya End-of-Sprint Verification Checklist

Jalankan checklist ini sebelum menyatakan suatu sprint selesai atau siap didemokan sesuai target di `roadmapKreiya.md`.

## 1. Kompilasi & Build Next.js

1. Jalankan pemeriksaan tipe TypeScript:
   ```powershell
   npm run typecheck
   ```
2. Jalankan build produksi untuk menangkap error Server/Client Component, route dinamis, dan aturan Next.js 16:
   ```powershell
   npm run build
   ```
3. Jika muncul deprecation warning atau error konvensi Next.js 16, baca panduan terkait di `node_modules/next/dist/docs/` sebelum memperbaikinya.

## 2. Kebersihan Brand & Integritas Human-Made

1. Pastikan tidak ada nama lama `TARAKA` yang terbawa ke kode atau skema baru:
   ```powershell
   Select-String -Path "src\**\*","prisma\**\*" -Pattern "\btaraka\b" -CaseSensitive:$false
   ```
2. Periksa aset gambar yang ditambahkan selama sprint: pastikan **nol** gambar hasil Generative AI untuk karya seni, avatar, atau portofolio; hanya monogram, SVG proses, atau karya asli berizin yang dipakai.

## 3. Keamanan, Validasi & Konsistensi Bisnis

- [ ] Semua input Server Action dan API route baru divalidasi dengan **Zod**.
- [ ] Route sensitif dilindungi middleware/session check sesuai role (`BUYER`, `ARTIST`, `CURATOR`, `ADMIN`) serta RLS Supabase aktif.
- [ ] Transaksi keuangan tidak memutasi saldo langsung, melainkan mencatat ke `ledger_entries`.
- [ ] Asset publik mengirimkan header `X-Robots-Tag: noai, noimageai`.

## 4. Audit UI, Responsivitas & Aksesibilitas

1. Muat skill `antislop-human` dan `a11y-debugging` (bila memeriksa halaman di browser) untuk mengecek:
   - Kontras warna WCAG AA pada mode **Lontar (Light)** dan **Malam (Dark)** sesuai `DESIGN.md`.
   - Ketersediaan state kosong (*empty*), memuat (*loading*), dan galat (*error*) pada halaman katalog/dashboard.
   - Navigasi keyboard, fokus terlihat, dan keterbacaan pada layar mobile.
2. Pastikan setiap demo mingguan dapat dijalankan end-to-end sesuai bagian **Demo** di `roadmapKreiya.md`.
