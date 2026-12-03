import type { SupabaseClient } from "@supabase/supabase-js";
import { runPublicSync } from "./public.ts";
import { PUBLIC_RESOURCE_CONTRACT, PUBLIC_FIELDS, projectPublicRows, validatePublicResource, publicResourceComplete, visiblePublicRows } from "./public-content-contract.mjs";
export { PUBLIC_FIELDS } from "./public-content-contract.mjs";
import type { PublicDefinition, SyncResult } from "./public-cache.ts";

export const PUBLIC_SETTING_NAMES = [
  "internet_installation_price", "internet_installation_benefits_text", "internet_installation_installment_count", "internet_installation_installment_price",
  "site_name", "footer_tagline", "self_service_url", "seo_default_title", "seo_default_description",
];
export type PublicResource = keyof typeof PUBLIC_RESOURCE_CONTRACT;
const tables: Record<PublicResource, string> = {
  plans: "plans", settings: "site_settings", "play-settings": "conectar_play_settings", "play-plans": "conectar_play_plans",
  "play-packs": "conectar_play_packs", "play-faqs": "conectar_play_faqs", mesh: "mesh_pricing", faqs: "faqs",
  contact: "contact_information", social: "social_links", news: "news", alerts: "news", events: "events", promotions: "promotions",
};
function failure(status?: number, code?: string): SyncResult["error"] {
  if (status === 401 || status === 403 || code === "42501" || code?.startsWith("PGRST3")) return "authorization";
  if (code === "APP_TIMEOUT") return "timeout";
  if (status === 400 || status === 404 || code === "42P01" || code === "42703" || code?.startsWith("PGRST2")) return "configuration";
  if (status === 0 || status === 408 || status === 429 || status && status >= 500) return "transient";
  return "invalid";
}
export async function loadPublicResource(resource: PublicResource): Promise<SyncResult> {
  try {
    return await runPublicSync(async (client: SupabaseClient) => {
      const data: unknown[] = [];
      const time = new Date().toISOString();
      for (let offset = 0; offset < 10_000; offset += 500) {
        let query = client.from(tables[resource]).select(PUBLIC_FIELDS[resource]);
        if (resource === "settings") query = query.in("key", PUBLIC_SETTING_NAMES).eq("is_public", true).order("key");
        else {
          if (resource === "news" || resource === "alerts") query = query.eq("status", "published").lte("published_at", time);
          else if (resource === "events") query = query.eq("status", "published");
          else if (resource !== "contact") query = query.eq("active", true);
          if (resource === "alerts") query = query.eq("featured", true).eq("category", "Aviso").or("alert_ends_at.is.null,alert_ends_at.gt." + time);
          if (resource === "promotions") query = query.or("starts_at.is.null,starts_at.lte." + time).or("ends_at.is.null,ends_at.gte." + time);
          query = resource === "contact" ? query.order("created_at").limit(1) : query.order("id");
        }
        const result = await query.range(offset, resource === "contact" ? 0 : offset + 499);
        if (result.error) return { data: null, error: failure(result.status, result.error.code) };
        if (!Array.isArray(result.data)) return { data: null, error: "invalid" };
        data.push(...result.data);
        if (Buffer.byteLength(JSON.stringify(data)) > 1_500_000) return { data: null, error: "invalid" };
        if (result.data.length < 500) return { data };
      }
      return { data: null, error: "invalid" }; // Never publish a silently truncated dataset.
    });
  } catch (error) {
    const code = error && typeof error === "object" && "code" in error ? error.code : undefined;
    return { data: null, error: code === "APP_TIMEOUT" || error && typeof error === "object" && "name" in error && error.name === "TimeoutError" ? "timeout" : error instanceof Error && /Falta configurar/.test(error.message) ? "configuration" : "transient" };
  }
}
export function publicDefinitions(load = loadPublicResource): PublicDefinition[] {
  return (Object.keys(PUBLIC_RESOURCE_CONTRACT) as PublicResource[]).map(key => ({
    ...PUBLIC_RESOURCE_CONTRACT[key], key, load: () => load(key),
    project: data => projectPublicRows(key, data),
    valid: data => validatePublicResource(key, data),
    ready: data => publicResourceComplete(key, data),
    visible: (data, now, confirmedAt) => visiblePublicRows(key, data, now, confirmedAt),
  }));
}
