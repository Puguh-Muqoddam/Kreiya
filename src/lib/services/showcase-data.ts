import type {
  ChallengeTrack,
  ProBillingCycle,
  ProFeatureKey,
} from "@/lib/validators/commercial";

export interface ShowcaseCreatorSpotlight {
  id: string;
  serviceId: string;
  creatorHandle: string;
  creatorName: string;
  initials: string;
  badgeColor: string;
  specialty: string;
  workTitle: string;
  mediumSpec: string;
  canvasSpec: string;
  processProofSummary: string;
  swatchBg: string;
  startingPrice: number;
}

export interface ChallengeTrackMeta {
  id: ChallengeTrack;
  label: string;
  briefNote: string;
  deliverableSpec: string;
}

export const SHOWCASE_SPOTLIGHTS: ShowcaseCreatorSpotlight[] = [
  {
    id: "spot-arasati",
    serviceId: "k-01",
    creatorHandle: "arasati",
    creatorName: "Arasati",
    initials: "AR",
    badgeColor: "bg-[#9B352D] text-[#FAF6F0]",
    specialty: "Ilustrasi Karakter & Pencahayaan Hangat",
    workTitle: "Studi Potret Kebaya Senja & Pencahayaan Lontar",
    mediumSpec: "Lukis Digital Manual (Clip Studio Paint)",
    canvasSpec: "3000 × 4000 px · 300 DPI",
    processProofSummary: "Arsip 42 layer kerja + timelapse 90 detik terverifikasi.",
    swatchBg: "linear-gradient(150deg, #4B2C2A 0%, #7B4539 58%, #2B1C1B 100%)",
    startingPrice: 450_000,
  },
  {
    id: "spot-kala",
    serviceId: "k-04",
    creatorHandle: "kala.kriya",
    creatorName: "Kala Kriya",
    initials: "KK",
    badgeColor: "bg-[#2C4E41] text-[#FAF6F0]",
    specialty: "Motif Nusantara & Ornamen Editorial",
    workTitle: "Komposisi Ornamen Surya dan Garis Parang Modern",
    mediumSpec: "Tinta Vektor & Tekstur Kertas Manual",
    canvasSpec: "3500 × 4500 px · CMYK & RGB",
    processProofSummary: "Sketsa pensil pindai + tahapan pewarnaan terpisah.",
    swatchBg: "linear-gradient(150deg, #3A2A1E 0%, #754C2E 58%, #221811 100%)",
    startingPrice: 580_000,
  },
  {
    id: "spot-maya",
    serviceId: "k-03",
    creatorHandle: "maya.studio",
    creatorName: "Maya Studio",
    initials: "MS",
    badgeColor: "bg-[#6E4536] text-[#FAF6F0]",
    specialty: "Model Live2D VTuber & Rig-Ready PSD",
    workTitle: "Lembar Karakter Live2D Terpisah Siap Rigging",
    mediumSpec: "Photoshop PSD Terstruktur (>120 Layer)",
    canvasSpec: "4000 × 6000 px · Layer Siap Rig",
    processProofSummary: "Struktur folder anatomi PSD diperiksa langsung oleh kurator.",
    swatchBg: "linear-gradient(150deg, #1E3340 0%, #34566A 60%, #15212A 100%)",
    startingPrice: 1_450_000,
  },
  {
    id: "spot-damar",
    serviceId: "k-02",
    creatorHandle: "damar.garis",
    creatorName: "Damar Garis",
    initials: "DG",
    badgeColor: "bg-[#1F3D4D] text-[#FAF6F0]",
    specialty: "Lineart Monokrom & Komik Indie",
    workTitle: "Eksplorasi Tinta Hitam dengan Aksen Soga",
    mediumSpec: "G-Pen Digital & Ink Wash Manual",
    canvasSpec: "2400 × 3200 px · 600 DPI",
    processProofSummary: "Tahapan thumbnail, inking kasar, hingga final tersimpan.",
    swatchBg: "linear-gradient(150deg, #272322 0%, #4E3C37 62%, #191615 100%)",
    startingPrice: 320_000,
  },
];

export const CREATIVE_CHALLENGE_TRACKS: ChallengeTrackMeta[] = [
  {
    id: "NUSANTARA_KONTEMPORER",
    label: "Nusantara Kontemporer",
    briefNote:
      "Interpretasi modern motif batik, tenun, arsitektur, atau folklor daerah dalam gaya ilustrasi masa kini.",
    deliverableSpec: "1 karya final resolusi tinggi + 1 bukti proses (timelapse/layer).",
  },
  {
    id: "KARAKTER_ORISINAL",
    label: "Desain Karakter Orisinal",
    briefNote:
      "Lembar karakter orisinal atau konsep avatar VTuber buatan tangan sendiri dengan catatan palet dan ekspresi.",
    deliverableSpec: "1 character sheet + sketsa proporsi awal.",
  },
  {
    id: "CERITA_VISUAL",
    label: "Ilustrasi Editorial & Cerita",
    briefNote:
      "Ilustrasi naratif satu adegan atau konsep sampul buku yang menonjolkan pencahayaan dan suasana hangat.",
    deliverableSpec: "1 ilustrasi final + tangkapan layar lapisan kerja.",
  },
];

export const PRO_PRICING: Record<
  ProBillingCycle,
  {
    amountIdr: number;
    effectiveMonthlyIdr: number;
    billingLabel: string;
    savingNote: string;
  }
> = {
  MONTHLY: {
    amountIdr: 79_000,
    effectiveMonthlyIdr: 79_000,
    billingLabel: "Rp79.000 / bulan",
    savingNote: "Tagihan bulanan fleksibel, dapat berhenti kapan saja.",
  },
  ANNUAL: {
    amountIdr: 790_000,
    effectiveMonthlyIdr: 65_833,
    billingLabel: "Rp790.000 / tahun",
    savingNote: "Hemat setara 2 bulan dibanding langganan bulanan.",
  },
};

export const PRO_FEATURE_LABELS: Record<ProFeatureKey, string> = {
  FEATURED_SLOT: "Sorotan slot terbuka di Eksplorasi & Showcase",
  CUSTOM_DOMAIN: "Tautan domain khusus untuk profil studio",
  PRIORITY_CURATOR: "Antrean prioritas pemeriksaan kurator & sengketa",
  PORTFOLIO_ANALYTICS: "Analitik performa kunjungan & konversi brief",
};
