import { randomUUID } from "node:crypto";
import { HEALTH_SCHEMA_VERSION, CONTENT_CONTRACT_VERSION } from "./public-content-contract.mjs";
import { CONTENT_POLICY, PRICE_CONFIRMATION_AGE_MS, PUBLIC_DOMAINS, SYNC_CONCURRENCY, type ContentPolicy, type PublicCacheDomain } from "./public-content-policy.ts";
import type { SnapshotStore, StoredContent, SnapshotEnvelope } from "./public-snapshot-store.ts";
import { SupabaseOperationError } from "./operation-error.ts";
export type { PublicCacheDomain } from "./public-content-policy.ts";
// Retained names are used by consumers; there is only one snapshot cache.
export const PUBLIC_CACHE_POLICY = { editorial: CONTENT_POLICY.editorial, information: CONTENT_POLICY.information, live: CONTENT_POLICY.commercial };
export type SyncFailure = "transient" | "timeout" | "authorization" | "configuration" | "invalid";
export type SyncResult = { data: unknown; error?: SyncFailure };
export type PublicContentState = "snapshot" | "empty" | "expired" | "missing" | "corrupt" | "error" | "invalidated" | "authorization" | "configuration";
export type ContentResult<T> = { data: T; unavailable: boolean; source: PublicContentState; confirmedAt?: number; priceUncertain?: boolean };
export type PublicDefinition = {
  key: string; domain: PublicCacheDomain; policy: ContentPolicy; critical?: boolean;
  valid: (value: unknown) => boolean; load: () => Promise<SyncResult>;
  ready?: (value: unknown) => boolean;
  project?: (value: unknown) => unknown;
  visible?: (value: unknown, now: number, confirmedAt: number) => unknown;
};
type Entry = StoredContent & { revision: string };
type State = { revision: string; entries: Record<string, StoredContent> };
type Job = { next: number; failures: number; lastError?: string; pending?: Promise<void> };
type Diagnostic = { event: string; domain?: string; resource?: string; [key: string]: unknown };
export function createPublicCache({ now = Date.now, report = (entry: Diagnostic) => console.warn(JSON.stringify(entry)) }: { now?: () => number; report?: (entry: Diagnostic) => void } = {}) {
  const definitions = new Map<string, PublicDefinition>();
  const entries = new Map<string, Entry>();
  const groups = new Map<PublicCacheDomain, State>();
  const jobs = new Map<string, Job>();
  const mutations = new Map<PublicCacheDomain, number>();
  let store: SnapshotStore | undefined;
  let namespace = "memory";
  let restored: Promise<void> | undefined;
  let timer: ReturnType<typeof setInterval> | undefined;
  let heartbeat = 0;
  const instanceId = process.env.PUBLIC_CONTENT_INSTANCE_ID ?? randomUUID();
  const startedAt = now();
  let active = 0;
  const persistenceErrors = new Set<string>();
  let stopped = false;
    const group = (domain: PublicCacheDomain) => {
    if (!groups.has(domain)) groups.set(domain, { revision: randomUUID(), entries: {} });
    return groups.get(domain)!;
  };
  function register(definition: PublicDefinition) {
    if (definitions.size >= 32 && !definitions.has(definition.key)) throw new Error("TOO_MANY_PUBLIC_RESOURCES");
    definitions.set(definition.key, definition);
    if (!jobs.has(definition.key)) jobs.set(definition.key, { next: 0, failures: 0 });
  }
  async function initialize(storage?: SnapshotStore, scope = "memory") {
    if (restored) return restored;
    store = storage; namespace = scope;
    restored = (async () => {
      if (!store) return;
      for (const domain of PUBLIC_DOMAINS) {
        const result = await store.read(domain);
        if (result.state !== "ok") {
          if (result.state !== "missing") report({ event: "public_snapshot_restore", domain, state: result.state });
          if (result.state === "error") persistenceErrors.add(domain);
          for (const definition of definitions.values()) if (definition.domain === domain) jobs.get(definition.key)!.lastError = result.state;
          continue;
        }
        const value = result.envelope;
        let projected = false;
        for (const [key, entry] of Object.entries(value.entries)) {
          const project = definitions.get(key)?.project;
          if (project) {
            const original = JSON.stringify(entry.data);
            entry.data = project(entry.data);
            projected ||= original !== JSON.stringify(entry.data);
          }
        }
        const allowed = new Set([...definitions.values()].filter(d => d.domain === domain).map(d => d.key));
        // An unknown resource or malformed timestamp invalidates the entire domain file.
        const valid = Object.entries(value.entries).every(([key, entry]) => {
          const definition = definitions.get(key);
          return allowed.has(key) && entry && Number.isFinite(entry.confirmedAt) && entry.confirmedAt <= now() &&
            definition!.valid(entry.data);
        });
        if (!valid) {
          report({ event: "public_snapshot_restore", domain, state: "corrupt" });
          for (const definition of definitions.values()) if (definition.domain === domain) jobs.get(definition.key)!.lastError = "corrupt";
          continue;
        }
        groups.set(domain, { revision: value.revision, entries: value.entries });
        if (projected) await persist(domain, value.revision).catch(() => {});
        for (const [key, entry] of Object.entries(value.entries)) entries.set(key, { ...entry, revision: value.revision });
      }
    })();
    return restored;
  }
  function read<T>(key: string, fallback: T): ContentResult<T> {
    const definition = definitions.get(key);
    const entry = entries.get(key);
    const error = jobs.get(key)?.lastError;
    if (!definition || !entry || entry.revision !== group(definition.domain).revision || mutations.get(definition.domain)) {
      const source: PublicContentState = error === "authorization" || error === "configuration" || error === "corrupt" ? error : error === "invalidated" ? "invalidated" : "missing";
      return { data: fallback, unavailable: true, source };
    }
    const age = now() - entry.confirmedAt;
    if (age < 0 || age >= definition.policy.maxAgeMs) return { data: fallback, unavailable: true, source: "expired", confirmedAt: entry.confirmedAt };
    const data = structuredClone(definition.visible ? definition.visible(entry.data, now(), entry.confirmedAt) : entry.data) as T;
    return { data, unavailable: false, source: Array.isArray(data) && !data.length || data === null ? "empty" : "snapshot",
      confirmedAt: entry.confirmedAt, priceUncertain: Boolean(definition.policy.commercial && age >= PRICE_CONFIRMATION_AGE_MS) };
  }
  async function persist(domain: PublicCacheDomain, revision: string, invalidation = false) {
    if (!store) return true;
    const state = group(domain);
    const envelope: SnapshotEnvelope = { schema: 1, namespace, domain, revision, entries: invalidation ? {} : structuredClone(state.entries) };
    try {
      // Tombstones must reach disk in queue order even if a newer invalidation exists.
      // Only obsolete content copies may be discarded by the revision guard.
      const written = await store.write(envelope, invalidation ? undefined : () => group(domain).revision === revision);
      if (invalidation && !written) throw new Error("INVALIDATION_NOT_PERSISTED");
      persistenceErrors.delete(domain);
      return written;
    } catch {
      persistenceErrors.add(domain);
      report({ event: "public_snapshot_persistence_error", domain });
      throw new SupabaseOperationError("APP_UNAVAILABLE");
    }
  }
  async function invalidate(domain: PublicCacheDomain) {
    const state = group(domain);
    state.revision = randomUUID(); state.entries = {};
    for (const definition of definitions.values()) if (definition.domain === domain) {
      entries.delete(definition.key);
      Object.assign(jobs.get(definition.key)!, { next: 0, lastError: "invalidated" });
    }
    // The empty envelope is a durable tombstone, not an outage response.
    await persist(domain, state.revision, true);
    report({ event: "public_content_invalidated", domain });
  }
  async function synchronize(key: string): Promise<void> {
    const definition = definitions.get(key);
    if (!definition || stopped) return;
    const job = jobs.get(key)!;
    if (job.pending) return job.pending;
    if (mutations.get(definition.domain)) return;
    // A bounded worker pool is shared by scheduled and administrative refreshes.
    if (active >= SYNC_CONCURRENCY) return;
    const revision = group(definition.domain).revision;
    const started = now();
    active++;
    const pending = (async () => {
      let result: SyncResult;
      try { result = await definition.load(); } catch { result = { data: null, error: "invalid" }; }
      if (group(definition.domain).revision !== revision || mutations.get(definition.domain)) return;
      if (!result.error && definition.project) result.data = definition.project(result.data);
      if (!result.error && !definition.valid(result.data)) result = { data: null, error: "invalid" };
      if (result.error) {
        job.failures++;
        job.lastError = result.error;
        const nextAttempt = now() + Math.min(definition.policy.freshMs * 4, 15_000 * 2 ** Math.min(job.failures - 1, 8));
        job.next = nextAttempt;
        if (result.error === "authorization" || result.error === "configuration") {
          await invalidate(definition.domain);
          for (const other of definitions.values()) if (other.domain === definition.domain) {
            const related = jobs.get(other.key)!;
            related.lastError = result.error; related.next = nextAttempt;
          }
        }
        report({ event: "public_content_sync_failed", domain: definition.domain, resource: key, error: result.error, consecutiveFailures: job.failures, durationMs: now() - started });
        return;
      }
      const confirmedAt = now();
      const state = group(definition.domain);
      const previous = state.entries[key];
      state.entries[key] = { data: structuredClone(result.data), confirmedAt };
      try {
        if (!(await persist(definition.domain, revision)) || group(definition.domain).revision !== revision) return;
      } catch {
        if (group(definition.domain).revision === revision) {
          if (previous) state.entries[key] = previous; else delete state.entries[key];
        }
        job.next = now() + 15_000; job.lastError = "persistence"; return;
      }
      entries.set(key, { data: structuredClone(result.data), confirmedAt, revision });
      const recovered = job.failures > 0;
      Object.assign(job, { next: now() + definition.policy.freshMs, failures: 0, lastError: undefined });
      report({ event: recovered ? "public_content_recovered" : "public_content_synced", domain: definition.domain, resource: key, confirmedAt, durationMs: now() - started, count: Array.isArray(result.data) ? result.data.length : result.data === null ? 0 : 1 });
      })().catch(() => { job.lastError = "persistence"; job.next = now() + 15_000; }).finally(() => {
      active--; job.pending = undefined;
    });
    job.pending = pending;
    return pending;
  }
  function health() {
    const resources = [...definitions.values()].map(definition => {
      const result = read<unknown>(definition.key, null);
      const job = jobs.get(definition.key)!;
      return { key: definition.key, domain: definition.domain, critical: Boolean(definition.critical), maxAgeMs: definition.policy.maxAgeMs,
        available: !result.unavailable, source: result.source, confirmedAt: result.confirmedAt,
        count: Array.isArray(result.data) ? result.data.length : result.data === null ? 0 : 1,
        priceUncertain: result.priceUncertain, complete: definition.ready?.(result.data) ?? true, failures: job.failures, error: job.lastError };
    });
    return { schema: HEALTH_SCHEMA_VERSION, contractVersion: CONTENT_CONTRACT_VERSION, instanceId, processId: process.pid, startedAt, namespace, checkedAt: now(), persistenceHealthy: persistenceErrors.size === 0,
      revisions: Object.fromEntries([...groups].map(([domain, state]) => [domain, state.revision])),
      ready: persistenceErrors.size === 0 && resources.filter(r => r.critical).length > 0 && resources.filter(r => r.critical).every(r => r.available && r.count > 0 && r.complete), resources };
  }
  async function tick() {
    const due = [...definitions.keys()].filter(key => jobs.get(key)!.next <= now() && !mutations.get(definitions.get(key)!.domain));
    await Promise.all(due.map(key => synchronize(key)));
    if (store && now() - heartbeat >= 30_000) {
      heartbeat = now();
      await store.health(health()).then(() => { persistenceErrors.delete("health"); }).catch(() => { persistenceErrors.add("health"); report({ event: "public_snapshot_health_write_failed" }); });
    }
  }
  function start() {
    if (timer) return;
    stopped = false;
    void tick();
    timer = setInterval(() => { void tick(); }, 1000);
    timer.unref();
  }
  function stop() { stopped = true; if (timer) clearInterval(timer); timer = undefined; }
  async function beginMutation(domain: PublicCacheDomain) {
    if (process.env.PUBLIC_CONTENT_SYNC === "enabled" && !store) throw new SupabaseOperationError("APP_UNAVAILABLE");
    mutations.set(domain, (mutations.get(domain) ?? 0) + 1);
    try { await invalidate(domain); } catch (error) {
      mutations.set(domain, mutations.get(domain)! - 1); throw error;
    }
    return async () => {
      // Even an uncertain write remains fenced until the public source confirms it.
      try { await invalidate(domain); } finally {
        mutations.set(domain, Math.max(0, (mutations.get(domain) ?? 1) - 1));
        // The final action refresh (or the one-second scheduler) publishes once all fences settle.
      }
    };
  }
  async function refreshDomain(domain: PublicCacheDomain) {
    for (const definition of definitions.values()) if (definition.domain === domain) jobs.get(definition.key)!.next = 0;
    // Await this domain's confirmed publication when capacity is available.
    for (const definition of definitions.values()) if (definition.domain === domain) await synchronize(definition.key);
  }
  return { register, initialize, read, synchronize, invalidate, beginMutation, refreshDomain, start, stop, tick, health };
}
const registry = globalThis as typeof globalThis & { __conectarPublicCacheV2?: ReturnType<typeof createPublicCache> };
export const publicCache = registry.__conectarPublicCacheV2 ??= createPublicCache();
export async function invalidatePublicContent(domain: PublicCacheDomain) {
  try { await publicCache.invalidate(domain); } catch { throw new SupabaseOperationError("APP_WRITE_UNCERTAIN", true); }
  void publicCache.refreshDomain(domain);
}
export async function invalidateAfterConfirmedMutation<T extends { error: unknown }>(domain: PublicCacheDomain, mutation: PromiseLike<T>): Promise<T> {
  const finish = await publicCache.beginMutation(domain);
  let failed = false;
  try { return await mutation; }
  catch (error) { failed = true; throw error; }
  finally {
    try { await finish(); } catch { if (!failed) throw new SupabaseOperationError("APP_WRITE_UNCERTAIN", true); }
    void publicCache.refreshDomain(domain);
  }
}
