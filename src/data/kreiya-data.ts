export type SlotStatus = "OPEN" | "WAITLIST" | "CLOSED";
export type CategoryId = "bust-up" | "half-body" | "full-body" | "emote-pack" | "b2b-nusantara";
export type LicenseTierId = "PERSONAL" | "COMMERCIAL_STD" | "EXCLUSIVE_BUYOUT";

export interface LayerMetadata {
  id: string;
  name: string;
  blendMode: string;
  strokeCount: number;
  timestamp: string;
  description: string;
}

export interface CommissionSlot {
  id: string;
  code: string;
  title: string;
  category: CategoryId;
  categoryLabel: string;
  studioPlaceholder: string; // Honest placeholder per R-23 & R-38
  monogram: string;
  specialty: string;
  region: string;
  basePriceRp: number; // Real Proposal PKM-K Lampiran 9 price
  kreiyaFeeRp: number; // Real 5% fee from Lampiran 9
  deliveryDays: number;
  maxRevisions: number;
  openSlots: number;
  maxSlots: number;
  status: SlotStatus;
  sourceFormat: ".PSD" | ".CLIP" | ".PROCREATE" | ".SAI";
  verifiedBadgeSerial: string;
  assistiveToolsDeclared: string;
  deliverables: string[];
  layers: LayerMetadata[];
}

export interface LicenseTierSpec {
  id: LicenseTierId;
  name: string;
  additionalFeeRp: number; // Real Proposal PKM-K Lampiran 9 price
  kreiyaFeeOnLicenseRp: number; // 5%
  legalBasis: string;
  rightsGranted: string[];
  restrictions: string[];
  royaltyTerms: string;
}

/**
 * Real pricing & unit economics from Proposal PKM-K Kreiya Lampiran 9 (Halaman 29)
 */
export const PROPOSAL_UNIT_ECONOMICS = [
  {
    item: "Potret / Bust-up",
    category: "bust-up" as CategoryId,
    priceRp: 150000,
    commission5PctRp: 7500,
    targetVol: 80,
    variableCostRp: 150,
    hppRp: 17862,
    salesPotentialRp: 600000,
    totalProfitRp: 298000,
    bepUnits: 89,
  },
  {
    item: "Half-body",
    category: "half-body" as CategoryId,
    priceRp: 350000,
    commission5PctRp: 17500,
    targetVol: 50,
    variableCostRp: 350,
    hppRp: 18062,
    salesPotentialRp: 875000,
    totalProfitRp: 472000,
    bepUnits: 38,
  },
  {
    item: "Full-body + Background",
    category: "full-body" as CategoryId,
    priceRp: 600000,
    commission5PctRp: 30000,
    targetVol: 30,
    variableCostRp: 600,
    hppRp: 18312,
    salesPotentialRp: 900000,
    totalProfitRp: 561000,
    bepUnits: 22,
  },
  {
    item: "Emote Pack (Set Komunitas / Streamer)",
    category: "emote-pack" as CategoryId,
    priceRp: 400000,
    commission5PctRp: 20000,
    targetVol: 30,
    variableCostRp: 400,
    hppRp: 18112,
    salesPotentialRp: 600000,
    totalProfitRp: 357000,
    bepUnits: 34,
  },
  {
    item: "Add-on Lisensi Komersial",
    category: "b2b-nusantara" as CategoryId,
    priceRp: 250000,
    commission5PctRp: 12500,
    targetVol: 35,
    variableCostRp: 250,
    hppRp: 17962,
    salesPotentialRp: 437500,
    totalProfitRp: 223000,
    bepUnits: 53,
  },
  {
    item: "Add-on Lisensi Eksklusif (Buyout B2B)",
    category: "b2b-nusantara" as CategoryId,
    priceRp: 1200000,
    commission5PctRp: 60000,
    targetVol: 10,
    variableCostRp: 1200,
    hppRp: 18912,
    salesPotentialRp: 600000,
    totalProfitRp: 410880,
    bepUnits: 12,
  },
];

export const LICENSE_TIERS: LicenseTierSpec[] = [
  {
    id: "PERSONAL",
    name: "Lisensi Personal (Non-Komersial)",
    additionalFeeRp: 0,
    kreiyaFeeOnLicenseRp: 0,
    legalBasis: "UU Hak Cipta No. 28 Tahun 2014 Pasal 9 Ayat (3) & Pasal 43",
    rightsGranted: [
      "Penggunaan pribadi untuk foto profil, wallpaper, dan koleksi digital personal",
      "Cetak fisik tunggal (1 eksemplar) untuk pajangan pribadi tanpa diperjualbelikan",
      "Hak publikasi di media sosial pribadi dengan mencantumkan kredit pencipta",
    ],
    restrictions: [
      "Dilarang digunakan pada produk dagangan (merchandise), kemasan UMKM, atau iklan berbayar",
      "Dilarang memasukkan karya ke dalam dataset pelatihan model AI generatif (No-AI Training Clause)",
      "Dilarang memodifikasi karya atau menghapus tanda tangan pencipta",
    ],
    royaltyTerms: "Tidak ada royalti berulang (penggunaan non-komersial).",
  },
  {
    id: "COMMERCIAL_STD",
    name: "Lisensi Komersial Standar (UMKM / Kreator Konten)",
    additionalFeeRp: 250000,
    kreiyaFeeOnLicenseRp: 12500,
    legalBasis: "UU Hak Cipta No. 28 Tahun 2014 Pasal 80 & Pasal 81",
    rightsGranted: [
      "Penggunaan komersial untuk identitas visual UMKM, kemasan produk lokal (maksimal 2.500 unit/tahun), atau aset saluran streaming/VTuber",
      "Monetisasi konten video dan siaran langsung yang menampilkan karya",
      "Sertifikat Lisensi Digital PDF berstempel hash SHA-256 untuk pembuktian audit HKI",
    ],
    restrictions: [
      "Hak cipta dasar dan hak moral tetap berada pada seniman pencipta",
      "Tidak boleh dialihkan atau disublisensikan ke pihak ketiga di luar entitas pemesan",
      "Tetap terikat klausul larangan keras masuk ke dataset pelatihan AI generatif",
    ],
    royaltyTerms: "Bagi hasil royalti 5% otomatis tercatat jika melampaui kuota cetak 2.500 unit komersial.",
  },
  {
    id: "EXCLUSIVE_BUYOUT",
    name: "Lisensi Eksklusif Korporasi & Institusi (Full Commercial Buyout)",
    additionalFeeRp: 1200000,
    kreiyaFeeOnLicenseRp: 60000,
    legalBasis: "UU Hak Cipta No. 28 Tahun 2014 Pasal 16 Ayat (2) & Pasal 80",
    rightsGranted: [
      "Hak penggunaan komersial eksklusif tanpa batas jumlah cetakan untuk kampanye korporasi, maskot merek nasional, atau publikasi institusi budaya",
      "Seniman tidak akan menjual ulang atau melisensikan karya yang sama kepada pihak lain selama masa kontrak",
      "Penyerahan opsional file kerja ber-layer (.PSD/.CLIP) setelah penandatanganan berita acara serah terima",
    ],
    restrictions: [
      "Hak moral pencipta (pencantuman nama perupa pada arsip registrasi HKI) tidak dapat dihapus sesuai Pasal 5 UU No. 28/2014",
      "Dilarang digunakan untuk melatih mesin AI generatif untuk meniru gaya spesifik perupa",
    ],
    royaltyTerms: "Kompensasi buyout penuh di muka (+Rp1.200.000) dengan opsi perpanjangan kontrak tahunan.",
  },
];

/**
 * Simulated Commission Slots using real Lampiran 9 prices and explicit [SIMULASI PROTOTIPE] labels per R-23 & R-38
 */
export const COMMISSION_SLOTS: CommissionSlot[] = [
  {
    id: "slot-bustup-01",
    code: "KRY-SLT-01",
    title: "Potret Karakter & Ornamen Batik Soga (Bust-up)",
    category: "bust-up",
    categoryLabel: "Potret / Bust-up",
    studioPlaceholder: "Studio Ilustrasi #01 [SIMULASI PROTOTIPE]",
    monogram: "S1",
    specialty: "Ilustrasi Potret Karakter & Tekstur Wastra Nusantara",
    region: "Surabaya, Jawa Timur",
    basePriceRp: 150000,
    kreiyaFeeRp: 7500,
    deliveryDays: 7,
    maxRevisions: 2,
    openSlots: 2,
    maxSlots: 3,
    status: "OPEN",
    sourceFormat: ".CLIP",
    verifiedBadgeSerial: "KRY-VRF-2026-001",
    assistiveToolsDeclared: "Hanya koreksi kurva warna (Color Balance); 0% Generative AI",
    deliverables: [
      "File PNG 3000 x 3000 px (350 DPI) transparan & latar penuh",
      "Bukti Proses: Inspeksi 18 layer .CLIP + video timelapse 45 detik",
      "Sertifikat Lisensi HKI PDF dengan hash SHA-256",
    ],
    layers: [
      {
        id: "L1",
        name: "01_Sketsa_Anatomi_Kasar",
        blendMode: "Multiply (45%)",
        strokeCount: 1420,
        timestamp: "Hari 1, 14:20 WIB",
        description: "Sketsa proporsi wajah dan penempatan motif parang pada kerah pakaian.",
      },
      {
        id: "L2",
        name: "02_Lineart_Goresan_Pena_G",
        blendMode: "Normal (100%)",
        strokeCount: 3890,
        timestamp: "Hari 3, 19:05 WIB",
        description: "Penintaan manual tanpa vektor otomatis, menjaga variasi tekanan pena.",
      },
      {
        id: "L3",
        name: "03_Warna_Dasar_&_Soga_Shading",
        blendMode: "Normal + Multiply",
        strokeCount: 2640,
        timestamp: "Hari 5, 21:40 WIB",
        description: "Pewarnaan palet tanah soga, pencahayaan tepi, dan tekstur kertas lontar.",
      },
    ],
  },
  {
    id: "slot-halfbody-02",
    code: "KRY-SLT-02",
    title: "Ilustrasi Half-Body Busana Adat & Subkultur Modern",
    category: "half-body",
    categoryLabel: "Half-body",
    studioPlaceholder: "Studio Rupa #02 [SIMULASI PROTOTIPE]",
    monogram: "S2",
    specialty: "Fusi Busana Tradisional Nusantara & Karakter VTuber/OC",
    region: "DI Yogyakarta",
    basePriceRp: 350000,
    kreiyaFeeRp: 17500,
    deliveryDays: 10,
    maxRevisions: 3,
    openSlots: 1,
    maxSlots: 2,
    status: "OPEN",
    sourceFormat: ".PSD",
    verifiedBadgeSerial: "KRY-VRF-2026-002",
    assistiveToolsDeclared: "Smart selection untuk masking warna dasar; 0% Generative AI",
    deliverables: [
      "File PNG & TIFF 4000 x 5000 px (350 DPI)",
      "Bukti Proses: Struktur 32 layer .PSD terverifikasi di brankas privat Kreiya",
      "Sertifikat Lisensi HKI PDF sesuai pilihan tier",
    ],
    layers: [
      {
        id: "L1",
        name: "01_Gesture_&_Siluet_Kain",
        blendMode: "Normal (60%)",
        strokeCount: 2150,
        timestamp: "Hari 2, 10:15 WIB",
        description: "Konstruksi pose tangan dan lipatan kain tenun ikat.",
      },
      {
        id: "L2",
        name: "02_Inking_Detail_Aksesoris",
        blendMode: "Normal (100%)",
        strokeCount: 5410,
        timestamp: "Hari 5, 16:50 WIB",
        description: "Detail ukiran logam dan ornamen kepala dengan kuas kaligrafi kering.",
      },
      {
        id: "L3",
        name: "03_Render_Tekstur_Tenun",
        blendMode: "Overlay + Normal",
        strokeCount: 4120,
        timestamp: "Hari 8, 20:10 WIB",
        description: "Penyelesaian bayangan dramatis dan pantulan cahaya pada logam.",
      },
    ],
  },
  {
    id: "slot-fullbody-03",
    code: "KRY-SLT-03",
    title: "Ilustrasi Full-Body + Latar Arsitektur Nusantara",
    category: "full-body",
    categoryLabel: "Full-body + BG",
    studioPlaceholder: "Sanggar Kriya #03 [SIMULASI PROTOTIPE]",
    monogram: "S3",
    specialty: "Ilustrasi Adegan Penuh, Latar Candi/Pendopo & Maskot",
    region: "Denpasar, Bali",
    basePriceRp: 600000,
    kreiyaFeeRp: 30000,
    deliveryDays: 14,
    maxRevisions: 3,
    openSlots: 1,
    maxSlots: 2,
    status: "OPEN",
    sourceFormat: ".PROCREATE",
    verifiedBadgeSerial: "KRY-VRF-2026-003",
    assistiveToolsDeclared: "Panduan perspektif 3-titik bawaan aplikasi; 0% Generative AI",
    deliverables: [
      "File Resolusi Cetak A3+ (4960 x 7016 px, 350 DPI) + Pemisahan Karakter & Latar",
      "Bukti Proses: Rekaman timelapse bawaan .PROCREATE + log 46 layer",
      "Sertifikat Lisensi HKI PDF + pencatatan SHA-256",
    ],
    layers: [
      {
        id: "L1",
        name: "01_Grid_Perspektif_&_Komposisi",
        blendMode: "Multiply (50%)",
        strokeCount: 3100,
        timestamp: "Hari 2, 09:30 WIB",
        description: "Penyusunan titik hilang arsitektur pendopo dan posisi figur utama.",
      },
      {
        id: "L2",
        name: "02_Lineart_Karakter_&_Ukiran_Kayu",
        blendMode: "Normal (100%)",
        strokeCount: 8920,
        timestamp: "Hari 7, 18:15 WIB",
        description: "Goresan detail figur penuh beserta ornamen ukiran latar belakang.",
      },
      {
        id: "L3",
        name: "03_Atmosfer_Cahaya_Senja",
        blendMode: "Normal + Multiply",
        strokeCount: 6430,
        timestamp: "Hari 12, 22:00 WIB",
        description: "Pewarnaan penuh, pemisahan bidang kedalaman (foreground/midground/background).",
      },
    ],
  },
  {
    id: "slot-emotepack-04",
    code: "KRY-SLT-04",
    title: "Paket 6 Emote Ekspresi Komunitas / Streamer",
    category: "emote-pack",
    categoryLabel: "Emote Pack",
    studioPlaceholder: "Studio Karakter #04 [SIMULASI PROTOTIPE]",
    monogram: "S4",
    specialty: "Stiker Komunitas, Emote Siaran Langsung & Maskot Mini",
    region: "Bandung, Jawa Barat",
    basePriceRp: 400000,
    kreiyaFeeRp: 20000,
    deliveryDays: 7,
    maxRevisions: 2,
    openSlots: 0,
    maxSlots: 3,
    status: "WAITLIST",
    sourceFormat: ".SAI",
    verifiedBadgeSerial: "KRY-VRF-2026-004",
    assistiveToolsDeclared: "Stabilizer goresan pena standar; 0% Generative AI",
    deliverables: [
      "6 File PNG dalam ukuran 1000px, 512px, 112px, 56px, dan 28px siap pakai",
      "Bukti Proses: Lembar sketsa ekspresi 6-in-1 + file kerja .SAI diinspeksi kurator",
      "Sertifikat Lisensi HKI PDF",
    ],
    layers: [
      {
        id: "L1",
        name: "01_Sketsa_6_Ekspresi_Wajah",
        blendMode: "Normal (55%)",
        strokeCount: 1850,
        timestamp: "Hari 1, 13:00 WIB",
        description: "Eksplorasi siluet ekspresi agar tetap terbaca jelas pada ukuran kecil 28px.",
      },
      {
        id: "L2",
        name: "02_Vector_Ink_Tebal",
        blendMode: "Normal (100%)",
        strokeCount: 2940,
        timestamp: "Hari 3, 17:45 WIB",
        description: "Garis luar tebal dan bersih untuk keterbacaan di layar ponsel.",
      },
      {
        id: "L3",
        name: "03_Cel_Shading_Kontras_Tinggi",
        blendMode: "Normal",
        strokeCount: 1920,
        timestamp: "Hari 5, 15:20 WIB",
        description: "Pewarnaan kontras tinggi dan aksen ekspresi.",
      },
    ],
  },
];

export function formatRupiah(amount: number): string {
  return "Rp" + amount.toLocaleString("id-ID");
}
