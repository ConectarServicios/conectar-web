import { publicCache, type ContentResult } from "./public-cache.ts";
import type { PublicResource } from "./public-content-definitions.ts";

/** Rendering never starts HTTP or retries. Registration and synchronization belong to server startup. */
export async function publicRead<T>(resource: PublicResource, fallback: T): Promise<ContentResult<T>> {
  return publicCache.read(resource, fallback);
}
