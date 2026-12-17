# Blueprint & Arsitektur Website: Kreiya (Marketplace Komisi Seni Human-Made Indonesia)

Dokumen ini berisi rancangan menyeluruh untuk **Kreiya**, mulai dari **Identitas Brand (Progressive • Equality • Traditional)**, **Benchmarking (VGen.co & Commis.id)**, **Fitur Inti (berdasarkan Proposal PKM-K)**, hingga **Arsitektur Teknis, Skema Database, dan Roadmap Implementasi**.

---

## 1. Identitas Brand: KREIYA (Progressive • Equality • Traditional)

Nama **Kreiya** dipilih sebagai identitas resmi platform yang memadukan kata *Kriya* (kerajinan tangan dan ketekunan manusia Nusantara) dengan *Kreasi* (inovasi masa depan), berdiri di atas tiga pilar:
1. **Progressive (Progresif):** Berorientasi masa depan melalui teknologi pelindung manusia (*pro-human tech*), verifikasi lapisan karya (`.PSD`/`.CLIP`), dan kontrak lisensi digital otomatis.
2. **Equality (Kesetaraan):** Inklusif dan adil bagi seniman muda maupun perupa tradisional, menjamin kesetaraan posisi tawar antara kreator dan klien melalui sistem *milestone escrow* (komisi flat 5%) serta transparansi hak cipta.
3. **Traditional (Tradisional/Akar Budaya):** Menghormati nilai *craftsmanship* (autentisitas goresan tangan manusia) dan kekayaan seni budaya dari lebih dari 300 kelompok etnis di Indonesia (Kemenparekraf, 2024: kontribusi ekonomi kreatif 7,8% terhadap PDB nasional).

---

## 2. Positioning & Sintesis Benchmark

Platform **Kreiya** memadukan keunggulan UX/UI dari dua benchmark utama dengan diferensiasi hukum dan keaslian karya dari dokumen proposal PKM-K:

```mermaid
flowchart TD
    subgraph Benchmarks["Benchmark Global & Lokal"]
        VG["VGen.co (Global)\n• Proposal & Slot System\n• Verified Artist Badge\n• VTuber & Streamer Ecosystem\n• Anti-AI Stance"]
        CM["Commis.id (Lokal)\n• Pembayaran Lokal (QRIS/E-Wallet/VA)\n• Bahasa & Budaya Komunitas Lokal\n• UI Ringkas untuk Kreator Muda"]
    end

    subgraph Kreiya["Positioning Kreiya"]
        P1["1. Process-Based Verification (Proof of Process)\nWajib unggah layer file (.PSD/.CLIP), sketsa, atau timelapse"]
        P2["2. Milestone Escrow & Anti-Ghosting\nDana cair bertahap sesuai persetujuan sketsa -> lineart -> final"]
        P3["3. Smart License Wizard & Royalti (UU HC No. 28/2014)\nKontrak otomatis Personal, Komersial, Eksklusif + Hash SHA-256"]
        P4["4. Dual-Market (B2C & B2B Cultural Hub)\nMelayani VTuber/Individu (B2C) & UMKM/Korporasi/Institusi Budaya (B2B)"]
    end

    VG --> Kreiya
    CM --> Kreiya
```

### Matriks Perbandingan Fitur (VGen vs Commis.id vs Kreiya)

| Dimensi Fitur | VGen.co | Commis.id | **Kreiya** |
| :--- | :---: | :---: | :---: |
| **Target Utama** | Global (VTuber, Anime, Streamer) | Lokal Indonesia (Ilustrator & Komunitas) | **Lokal & Regional (Ilustrator, Seniman Tradisional-Digital, VTuber, UMKM, Korporasi)** |
| **Metode Pembayaran** | Stripe / PayPal (biaya kurs & fee tinggi bagi lokal) | QRIS, E-Wallet, Transfer Bank Lokal | **QRIS, Virtual Account, E-Wallet + Faktur B2B dengan Rekening Escrow** |
| **Verifikasi Non-AI** | Kurasi portofolio & kode undangan | Kurasi dasar / moderasi komunitas | **Wajib *Proof of Process* (inspeksi layer metadata, Timelapse, tahapan Sketsa ke Final)** |
| **Kontrak Lisensi & HKI** | Terms of Service per Artist (belum terstandarisasi hukum lokal) | Kesepakatan chat / deskripsi layanan | **Kalkulator Kontrak Lisensi Otomatis (UU No. 28/2014) + Sertifikat HKI Digital** |
| **Inklusivitas Budaya** | Pop-culture / Subkultur Barat-Jepang | Pop-culture / Ilustrasi Digital | **Progressive-Equality-Traditional: Kategori Nusantara Heritage, Kriya Digital, & Subkultur Modern** |

---

## 3. Rancangan Fitur Utama (Core Product Modules)

### 3.1 Sistem Verifikasi "Kreiya-Verified" (Human-Made & Proof of Process)
* **Kebijakan AI Tegas:** Mengizinkan *Assistive Tool* non-generatif (*color correction, noise reduction, smart selection*) tetapi **melarang penuh Generative AI** (*text-to-image* yang menghasilkan elemen ekspresif utama).
* **Proof of Process Engine:**
  * Saat pendaftaran *Human-Made Badge* maupun saat menyelesaikan *Milestone Order*, sistem meminta bukti proses: tangkapan layar tahapan sketsa, video *timelapse*, atau ekstraksi struktur layer dari file `.PSD` / `.CLIP` / `.SAI` / `.PROCREATE`.
  * Sesuai **UU No. 27 Tahun 2022 (UU PDP)**, file mentah ber-layer hanya diinspeksi di penyimpanan privat terenkripsi untuk verifikasi dan **dihapus otomatis sesuai jadwal retensi internal**.

### 3.2 Komisi Berbasis Slot & Milestone Escrow (Struktur Harga Lampiran 9 Proposal PKM-K)
* **Service & Slot Management:** Kreator membuka layanan komisi dengan kuota slot terbatas (*Open, Waitlist, Full*) berdasarkan struktur harga acuan proposal:
  * **Potret / Bust-up:** Rp150.000 (Komisi Kreiya 5%: Rp7.500)
  * **Half-body:** Rp350.000 (Komisi Kreiya 5%: Rp17.500)
  * **Full-body + Background:** Rp600.000 (Komisi Kreiya 5%: Rp30.000)
  * **Emote Pack:** Rp400.000 (Komisi Kreiya 5%: Rp20.000)
* **Milestone-Based Escrow:**
  1. Pembeli membayar penuh ke Rekening Bersama (Escrow Kreiya via QRIS/VA/E-Wallet).
  2. **Tahap 1 (Sketsa Kasar):** Kreator mengunggah sketsa (otomatis diberi *watermark* pelindung). Setelah disetujui pembeli, hak klaim pembatalan sepihak dikunci (*anti-ghosting*).
  3. **Tahap 2 (Lineart & Warna Dasar):** Pembeli meninjau progres dan menggunakan kuota revisi yang disepakati.
  4. **Tahap 3 (Final Render + Proof of Process):** Kreator mengunggah karya final resolusi penuh beserta *Proof of Process*. Sistem membuka akses unduhan resolusi penuh dan mencairkan `95%` dana ke dompet seniman (`5%` komisi platform Kreiya).

### 3.3 Kalkulator Kontrak Lisensi Pintar (UU Hak Cipta No. 28/2014)
Setiap transaksi melewati pemilihan lisensi interaktif yang menghasilkan dokumen kontrak PDF beserta sidik jari digital `SHA-256`:
1. **Lisensi Personal (Rp0 / Termasuk Harga Dasar):** Penggunaan pribadi non-komersial (koleksi pribadi, foto profil pribadi).
2. **Lisensi Komersial Standar (+Rp250.000, Komisi Kreiya Rp12.500):** Penggunaan untuk monetisasi saluran kreator, atribut VTuber, atau kemasan produk UMKM dengan atribusi pencipta.
3. **Lisensi Eksklusif / Buyout (+Rp1.200.000, Komisi Kreiya Rp60.000):** Pengalihan hak penggunaan komersial eksklusif bagi korporasi/institusi, sedangkan hak moral pencipta tetap tercatat abadi sesuai UU No. 28 Tahun 2014.

---

## 4. Arsitektur Teknis Sistem (System Architecture)

Arsitektur dirancang modular dan sesuai anggaran MVP Rp8.000.000 pada proposal PKM-K:

```mermaid
flowchart TB
    subgraph Client["Presentation Layer (Frontend)"]
        Web["Next.js (App Router, TypeScript)\nCustom CSS Design System (Lontar & Malam Theme)"]
    end

    subgraph Backend["Application & API Layer"]
        API["Next.js API Routes & Server Actions"]
        EscrowEngine["Escrow & Milestone State Machine"]
        LicenseGen["Smart License Contract & SHA-256 Hash Generator"]
        MediaProc["Proof-of-Process Layer Inspector & Watermark Worker"]
    end

    subgraph Data["Data & Storage Layer"]
        DB[("PostgreSQL + Prisma ORM\nUsers, Services, Orders, Milestones, Licenses, Escrow")]
        S3[("Cloudflare R2 Storage\nPublic Portfolio Bucket & Private Proof Bucket (Auto-TTL)")]
    end

    Client --> Backend --> Data
```

---

## 5. Roadmap Implementasi (Siklus 4 Bulan PKM-K)

| Fase | Timeline | Fokus Pengembangan Teknis & Operasional | Target Deliverable & KPI Proposal |
| :--- | :--- | :--- | :--- |
| **Fase 1: Planning & Design System** | Bulan 1 | Finalisasi sistem desain **Kreiya**, skema database PostgreSQL, dan standar klausul kontrak lisensi UU No. 28/2014. | Prototipe interaktif siap uji, dokumen standar lisensi, pemetaan komunitas seniman. |
| **Fase 2: MVP Production** | Bulan 2 | Pengembangan katalog komisi berbasis slot, kalkulator lisensi, simulasi *Milestone Escrow* (QRIS/VA), dan *Proof-of-Process Inspector*. | Aplikasi Web MVP aktif dengan sertifikat SSL dan sistem watermark otomatis. |
| **Fase 3: Closed Beta (Distribution)** | Bulan 3 | Uji coba tertutup bersama **50 seniman prioritas** dan **30 pembeli awal** sesuai alokasi insentif pengujian Lampiran 3. | Minimal **30 seniman aktif terverifikasi**, waktu pengerjaan rata-rata `<= 14 hari`. |
| **Fase 4: Public Launch & Evaluation** | Bulan 4 | Peluncuran kampanye **Kreiya Showcase** & **Kreiya Creative Challenge**, serta evaluasi kemitraan B2B. | **50 seniman terverifikasi non-AI**, **50 transaksi sukses**, **3 mitra UMKM + 1 korporasi**, peningkatan pendapatan seniman `>= 30%`, retensi `>= 60%`. |
