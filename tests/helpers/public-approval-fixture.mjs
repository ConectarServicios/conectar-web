import { rows } from "./public-fixtures.mjs";
import { PUBLIC_RESOURCE_CONTRACT, projectPublicRows, validatePublicResource, publicResourceComplete, visiblePublicRows } from "../../src/lib/supabase/public-content-contract.mjs";
import { createPublicCache } from "../../src/lib/supabase/public-cache.ts";
import { createSnapshotStore, contentNamespace } from "../../src/lib/supabase/public-snapshot-store.ts";
const tables={plans:"plans",settings:"site_settings","play-settings":"conectar_play_settings","play-plans":"conectar_play_plans","play-packs":"conectar_play_packs","play-faqs":"conectar_play_faqs",mesh:"mesh_pricing",faqs:"faqs",contact:"contact_information",social:"social_links",news:"news",alerts:"news",events:"events",promotions:"promotions"};
export async function approvalFixture(directory) {
 const env={NODE_ENV:"test",PUBLIC_CONTENT_ENV:"test",PUBLIC_CONTENT_DIR:directory,NEXT_PUBLIC_SUPABASE_URL:"http://fixture.invalid",NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:"fake"};
 const namespace=contentNamespace("test",env.NEXT_PUBLIC_SUPABASE_URL,"fake"),storage=createSnapshotStore(directory,namespace),cache=createPublicCache({report(){}});
 for(const [key,spec]of Object.entries(PUBLIC_RESOURCE_CONTRACT)){
  cache.register({...spec,key,project:data=>projectPublicRows(key,data),valid:data=>validatePublicResource(key,data),ready:data=>publicResourceComplete(key,data),visible:(data,now,confirmedAt)=>visiblePublicRows(key,data,now,confirmedAt),load:async()=>({data:key==="alerts"?[]:structuredClone(rows[tables[key]])})});
 }
 await cache.initialize(storage,namespace);
 for(const key of Object.keys(PUBLIC_RESOURCE_CONTRACT))await cache.synchronize(key);
 await storage.health(cache.health());
 return {env,namespace,storage,cache};
}
