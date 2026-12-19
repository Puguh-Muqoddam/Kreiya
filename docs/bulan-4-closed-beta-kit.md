# Kit Operasional Closed Beta & Peluncuran Komersial Kreiya (Minggu 14 sampai 16)

Dokumen ini menjadi pegangan operasional tim Kreiya setelah infrastruktur live Minggu 13 aktif di produksi.

---

## 1. Minggu 14: Rekrutmen & Verifikasi 30 sampai 50 Kreator Awal

### Kriteria Seleksi Kreator Batch 1
- Aktif membuka komisi ilustrasi karakter, Live2D/VTuber, komik indie, sampul buku, atau motif Nusantara buatan tangan.
- Bersedia melampirkan minimal 1 bukti proses asli (timelapse singkat, tahapan sketsa ke pewarnaan, atau tangkapan layar susunan layer kerja).
- Berkomitmen penuh pada kebijakan **100% human-made** (tanpa gambar hasil Generative AI).

### Template Pesan Undangan Kreator (DM / Discord / Email)

> Halo [Nama Kreator],
>
> Kami sedang membuka **Closed Beta Batch 1 Kreiya** (kreiya.id), marketplace komisi seni *human-made* Indonesia dengan escrow bertahap (Midtrans QRIS/VA), proteksi anti-ghosting sejak Milestone 1, dan sertifikat lisensi legal otomatis (UU Hak Cipta No. 28/2014).
>
> Di Kreiya, hak cipta karya tetap sepenuhnya milik kreator, file portofolio dilindungi header anti-scraping AI, dan arsip bukti proses yang diunggah di ruang privat dihapus otomatis setelah 30 hari sesuai UU PDP.
>
> Kalau tertarik menjadi salah satu dari 30 sampai 50 kreator terverifikasi angkatan pertama (dengan badge `Kreiya-Verified` dan kesempatan sorotan di halaman Showcase), kamu bisa langsung daftar di `https://<domain-kreiya>/login` lalu balas pesan ini dengan handle akunmu agar tim kurator bisa memprioritaskan verifikasinya.
>
> Terima kasih dan salam hangat,
> Tim Kurator Kreiya

### Checklist Pemeriksaan Kurator (`Kreiya-Verified`)
1. Periksa konsistensi gaya goresan antara sketsa awal, lineart, dan render final pada file bukti proses.
2. Pastikan minimal ada 1 layanan aktif di `/studio` dengan harga wajar, batas revisi jelas, dan estimasi hari pengerjaan realistis.
3. Terbitkan badge lewat Panel Kurator (`/curator` -> tab **Verifikasi Kreator**) agar nomor seri `KRY-VER-YYYY-XXXXXX` tercatat otomatis.

### Garis Besar Workshop Singkat 15 Menit: HKI & Lisensi (UU No. 28/2014)
1. **Perbedaan Hak Moral vs Hak Ekonomi (3 menit):** Bahkan pada lisensi *Eksklusif / Buyout*, hak moral (nama pencipta dan integritas karya) tetap melekat pada kreator.
2. **Memilih 3 Tingkat Lisensi di Kreiya (4 menit):**
   - *Personal (`+Rp0`)*: pemakaian pribadi, avatar pribadi, non-komersial.
   - *Komersial Standar (`+Rp250.000`)*: promosi UMKM, kemasan, streaming, konten monetisasi dengan atribusi.
   - *Eksklusif / Buyout (`+Rp1.200.000`)*: hak ekonomi eksklusif bagi klien sesuai durasi/cakupan kontrak.
3. **Alur Escrow 3 Milestone & Kunci Anti-Ghosting (4 menit):** Persetujuan Milestone 1 (30%) langsung mengunci hak bayar kreator sehingga klien tidak bisa membatalkan sepihak tanpa membayar porsi kerja awal.
4. **Cara Menyimpan Bukti Proses Aman (4 menit):** Unggah timelapse/layer kerja hanya di kolom Proof of Process pada Milestone 3 (bucket privat dengan hapus otomatis 30 hari).

---

## 2. Minggu 15: Protokol Closed Beta (100 Pembeli Awal)

### Panduan Singkat untuk Pembeli Beta
- Pilih kreator berstatus `OPEN` di `/explore` atau `/showcase`.
- Isi brief selengkap mungkin di `/brief/[serviceId]` (ukuran kanvas, referensi gaya, dan jenis lisensi yang sesuai kebutuhan).
- Perhatikan rincian pembayaran transparan di invoice (harga karya + lisensi + biaya layanan pembeli 3% min. Rp3.000 + MDR Midtrans).
- Gunakan ruang chat di `/orders/[id]` untuk seluruh diskusi revisi agar riwayat lengkap bila sewaktu-waktu butuh mediasi kurator.
- Setelah Milestone 3 selesai, unduh **Sertifikat Lisensi PDF (`SHA-256`)** sebagai arsip legal.

### Prioritas Penanganan Bug Harian Selama Beta
| Prioritas | Cakupan | Target Respons |
| :---: | :--- | :--- |
| **P0 (Kritis)** | Gagal bayar Midtrans, webhook tertolak, saldo ledger tidak cocok, salah kunci slot | Perbaiki hari yang sama (< 4 jam) |
| **P1 (Tinggi)** | Gagal unggah watermark/proof R2, chat realtime putus, gagal unduh PDF lisensi | Perbaiki dalam 24 jam |
| **P2 (Normal)** | Polesan teks, tata letak mobile minor, penyesuaian filter eksplorasi | Kumpulkan untuk rilis akhir minggu |

### Target Kelulusan Closed Beta
- Minimal **30 kreator** aktif dengan badge `Kreiya-Verified`.
- Minimal **50 transaksi** berjalan tuntas dari brief hingga `COMPLETED`.
- Rata-rata waktu pengerjaan order **<= 14 hari**.
- Skor kepuasan pembeli dan kreator **>= 4.0 / 5.0**.

---

## 3. Minggu 16: Checklist Peluncuran Komersial Penuh

- [ ] Ubah `MIDTRANS_IS_PRODUCTION="true"` dengan kunci Produksi yang sudah lolos verifikasi legal/pajak, lalu uji 1 transaksi nominal kecil nyata.
- [ ] Aktifkan payout otomatis **Midtrans Iris** (jika akun Iris sudah disetujui) dan verifikasi webhook `/api/webhooks/midtrans-iris`.
- [ ] Buka pendaftaran publik **Kreiya Creative Challenge** di `/showcase` dan promosikan bersama kreator Batch 1.
- [ ] Hubungi minimal **3 UMKM/brand lokal dan 1 agensi/korporasi** menggunakan halaman `/b2b` (margin kelola 12% tercatat di `B2B_MARGIN`).
- [ ] Hubungi kreator yang mendaftar antrean `/pro` untuk mengaktifkan paket **Kreator Pro** (`PRO_SUBSCRIPTION`).
- [ ] Buka `/curator/analytics`, periksa metrik *net take rate* (target >= 8% di luar MDR), dan unduh CSV pembukuan pajak Agent-Model perdana untuk diserahkan ke konsultan pajak.
