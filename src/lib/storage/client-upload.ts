/** Batas body Vercel Functions sekitar 4,5 MB; sisakan ruang untuk multipart. */
const MAX_FUNCTION_UPLOAD_BYTES = 4 * 1024 * 1024;
/** Sama dengan ukuran keluaran pipeline watermark di server. */
const MAX_IMAGE_EDGE = 1600;

/**
 * Mengecilkan gambar besar di browser ke ukuran yang toh dipakai server,
 * supaya unggahan tidak melewati batas body Vercel.
 */
export async function shrinkImageForUpload(file: File): Promise<File> {
  if (file.size <= MAX_FUNCTION_UPLOAD_BYTES) return file;

  const bitmap = await createImageBitmap(file, {
    imageOrientation: "from-image",
  });
  const scale = Math.min(1, MAX_IMAGE_EDGE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas tidak tersedia.");
  // JPEG tidak punya transparansi; beri dasar putih agar tidak menjadi hitam
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", 0.95)
  );
  if (!blob) throw new Error("Gambar gagal dikecilkan.");
  return new File([blob], file.name.replace(/\.[^.]+$/, "") + ".jpg", {
    type: "image/jpeg",
  });
}

export async function sha256Hex(file: File): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
  return Array.from(new Uint8Array(digest), (b) =>
    b.toString(16).padStart(2, "0")
  ).join("");
}
