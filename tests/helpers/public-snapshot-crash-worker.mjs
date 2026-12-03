import { open } from "node:fs/promises";
import { join } from "node:path";
import { createServerTransport } from "../../src/lib/supabase/server-transport.ts";
import { SupabaseOperationError } from "../../src/lib/supabase/operation-error.ts";
const { createPublicCache } = await import(process.env.PUBLIC_CACHE_TEST_MODULE ?? "../../src/lib/supabase/public-cache.ts");
import { createSnapshotStore } from "../../src/lib/supabase/public-snapshot-store.ts";
import { CONTENT_POLICY } from "../../src/lib/supabase/public-content-policy.ts";
const [directory,mode]=process.argv.slice(2);
const disk=createSnapshotStore(directory,"test");
let queue=Promise.resolve(),index=0;const gates=new Map();
process.on("message",value=>{if(value.release!==undefined)gates.get(value.release)?.();});
const store={...disk,write(envelope,current){
 const id=index++;let resolve;const gate=new Promise(yes=>resolve=yes);gates.set(id,resolve);
 process.send({queued:id});
 const next=queue.then(async()=>{await gate;if(mode==="disk-fail")throw Error("fixture-disk");return disk.write(envelope,current);});
 queue=next.catch(()=>{});return next;
}};
const cache=createPublicCache({report(){}});
cache.register({key:"plans",domain:"plans",policy:CONTENT_POLICY.commercial,valid:Array.isArray,load:async()=>({data:[]})});
await cache.initialize(store,"test");
const transport=createServerTransport({diagnostic(){},beforeMutation:async()=>{const finish=await cache.beginMutation("plans");process.send({fenced:true});return finish;}});
async function mutate(price){
 try{
  await transport.run({name:"from.plans",kind:"write"},async()=>{
   if(mode==="before-remote"){process.send({beforeRemote:true});await new Promise(()=>{});}
   const file=await open(join(directory,"remote.json"),"w");try{await file.writeFile(JSON.stringify({price}));await file.sync();}finally{await file.close();}
   process.send({confirmed:price});
   if(mode==="uncertain")throw new SupabaseOperationError("APP_WRITE_UNCERTAIN",true);
   return {error:null,data:{price}};
  });
  process.send({completed:price});
 }catch(error){process.send({failed:price,code:error.code});}
}
void mutate(200);
if(mode==="concurrent")void mutate(300);
