import sharp from "sharp";

export interface WatermarkedImageResult {
  buffer: Buffer;
  width: number;
  height: number;
  byteLength: number;
  mimeType: "image/webp";
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function buildWatermarkSvg(width: number, height: number, handle: string): Buffer {
  const safeHandle = escapeXml(
    handle.startsWith("@") ? handle : `@${handle || "kreiya"}`
  );
  const label = `KREIYA · ${safeHandle} · 100% HUMAN-MADE`;
  const fontSize = Math.max(14, Math.round(width * 0.022));

  const svg = `
    <svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <pattern id="wm-grid" width="${Math.round(fontSize * 18)}" height="${Math.round(fontSize * 9)}" patternUnits="userSpaceOnUse" patternTransform="rotate(-24)">
          <text
            x="16"
            y="${Math.round(fontSize * 3.5)}"
            font-family="sans-serif"
            font-size="${fontSize}"
            font-weight="700"
            letter-spacing="1.5"
            fill="#FAF6F0"
            fill-opacity="0.18"
            stroke="#1A1613"
            stroke-opacity="0.14"
            stroke-width="0.6"
          >${label}</text>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#wm-grid)" />
    </svg>
  `;

  return Buffer.from(svg);
}

/**
 * Pipeline proteksi karya portofolio Kreiya:
 * 1. Resize proporsional maks. 1600px (tanpa pembesaran).
 * 2. Hapus metadata EXIF sensitif.
 * 3. Tempel watermark diagonal halus identitas Kreiya + @handle kreator.
 * 4. Konversi ke WebP (quality 84) untuk efisiensi bandwidth & proteksi unduhan mentah.
 */
export async function processPortfolioImageWithWatermark(
  inputBuffer: Buffer,
  creatorHandle: string
): Promise<WatermarkedImageResult> {
  const resized = sharp(inputBuffer, { failOn: "error" })
    .rotate()
    .resize({
      width: 1600,
      height: 1600,
      fit: "inside",
      withoutEnlargement: true,
    });

  const { data: baseBuffer, info } = await resized
    .toBuffer({ resolveWithObject: true });

  const width = info.width || 800;
  const height = info.height || 800;
  const watermarkSvg = buildWatermarkSvg(width, height, creatorHandle);

  const output = await sharp(baseBuffer)
    .composite([
      {
        input: watermarkSvg,
        blend: "over",
      },
    ])
    .webp({ quality: 84, effort: 4 })
    .toBuffer({ resolveWithObject: true });

  return {
    buffer: output.data,
    width: output.info.width,
    height: output.info.height,
    byteLength: output.data.byteLength,
    mimeType: "image/webp",
  };
}
