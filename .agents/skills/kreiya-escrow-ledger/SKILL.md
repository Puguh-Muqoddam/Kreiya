---
name: kreiya-escrow-ledger
description: >-
  Use this skill when implementing or modifying Kreiya order workflows, slot locking,
  milestone escrow state transitions, payment gateway webhooks (Midtrans or Xendit),
  or append-only ledger accounting in src/lib/services/ or prisma/schema.prisma.
---

# Kreiya Escrow & Ledger Runbook

Gunakan panduan ini untuk menjaga integritas transaksi keuangan, kuota slot kreator, dan status order di platform Kreiya.

## 1. Penguncian Slot & State Machine Order

1. Tempatkan fungsi transisi terpusat di `src/lib/services/` (misalnya `transitionOrder(orderId, event)`).
2. Setiap perubahan status wajib mencatat baris baru di tabel `order_status_history` (aktor, waktu, status lama, status baru, alasan).
3. Saat kreator menerima brief (`BRIEF_SUBMITTED` -> `ACCEPTED`), bungkus dalam transaksi database dan kunci baris layanan dengan `SELECT ... FOR UPDATE` untuk memverifikasi `active_slots < max_slots` sebelum menambah slot terpakai.
4. Alur status baku:
   - `BRIEF_SUBMITTED` -> `ACCEPTED` -> `FUNDED` -> `IN_PROGRESS`
   - **Milestone 1 (Sketsa, ber-watermark):** `SUBMITTED` -> `APPROVED` -> `RELEASE` `X%` dan mengunci klaim pembatalan sepihak (*anti-ghosting*).
   - **Milestone 2 (Lineart & Warna):** `SUBMITTED` -> `APPROVED` -> `RELEASE` `Y%`.
   - **Milestone 3 (Final + Proof of Process):** `SUBMITTED` -> `APPROVED` -> `COMPLETED` -> `RELEASE` sisa dana dikurangi `FEE` platform **5%**.
   - Cabang: `DISPUTED` (ditangani kurator) dan `CANCELLED` (`REFUND` khusus porsi milestone yang belum disetujui).

## 2. Pembayaran & Webhook (Midtrans / Xendit)

1. Validasi payload checkout menggunakan **Zod** di Server Action / API route sebelum membuat transaksi pembayaran.
2. Pada endpoint webhook:
   - Verifikasi *cryptographic signature* dari payment gateway sebelum memproses event. Tolak request tidak valid dengan HTTP 401/403.
   - Terapkan **idempotensi**: cek `pg_transaction_id` / event ID agar notifikasi ganda tidak memicu pencatatan `HOLD` dua kali.
   - Bungkus pembaruan status ke `FUNDED` dan pencatatan `HOLD` dalam satu transaksi database.
3. **Kepatuhan Regulasi:** Menahan dana pihak lain diatur oleh Bank Indonesia. Gunakan fitur *split/hold* resmi dari payment gateway dan jangan memproses uang sungguhan sebelum skema operasional terverifikasi.

## 3. Aturan Ledger Append-Only (`ledger_entries`)

1. **Dilarang memutasi saldo secara langsung.** Jangan menyimpan atau mengubah angka saldo dengan `UPDATE` pada kolom saldo yang bisa menyebabkan *race condition* atau selisih audit.
2. Semua pergerakan dana dicatat sebagai baris baru yang tidak dapat diubah (*append-only*) di `ledger_entries` dengan tipe: `HOLD`, `RELEASE`, `FEE` (5%), `REFUND`, atau `PAYOUT`.
3. Hitung saldo kreator yang dapat ditarik langsung melalui agregasi (`SUM`) pada `ledger_entries`.
4. Gunakan tipe numerik presisi (`Decimal` / integer Rupiah) — hindari *floating point* untuk kalkulasi uang dan pembulatan fee 5%.

## Verifikasi

- Jalankan `npm run typecheck` setelah perubahan pada service atau skema.
- Pastikan skenario webhook duplikat dan penerimaan brief saat slot penuh teruji idempoten dan aman dari *race condition*.
