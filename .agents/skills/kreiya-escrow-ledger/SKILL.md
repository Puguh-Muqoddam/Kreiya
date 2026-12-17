---
name: kreiya-escrow-ledger
description: >-
  Use this skill when implementing or modifying Kreiya order workflows, slot locking,
  milestone escrow state transitions, Midtrans payment webhooks, Hybrid Margin-First
  fee calculations, or append-only ledger accounting in src/lib/services/ or prisma/schema.prisma.
---

# Kreiya Escrow, Midtrans & Ledger Runbook

Gunakan panduan ini untuk menjaga integritas transaksi keuangan, kuota slot kreator, margin bisnis, dan kepatuhan pembukuan pajak (*agent model*) di platform Kreiya. Acuan utama: `docs/adr-001-tahap-0.md`.

## 1. Penguncian Slot & State Machine Order

1. Tempatkan fungsi transisi terpusat di `src/lib/services/` (misalnya `transitionOrder(orderId, event)`).
2. Setiap perubahan status wajib mencatat baris baru di tabel `order_status_history` (aktor, waktu, status lama, status baru, alasan).
3. Saat kreator menerima brief (`BRIEF_SUBMITTED` -> `ACCEPTED`), bungkus dalam transaksi database dan kunci baris layanan dengan `SELECT ... FOR UPDATE` untuk memverifikasi `active_slots < max_slots` sebelum menambah slot terpakai.
4. Alur status baku:
   - `BRIEF_SUBMITTED` -> `ACCEPTED` -> `FUNDED` -> `IN_PROGRESS`
   - **Milestone 1 (Sketsa, ber-watermark):** `SUBMITTED` -> `APPROVED` -> `CREATOR_RELEASE` `X%` dan mengunci klaim pembatalan sepihak (*anti-ghosting*).
   - **Milestone 2 (Lineart & Warna):** `SUBMITTED` -> `APPROVED` -> `CREATOR_RELEASE` `Y%`.
   - **Milestone 3 (Final + Proof of Process):** `SUBMITTED` -> `APPROVED` -> `COMPLETED` -> `CREATOR_RELEASE` sisa dana dikurangi `CREATOR_PLATFORM_FEE` **5%**.
   - Cabang: `DISPUTED` (ditangani kurator) dan `CANCELLED` (`REFUND` khusus porsi milestone yang belum disetujui).

## 2. Monetisasi Hybrid Margin-First & Webhook Midtrans

1. **Kalkulasi Checkout (Hybrid Margin-First):**
   - `commission_base` = harga layanan + biaya lisensi (`+Rp0` Personal / `+Rp250.000` Komersial / `+Rp1.200.000` Eksklusif).
   - `buyer_service_fee` = `max(3.000, round(commission_base * 0.03))` — dibayar pembeli di checkout.
   - `pg_mdr_passthrough` = estimasi/biaya riil metode pembayaran Midtrans (QRIS ~0,7%, VA ~Rp4.000, e-wallet) — diteruskan ke pembeli sehingga tidak memotong margin Kreiya.
   - `creator_platform_fee` = `round(commission_base * 0.05)` — dipotong dari porsi pencairan kreator saat milestone/final cair.
2. Validasi seluruh payload checkout menggunakan **Zod** di `src/lib/validators/` sebelum membuat transaksi **Midtrans Snap**.
3. Pada endpoint webhook `/api/webhooks/midtrans`:
   - Verifikasi *SHA-512 signature* (`SHA512(order_id + status_code + gross_amount + SERVER_KEY)`) sebelum memproses event. Tolak request tidak valid dengan HTTP 401/403.
   - Terapkan **idempotensi**: cek `pg_transaction_id` / event ID agar notifikasi ganda Midtrans tidak mencatat ledger dua kali.
   - Bungkus pembaruan status ke `FUNDED` dan pencatatan entry ledger (`ESCROW_HOLD`, `BUYER_SERVICE_FEE`, `PG_MDR_PASSTHROUGH`) dalam satu transaksi database.
4. **Kepatuhan Regulasi:** Menahan dana pihak lain diatur oleh Bank Indonesia. Gunakan skema settlement Midtrans yang sesuai dan konsultasikan legalitas escrow serta struktur pajak sebelum menerima uang sungguhan.

## 3. Aturan Ledger Append-Only & Pemisahan Akuntansi Pajak

1. **Dilarang memutasi saldo secara langsung.** Semua pergerakan dana dicatat sebagai baris baru yang tidak dapat diubah (*append-only*) di `ledger_entries`.
2. **Pemisahan wajib akun titipan vs omzet Kreiya (*Agent Model*):**
   - **Pass-Through Liability (Bukan Omzet Pajak Kreiya):**
     - `ESCROW_HOLD` (dana komisi yang dititipkan pembeli untuk kreator)
     - `CREATOR_RELEASE` (hak bersih kreator yang cair per milestone)
     - `REFUND` (pengembalian porsi belum dikerjakan ke pembeli)
     - `PG_MDR_PASSTHROUGH` (biaya transaksi Midtrans yang diteruskan)
     - `PAYOUT` (penarikan saldo kreator ke rekening bank/e-wallet)
   - **Platform Revenue (Omzet Kena Pajak Kreiya — dasar evaluasi PPh Final UMKM 0,5% PP 55/2022 & ambang PKP Rp4,8M):**
     - `CREATOR_PLATFORM_FEE` (5% dari nilai komisi + lisensi)
     - `BUYER_SERVICE_FEE` (3%, min. Rp3.000 dari pembeli)
     - `PRO_SUBSCRIPTION` (langganan paket Kreator Pro)
     - `B2B_MARGIN` (margin 12% proyek B2B Managed Commission)
3. Hitung saldo kreator yang dapat ditarik, total dana escrow tertahan, serta laporan pendapatan bersih platform langsung melalui agregasi (`SUM`) pada `ledger_entries`.
4. Gunakan tipe numerik presisi (`Decimal` atau integer Rupiah) — hindari *floating point* untuk kalkulasi uang dan pembulatan fee.

## Verifikasi

- Jalankan `npm run typecheck` setelah perubahan pada service atau skema.
- Pastikan skenario webhook duplikat, signature salah, dan penerimaan brief saat slot penuh teruji idempoten dan aman dari *race condition*.
