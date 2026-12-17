# Draf Syarat & Ketentuan (Agent/Intermediary) & Template Lisensi Kreiya

> **Catatan Hukum (Penting):** Dokumen ini adalah **draf awal produk** untuk kebutuhan pengembangan MVP Kreiya dan **bukan nasihat hukum atau perpajakan resmi**. Sebelum peluncuran komersial dengan transaksi uang sungguhan, seluruh klausul Syarat & Ketentuan, mekanisme *escrow* Midtrans, serta perlakuan pajak wajib ditinjau oleh konsultan hukum dan konsultan pajak berlisensi di Indonesia.

---

## 1. Posisi Hukum Platform (*Agent / Intermediary Model*)

1. **Peran Kreiya:** Kreiya bertindak sebagai penyelenggara sistem elektronik perantara (*marketplace intermediary*) yang mempertemukan **Kreator Independen** dan **Pembeli/Pemesan**, serta memfasilitasi pengelolaan pembayaran bertahap (*milestone escrow*) melalui mitra *payment gateway* berizin (**Midtrans**).
2. **Pihak dalam Transaksi:** Perjanjian jual-beli jasa pembuatan karya seni terjadi secara langsung antara **Kreator** dan **Pembeli**. Dana komisi yang dititipkan pada rekening *escrow* adalah hak titipan (*pass-through funds*) untuk Kreator atau pengembalian (*refund*) kepada Pembeli sesuai penyelesaian *milestone*, bukan pendapatan penjualan Kreiya.
3. **Pendapatan Platform (Fee Perantara):** Pendapatan resmi Kreiya hanya terdiri dari:
   - **Creator Platform Fee:** `5%` dari nilai komisi + lisensi (dipotong saat pencairan).
   - **Buyer Service Fee:** `3%` (minimum `Rp3.000` per order) yang ditampilkan transparan pada rincian checkout Pembeli.
   - **Biaya Metode Pembayaran (MDR Midtrans):** Diteruskan secara transparan (*pass-through*) kepada Pembeli sesuai metode pembayaran yang dipilih (QRIS, Virtual Account, atau e-wallet).

---

## 2. Kebijakan 100% Human-Made & Proof of Process (UU PDP No. 27/2022)

1. **Larangan Generative AI:** Kreator dilarang menggunakan *Generative AI* (*text-to-image* atau *image-to-image* generatif) untuk menghasilkan elemen ekspresif utama karya yang dijual di Kreiya. Alat bantu non-generatif (*color correction, noise reduction, smart selection*) diperbolehkan.
2. **Verifikasi Bukti Proses:** Untuk mempertahankan badge **Kreiya-Verified** dan menyelesaikan *Milestone Final*, Kreator wajib menyertakan bukti proses (tahapan sketsa, *timelapse*, atau tangkapan layar struktur layer).
3. **Privasi & Retensi File Bukti (UU PDP):** File bukti proses disimpan di penyimpanan privat terenkripsi (Cloudflare R2 private bucket) hanya untuk keperluan verifikasi dan **dihapus otomatis maksimal 30 hari** setelah verifikasi selesai.

---

## 3. Template Klausul Lisensi Hak Cipta (Mengacu UU No. 28 Tahun 2014)

Setiap transaksi komisi di Kreiya menerbitkan kontrak lisensi digital beserta sidik jari kriptografis **`SHA-256`** dari berkas karya final. Sesuai **Pasal 5 UU No. 28 Tahun 2014 tentang Hak Cipta**, **Hak Moral Pencipta** tetap melekat secara abadi pada Kreator di seluruh tingkat lisensi.

### A. Lisensi Personal (`+Rp0` / Termasuk Harga Dasar)
- **Cakupan:** Penggunaan pribadi non-komersial (koleksi pribadi, foto profil pribadi, *wallpaper*, hadiah personal tanpa penjualan ulang).
- **Larangan:** Dilarang digunakan untuk monetisasi konten, *merchandise*, iklan bisnis, pelatihan model AI, atau dicetak untuk dijual kembali.

### B. Lisensi Komersial Standar (`+Rp250.000`)
- **Cakupan:** Hak pakai non-eksklusif untuk kebutuhan monetisasi saluran kreator/VTuber (YouTube, Twitch, media sosial), promosi digital, dan kemasan produk UMKM dengan mencantumkan atribusi Kreator.
- **Larangan:** Dilarang mengalihkan lisensi kepada pihak ketiga atau menggunakannya sebagai dataset pelatihan AI generatif.

### C. Lisensi Eksklusif / Buyout (`+Rp1.200.000`)
- **Cakupan:** Pengalihan hak penggunaan ekonomi secara eksklusif kepada Pembeli (termasuk UMKM, agensi, atau korporasi) sehingga Kreator tidak akan menjual ulang atau melisensikan karya yang sama kepada pihak lain.
- **Hak Moral & Portofolio:** Hak moral pencipta tetap tercatat atas nama Kreator sesuai UU Hak Cipta No. 28/2014; penayangan di portofolio Kreator mengikuti kesepakatan kerahasiaan (NDA) apabila diminta oleh Pembeli.
