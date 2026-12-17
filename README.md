# Kreiya (Progressive • Equality • Traditional)
> **Marketplace Komisi Seni Human-Made Indonesia & Ekosistem Lisensi Legal**  
> *Dimigrasikan dari percakapan [31b94203-7afb-4b51-971c-8fec4e667969](conversation://31b94203-7afb-4b51-971c-8fec4e667969)*

---

## Ringkasan Proyek

**Kreiya** adalah platform marketplace komisi seni digital dan tradisional buatan tangan manusia (*100% Human-Made*) yang memadukan manajemen kuota slot komisi ala **[VGen.co](https://vgen.co/)** dan kemudahan transaksi pembayaran lokal ala **[Commis.id](https://commis.id/)**, dilengkapi proteksi hak kekayaan intelektual (HKI) serta verifikasi proses kreatif non-AI generatif.

- **Dokumen Arsitektur Lengkap**: [implementation.md](file:///c:/Users/ThinkPad/OneDrive/Dokumen/AG/Kreiya/implementation.md)
- **Panduan Identitas Desain**: [DESIGN.md](file:///c:/Users/ThinkPad/OneDrive/Dokumen/AG/Kreiya/DESIGN.md)
- **Naskah Proposal PKM-K (34 Halaman)**: [docs/proposal_kreiya_pkm-k.pdf](file:///c:/Users/ThinkPad/OneDrive/Dokumen/AG/Kreiya/docs/proposal_kreiya_pkm-k.pdf)
- **Skema Database PostgreSQL**: [prisma/schema.prisma](file:///c:/Users/ThinkPad/OneDrive/Dokumen/AG/Kreiya/prisma/schema.prisma)

---

## Tiga Pilar Identitas Kreiya

1. **Progressive (Progresif)**: Teknologi yang melindungi karya manusia (*pro-human tech*) lewat inspeksi lapisan file kerja (`.PSD`, `.CLIP`, `.SAI`, `.PROCREATE`), rekaman *timelapse*, dan pembuatan kontrak lisensi otomatis beserta hash `SHA-256`.
2. **Equality (Kesetaraan)**: Menyetarakan posisi tawar antara seniman independen/tradisional dan pemberi komisi (individu, VTuber, UMKM, korporasi) melalui rekening bersama (*milestone escrow*) dengan komisi platform flat 5% serta kejelasan hak ekonomi berdasarkan UU Hak Cipta No. 28 Tahun 2014.
3. **Traditional (Tradisional)**: Berakar pada nilai *kriya* (kerajinan tangan manusia) dan kekayaan budaya Nusantara dari lebih dari 300 kelompok etnis di Indonesia.

---

## Empat Modul Inti Platform

1. **Verifikasi "Kreiya-Verified" & Bukti Proses (*Proof of Process*)**
   - Mengizinkan alat bantu non-generatif (*color correction, noise reduction, smart selection*) namun melarang penuh *Generative AI* (*text-to-image*).
   - Mengikuti **UU PDP No. 27 Tahun 2022**: file mentah ber-layer disimpan di penyimpanan privat terenkripsi hanya untuk verifikasi kurator dan dihapus otomatis setelah masa retensi berakhir.
2. **Komisi Berbasis Slot & Milestone Escrow**
   - Pembayaran dijamin di muka melalui kanal lokal (QRIS, Virtual Account, E-Wallet).
   - Pencairan dana bertahap mengikuti persetujuan: **Tahap 1: Sketsa Kasar (Watermarked)** -> **Tahap 2: Lineart & Warna Dasar** -> **Tahap 3: Final Render + Proof of Process**.
3. **Kalkulator & Kontrak Lisensi Pintar (UU Hak Cipta No. 28/2014)**
   - Menghasilkan sertifikat lisensi digital sesuai peruntukan: *Personal*, *Komersial (+Rp250.000)*, atau *Lisensi Eksklusif (+Rp1.200.000)*, tercatat dengan sidik jari digital `SHA-256`.
4. **Katalog Dual-Market (B2C & B2B UMKM/Budaya)**
   - Melayani pesanan ilustrasi karakter/VTuber (B2C) sekaligus kebutuhan maskot UMKM, kemasan produk lokal, dan kolaborasi institusi budaya (B2B).

---

## Menjalankan Prototipe Frontend

```bash
npm install
npm run dev
```

Buka `http://localhost:3000` di peramban untuk mencoba prototipe interaktif **Kreiya**.
