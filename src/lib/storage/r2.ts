import type { D1Database, R2Bucket } from "@cloudflare/workers-types";
import type { TenantContext } from "../tenant-context";

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB
export const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
]);

export type R2FileType =
  | "product_image"
  | "workshop_doc"
  | "customer_attachment"
  | "invoice"
  | "knowledge_doc";

export class StorageError extends Error {
  readonly status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "StorageError";
    this.status = status;
  }
}

/**
 * Verifies actual file magic bytes rather than trusting client Content-Type headers.
 */
export function detectMimeTypeFromBytes(buffer: ArrayBuffer): string | null {
  const b = new Uint8Array(buffer);
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) {
    return "image/jpeg";
  }
  if (b.length >= 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) {
    return "image/png";
  }
  if (
    b.length >= 12 &&
    b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 &&
    b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50
  ) {
    return "image/webp";
  }
  if (b.length >= 4 && b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46) {
    return "application/pdf";
  }
  return null;
}

export async function getCloudflareR2(): Promise<R2Bucket> {
  const { getCloudflareEnv } = await import("@/lib/auth-helpers");
  const { env } = await getCloudflareEnv();
  const bucket = (env as unknown as { STORAGE?: R2Bucket }).STORAGE;
  if (!bucket) {
    throw new StorageError("File uploads are not enabled yet (R2 storage is not configured)", 503);
  }
  return bucket;
}

export async function uploadTenantObject(params: {
  db: D1Database;
  r2: R2Bucket;
  ctx: TenantContext;
  fileType: R2FileType;
  mimeType: string;
  fileName: string;
  body: ArrayBuffer;
}) {
  if (params.body.byteLength === 0 || params.body.byteLength > MAX_UPLOAD_BYTES) {
    throw new StorageError("File size must be between 1 byte and 5 MB", 400);
  }

  const detectedMime = detectMimeTypeFromBytes(params.body);
  if (!detectedMime || !ALLOWED_MIME_TYPES.has(detectedMime)) {
    throw new StorageError("Unsupported or spoofed file content", 400);
  }

  const safeName = params.fileName.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 80);
  const id = crypto.randomUUID();
  const objectKey = `${params.ctx.businessId}/${params.fileType}/${id}-${safeName}`;

  await params.r2.put(objectKey, params.body, {
    httpMetadata: { contentType: detectedMime },
    customMetadata: { businessId: params.ctx.businessId, uploadedBy: params.ctx.userId },
  });

  try {
    await params.db
      .prepare(
        `INSERT INTO r2_objects (id, business_id, object_key, file_type, mime_type, size_bytes, uploaded_by, access_level)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'business')`
      )
      .bind(
        id,
        params.ctx.businessId,
        objectKey,
        params.fileType,
        detectedMime,
        params.body.byteLength,
        params.ctx.userId
      )
      .run();
  } catch (err) {
    // Roll back R2 object to prevent orphaned storage if D1 metadata write fails
    await params.r2.delete(objectKey).catch(() => {});
    throw err;
  }

  return { id, objectKey, sizeBytes: params.body.byteLength, mimeType: detectedMime };
}
