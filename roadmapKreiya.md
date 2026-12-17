# Roadmap Pembangunan Platform KREIYA

> Marketplace komisi seni *human-made* Indonesia dengan sistem *milestone escrow* dan lisensi legal. Proyek ini mengikuti siklus 4 bulan PKM-K.
> Pilar brand: **Progressive • Equality • Traditional**.
> Website dibangun dalam **8 minggu pertama**. Bulan ke-3 dan ke-4 dipakai untuk closed beta dan peluncuran.
> Satu sprint = 1 minggu, dan setiap sprint harus selesai dengan sesuatu yang bisa didemokan.

Dokumen acuan: [implementation.md](implementation.md) · [DESIGN.md](DESIGN.md) · [docs/proposal_kreiya_pkm-k.pdf](docs/proposal_kreiya_pkm-k.pdf)

---

## Ringkasan Arsitektur MVP

| Lapisan | Pilihan |
| :--- | :--- |
| **App** | Next.js 16 (App Router) + React 19 + TypeScript, satu monolith dengan logika bisnis di `src/lib/services/` |
| **UI** | Tailwind CSS v4 dengan token warna dari `DESIGN.md` (tema Lontar & Malam), komponen dasar shadcn/ui yang disesuaikan |
| **Database & Auth** | Supabase (PostgreSQL, Auth Google/Discord, Realtime) + Prisma ORM |
| **Storage** | Cloudflare R2: bucket `public` untuk WebP ber-watermark, bucket `private` untuk bukti proses (TTL 30 hari, sesuai UU PDP) |
| **Pembayaran** | Midtrans atau Xendit (QRIS, VA, e-wallet, payout) |
| **Validasi** | Zod di setiap Server Action dan API route |
| **Cron** | Vercel Cron atau Supabase `pg_cron` |
| **Notifikasi** | Email lewat Resend, Discord webhook |
| **Deploy** | Vercel, dengan DNS dan CDN di Cloudflare |

> [!IMPORTANT]
> Next.js versi ini punya *breaking changes*. Sebelum menulis kode, minta agent membaca panduan di `node_modules/next/dist/docs/` (lihat `AGENTS.md`).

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

## Tahap 0 — Reset Proyek (1–3 hari)

- [ ] Pindahkan prototipe lama ke branch `archive/prototype-v0` dan simpan `DESIGN.md`, `implementation.md`, `docs/`, serta `prisma/schema.prisma` sebagai referensi
- [ ] Ganti semua sisa nama TARAKA menjadi **Kreiya** di dokumen dan aset
- [ ] Tetapkan keputusan teknis: pilihan payment gateway, Tailwind vs CSS murni, struktur folder
- [ ] Buat `AGENTS.md` dan aturan proyek (konvensi kode, bahasa UI Indonesia, larangan aset AI)

**Model:** A untuk keputusan arsitektur, B untuk rename dan bersih-bersih.
**Demo:** repo bersih dengan dokumen acuan yang konsisten memakai nama Kreiya.

---

## Bulan 1 — Fondasi & Desain

### Minggu 1: Setup & Sistem Desain
- [ ] Finalisasi brand Kreiya: wordmark, palet Soga/Tarum (Lontar & Malam), tipografi Fraunces, Plus Jakarta Sans, dan JetBrains Mono, serta motif *notary stamp*
- [ ] Wireframe 6 halaman inti: Beranda, Explore, Profil kreator, Form brief, Workspace order, Studio
- [ ] Setup repo: Next.js 16, TypeScript, Tailwind v4, ESLint, Prettier, design token dari `DESIGN.md`
- [ ] Siapkan akun: Supabase, Cloudflare (R2 + DNS), sandbox Midtrans/Xendit, domain

**Model:** C untuk design token dan komponen dasar, B untuk konfigurasi tooling.
**Demo:** halaman kosong dengan tema Kreiya sudah ter-deploy di domain staging.

### Minggu 2: Database & Auth
- [ ] `schema.prisma`: `users`, `artist_profiles`, `services`, `orders`, `order_status_history`, `milestones`, `ledger_entries`, `licenses`, `messages`, `reports`
- [ ] Migrasi ke Supabase, lalu seed data (kategori termasuk *Nusantara Heritage*, 5 kreator demo dengan placeholder jujur)
- [ ] Login Google/Discord dan onboarding pilih role (Kreator / Pembeli)
- [ ] Middleware atau proxy untuk proteksi route per role

**Model:** A untuk desain skema dan relasi ledger, B untuk alur auth, onboarding, dan seed data.
**Demo:** pengguna bisa login dan masuk dashboard sesuai role.

### Minggu 3: Profil Kreator & Layanan
- [ ] Halaman `/@username`: header, bio, badge *Kreiya-Verified*, tab Komisi dan Portofolio
- [ ] Studio: CRUD layanan (harga, slot Open/Waitlist/Full, estimasi hari, jumlah revisi, multiplier lisensi)
- [ ] Upload portofolio ke R2 lewat presigned URL
- [ ] Konversi WebP dan watermark dengan `sharp`

**Model:** B untuk Studio, CRUD, dan upload R2, C untuk halaman profil.
**Demo:** kreator bisa membuat etalase lengkap.

### Minggu 4: Eksplorasi & Beranda
- [ ] `/explore` dengan filter kategori, harga, status slot, dan lisensi, ditambah pagination serta state kosong, memuat, dan error
- [ ] Landing page: hero, showcase kreator, penjelasan escrow, lisensi, dan *Proof of Process*
- [ ] Template dokumen lisensi Personal, Komersial (+Rp250.000), dan Eksklusif (+Rp1.200.000). Konsultasikan dengan dosen atau pihak yang paham UU Hak Cipta No. 28/2014

**Model:** C untuk landing dan explore, A untuk logika query filter dan draf klausul lisensi.
**Demo:** pengunjung bisa menjelajah dan menemukan kreator.

---

## Bulan 2 — Inti Transaksi

### Minggu 5: Brief & State Machine Order
- [ ] Form brief terstruktur dan wizard lisensi dengan kalkulasi harga plus fee 5%
- [ ] Fungsi `transitionOrder(orderId, event)` dan tabel riwayat status
- [ ] Kreator bisa menerima atau menolak brief, dengan penguncian slot (`SELECT ... FOR UPDATE`)

```
BRIEF_SUBMITTED → ACCEPTED → FUNDED → IN_PROGRESS
  → Milestone 1 (Sketsa, watermark)  SUBMITTED → APPROVED → release X%  (kunci anti-ghosting)
  → Milestone 2 (Lineart & Warna)    SUBMITTED → APPROVED → release Y%
  → Milestone 3 (Final + Proof)      SUBMITTED → APPROVED → COMPLETED → release sisa − 5% fee
Cabang: DISPUTED, CANCELLED (refund untuk porsi yang belum dikerjakan)
```

**Model:** A untuk state machine dan penguncian slot (bagian paling kritis), C untuk wizard UI.
**Demo:** order berjalan dari brief sampai diterima.

### Minggu 6: Pembayaran & Escrow
- [ ] Checkout Midtrans Snap atau Xendit Invoice (QRIS / VA / e-wallet)
- [ ] Webhook: verifikasi signature dan idempotensi, lalu ledger mencatat `HOLD`
- [ ] Halaman invoice dan status pembayaran

> [!CAUTION]
> Menahan dana milik pihak lain diatur oleh Bank Indonesia. Gunakan fitur *split/hold* dari payment gateway resmi dan konsultasikan model escrow sebelum menerima uang sungguhan.

**Model:** A untuk webhook, idempotensi, dan ledger. D jika webhook bermasalah.
**Demo:** bayar di sandbox, lalu order otomatis menjadi `FUNDED`.

### Minggu 7: Workspace Milestone & Chat
- [ ] `/orders/[id]`: timeline, upload milestone dengan watermark, tombol approve atau minta revisi
- [ ] Upload bukti proses (tahapan sketsa, timelapse, atau file kerja) ke bucket private
- [ ] Ledger `RELEASE` per milestone dan `FEE` 5%. Saldo selalu dihitung dari ledger
- [ ] Chat realtime (Supabase Realtime) dan notifikasi email

**Model:** B untuk workspace order, A untuk pencatatan ledger, D untuk bug realtime.
**Demo:** satu order berjalan penuh dari awal sampai `COMPLETED`.

### Minggu 8: Lisensi PDF, Kurator & Finishing
- [ ] Generate PDF sertifikat lisensi yang berisi hash SHA-256 karya final
- [ ] Panel kurator: antrean verifikasi badge, laporan indikasi AI, dan sengketa
- [ ] Cron: auto-approve milestone setelah 7 hari dan penanda order telat
- [ ] Penarikan dana (manual oleh admin dulu, payout otomatis menyusul)
- [ ] Hardening: rate limit, validasi Zod, RLS Supabase, header `X-Robots-Tag: noai, noimageai`, lifecycle rule R2
- [ ] Review keamanan dan audit aksesibilitas menyeluruh sebelum rilis

**Model:** B untuk PDF, panel kurator, dan cron, A untuk review keamanan akhir.
**Demo:** **MVP rilis di domain resmi.**

---

## Bulan 3 — Closed Beta

| Minggu | Kegiatan | Model |
| :--- | :--- | :--- |
| 9 | Rekrut dan verifikasi 30–50 kreator, workshop singkat HKI dan lisensi | B untuk materi dan email undangan |
| 10–11 | 100 pembeli awal, pantau transaksi nyata, perbaiki bug harian, kumpulkan feedback | D untuk bug sulit, B untuk perbaikan harian |
| 12 | Optimasi gambar dan performa mobile, aktifkan payout otomatis, perbaikan UX | C untuk UX, A untuk payout |

**Target:** 30 kreator terverifikasi · 50 transaksi sukses · rata-rata waktu pengerjaan ≤ 14 hari · kepuasan ≥ 4.0/5.0

---

## Bulan 4 — Peluncuran & Evaluasi

| Minggu | Kegiatan | Model |
| :--- | :--- | :--- |
| 13 | Peluncuran publik, *Kreiya Showcase*, dan kampanye *Kreiya Creative Challenge* | C untuk halaman kampanye |
| 14 | Halaman B2B sederhana: form kebutuhan UMKM, korporasi, atau institusi budaya, dicocokkan manual | B |
| 15 | Dashboard analitik: GMV, retensi, rata-rata waktu pengerjaan, pendapatan kreator | B, atau A untuk query metrik |
| 16 | Laporan akhir PKM-K dan rencana fase 2 | B untuk penyusunan, A untuk analisis |

**Target:** 50 seniman terverifikasi non-AI · 50 transaksi sukses · 3 mitra UMKM + 1 korporasi · pendapatan seniman naik ≥ 30% · retensi ≥ 60%

---

## Skill, Plugin & Agent Harness Proyek

Proyek ini dilengkapi *agent harness* lokal agar setiap sesi pengembangan konsisten mengikuti aturan Kreiya:

- **Project Rules (`AGENTS.md`):** Aturan Next.js 16, standar brand Kreiya, larangan aset AI, konvensi desain `DESIGN.md`, serta aturan keamanan escrow dan validasi Zod.
- **Lifecycle Hooks (`.agents/hooks.json`):**
  - `SessionStart`: menyuntikkan pengingat konteks proyek Kreiya di awal sesi.
  - `PreToolUse`: memblokir perintah destruktif (seperti `prisma migrate reset`, `DROP TABLE`, `force push` ke `main`) dan meminta konfirmasi jika ada perubahan `.env` atau sisa kata `TARAKA` di `src/` atau `prisma/`.
- **Workspace Skills (`.agents/skills/`):**
  - `kreiya-escrow-ledger`: panduan *state machine* order, penguncian slot (`SELECT ... FOR UPDATE`), verifikasi webhook, dan pencatatan `ledger_entries` append-only.
  - `kreiya-proof-and-license`: alur upload dual-bucket Cloudflare R2 (`sharp` WebP + watermark, TTL 30 hari UU PDP, `X-Robots-Tag: noai, noimageai`) dan sertifikat PDF lisensi dengan hash `SHA-256`.
  - `kreiya-sprint-verify`: checklist verifikasi akhir sprint (`typecheck`, `build`, bebas nama TARAKA, bebas aset AI, validasi Zod, dan audit aksesibilitas).
- **Skill Terpasang yang Dimanfaatkan:**
  - `antislop`, `antislop-ui`, `antislop-human`, `antislop-layoutmobile`, `antislop-copywriting` untuk menjaga kualitas UI, kontras WCAG AA, tata letak mobile, dan copywriting tanpa AI-slop.
  - `chrome-devtools` (`a11y-debugging`, `debug-optimize-lcp`, `cookie-debugging`) untuk debugging browser, performa LCP, dan aksesibilitas.
  - **Vercel** (`vercel-plugin`): sudah terpasang dalam status nonaktif; aktifkan di Plugins Manager saat mulai setup deploy.
- **Rekomendasi Plugin Tambahan dari Marketplace:**
  - **Supabase** (`antigravity-plugins-partners/plugin/supabase`) untuk manajemen database PostgreSQL, Auth, Realtime, dan praktik terbaik Postgres.
  - **Cloudflare** (`antigravity-plugins-partners/plugin/cloudflare`) untuk manajemen R2, DNS, dan konfigurasi CDN.

---

## Prioritas Jika Waktu Mepet

1. **Wajib:** auth, layanan dan slot, order dan milestone, pembayaran escrow, watermark
2. **Penting:** PDF lisensi, chat, panel kurator, cron auto-approve
3. **Bisa ditunda:** payout otomatis, portal B2B, notifikasi WhatsApp, PWA

## Ditunda ke Fase 2

- Backend terpisah (NestJS) dan Redis
- API deteksi AI otomatis (Hive / Sightengine)
- Parser metadata layer `.PSD` / `.CLIP` / `.SAI` / `.PROCREATE` (di MVP bukti proses diperiksa manual oleh kurator)
- Skema royalti berkelanjutan
- Toko aset digital
- Portal B2B penuh dengan faktur pajak

## Perkiraan Biaya Operasional

| Layanan | Biaya/bulan |
| :--- | :--- |
| Vercel (Hobby/Pro) | Rp0 – Rp320 rb |
| Supabase (Free/Pro) | Rp0 – Rp400 rb |
| Cloudflare R2 | ≈ Rp0 (skala kecil) |
| Resend (Free) | Rp0 |
| Domain `.id` | ≈ Rp20 rb (dibagi per bulan) |
| **Total** | **± Rp0 – Rp500 rb** |

*Biaya transaksi payment gateway (MDR QRIS ±0,7%, VA per transaksi) dibebankan per order.*
