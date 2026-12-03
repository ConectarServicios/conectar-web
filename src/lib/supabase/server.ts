import { publicCache, type PublicCacheDomain } from "./public-cache";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

import { getSupabaseConfig } from "@/lib/supabase/config";
import { createServerTransport } from "@/lib/supabase/server-transport";
import type { SupabaseReadMode } from "@/lib/supabase/operation-policy";

export async function createClient(mode: SupabaseReadMode = "admin") {
  const cookieStore = await cookies();
  const { publishableKey, url } = getSupabaseConfig();

  const publicWrites: Record<string, PublicCacheDomain> = { plans: "plans", plan_features: "plans", save_plan_with_features: "plans", news: "news", events: "events", promotions: "promotions", faqs: "faqs", mesh_pricing: "mesh", site_settings: "settings", contact_information: "contact", social_links: "social", conectar_play_settings: "play", conectar_play_plans: "play", conectar_play_packs: "play", conectar_play_faqs: "play" };
  const transport = createServerTransport({ beforeMutation: async operation => {
    const domain = publicWrites[operation.replace(/^(from|rpc)\./, "")];
    return domain ? publicCache.beginMutation(domain) : undefined;
  } });
  return transport.bind(transport.construct(() => createServerClient(url, publishableKey, {
    db: { retry: false },
    auth: { skipAutoInitialize: true },
    global: { fetch: transport.fetch },
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, options, value }) =>
            cookieStore.set(name, value, options),
          );
        } catch {
          // Server Components cannot write cookies. Proxy handles refreshes.
        }
      },
    },
  })), mode);
}
