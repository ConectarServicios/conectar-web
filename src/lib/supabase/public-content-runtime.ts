import { publicCache } from "./public-cache.ts";
import { createSnapshotStore, contentNamespace } from "./public-snapshot-store.ts";
import { publicDefinitions } from "./public-content-definitions.ts";

let starting: Promise<void> | undefined;
export function startPublicContent() {
  return starting ??= (async () => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    const directory = process.env.PUBLIC_CONTENT_DIR;
    const environment = process.env.PUBLIC_CONTENT_ENV ?? process.env.NODE_ENV ?? "development";
    if (!url || !key || !directory) {
      console.error(JSON.stringify({ event: "public_content_configuration_error" }));
      return;
    }
    try {
      const namespace = contentNamespace(environment, url, key);
      for (const definition of publicDefinitions()) publicCache.register(definition);
      await publicCache.initialize(createSnapshotStore(directory, namespace), namespace);
      publicCache.start(); // Network refresh is deliberately not awaited by server startup.
    } catch { console.error(JSON.stringify({ event: "public_content_start_failed" })); }
  })();
}
