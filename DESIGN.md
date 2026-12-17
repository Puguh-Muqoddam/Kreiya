# DESIGN.md: Kreiya Warm Liquid Glass & Marketplace UI Specification

## 1. Brand Identity, Positioning & Visual Direction

- **Brand Name:** **Kreiya** (Commercial Human-Made Art Commission Marketplace, Indonesia)
- **Three Pillars:** **Progressive • Equality • Traditional**
  1. **Progressive:** Perlindungan karya manusia (*100% human-made*), pembayaran aman lewat *milestone escrow* Midtrans, dan lisensi resmi yang jelas.
  2. **Equality:** Transparansi harga dan hak pakai antara kreator independen Indonesia dan pemesan komisi.
  3. **Traditional:** Nuansa hangat *kriya* Nusantara lewat palet *warm muted tones* (kertas Lontar, kayu hangat, terakota Soga, dan indigo Tarum lembut).
- **Visual & UX References:**
  - **Material & Mood:** Panel *Frosted Liquid Glass* berlapis (`backdrop-filter: blur(20px-24px) saturate(155%)`) dengan aksen tepi mengilap (*glossy 1px specular rim*), pencahayaan *ambient* lembut, palet hangat bernada *muted* dengan gradasi halus, serta komposisi berlapis yang memberi kedalaman tanpa bayangan kasar dan tanpa elemen *flat*.
  - **Layout & Card Anatomy:** Mengadaptasi struktur visual **[VGen.co](https://vgen.co/)** ke dalam konsep Liquid Glass (rasio area karya tinggi ~80% per kartu, badge kapsul `OPEN` / `WAITLIST` + ikon perisai *Verified* di sudut kiri atas karya, *carousel* 3 kartu nilai utama di bawah judul hero + kolom pencarian, deretan *category icon-pills*, serta *discovery feed* dengan *sort tabs*, filter ketersediaan, dan *tag pills* yang tetap ringkas seperti **Commis.id**).
- **Owner Override Note (R-37 over R-10):**
  > Atas arahan eksplisit pemilik produk, estetika *frosted glass panels* diterapkan secara berlapis pada bar navigasi, panel hero, dan kartu komisi (meng-override batas dosis R-10), dengan syarat wajib mempertahankan kontras tinggi WCAG AA (`>= 4.5:1`), tanpa *watermark* pengganggu di kartu etalase, tanpa bayangan gelap kasar, serta tetap menyediakan *fallback* solid pada `prefers-reduced-transparency: reduce`.
- **Design Read:**
  > Warm frosted-glass art commission marketplace for Indonesian illustrators and buyers, combining glossy Liquid Glass depth over soft muted ambient lighting with Commis.id-level simplicity, dial ENERGY 2 / RHYTHM 3 / MOTION 1.

---

## 2. Page Structure (Marketplace-First Simplicity)

Halaman utama menjaga kerapatan teks seminimal mungkin agar karya dan kreator langsung menjadi pusat perhatian:

1. **Floating Frosted Top Bar (`GlassNavBar`):** Wordmark `Kreiya`, kolom pencarian langsung (`Cari komisi atau kreator...`), tombol utama `Buka komisi`, pemilih tema `Lontar / Malam`, dan menu ringkas.
2. **Layered Liquid Glass Hero Banner:** Latar lanskap senja hangat berlapis lembut dengan satu kartu *Frosted Liquid Glass* mengambang di tengah (judul singkat, satu kalimat nilai utama, dan dua tombol aksi jelas).
3. **Strip `Kreator yang sedang buka slot`:** Deretan avatar monogram kreator aktif dengan penanda status slot terbuka untuk menyaring katalog dalam satu klik.
4. **Katalog `Komisi terbuka`:** Baris filter kategori kapsul kaca (`Semua`, `Ilustrasi Karakter`, `Chibi`, `VTuber & Emote`, `Splash Art & Latar`, `Motif Nusantara`, `Sketsa & Lineart`) di atas grid 3 kolom kartu kaca buram yang hanya menampilkan 4 informasi inti: pratinjau kanvas bersih (tanpa watermark), tombol simpan, judul komisi, serta baris kreator dan harga Rupiah.
5. **Single-Row Minimal Footer:** Satu baris ringkas berisi identitas singkat Kreiya dan tautan navigasi aktif.

---

## 3. Warm Frosted Glass & Color Token System (WCAG AA Verified)

Mendukung **Light Mode (Lontar Warm Frost)** dan **Dark Mode (Malam Umber Glass)** dengan toggle persisten.

| Token | Lontar (Light) | Malam (Dark) | Rasio Kontras Terukur | Tujuan Desain (R-31) |
| :--- | :--- | :--- | :--- | :--- |
| `--bg-canvas` | `#F6F0E6` + ambient warm wash | `#151211` + ambient warm umber wash | Base backdrop | Memberi bias cahaya hangat lembut di balik panel kaca buram agar efek kedalaman terlihat hidup. |
| `--glass-panel-bg` | `rgba(255, 251, 245, 0.76)` | `rgba(36, 30, 28, 0.74)` | ≥ 13.6:1 dgn teks primer | Permukaan kartu dan panel *frosted glass* hangat yang tetap menjaga keterbacaan teks sangat tinggi. |
| `--glass-rim` | `rgba(255, 255, 255, 0.78)` | `rgba(255, 245, 235, 0.18)` | Specular highlight | Kilau tepi atas/kiri `1px inset` untuk aksen *glossy* khas kaca cair tanpa terlihat *flat*. |
| `--glass-shadow` | `0 14px 36px -10px rgba(42, 28, 18, 0.10)` | `0 18px 42px -12px rgba(0, 0, 0, 0.42)` | Soft ambient depth | Bayangan baur lembut untuk memisahkan lapisan ruang tanpa bayangan hitam kasar. |
| `--text-primary` | `#1A1613` | `#F5EFE6` | 14.33:1 (L) / 13.64:1 (D) | Warna teks utama kontras tinggi di atas seluruh rentang gradasi kaca hangat. |
| `--text-secondary` | `#4D433A` | `#C9BDB0` | 7.68:1 (L) / 8.46:1 (D) | Teks sekunder hangat yang tetap jauh melampaui batas minimum WCAG AA 4.5:1. |
| `--accent-soga` | `#9B352D` (sheen `#AD4138`) | `#E08268` (sheen `#EB947C`) | 6.63:1 (L) / 6.47:1 (D) | Aksen terakota hangat bernada *muted* (tidak menyilaukan) dengan kilau halus untuk CTA utama. |
| `--core-tarum` | `#1F3D4D` | `#84BCE0` | ≥ 9.5:1 | Aksen pendamping untuk fokus keyboard, status terverifikasi, dan filter aktif. |

---

## 4. Typography, Motion & Human-Made Honesty

- **Typography:** `Plus Jakarta Sans` untuk keterbacaan antarmuka modern yang bersih dan ramah seperti marketplace lokal, dipadukan `Fraunces` secara terukur pada judul hero/brand, serta `JetBrains Mono` khusus untuk kode transaksi/hash di dalam rincian kontrak.
- **Motion (`MOTION: 1`):** Transisi halus `160ms–260ms` (`cubic-bezier(0.22, 1, 0.36, 1)`) pada hover, tekan, dan buka/tutup modal window Liquid Glass; otomatis nonaktif pada `prefers-reduced-motion: reduce`.
- **Liquid Glass Modal Window Spec (iOS 26 Inspired):** Seluruh dialog utama (`StudioDialog.tsx` dan menu navigasi `GlassNavBar.tsx`) menggunakan kelas `.kreiya-liquid-modal` (`backdrop-filter: blur(34px–38px) saturate(200%)`, bingkai tepi gradasi spekular `::before`, kilau kaustik interaktif mengikuti kursor lewat `.kreiya-specular-track` / `LiquidGlassPanel.tsx`, serta wadah kedalaman internal `.kreiya-glass-well`), tetap menyertakan fallback solid untuk `prefers-reduced-transparency: reduce`.
- **Anti-AI & Honest Preview:** Tidak menggunakan gambar karya/avatar hasil Generative AI dan tidak menempelkan teks watermark pada thumbnail kartu etalase. Data contoh ditandai jujur tanpa statistik atau testimoni fiktif.
