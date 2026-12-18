import crypto from "node:crypto";
import type { LicenseTier } from "@/lib/validators/order";

export interface LicenseCertificateData {
  certificateId: string;
  invoiceNumber: string;
  orderId: string;
  issuedAtIso: string;
  creatorFullName: string;
  creatorHandle: string;
  buyerFullName: string;
  projectTitle: string;
  serviceTitle: string;
  licenseType: LicenseTier;
  licenseLabel: string;
  subtotalCommissionIdr: number;
  licenseFeeIdr: number;
  sha256ArtworkHash: string;
  proofOfProcessKey: string | null;
}

export function computeArtworkSha256(input: Buffer | string): string {
  return crypto.createHash("sha256").update(input).digest("hex");
}

function toAsciiSafe(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function escapePdfString(text: string): string {
  return toAsciiSafe(text)
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

function wrapText(text: string, maxChars: number): string[] {
  const clean = toAsciiSafe(text);
  if (!clean) return [""];
  const words = clean.split(" ");
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    if (!current) {
      current = word;
    } else if (current.length + 1 + word.length <= maxChars) {
      current = `${current} ${word}`;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function formatRupiahAscii(amount: number): string {
  return `IDR ${Math.round(amount).toLocaleString("en-US").replace(/,/g, ".")}`;
}

function getLicenseLegalClauses(tier: LicenseTier): string[] {
  switch (tier) {
    case "EXCLUSIVE_BUYOUT":
      return [
        "1. Cakupan Hak Ekonomi: Pencipta mengalihkan hak ekonomi komersial eksklusif atas karya final kepada Pemegang Lisensi untuk media digital, cetak, merchandise, dan distribusi komersial tanpa batas wilayah.",
        "2. Hak Moral Abadi (UU HC No. 28/2014 Pasal 5): Hak moral pencipta tetap melekat secara abadi. Pemegang Lisensi dilarang mengubah keutuhan karya yang merugikan kehormatan pencipta atau menghapus kredit pencipta tanpa persetujuan tertulis.",
        "3. Integritas Human-Made & Larangan AI: Karya ini dibuat oleh manusia dan terverifikasi bukti proses. Karya dilarang digunakan untuk pelatihan dataset Generative AI komersial pihak ketiga tanpa perjanjian terpisah.",
      ];
    case "COMMERCIAL_STD":
      return [
        "1. Cakupan Hak Ekonomi: Pemegang Lisensi memperoleh hak non-eksklusif komersial standar (monetisasi kanal konten, aset VTuber, promosi media sosial, dan kemasan UMKM) dengan mencantumkan atribusi pencipta.",
        "2. Hak Moral & Kepemilikan Asli (UU HC No. 28/2014): Hak cipta asal dan hak moral tetap melekat pada Pencipta. Redistribusi ulang sebagai stok aset, NFT tanpa izin, atau sub-lisensi ke pihak ketiga tidak diperkenankan.",
        "3. Integritas Human-Made & Larangan AI: Karya terverifikasi human-made. Dilarang memasukkan karya ke dalam pipeline pelatihan model Generative AI (X-Robots-Tag: noai, noimageai).",
      ];
    default:
      return [
        "1. Cakupan Hak Ekonomi: Pemegang Lisensi memperoleh hak penggunaan pribadi non-komersial (avatar, koleksi pribadi, cetak pribadi non-jual, dan pajangan profil non-monetisasi).",
        "2. Hak Moral & Larangan Komersialisasi (UU HC No. 28/2014): Hak cipta dan hak moral sepenuhnya tetap berada pada Pencipta. Penggunaan untuk promosi berbayar, merchandise, atau monetisasi komersial memerlukan peningkatan lisensi.",
        "3. Integritas Human-Made & Larangan AI: Karya dibuat oleh manusia dan dilindungi terhadap scraping serta pelatihan Generative AI.",
      ];
  }
}

/**
 * Menghasilkan dokumen PDF 1.4 sah (A4 595x842 pt) tanpa dependensi eksternal
 * untuk Sertifikat Lisensi & HKI Kreiya lengkap dengan sidik jari SHA-256.
 */
export function generateLicenseCertificatePdf(
  data: LicenseCertificateData
): Buffer {
  const ops: string[] = [];

  // Latar kertas Lontar hangat (#FAF6F0) dan bingkai Soga (#7B4B2A) + Tarum (#2E4A62)
  ops.push("0.980 0.965 0.941 rg");
  ops.push("0 0 595 842 re f");

  ops.push("0.482 0.294 0.165 RG 2.2 w");
  ops.push("28 28 539 786 re S");

  ops.push("0.180 0.290 0.384 RG 0.8 w");
  ops.push("36 36 523 770 re S");

  // Header band hangat Soga
  ops.push("0.482 0.294 0.165 rg");
  ops.push("36 734 523 72 re f");

  const drawText = (
    x: number,
    y: number,
    font: "F1" | "F2" | "F3",
    size: number,
    rgb: [number, number, number],
    text: string
  ) => {
    ops.push(
      `BT /${font} ${size} Tf ${rgb[0].toFixed(3)} ${rgb[1].toFixed(3)} ${rgb[2].toFixed(3)} rg 1 0 0 1 ${x} ${y} Tm (${escapePdfString(text)}) Tj ET`
    );
  };

  const INK: [number, number, number] = [0.102, 0.086, 0.075];
  const MUTED: [number, number, number] = [0.35, 0.3, 0.26];
  const SOGA: [number, number, number] = [0.482, 0.294, 0.165];
  const TARUM: [number, number, number] = [0.18, 0.29, 0.384];
  const CREAM: [number, number, number] = [0.98, 0.965, 0.941];

  // Judul Header
  drawText(
    54,
    782,
    "F2",
    11,
    CREAM,
    "KREIYA - MARKETPLACE KOMISI SENI HUMAN-MADE INDONESIA"
  );
  drawText(
    54,
    756,
    "F2",
    18,
    CREAM,
    "SERTIFIKAT LISENSI & BUKTI HAK CIPTA (SMART LICENSE)"
  );

  // Meta Sertifikat
  let y = 708;
  drawText(54, y, "F3", 9.5, TARUM, `No. Sertifikat : ${data.certificateId}`);
  drawText(330, y, "F3", 9.5, TARUM, `Invoice : ${data.invoiceNumber}`);
  y -= 16;
  drawText(54, y, "F3", 9.5, MUTED, `ID Order       : ${data.orderId}`);
  drawText(
    330,
    y,
    "F3",
    9.5,
    MUTED,
    `Terbit  : ${data.issuedAtIso.replace("T", " ").slice(0, 19)} UTC`
  );

  // Garis pemisah
  y -= 14;
  ops.push("0.84 0.78 0.72 RG 0.8 w");
  ops.push(`54 ${y} m 541 ${y} l S`);

  // Bagian 1: Para Pihak & Detail Karya
  y -= 24;
  drawText(54, y, "F2", 11.5, SOGA, "I. IDENTITAS PARA PIHAK & KARYA");
  y -= 20;

  const infoRows: Array<[string, string]> = [
    [
      "Pencipta / Kreator",
      `${data.creatorFullName} (@${data.creatorHandle})`,
    ],
    ["Pemegang Lisensi", data.buyerFullName],
    ["Judul Karya", data.projectTitle],
    ["Layanan Komisi", data.serviceTitle],
    ["Tingkat Lisensi", `${data.licenseLabel} (${data.licenseType})`],
    [
      "Nilai Komisi & Lisensi",
      `${formatRupiahAscii(data.subtotalCommissionIdr)} (termasuk biaya lisensi ${formatRupiahAscii(data.licenseFeeIdr)})`,
    ],
  ];

  for (const [label, value] of infoRows) {
    drawText(54, y, "F2", 9.5, MUTED, label);
    const wrapped = wrapText(value, 56);
    for (let i = 0; i < wrapped.length; i++) {
      drawText(190, y - i * 13, "F1", 10, INK, wrapped[i]);
    }
    y -= Math.max(18, wrapped.length * 13 + 6);
  }

  // Bagian 2: Kotak Sidik Jari SHA-256
  y -= 8;
  ops.push("0.945 0.922 0.890 rg");
  ops.push(`54 ${y - 74} 487 74 re f`);
  ops.push("0.180 0.290 0.384 RG 1 w");
  ops.push(`54 ${y - 74} 487 74 re S`);

  drawText(
    66,
    y - 18,
    "F2",
    10.5,
    TARUM,
    "II. SIDIK JARI KRIPTOGRAFI KARYA FINAL (SHA-256)"
  );
  drawText(66, y - 36, "F3", 9.5, INK, data.sha256ArtworkHash);
  drawText(
    66,
    y - 52,
    "F1",
    8.5,
    MUTED,
    `Bukti Proses (Privat R2, TTL 30 hari UU PDP): ${data.proofOfProcessKey ?? "Terverifikasi pada penyelesaian Milestone 3"}`
  );
  drawText(
    66,
    y - 64,
    "F1",
    8.5,
    MUTED,
    "Cocokkan checksum SHA-256 berkas karya final dengan nilai di atas untuk membuktikan keaslian."
  );

  // Bagian 3: Klausul UU Hak Cipta No. 28 Tahun 2014
  y -= 98;
  drawText(
    54,
    y,
    "F2",
    11.5,
    SOGA,
    "III. KLAUSUL HUKUM (UU HAK CIPTA NO. 28 TAHUN 2014)"
  );
  y -= 18;

  const clauses = getLicenseLegalClauses(data.licenseType);
  for (const clause of clauses) {
    const wrapped = wrapText(clause, 86);
    for (const line of wrapped) {
      drawText(54, y, "F1", 9.5, INK, line);
      y -= 13.5;
    }
    y -= 6;
  }

  // Catatan Kaki & Pengesahan Elektronik
  ops.push("0.84 0.78 0.72 RG 0.8 w");
  ops.push("54 96 m 541 96 l S");
  drawText(
    54,
    78,
    "F2",
    9.5,
    INK,
    "Diterbitkan secara elektronik oleh sistem Kreiya (Progressive - Equality - Traditional)"
  );
  drawText(
    54,
    63,
    "F1",
    8.5,
    MUTED,
    "Dokumen ini merupakan bukti transaksi & kesepakatan lisensi antar Para Pihak melalui escrow Kreiya."
  );
  drawText(
    54,
    50,
    "F3",
    8,
    TARUM,
    `Verifikasi: https://kreiya.id/orders/${data.invoiceNumber} | X-Robots-Tag: noai, noimageai`
  );

  const streamContent = ops.join("\n");
  const streamByteLength = Buffer.byteLength(streamContent, "utf8");

  const objects: string[] = [
    "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
    "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
    "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R /F3 6 0 R >> >> /Contents 7 0 R >>\nendobj\n",
    "4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
    "5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n",
    "6 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Courier >>\nendobj\n",
    `7 0 obj\n<< /Length ${streamByteLength} >>\nstream\n${streamContent}\nendstream\nendobj\n`,
  ];

  const chunks: Buffer[] = [Buffer.from("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n", "binary")];
  const offsets: number[] = [0];
  let currentOffset = chunks[0].byteLength;

  for (const obj of objects) {
    offsets.push(currentOffset);
    const buf = Buffer.from(obj, "utf8");
    chunks.push(buf);
    currentOffset += buf.byteLength;
  }

  const xrefOffset = currentOffset;
  let xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i++) {
    xref += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  xref += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  chunks.push(Buffer.from(xref, "utf8"));

  return Buffer.concat(chunks);
}
