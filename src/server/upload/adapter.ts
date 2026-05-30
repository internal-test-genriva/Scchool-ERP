/**
 * Storage adapter abstraction. In dev we write to ./public/uploads/...,
 * in prod we'd swap in an S3 / R2 adapter without touching anything that
 * uses this interface.
 */
export type UploadKind = "photo" | "logo" | "document";

export type StoredFile = {
  /** Public URL where the file can be fetched. */
  url: string;
  /** Storage-internal key (relative path for local; object key for S3). */
  key: string;
  /** Final byte size after any processing. */
  size: number;
  /** MIME type. */
  mime: string;
};

export interface UploadAdapter {
  /**
   * Persist a file's bytes under the given kind. Returns a publicly fetchable
   * URL. The buffer is expected to already be the final, processed bytes.
   */
  put(input: {
    kind: UploadKind;
    bytes: Buffer;
    extension: string; // ".jpg", ".png", ".pdf" — including dot
    mime: string;
  }): Promise<StoredFile>;

  /** Best-effort delete. Failure is logged but doesn't throw. */
  remove(key: string): Promise<void>;
}
