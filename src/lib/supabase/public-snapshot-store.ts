import { createHash, randomUUID } from "node:crypto";
import { mkdir, open, readFile, rename, stat, unlink } from "node:fs/promises";
import { join, resolve } from "node:path";
import { PUBLIC_DOMAINS, type PublicCacheDomain } from "./public-content-policy.ts";

export type StoredContent = { confirmedAt: number; data: unknown };
export type SnapshotEnvelope = {
  schema: 1; namespace: string; domain: PublicCacheDomain; revision: string;
  entries: Record<string, StoredContent>;
};
const MAX_FILE_BYTES = 2 * 1024 * 1024;
const hash = (value: string) => createHash("sha256").update(value).digest("hex");
export function contentNamespace(environment: string, url: string, publicKey: string) {
  // Rotation of the public key must not accidentally reuse a differently authorized copy.
  return hash(JSON.stringify([environment, new URL(url).href, publicKey]));
}
export interface SnapshotStore {
  read(domain: PublicCacheDomain): Promise<{ state: "ok"; envelope: SnapshotEnvelope } | { state: "missing" | "corrupt" | "error" }>;
  // Revision guards apply only to content; durable empty invalidations use no guard.
  // All writes for a domain retain enqueue order through rename and directory fsync.
  write(envelope: SnapshotEnvelope, current?: () => boolean): Promise<boolean>;
  health(value: unknown): Promise<void>;
}
export function createSnapshotStore(directory: string, namespace: string): SnapshotStore {
  const directoryPath = join(resolve(directory), namespace);
  const queues = new Map<string, Promise<unknown>>();
  function serial<T>(key: string, task: () => Promise<T>): Promise<T> {
    const next = (queues.get(key) ?? Promise.resolve()).catch(() => {}).then(task);
    queues.set(key, next);
    return next.finally(() => { if (queues.get(key) === next) queues.delete(key); });
  }
  async function atomic(name: string, payload: unknown, current = () => true) {
    const body = JSON.stringify(payload);
    if (Buffer.byteLength(body) > MAX_FILE_BYTES) throw new Error("SNAPSHOT_TOO_LARGE");
    await mkdir(directoryPath, { recursive: true, mode: 0o700 });
    const temporary = join(directoryPath, name + "." + randomUUID() + ".tmp");
    const destination = join(directoryPath, name + ".json");
    try {
      const file = await open(temporary, "wx", 0o600);
      try { await file.writeFile(body); await file.sync(); } finally { await file.close(); }
      if (!current()) return false;
      await rename(temporary, destination);
      // Persist the rename across an OS crash. Windows does not expose directory fsync.
      if (process.platform !== "win32") {
        const directory = await open(directoryPath, "r");
        try { await directory.sync(); } finally { await directory.close(); }
      }
      return true;
    } finally { await unlink(temporary).catch(() => {}); }
  }
  return {
    async read(domain) {
      try {
        if (!PUBLIC_DOMAINS.includes(domain)) return { state: "corrupt" };
        const path = join(directoryPath, domain + ".json");
        if ((await stat(path)).size > MAX_FILE_BYTES) return { state: "corrupt" };
        const parsed: unknown = JSON.parse(await readFile(path, "utf8"));
        if (!parsed || typeof parsed !== "object") return { state: "corrupt" };
        const record = parsed as { payload?: SnapshotEnvelope; checksum?: string };
        const value = record.payload;
        if (!value || record.checksum !== hash(JSON.stringify(value)) || value.schema !== 1 ||
          value.namespace !== namespace || value.domain !== domain || typeof value.revision !== "string" ||
          !value.entries || typeof value.entries !== "object" || Array.isArray(value.entries) ||
          Object.keys(value.entries).length > 16) return { state: "corrupt" };
        return { state: "ok", envelope: value };
      } catch (error) {
        return { state: (error as NodeJS.ErrnoException).code === "ENOENT" ? "missing" : error instanceof SyntaxError ? "corrupt" : "error" };
      }
    },
    write(envelope, current) {
      if (!PUBLIC_DOMAINS.includes(envelope.domain) || envelope.namespace !== namespace) return Promise.reject(new Error("INVALID_SNAPSHOT_SCOPE"));
      return serial(envelope.domain, () => atomic(envelope.domain, { payload: envelope, checksum: hash(JSON.stringify(envelope)) }, current));
    },
    async health(value) { await serial("health", () => atomic("health", value)); },
  };
}
