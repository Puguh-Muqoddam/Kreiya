---
name: kreiya-proof-and-license
description: >-
  Use this skill when building or modifying Cloudflare R2 file uploads, sharp WebP
  watermarking, Proof-of-Process storage retention (UU PDP), no-AI headers, or
  Smart License PDF certificates with SHA-256 hashing (UU Hak Cipta No. 28/2014).
---

# Kreiya Proof of Process & Smart License Runbook

Gunakan panduan ini untuk menangani penyimpanan media karya seni, verifikasi *human-made*, dan penerbitan kontrak lisensi legal Kreiya.

## 1. Strategi Dual-Bucket Cloudflare R2

| Bucket | Isi File | Pengolahan & Keamanan |
| :--- | :--- | :--- |
| **`public`** | Portofolio kreator & preview milestone (Sketsa / WIP / Final preview) | Upload lewat *presigned URL*, konversi ke **WebP** + bubuhkan **watermark** via `sharp`, layani dengan header `X-Robots-Tag: noai, noimageai`. |
| **`private`** | Bukti proses (*Proof of Process*): tangkapan layar sketsa, video *timelapse*, atau file kerja `.PSD`/`.CLIP`/`.SAI`/`.PROCREATE` & karya final resolusi penuh | Akses dibatasi lewat *signed URL* sementara khusus kurator bertugas atau pembeli setelah status `COMPLETED`. |

### Kepatuhan UU PDP No. 27 Tahun 2022 & Anti-AI
1. Terapkan **lifecycle rule TTL 30 hari** pada objek *Proof of Process* di bucket `private` agar file kerja mentah kreator terhapus otomatis setelah masa verifikasi/retensi selesai.
2. Pastikan setiap response atau metadata aset gambar publik menyertakan `X-Robots-Tag: noai, noimageai`.
3. Pastikan tidak ada karya seni, avatar, atau contoh portofolio yang berasal dari Generative AI; untuk data demo gunakan monogram inisial atau SVG *wireframe* lapisan proses sesuai `DESIGN.md`.

## 2. Smart License & Sertifikat PDF (UU Hak Cipta No. 28/2014)

1. Kalkulasi biaya lisensi di form brief & wizard mengikuti tiga tingkat baku:
   - **Personal (`+Rp0`):** Penggunaan pribadi non-komersial.
   - **Komersial Standar (`+Rp250.000`):** Penggunaan komersial (monetisasi saluran, atribut VTuber, kemasan UMKM) dengan atribusi pencipta.
   - **Eksklusif / Buyout (`+Rp1.200.000`):** Pengalihan hak komersial eksklusif, dengan catatan eksplisit bahwa **hak moral pencipta tetap melekat abadi** sesuai UU No. 28 Tahun 2014.
2. Saat Milestone 3 (Final) disetujui (`COMPLETED`):
   - Hitung sidik jari kriptografi **`SHA-256`** langsung dari byte file karya final resolusi penuh.
   - Simpan nilai hash ke tabel `licenses` / `license_contracts`.
   - Generate dokumen **PDF sertifikat lisensi** yang memuat: ID order/invoice, nama legal & username kreator serta pembeli, jenis lisensi, cakupan hak & klausul UU HC No. 28/2014, timestamp penerbitan, dan hash `SHA-256`.

## Verifikasi

- Uji upload file demo memastikan gambar di bucket `public` terkonversi ke WebP dan memiliki watermark.
- Periksa header HTTP asset publik mengandung `X-Robots-Tag: noai, noimageai`.
- Pastikan hash `SHA-256` yang tercetak pada PDF sama persis dengan checksum file karya final yang diunduh.
