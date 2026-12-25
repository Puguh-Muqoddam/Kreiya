import {
  HeadObjectCommand,
  NotFound,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

export interface R2Config {
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  publicBucket: string;
  privateBucket: string;
  publicBaseUrl: string;
}

export function getR2Config(): R2Config | null {
  const accountId = process.env.R2_ACCOUNT_ID;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;

  if (!accountId || !accessKeyId || !secretAccessKey) {
    return null;
  }

  return {
    accountId,
    accessKeyId,
    secretAccessKey,
    publicBucket: process.env.R2_PUBLIC_BUCKET || "kreiya-public",
    privateBucket: process.env.R2_PRIVATE_BUCKET || "kreiya-private-proof",
    publicBaseUrl: (process.env.NEXT_PUBLIC_R2_PUBLIC_URL || "").replace(
      /\/$/,
      ""
    ),
  };
}

export function isR2Configured(): boolean {
  return getR2Config() !== null;
}

function createR2Client(cfg: R2Config): S3Client {
  return new S3Client({
    region: "auto",
    // Tanpa ini SDK menyisipkan checksum body kosong ke presigned URL dan PUT browser ditolak
    requestChecksumCalculation: "WHEN_REQUIRED",
    endpoint: `https://${cfg.accountId}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: cfg.accessKeyId,
      secretAccessKey: cfg.secretAccessKey,
    },
  });
}

function sanitizeKeySegment(raw: string): string {
  const cleaned = raw
    .toLowerCase()
    .replace(/\.{2,}/g, "-")
    .replace(/[^a-z0-9._-]+/g, "-")
    .replace(/^[.-]+|[.-]+$/g, "")
    .slice(0, 80);
  return cleaned || "item";
}

export async function createPresignedUploadUrl(params: {
  ownerHandle: string;
  filename: string;
  contentType: string;
  bucketTarget: "public" | "private";
  expiresInSeconds?: number;
}) {
  const cfg = getR2Config();
  const safeHandle = sanitizeKeySegment(params.ownerHandle || "kreator");
  const safeFile = sanitizeKeySegment(params.filename || "karya.webp");
  const prefix =
    params.bucketTarget === "private" ? "proof-of-process" : "portfolio";
  const objectKey = `${prefix}/${safeHandle}/${Date.now()}-${safeFile}`;

  if (!cfg) {
    return {
      ok: false as const,
      configured: false as const,
      objectKey,
      message:
        "Kredensial Cloudflare R2 belum diisi di .env.local. Lengkapi R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, dan R2_SECRET_ACCESS_KEY untuk mengaktifkan presigned URL nyata.",
    };
  }

  const bucket =
    params.bucketTarget === "private" ? cfg.privateBucket : cfg.publicBucket;
  const client = createR2Client(cfg);

  const command = new PutObjectCommand({
    Bucket: bucket,
    Key: objectKey,
    ContentType: params.contentType,
    CacheControl:
      params.bucketTarget === "public"
        ? "public, max-age=31536000, immutable"
        : "private, no-store",
    Metadata: {
      "x-robots-tag": "noai, noimageai",
      "kreiya-bucket-policy":
        params.bucketTarget === "private" ? "uu-pdp-ttl-30d" : "public-watermarked",
    },
  });

  const uploadUrl = await getSignedUrl(client, command, {
    expiresIn: params.expiresInSeconds ?? 300,
  });

  const publicUrl =
    params.bucketTarget === "public" && cfg.publicBaseUrl
      ? `${cfg.publicBaseUrl}/${objectKey}`
      : null;

  return {
    ok: true as const,
    configured: true as const,
    bucket,
    objectKey,
    uploadUrl,
    publicUrl,
    expiresInSeconds: params.expiresInSeconds ?? 300,
  };
}

export async function uploadProtectedBufferToR2(params: {
  ownerHandle: string;
  filenameBase: string;
  buffer: Buffer;
  contentType: string;
  bucketTarget: "public" | "private";
}) {
  const cfg = getR2Config();
  const safeHandle = sanitizeKeySegment(params.ownerHandle || "kreator");
  const safeName = sanitizeKeySegment(params.filenameBase || "karya");
  const prefix =
    params.bucketTarget === "private" ? "proof-of-process" : "portfolio";
  const objectKey = `${prefix}/${safeHandle}/${Date.now()}-${safeName}.webp`;

  if (!cfg) {
    return {
      ok: false as const,
      configured: false as const,
      objectKey,
      publicUrl: null,
    };
  }

  const bucket =
    params.bucketTarget === "private" ? cfg.privateBucket : cfg.publicBucket;
  const client = createR2Client(cfg);

  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: objectKey,
      Body: params.buffer,
      ContentType: params.contentType,
      CacheControl:
        params.bucketTarget === "public"
          ? "public, max-age=31536000, immutable"
          : "private, no-store",
      Metadata: {
        "x-robots-tag": "noai, noimageai",
      },
    })
  );

  return {
    ok: true as const,
    configured: true as const,
    objectKey,
    publicUrl:
      params.bucketTarget === "public" && cfg.publicBaseUrl
        ? `${cfg.publicBaseUrl}/${objectKey}`
        : null,
  };
}

const PROOF_RETENTION_MS = 30 * 24 * 60 * 60 * 1000;
const PROOF_UPLOAD_EXPIRY_SECONDS = 600;

export function buildProofKeyPrefix(invoice: string, handle: string): string {
  return `proof-of-process/${sanitizeKeySegment(invoice)}/${sanitizeKeySegment(handle)}/`;
}

/**
 * URL PUT sementara untuk bukti proses (.psd, .clip, .procreate, .mp4, dst) ke bucket privat.
 * Ukuran file ikut ditandatangani; retensi 30 hari (UU PDP No. 27/2022) ditegakkan
 * lifecycle rule pada prefiks `proof-of-process/`.
 */
export async function createPresignedProofUpload(params: {
  orderInvoice: string;
  ownerHandle: string;
  originalFilename: string;
  byteLength: number;
  simulate: boolean;
}): Promise<{
  objectKey: string;
  uploadUrl: string | null;
  proofExpiresAt: string;
}> {
  const objectKey = `${buildProofKeyPrefix(params.orderInvoice, params.ownerHandle)}${Date.now()}-${sanitizeKeySegment(params.originalFilename)}`;
  const proofExpiresAt = new Date(Date.now() + PROOF_RETENTION_MS).toISOString();
  const cfg = getR2Config();
  if (params.simulate || !cfg) {
    return { objectKey, uploadUrl: null, proofExpiresAt };
  }

  const uploadUrl = await getSignedUrl(
    createR2Client(cfg),
    new PutObjectCommand({
      Bucket: cfg.privateBucket,
      Key: objectKey,
      ContentLength: params.byteLength,
    }),
    { expiresIn: PROOF_UPLOAD_EXPIRY_SECONDS }
  );
  return { objectKey, uploadUrl, proofExpiresAt };
}

/** Ukuran objek di bucket privat, atau `null` bila tidak ada. */
export async function getPrivateObjectSize(objectKey: string): Promise<number | null> {
  const cfg = getR2Config();
  if (!cfg) return null;
  try {
    const head = await createR2Client(cfg).send(
      new HeadObjectCommand({ Bucket: cfg.privateBucket, Key: objectKey })
    );
    return head.ContentLength ?? null;
  } catch (error) {
    if (error instanceof NotFound) return null;
    throw error;
  }
}
