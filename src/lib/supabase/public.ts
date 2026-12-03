import "server-only";

import { createPublicSyncFetch } from "./public-sync-fetch.ts";
import { SYNC_BUDGET_MS } from "./public-content-policy.ts";
import { SUPABASE_BUDGET_MS } from "./operation-policy.ts";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@supabase/supabase-js";

import { getSupabaseConfig } from "@/lib/supabase/config";
import { createServerTransport } from "@/lib/supabase/server-transport";

/** Content only: never reads cookies, creates an Auth session or refreshes tokens. */
export async function createPublicClient() {
  const { url, publishableKey } = getSupabaseConfig();
  const transport = createServerTransport();
  return transport.bind(createClient(url, publishableKey, {
    db: { retry: false },
    // A null access token uses only the publishable key and disables Auth entirely.
    accessToken: async () => null,
    global: { fetch: (input, init) => transport.fetch(input, { ...init, cache: "no-store" }) },
  }), "public");
}

/** A single aggregate deadline also covers pagination and the one read-only retry. */
export async function runPublicSync<T>(read: (client: SupabaseClient) => Promise<T>): Promise<T> {
  const { url, publishableKey } = getSupabaseConfig();
  const transport = createServerTransport({ budgets: { ...SUPABASE_BUDGET_MS, publicRead: SYNC_BUDGET_MS }, fetchImpl: createPublicSyncFetch() });
  const client = transport.bind(createClient(url, publishableKey, { db: { retry: false }, accessToken: async () => null,
    global: { fetch: (input, init) => transport.fetch(input, { ...init, cache: "no-store" }) } }), "public");
  return transport.run({ name: "public.sync", kind: "publicRead" }, () => read(client));
}
