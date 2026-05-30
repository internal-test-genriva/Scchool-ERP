import sharp from "sharp";
import { localAdapter } from "./local-adapter";
import type { UploadAdapter, UploadKind } from "./adapter";
import { sniffMime, type SniffedMime } from "@/server/auth/mime-sniff";

const adapter: UploadAdapter = localAdapter;

const MAX_PHOTO_BYTES = 5 * 1024 * 1024; // 5 MB before processing
const MAX_DOC_BYTES = 20 * 1024 * 1024; // 20 MB
const PHOTO_MAX_DIMENSION = 1024;

// Allowed MIME sets are now matched against *sniffed* magic bytes — NOT
// against the browser-supplied `file.type` (which can be forged).
const IMAGE_MIME: ReadonlySet<SniffedMime> = new Set(["image/jpeg", "image/png", "image/webp"]);
const DOC_MIME:   ReadonlySet<SniffedMime> = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
]);

export type UploadResult = { url: string; key: string; size: number; mime: string };

function extFromMime(mime: string) {
  switch (mime) {
    case "image/jpeg": return ".jpg";
    case "image/png":  return ".png";
    case "image/webp": return ".webp";
    case "application/pdf": return ".pdf";
    default: return "";
  }
}

/**
 * Accept a photo (jpeg/png/webp), downscale + recompress to JPEG ≤ 1024px,
 * and store via the adapter.
 */
export async function uploadPhoto(file: File, kind: Extract<UploadKind, "photo" | "logo">): Promise<UploadResult> {
  if (file.size > MAX_PHOTO_BYTES) {
    throw new Error(`Image too large (max ${MAX_PHOTO_BYTES / 1024 / 1024} MB).`);
  }
  const raw = Buffer.from(await file.arrayBuffer());
  // Verify magic bytes — do NOT trust the browser-supplied MIME string.
  const sniffed = sniffMime(raw);
  if (!sniffed || !IMAGE_MIME.has(sniffed)) {
    throw new Error("Unsupported image type. Only JPEG, PNG and WebP are accepted.");
  }
  const processed = await sharp(raw)
    .rotate() // honour EXIF orientation
    .resize(PHOTO_MAX_DIMENSION, PHOTO_MAX_DIMENSION, {
      fit: "inside",
      withoutEnlargement: true,
    })
    .jpeg({ quality: 82, mozjpeg: true })
    .toBuffer();

  return adapter.put({
    kind,
    bytes: processed,
    extension: ".jpg",
    mime: "image/jpeg",
  });
}

/**
 * Accept a document (pdf or image) and store it verbatim.
 */
export async function uploadDocument(file: File): Promise<UploadResult> {
  if (file.size > MAX_DOC_BYTES) {
    throw new Error(`File too large (max ${MAX_DOC_BYTES / 1024 / 1024} MB).`);
  }
  const bytes = Buffer.from(await file.arrayBuffer());
  const sniffed = sniffMime(bytes);
  if (!sniffed || !DOC_MIME.has(sniffed)) {
    throw new Error("Unsupported file type. Only PDF, JPEG, PNG and WebP are accepted.");
  }
  return adapter.put({
    kind: "document",
    bytes,
    extension: extFromMime(sniffed) || ".bin",
    mime: sniffed,
  });
}

export async function deleteUpload(key: string) {
  await adapter.remove(key);
}
