# Wireframe 6 Halaman Inti Kreiya (Minggu 1)

Dokumen ini menjadi acuan tata letak, hierarki **Liquid Glass** vs **Solid Content**, status antarmuka (*empty/loading/error*), dan alur navigasi untuk **6 halaman inti Kreiya** sebelum integrasi database (Minggu 2) dan fitur transaksi (Bulan 2).

Acuan desain: [DESIGN.md](../DESIGN.md) · Arsitektur: [docs/adr-001-tahap-0.md](./adr-001-tahap-0.md)

---

## Ringkasan Rute & Status Scaffold

| No | Halaman | Route Next.js (App Router) | Route Group | Status Minggu 1 |
| :---: | :--- | :--- | :--- | :--- |
| 1 | **Beranda** | `/` | `(marketing)` | Implementasi penuh (Liquid Glass + 3 Modal Window) |
| 2 | **Explore** | `/explore` | `(marketplace)` | Wireframe interaktif siap integrasi query (Minggu 4) |
| 3 | **Profil Kreator** | `/kreator/[handle]` | `(marketplace)` | Wireframe profil, badge Verified, tab Komisi & Portofolio |
| 4 | **Form Brief** | `/brief/[serviceId]` | `(marketplace)` | Wireframe brief + kalkulator lisensi Hybrid Margin-First |
| 5 | **Workspace Order** | `/orders/[id]` | `(marketplace)` | Wireframe timeline milestone escrow + unggah Proof of Process |
| 6 | **Studio Kreator** | `/studio` | `(studio)` | Wireframe dashboard slot, daftar layanan, & ringkasan ledger |

---

## 1. Beranda (`/`)
- **Tujuan:** Menyambut pengunjung dengan pesan *100% Human-Made*, pencarian instan, layanan pilihan, dan feed eksplorasi awal.
- **Lapisan Liquid Glass:** `GlassNavBar` mengambang, 3 kartu hero showcase dengan overlay kaca, filter kategori kapsul kaca, dan 3 **Liquid Glass Modal Window** (`Detail Komisi`, `Escrow & HKI`, `Jadi Kreator+`).
- **Aksi Utama:** Cari komisi/kreator, filter kategori/slot, simpan favorit, buka modal rincian lisensi & estimasi Midtrans Escrow.

## 2. Explore (`/explore`)
- **Tujuan:** Pencarian dan penyaringan katalog komisi secara mendalam.
- **Struktur Wireframe:**
  - *Top Floating Dock (`GlassFilterDock`)*: pencarian, kategori (termasuk *Motif Nusantara*), rentang harga, status slot (`OPEN` / `WAITLIST`), filter `Kreator Verified`, dan tipe lisensi.
  - *Grid Katalog*: kartu rasio karya tinggi (~80% tinggi kartu) dengan badge status di kiri atas dan tombol simpan di kanan atas.
  - *Resilience States*: `DataStateView` untuk kondisi *loading*, *empty* (dengan tombol reset filter), dan *error*.

## 3. Profil Kreator (`/kreator/[handle]`)
- **Tujuan:** Etalase publik per kreator (nanti dapat diakses via `/@username` rewrite pada Minggu 3).
- **Struktur Wireframe:**
  - *Header Profil*: monogram/avatar resmi kreator, nama & `@handle`, badge perisai **Kreiya-Verified (Human-Made)**, bio singkat, domisili/spesialisasi, dan tombol **Ajukan Komisi**.
  - *Tab Utama (`StudioTabs`)*: **Layanan Komisi** (daftar slot aktif + harga + estimasi hari) dan **Portofolio** (galeri WebP ber-watermark dengan header `X-Robots-Tag: noai, noimageai`).

## 4. Form Brief & Wizard Lisensi (`/brief/[serviceId]`)
- **Tujuan:** Pembeli mengisi detail permintaan komisi dan memilih lisensi hukum sebelum mengunci slot.
- **Struktur Wireframe:**
  - *Kolom Kiri (Form)*: judul proyek, deskripsi referensi/brief, tenggat yang diharapkan, dan pemilih lisensi (`Personal +Rp0`, `Komersial +Rp250.000`, `Eksklusif +Rp1.200.000` sesuai UU HC No. 28/2014).
  - *Kolom Kanan (Ringkasan Biaya Liquid Glass)*: rincian **Hybrid Margin-First** transparan (Harga dasar + Lisensi + Buyer Service Fee 3% min. Rp3.000 + estimasi MDR Midtrans *pass-through*) dan tombol **Kirim Brief ke Kreator**.

## 5. Workspace Order (`/orders/[id]`)
- **Tujuan:** Ruang kolaborasi pasca-order diterima dan didanai melalui Escrow Midtrans.
- **Struktur Wireframe:**
  - *Status Bar Atas*: kode order (`KRY-...`), status *state machine* (`BRIEF_SUBMITTED` → `ACCEPTED` → `FUNDED` → `IN_PROGRESS` → `COMPLETED`), dan status dana di Escrow.
  - *Timeline 3 Milestone (Permukaan Solid/Well)*:
    1. **Milestone 1 — Sketsa Kasar** (persetujuan mengunci *anti-ghosting*).
    2. **Milestone 2 — Lineart & Warna Dasar** (kuota revisi terpantau).
    3. **Milestone 3 — Final Render + Proof of Process** (unggah bukti proses ke bucket privat R2 dengan TTL 30 hari UU PDP).
  - *Panel Samping*: ringkasan kontrak lisensi (hash `SHA-256` setelah selesai) dan area chat order (Supabase Realtime di Minggu 7).

## 6. Studio Kreator (`/studio`)
- **Tujuan:** Ruang kerja khusus kreator untuk mengelola layanan, slot, order masuk, dan saldo berbasis *ledger*.
- **Struktur Wireframe:**
  - *Kartu Ringkasan (KPI Ledger)*: Slot Aktif, Order Berjalan, Dana Ditahan di Escrow (`ESCROW_HOLD`), dan Saldo Siap Cair (dihitung dari agregasi `ledger_entries`, bukan kolom saldo statis).
  - *Manajemen Layanan*: tabel/kartu CRUD layanan komisi (toggle cepat `OPEN` / `WAITLIST` / `FULL`, harga dasar, estimasi hari, jumlah revisi).
  - *Antrean Brief Masuk*: kartu aksi Terima / Tolak brief (nanti mengunci slot via `SELECT ... FOR UPDATE`).
