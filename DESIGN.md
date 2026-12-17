# DESIGN.md: Kreiya Brand & Liquid Glass Interface Specification

## 1. Brand Identity, Positioning & Benchmarks

- **Brand Name:** **Kreiya** (Commercial Human-Made Art Commission Marketplace & Legal Licensing Platform, Indonesia)
- **Three Pillars:** **Progressive • Equality • Traditional**
  1. **Progressive:** Teknologi pro-manusia (*pro-human tech*) dengan verifikasi proses kreatif (sketsa, *timelapse*, file kerja `.PSD`/`.CLIP`/`.SAI`/`.PROCREATE`) dan sertifikat lisensi digital ber-hash `SHA-256`.
  2. **Equality:** Keseimbangan posisi tawar antara kreator independen/tradisional dan pembeli (individu, VTuber, UMKM, korporasi) melalui *milestone escrow* Midtrans, skema fee transparan (*Hybrid Margin-First*: 5% kreator + 3% min. Rp3.000 pembeli + MDR pass-through), dan kontrak hak cipta UU No. 28 Tahun 2014.
  3. **Traditional:** Akar *kriya* dan *craftsmanship* Nusantara yang diwujudkan secara halus lewat palet hangat Lontar/Malam, aksen Soga & Tarum, serta tipografi editorial berkarakter goresan manusia.
- **Visual & Product References:**
  - **Material & Hierarchy:** Apple Human Interface Guidelines — [Adopting Liquid Glass](https://developer.apple.com/documentation/technologyoverviews/adopting-liquid-glass) (pemisahan tegas *Navigation/Control Layer* vs *Content Layer*, *specular rim*, dan adaptasi aksesibilitas *Reduce Transparency*).
  - **Marketplace UX Benchmarks:**
    - **VGen.co:** Kartu slot komisi terstruktur (*Open / Waitlist / Full*), badge verifikasi kreator, wizard brief terpandu, dan pelacak milestone jelas.
    - **Commis.id:** Alur eksplorasi ringan berbahasa Indonesia, familier dengan pembayaran lokal (QRIS, Virtual Account, e-wallet), dan navigasi cepat di perangkat mobile.
- **Design Read:**
  > Human-made Indonesian art commission marketplace and legal licensing studio pairing Apple Liquid Glass floating navigation/controls with solid Nusantara Lontar/Malam studio surfaces, Soga/Tarum accents, and notary-grade clarity; dial ENERGY 2 / RHYTHM 3 / MOTION 1.

---

## 2. Architectural Material Rule: Two-Layer Spatial Hierarchy

Mengikuti **Apple HIG (Adopting Liquid Glass)** sekaligus aturan anti-slop **R-10 (Glassmorphism Dose Cap)**, material kaca cair **tidak boleh dipakai sebagai skin seluruh halaman**:

| Lapisan | Material | Komponen yang Diizinkan | Tujuan Fungsional (R-31) |
| :--- | :--- | :--- | :--- |
| **Layer 1: Navigation & Control Layer** | **Liquid Glass** (translucent tint + `backdrop-filter: blur(20px) saturate(160%)` + `1px` specular rim + subtle elevation) | 1. Floating Top Navigation / Command Bar<br>2. Floating Filter / Action Dock (Explore & Studio)<br>3. Active Sheet / Modal Overlay atau Popover | Memisahkan kontrol navigasi yang mengambang di atas karya seni sehingga kanvas tetap terasa lapang dan responsif terhadap scroll. |
| **Layer 2: Content Layer** | **Solid Opaque Surface** (Lontar Light / Malam Dark) | Kartu layanan komisi, galeri portofolio, profil `/@username`, form brief, workspace milestone, preview kontrak PDF, tabel ledger, chat | Menjaga warna asli karya ilustrator tidak terdistorsi blur, menghindari *visual noise*, dan menjamin kontras teks ≥ 4,5:1 (WCAG AA). |

### Aturan Keras Liquid Glass
1. **Zero Glass-on-Glass:** Dilarang menumpuk dua permukaan kaca cair secara bersamaan (misalnya modal kaca di atas sidebar kaca yang sudah buram). Maksimal **1–2 elemen Liquid Glass terlihat pada satu viewport**.
2. **Automatic Opaque Fallback:** Wajib menghormati `@media (prefers-reduced-transparency: reduce)` dan `@media (prefers-contrast: more)` dengan menurunkan blur ke `0px` dan mengganti latar kaca ke `--bg-surface` solid dengan `--border-strong`.
3. **Scroll Edge Separation:** Saat konten bergulir di bawah navbar/dock kaca, tepi bawah/atas kontrol harus menjaga garis pemisah `--glass-border` agar teks yang melintas di belakang tidak mengganggu keterbacaan label navigasi.

---

## 3. Three Liveliness Dials

- **ENERGY: 2 (Balanced)**
  - Presisi dan tenang seperti studio cetak modern dan desktop macOS: karya kreator menjadi bintang utama, bukan dekorasi UI.
- **RHYTHM: 3 (Varied)**
  - Komposisi setiap bagian berubah mengikuti kebutuhan fungsinya (tidak ada template seragam):
    1. **Landing Hero:** Split asimetris (kiri: proposisi nilai human-made & CTA spesifik; kanan: inspektor visual *Proof of Process* + simulasi milestone).
    2. **Explore & Katalog Slot:** Floating Liquid Glass filter dock di atas grid konten solid yang bervariasi kepadatannya, lengkap dengan state kosong, memuat, dan error.
    3. **Profil Kreator (`/@username`):** Header editorial padat dengan badge *Kreiya-Verified*, indikator slot hidup, dan tab Komisi vs Portofolio.
    4. **Brief & Smart License Wizard:** Split dua kolom (kiri: kontrol konfigurasi brief & lisensi; kanan: ringkasan biaya transparan termasuk fee 5% / buyer 3% / MDR Midtrans dan pratinjau klausul UU HC No. 28/2014).
    5. **Order Milestone Workspace (`/orders/[id]`):** Stepper horizontal-ke-vertikal pada permukaan solid, panel unggah ber-watermark, dan panel chat realtime.
- **MOTION: 1 (Hover, Focus & Glass Sheet Transitions Only)**
  - Nol animasi loop tanpa akhir, nol *floating blobs*, nol *scroll-jacking*. Transisi dibatasi `150ms–200ms` dengan kurva halus (`cubic-bezier(0.22, 1, 0.36, 1)`) untuk hover, fokus, dan buka/tutup sheet kaca. Sepenuhnya dinonaktifkan saat `prefers-reduced-motion: reduce`.

---

## 4. Dual-Theme Color & Glass Token System (WCAG AA Verified)

Mendukung **Light Mode (Lontar Studio)** dan **Dark Mode (Malam Canvas)** via CSS `color-scheme: light dark`, `light-dark()`, dan tombol toggle persisten yang berfungsi penuh di kedua mode (R-21, R-34).

### 4.1 Solid Content Layer Tokens

| Token | Light Mode (Lontar) | Dark Mode (Malam) | Rasio Kontras | Tujuan Satu Baris (R-31) |
| :--- | :--- | :--- | :--- | :--- |
| `--bg-canvas` | `#FAF6F0` | `#121316` | Base canvas | Latar kertas studio hangat di mode terang dan kanvas rendah silau di mode gelap agar warna ilustrasi akurat. |
| `--bg-surface` | `#F2ECE1` | `#1B1D22` | Elevated surface | Permukaan kartu katalog, workspace order, dan panel ledger tanpa ketergantungan bayangan berat. |
| `--bg-subtle` | `#E6DEC8` | `#252830` | Secondary well | Wadah metadata hash, jalur milestone nonaktif, dan area input sekunder. |
| `--text-primary` | `#181614` | `#F4EFE6` | 16.76:1 (L) / 16.22:1 (D) | Tinta kontras tinggi untuk judul, nominal Rupiah, dan klausul kontrak legal. |
| `--text-secondary` | `#4A433B` | `#C4B9A8` | 9.04:1 (L) / 9.60:1 (D) | Teks pendukung, label formulir, dan deskripsi layanan yang nyaman dibaca panjang. |
| `--border-strong` | `#665D52` | `#8E94A0` | ≥ 5.49:1 | Memenuhi WCAG 1.4.11 (≥ 3:1) untuk batas input, tombol sekunder, dan tabel ledger. |
| `--accent-soga` | `#9E2A2B` | `#E87A61` | 6.92:1 (L) / 6.54:1 (D) | Pigmen terakota Soga Nusantara, digunakan hemat hanya pada CTA utama dan titik fokus kunci. |
| `--core-tarum` | `#1B3B4B` | `#7CC6FE` | 11.00:1 (L) / 10.05:1 (D) | Indigo Tarum untuk stempel kontrak HKI, fokus keyboard, dan segel *Proof of Process*. |
| `--state-verified` | `#1E5631` | `#7FE09B` | 7.35:1 (L) / 10.47:1 (D) | Status *Kreiya-Verified*, dana escrow terkunci (`FUNDED`), dan validasi sukses. |
| `--state-error` | `#B02A2A` | `#FF8A8A` | 6.08:1 (L) / 8.19:1 (D) | Pesan galat formulir dan peringatan sengketa (wajib didampingi teks & ikon, bukan warna saja). |

### 4.2 Liquid Glass Tokens (Navigation & Control Layer Only)

| Token | Light Mode (Lontar Glass) | Dark Mode (Malam Glass) | Tujuan Satu Baris (R-31) |
| :--- | :--- | :--- | :--- |
| `--glass-bg` | `rgba(250, 246, 240, 0.72)` | `rgba(27, 29, 34, 0.72)` | Tint hangat/gelap berkepadatan tinggi agar teks navigasi tetap terbaca di atas karya warna-warni. |
| `--glass-rim` | `rgba(255, 255, 255, 0.58)` | `rgba(255, 255, 255, 0.14)` | Highlight *specular* `1px inset` di tepi atas untuk memberi kesan ketebalan optik kaca cair ala macOS. |
| `--glass-border` | `rgba(102, 93, 82, 0.28)` | `rgba(196, 185, 168, 0.20)` | Garis tepi pemisah luar agar kontrol kaca tetap tegas pada latar terang maupun gelap. |
| `--glass-shadow` | `0 8px 30px rgba(24, 22, 20, 0.08)` | `0 10px 34px rgba(0, 0, 0, 0.42)` | Penanda elevasi khusus lapisan mengambang (tidak dipakai pada kartu konten statis, R-12). |
| `--glass-blur` | `20px` (`0px` saat reduced transparency) | `20px` (`0px` saat reduced transparency) | Refraksi buram halus yang menjaga konteks warna konten di belakang tanpa membuat teks kabur. |
| `--glass-saturate` | `160%` (`100%` saat reduced transparency) | `160%` (`100%` saat reduced transparency) | Menjaga kejernihan warna karya di balik bar kaca agar tidak tampak kusam/abu-abu. |

---

## 5. Component Stack, Typography & Identity Motif

- **Frontend Stack:** **Tailwind CSS v4** (`@theme` terhubung langsung ke token di atas) + **Radix Primitives / shadcn kustom** yang dipisah ke `src/components/ui/` (Content Layer solid) dan `src/components/glass/` (Navigation/Control Layer Liquid Glass).
- **Border Radius Hierarchy (R-11):**
  - Floating glass bar & pill controls: `9999px` atau `20px` (identitas kapsul kontrol ala Apple Liquid Glass).
  - Modal / sheet kaca: `20px`.
  - Kartu konten & workspace solid: `12px`.
  - Input formulir, badge status fungsional, dan sel tabel: `8px`.
- **Typography (R-06, R-31):**
  - **Display & Editorial Headings (`--font-serif`):** `Fraunces` (fallback `Georgia`) — modulasi guratan kaligrafisnya mencerminkan goresan tangan manusia dan wibawa dokumen lisensi.
  - **UI & Structured Controls (`--font-sans`):** `Plus Jakarta Sans` (fallback `system-ui`) — keterbacaan sangat tinggi untuk antarmuka berbahasa Indonesia, tabel harga Rupiah, dan kontrol padat.
  - **Cryptographic & Ledger Metadata (`--font-mono`):** `JetBrains Mono` — dibatasi ketat untuk data teknis asli (`SHA-256`, nomor invoice, ID transaksi Midtrans, ukuran layer file), dilarang untuk judul dekoratif.
- **Identity Motif:** **Notary Verification Seal & Double-Rule Ledger Accent** pada sertifikat lisensi dan badge *Kreiya-Verified*, memadukan estetika kaca modern dengan kepercayaan legal Nusantara.

---

## 6. Human-Made Integrity & Honest Placeholders (R-17, R-18, R-23, R-38)

- **Larangan Mutlak Aset Generative AI:** Dilarang keras membuat atau menaruh gambar hasil Generative AI (termasuk `image-generator` / Nano Banana) untuk karya seni, portofolio, maupun avatar kreator.
- **Logo & Placeholder Jujur:**
  - Wordmark tipografi `KREIYA` digunakan sampai logo final kreator/desainer ditetapkan (R-23).
  - Avatar kreator demo memakai monogram inisial; contoh karya demo memakai *wireframe* SVG tahapan proses (`Sketsa -> Lineart -> Warna`) berlabel eksplisit `[CONTOH PROTOTIPE]`.
  - Tidak ada angka statistik fiktif, testimoni buatan, atau logo "Trusted By" tanpa mitra nyata.
- **Kepatuhan Aksesibilitas:** Semua tombol/tautan aktif memakai `cursor: pointer`, target sentuh mobile ≥ `44px` (R-03), fokus keyboard `:focus-visible` kontras ≥ 3:1 (R-32), dan setiap tampilan data wajib menyediakan state *empty*, *loading*, dan *error* yang informatif (R-27).
