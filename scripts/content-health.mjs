import { createHash } from "node:crypto";
import { readFile, stat } from "node:fs/promises";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { PUBLIC_RESOURCE_CONTRACT, PUBLIC_RESOURCE_KEYS, PUBLIC_DOMAINS, HEALTH_SCHEMA_VERSION, CONTENT_CONTRACT_VERSION, SNAPSHOT_SCHEMA_VERSION, PRICE_CONFIRMATION_AGE_MS, validatePublicResource, hasOnlyPublicFields, visiblePublicRows, publicResourceComplete } from "../src/lib/supabase/public-content-contract.mjs";
const hash = value => createHash("sha256").update(value).digest("hex");
async function json(path) {
  if ((await stat(path)).size > 2 * 1024 * 1024) throw Error("OVERSIZE");
  return JSON.parse(await readFile(path, "utf8"));
}
/** @param {Record<string, string | undefined>} [env] */
export async function contentHealth(env = process.env, requireAll = false, expected = {}) {
  const { NEXT_PUBLIC_SUPABASE_URL: url, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: key, PUBLIC_CONTENT_DIR: directory } = env;
  if (!url || !key || !directory) return { ready: false, reason: "configuration" };
  try {
    const now = Date.now();
    const namespace = hash(JSON.stringify([env.PUBLIC_CONTENT_ENV ?? env.NODE_ENV ?? "development", new URL(url).href, key]));
    const root = join(directory, namespace), health = await json(join(root, "health.json"));
    if (health.namespace !== namespace || health.schema !== HEALTH_SCHEMA_VERSION || health.contractVersion !== CONTENT_CONTRACT_VERSION ||
        health.ready !== true || health.persistenceHealthy !== true || !Number.isFinite(health.checkedAt) ||
        now - health.checkedAt > 90_000 || health.checkedAt > now ||
        typeof health.instanceId !== "string" || !health.instanceId || !Number.isInteger(health.processId) || health.processId <= 0 ||
        !Number.isFinite(health.startedAt) || health.startedAt > health.checkedAt ||
        expected.instanceId !== undefined && health.instanceId !== expected.instanceId ||
        expected.processId !== undefined && health.processId !== expected.processId ||
        expected.notBefore !== undefined && (health.startedAt < expected.notBefore || health.checkedAt < expected.notBefore))
      return { ready: false, reason: "health-stale-or-unavailable" };
    if (!Array.isArray(health.resources) || health.resources.length !== PUBLIC_RESOURCE_KEYS.length ||
        new Set(health.resources.map(row => row?.key)).size !== PUBLIC_RESOURCE_KEYS.length ||
        health.resources.some(row => !row || !Object.hasOwn(PUBLIC_RESOURCE_CONTRACT, row.key)))
      return { ready: false, reason: "resource-contract" };
    const records = new Map(), resources = [];
    for (const resource of health.resources) {
      const spec = PUBLIC_RESOURCE_CONTRACT[resource.key];
      if (resource.domain !== spec.domain || resource.critical !== spec.critical || resource.maxAgeMs !== spec.policy.maxAgeMs ||
          typeof resource.available !== "boolean" || typeof resource.complete !== "boolean" || !Number.isInteger(resource.count) || resource.count < 0)
        return { ready: false, reason: "resource-metadata", resource: resource.key };
      if (!requireAll && !spec.critical) continue;
      if (!records.has(spec.domain)) {
        const record = await json(join(root, spec.domain + ".json")), payload = record.payload;
        if (!payload || record.checksum !== hash(JSON.stringify(payload)) || payload.namespace !== namespace ||
            payload.schema !== SNAPSHOT_SCHEMA_VERSION || payload.domain !== spec.domain ||
            typeof payload.revision !== "string" || payload.revision !== health.revisions?.[spec.domain] ||
            !payload.entries || typeof payload.entries !== "object" || Array.isArray(payload.entries) ||
            Object.keys(payload.entries).some(key => !Object.hasOwn(PUBLIC_RESOURCE_CONTRACT,key) || PUBLIC_RESOURCE_CONTRACT[key].domain !== spec.domain))
          return { ready: false, reason: "snapshot-invalid", resource: resource.key };
        records.set(spec.domain, payload);
      }
      const entry = records.get(spec.domain).entries[resource.key];
      if (!entry || !Number.isFinite(entry.confirmedAt) || entry.confirmedAt !== resource.confirmedAt ||
          entry.confirmedAt > now || now - entry.confirmedAt >= spec.policy.maxAgeMs ||
          !validatePublicResource(resource.key, entry.data) || !hasOnlyPublicFields(resource.key, entry.data))
        return { ready: false, reason: "content-invalid-or-expired", resource: resource.key };
      const visible = visiblePublicRows(resource.key, entry.data, now, entry.confirmedAt);
      if (!resource.available || resource.source !== (visible.length ? "snapshot" : "empty") || resource.count !== visible.length || !publicResourceComplete(resource.key, visible) ||
          resource.complete !== publicResourceComplete(resource.key, visible) ||
          spec.critical && (!visible.length || now - entry.confirmedAt >= PRICE_CONFIRMATION_AGE_MS))
        return { ready: false, reason: "content-not-ready", resource: resource.key };
      resources.push({ key: resource.key, ageMs: now - entry.confirmedAt, count: visible.length });
    }
    // Resource identities, not an arbitrary non-empty list, define deployment readiness.
    if (requireAll && resources.length !== PUBLIC_RESOURCE_KEYS.length || !PUBLIC_DOMAINS.every(domain => typeof health.revisions?.[domain] === "string"))
      return { ready: false, reason: "resource-contract" };
    return { ready: true, instanceId: health.instanceId, processId: health.processId, startedAt: health.startedAt, checkedAt: health.checkedAt, resources };
  } catch { return { ready: false, reason: "snapshot-missing-or-invalid" }; }
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const result = await contentHealth(process.env, process.argv.includes("--all"));
  console.log(JSON.stringify(result));
  process.exitCode = result.ready ? 0 : 1;
}
