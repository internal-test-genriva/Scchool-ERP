import { promises as fs } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import type { StoredFile, UploadAdapter, UploadKind } from "./adapter";

const ROOT = path.join(process.cwd(), "public", "uploads");

async function ensureDir(dir: string) {
  await fs.mkdir(dir, { recursive: true });
}

export const localAdapter: UploadAdapter = {
  async put({ kind, bytes, extension, mime }) {
    const id = randomUUID();
    const fileName = `${id}${extension}`;
    const dir = path.join(ROOT, kind);
    await ensureDir(dir);
    const fullPath = path.join(dir, fileName);
    await fs.writeFile(fullPath, bytes);
    const key = `${kind}/${fileName}`;
    const url = `/uploads/${key}`;
    return { url, key, size: bytes.length, mime } satisfies StoredFile;
  },

  async remove(key: string) {
    try {
      // key is "kind/uuid.ext"
      if (key.includes("..")) return; // safety
      await fs.unlink(path.join(ROOT, key));
    } catch {
      /* swallow */
    }
  },
};
