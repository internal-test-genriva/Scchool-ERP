/**
 * Magic-byte sniffing for uploaded files.
 *
 * The `/api/upload` route previously trusted `file.type` (the browser-set MIME
 * string), which an attacker can forge. We re-read the first ~12 bytes of the
 * payload and confirm they match one of our allowed signatures before any
 * downstream work. Only the formats we accept (jpeg, png, webp, pdf) are
 * recognised — anything else returns `null` and the upload is rejected.
 */
export type SniffedMime = "image/jpeg" | "image/png" | "image/webp" | "application/pdf";

export function sniffMime(buf: Uint8Array): SniffedMime | null {
  if (buf.length < 12) return null;

  // JPEG — FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";

  // PNG — 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47 &&
    buf[4] === 0x0d && buf[5] === 0x0a && buf[6] === 0x1a && buf[7] === 0x0a
  ) return "image/png";

  // WEBP — RIFF....WEBP
  if (
    buf[0] === 0x52 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x46 &&
    buf[8] === 0x57 && buf[9] === 0x45 && buf[10] === 0x42 && buf[11] === 0x50
  ) return "image/webp";

  // PDF — %PDF-
  if (
    buf[0] === 0x25 && buf[1] === 0x50 && buf[2] === 0x44 && buf[3] === 0x46 &&
    buf[4] === 0x2d
  ) return "application/pdf";

  return null;
}
