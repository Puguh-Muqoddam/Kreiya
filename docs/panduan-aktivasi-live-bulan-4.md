# Panduan Aktivasi Infrastruktur Live Kreiya (Bulan 4, Minggu 13)

Dokumen ini adalah urutan kerja praktis untuk menghidupkan seluruh layanan produksi Kreiya saat kredensial eksternal sudah siap. Seluruh kode aplikasi (Bulan 1 sampai Bulan 3) sudah mendukung *graceful fallback*, sehingga kamu dapat mengaktifkan layanan satu per satu tanpa merusak tampilan website.

---

## Prasyarat Sebelum Mulai

1. Pastikan file `.env.local` sudah ada di root proyek (salin dari `.env.example` jika belum ada). Jangan pernah commit `.env.local` ke Git.
2. Siapkan akses ke dashboard **Vercel**, **Supabase**, **Cloudflare R2**, **Midtrans** (mulai dari mode **Sandbox**), dan **Resend**.
3. Jalankan perintah berikut kapan saja untuk mengecek variabel mana yang sudah terisi dan mana yang masih kosong:
   ```powershell
   npm run env:check
   ```

---

## Tahap 1: Supabase (PostgreSQL, Auth & Realtime)

1. Buat project baru di Supabase (wilayah Singapura `ap-southeast-1` disarankan untuk latensi terbaik ke Indonesia).
2. Di **Authentication -> Providers**, aktifkan **Google** dan **Discord**, lalu tambahkan Redirect URL:
   - Lokal: `http://localhost:3000/auth/callback`
   - Produksi: `https://<domain-kreiya>/auth/callback`
3. Di **Project Settings -> API & Database**, salin 5 variabel berikut ke `.env.local` dan **Vercel Environment Variables**:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `DATABASE_URL` (Connection Pooling / Transaction Pooler dengan `?pgbouncer=true`)
   - `DIRECT_URL` (Direct Connection untuk migrasi Prisma)
   - Koneksi ke server jauh otomatis terenkripsi. Untuk ikut memverifikasi sertifikat Supabase, unduh CA-nya lalu tambahkan `sslmode=verify-full&sslrootcert=<path>` pada URL.
4. Jalankan migrasi dan data awal (termasuk tabel `b2b_inquiries`, `challenge_submissions`, `pro_waitlist_entries`, dan `ledger_entries`):
   ```powershell
   npm run db:migrate
   npm run db:seed
   ```
5. Buka **Supabase SQL Editor**, tempel seluruh isi file `docs/supabase-rls-policies.sql`, lalu jalankan sekali hingga sukses. Kebijakan ini mengaktifkan:
   - Isolasi akses per pengguna & kurator pada seluruh tabel (termasuk proteksi data kontak B2B, Challenge, dan Pro Waitlist).
   - Perlindungan append-only pada `ledger_entries`.
   - Publikasi Supabase Realtime khusus tabel `messages`.
6. Masuk sekali lewat `/login`, selesaikan `/onboarding`, lalu ubah kolom `role` akun milikmu menjadi `'ADMIN'` lewat SQL Editor agar kamu bisa membuka `/curator` dan `/curator/analytics`:
   ```sql
   UPDATE public.users
   SET role = 'ADMIN'
   WHERE email = 'email-admin-kamu@domain.com';
   ```

---

## Tahap 2: Cloudflare R2 (Dual-Bucket & TTL 30 Hari UU PDP)

1. Di Cloudflare Dashboard -> **R2 Object Storage**, buat dua bucket:
   - `kreiya-public`: untuk aset portofolio WebP ber-watermark (aktifkan public dev URL atau custom domain CDN, lalu isi ke `NEXT_PUBLIC_R2_PUBLIC_URL`).
   - `kreiya-private-proof`: biarkan **privat penuh** (tidak boleh public read).
2. Pada bucket `kreiya-private-proof`, buka **Settings -> Object lifecycle rules** dan terapkan aturan hapus otomatis 30 hari untuk prefiks `proof-of-process/` mengacu pada `docs/r2-lifecycle-uu-pdp.json` (kepatuhan retensi data UU PDP No. 27 Tahun 2022).
3. Pada bucket `kreiya-private-proof`, buka **Settings -> CORS Policy** dan tempel `docs/r2-cors.json` (ganti `https://kreiya.id` dengan domain produksimu). Tanpa ini unggahan bukti proses dari browser akan ditolak, karena file dikirim langsung ke R2 tanpa melewati Vercel.
4. Buat **R2 API Token** dengan izin Object Read & Write untuk kedua bucket tersebut, lalu isi 6 variabel berikut di `.env.local` dan Vercel:
   - `R2_ACCOUNT_ID`
   - `R2_ACCESS_KEY_ID`
   - `R2_SECRET_ACCESS_KEY`
   - `R2_PUBLIC_BUCKET="kreiya-public"`
   - `R2_PRIVATE_BUCKET="kreiya-private-proof"`
   - `NEXT_PUBLIC_R2_PUBLIC_URL`

---

## Tahap 3: Midtrans Snap (Escrow) & Midtrans Iris (Opsional)

1. Mulai dari **Midtrans Sandbox Dashboard** terlebih dahulu:
   - Pastikan `MIDTRANS_IS_PRODUCTION="false"`.
   - Salin `MIDTRANS_SERVER_KEY` dan `NEXT_PUBLIC_MIDTRANS_CLIENT_KEY` dari **Settings -> Access Keys**.
   - Di **Settings -> Configuration -> Payment Notification URL**, isi:
     `https://<domain-kreiya>/api/webhooks/midtrans`
2. *(Opsional untuk payout otomatis di Minggu 16)* Jika akun **Midtrans Iris** sudah aktif:
   - Isi `MIDTRANS_IRIS_CREATOR_API_KEY` dan `MIDTRANS_IRIS_MERCHANT_KEY`.
   - Atur Iris Notification URL ke: `https://<domain-kreiya>/api/webhooks/midtrans-iris`.
   - Selama kunci Iris masih kosong, pilihan Iris di Panel Kurator nonaktif; gunakan **Transfer Manual Admin** dan catat hanya setelah dana benar-benar ditransfer.
   - Bila panel melaporkan status payout "belum pasti", cek portal Iris lalu ulangi dengan nomor referensi, nominal, dan rekening yang sama. Jangan membuat referensi baru sebelum statusnya jelas.
3. Dana yang masuk tetapi tidak bisa dipakai (bayar ganda, order sudah batal, nominal beda) muncul di tab **Laporan** Panel Kurator dengan awalan `[Otomatis] Perlu refund manual`.

---

## Tahap 4: Resend Email, Cron Secret & Vercel Deployment

1. Buat API key di **Resend**, verifikasi domain pengirim, lalu isi `RESEND_API_KEY` dan `RESEND_FROM_EMAIL`.
2. Buat string acak panjang minimal 32 karakter untuk `CRON_SECRET` (dipakai otomatis oleh jadwal harian `0 2 * * *` di `vercel.json` menuju `/api/cron/orders`).
3. Isi `NEXT_PUBLIC_APP_URL` dengan URL produksi final (contoh: `https://kreiya.id`).
4. Pastikan seluruh variabel yang sama sudah dimasukkan di **Vercel -> Project Settings -> Environment Variables**, lalu lakukan redeploy.

---

## Tahap 5: Verifikasi Otomatis & Smoke Test End-to-End (Midtrans Sandbox)

1. Jalankan pemeriksaan ketat di lokal:
   ```powershell
   npm run env:check -- --strict
   ```
2. Buka `https://<domain-kreiya>/api/health` dan pastikan:
   - `"mode": "live_ready"`
   - `"dbReachable": true`
   - Seluruh subsistem wajib bernilai `"configured": true`
3. Lakukan 1 siklus transaksi penuh pada mode **Midtrans Sandbox**:
   - [ ] Akun Kreator membuat layanan baru di `/studio` dan mengunggah sampel portofolio WebP ber-watermark ke `kreiya-public`.
   - [ ] Akun Pembeli mengirim brief lewat `/brief/[serviceId]` dengan rincian Hybrid Margin-First (5% kreator + 3% min. Rp3.000 pembeli + MDR pass-through).
   - [ ] Akun Kreator menerima brief di `/studio` (memverifikasi kunci slot `SELECT ... FOR UPDATE`).
   - [ ] Pembeli menyelesaikan pembayaran di `/orders/[id]/invoice` via Midtrans Sandbox simulator; webhook `/api/webhooks/midtrans` terverifikasi SHA-512 dan mencatat `ESCROW_HOLD`, `BUYER_SERVICE_FEE`, dan `PG_MDR_PASSTHROUGH` secara idempoten.
   - [ ] Kreator mengunggah Milestone 1, 2, dan 3 beserta file Proof of Process ke `kreiya-private-proof`, lalu Pembeli menyetujui ketiga milestone.
   - [ ] Pada order terpisah, buka mediasi dari workspace, pastikan milestone tidak bisa disetujui, lalu selesaikan dari tab **Sengketa** Panel Kurator.
   - [ ] Order berubah ke `COMPLETED`, slot layanan terbebas, dan `activeEscrowLiability` di `/curator/analytics` kembali ke `Rp0` untuk order tersebut.
   - [ ] Pembeli mengunduh PDF Sertifikat Lisensi HKI (`/api/orders/[id]/license/pdf`) dan memverifikasi hash `SHA-256` 64 karakter muncul di dokumen.
   - [ ] Admin melakukan payout di `/curator` (mencatat `PAYOUT DEBIT`), mengirim 1 uji permintaan di `/b2b` dan memastikan muncul di tab **Proyek B2B (12%)**, lalu mengunduh CSV pajak Agent-Model di `/curator/analytics`.

---

## Tahap 6: Gerbang Legal & Pajak Sebelum Uang Sungguhan

Sebelum mengubah `MIDTRANS_IS_PRODUCTION="true"` dan membuka transaksi publik:
- [ ] Tinjau `docs/legal/ketentuan-dan-lisensi-draft.md` bersama konsultan hukum (klausul posisi *Agent/Intermediary*, perlindungan UU Hak Cipta No. 28/2014, serta kepatuhan retensi 30 hari UU PDP No. 27/2022).
- [ ] Konfirmasikan dengan konsultan pajak terkait bentuk badan usaha (mis. PT Perorangan/CV), pencatatan omzet pajak khusus dari akun `PLATFORM_REVENUE` (bukan GMV), PPh Final UMKM 0,5% (PP 55/2022), dan pemantauan ambang PKP Rp4,8 miliar per tahun.
