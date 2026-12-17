/**
 * Product photo storage on Cloudflare R2 (binding PRODUCT_PHOTOS, bucket
 * neas-product-photos).
 *
 * Photos used to live only inside the Postgres database (table product_images),
 * so when the database was unreachable every product photo disappeared from the
 * store. Photos are now read from R2 first and the database second, and new
 * uploads are written to both while the move to Cloudflare is under way.
 *
 * Objects are stored under `products/<16-hex id>`, the same id used in the
 * public address /api/img/<id>, so no product link changes.
 */

type R2Body = { arrayBuffer(): Promise<ArrayBuffer>; httpMetadata?: { contentType?: string } };
export type PhotoBucket = {
  get(key: string): Promise<R2Body | null>;
  put(key: string, value: ArrayBuffer | Uint8Array, options?: { httpMetadata?: { contentType?: string } }): Promise<unknown>;
};

export const photoKey = (id: string) => `products/${id}`;

/** The R2 bucket when running on Cloudflare with the binding configured; otherwise null. */
export async function photoBucket(): Promise<PhotoBucket | null> {
  try {
    const { getCloudflareContext } = await import("@opennextjs/cloudflare");
    const { env } = await getCloudflareContext({ async: true });
    const bucket = (env as Record<string, unknown>).PRODUCT_PHOTOS as PhotoBucket | undefined;
    return bucket ?? null;
  } catch {
    return null; // local dev / tests / Node hosting: no R2 binding
  }
}

/** Reads a stored photo from R2. Returns null when R2 is unavailable or the photo is not there. */
export async function readPhoto(id: string): Promise<{ mime: string; data: ArrayBuffer } | null> {
  const bucket = await photoBucket();
  if (!bucket) return null;
  try {
    const obj = await bucket.get(photoKey(id));
    if (!obj) return null;
    return { mime: obj.httpMetadata?.contentType || "image/jpeg", data: await obj.arrayBuffer() };
  } catch (err) {
    console.error("[photo-store] R2 read failed", { id, err: String(err).slice(0, 200) });
    return null;
  }
}

/** Writes a photo to R2. Returns true when stored. Never throws. */
export async function writePhoto(id: string, mime: string, data: ArrayBuffer | Uint8Array): Promise<boolean> {
  const bucket = await photoBucket();
  if (!bucket) return false;
  try {
    await bucket.put(photoKey(id), data, { httpMetadata: { contentType: mime } });
    return true;
  } catch (err) {
    console.error("[photo-store] R2 write failed", { id, err: String(err).slice(0, 200) });
    return false;
  }
}
